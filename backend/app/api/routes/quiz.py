"""Quiz Generation Router"""
from fastapi import APIRouter, HTTPException, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.database import get_db
from app.models.document import Document
from app.schemas.schemas import GenerateRequest, QuizResponse
from app.services.rag_service import generate_quiz

router = APIRouter()


@router.post("/generate", response_model=QuizResponse)
async def create_quiz(payload: GenerateRequest, db: AsyncSession = Depends(get_db)):
    doc = await db.get(Document, payload.document_id)
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")
    if doc.status != "ready":
        raise HTTPException(status_code=422, detail="Document not ready yet")

    questions = await generate_quiz(payload.document_id, payload.topic)
    return {"document_id": payload.document_id, "topic": payload.topic, "questions": questions}
