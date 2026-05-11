"""
Documents Router
Handles: PDF upload, processing status, list, delete
"""

import os
import shutil
import logging
import asyncio
from pathlib import Path

from fastapi import APIRouter, UploadFile, File, HTTPException, Depends, BackgroundTasks
from fastapi.responses import JSONResponse
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.db.database import get_db
from app.models.document import Document
from app.schemas.schemas import DocumentResponse, DocumentListResponse
from app.services.rag_service import ingest_document, delete_vectorstore
from app.core.config import settings

router = APIRouter()
logger = logging.getLogger(__name__)


async def _process_document(doc_id: str, file_path: str, db: AsyncSession):
    """Background task: ingest document and update DB status"""
    # Fetch a fresh session for background task
    from app.db.database import AsyncSessionLocal
    async with AsyncSessionLocal() as session:
        doc = await session.get(Document, doc_id)
        if not doc:
            return

        doc.status = "processing"
        await session.commit()

        try:
            result = await ingest_document(file_path, doc_id)
            doc.status = "ready"
            doc.page_count = result["page_count"]
            doc.chunk_count = result["chunk_count"]
            doc.vectorstore_path = result["vectorstore_path"]
        except Exception as e:
            logger.error(f"Ingestion failed for {doc_id}: {e}")
            doc.status = "error"
            doc.error_msg = str(e)

        await session.commit()
        logger.info(f"Document {doc_id} status: {doc.status}")


@router.post("/upload", response_model=DocumentResponse, status_code=201)
async def upload_document(
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...),
    db: AsyncSession = Depends(get_db),
):
    """Upload a PDF file and start background processing"""

    # Validate file type
    if not file.filename.lower().endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Only PDF files are accepted")

    # Validate file size
    content = await file.read()
    size_mb = len(content) / (1024 * 1024)
    if size_mb > settings.MAX_UPLOAD_SIZE_MB:
        raise HTTPException(
            status_code=413,
            detail=f"File too large. Max size: {settings.MAX_UPLOAD_SIZE_MB} MB"
        )

    # Save file to disk
    safe_name = Path(file.filename).name.replace(" ", "_")
    file_path = os.path.join(settings.UPLOAD_DIR, safe_name)

    # Handle duplicate filenames
    counter = 1
    base, ext = os.path.splitext(file_path)
    while os.path.exists(file_path):
        file_path = f"{base}_{counter}{ext}"
        counter += 1

    with open(file_path, "wb") as f:
        f.write(content)

    # Create DB record
    doc = Document(
        filename=os.path.basename(file_path),
        original_name=file.filename,
        file_path=file_path,
        file_size=len(content),
        status="pending",
    )
    db.add(doc)
    await db.commit()
    await db.refresh(doc)

    # Queue background ingestion
    background_tasks.add_task(_process_document, doc.id, file_path, db)
    logger.info(f"Uploaded document {doc.id}: {file.filename}")

    return doc


@router.get("/", response_model=DocumentListResponse)
async def list_documents(db: AsyncSession = Depends(get_db)):
    """List all uploaded documents"""
    result = await db.execute(select(Document).order_by(Document.created_at.desc()))
    docs = result.scalars().all()
    return {"documents": docs, "total": len(docs)}


@router.get("/{doc_id}", response_model=DocumentResponse)
async def get_document(doc_id: str, db: AsyncSession = Depends(get_db)):
    """Get a single document by ID"""
    doc = await db.get(Document, doc_id)
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")
    return doc


@router.delete("/{doc_id}")
async def delete_document(doc_id: str, db: AsyncSession = Depends(get_db)):
    """Delete a document, its file, and its vectorstore"""
    doc = await db.get(Document, doc_id)
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")

    # Remove physical file
    if os.path.exists(doc.file_path):
        os.remove(doc.file_path)

    # Remove FAISS vectorstore
    delete_vectorstore(doc_id)

    # Remove DB record
    await db.delete(doc)
    await db.commit()

    return {"message": f"Document {doc_id} deleted successfully"}
