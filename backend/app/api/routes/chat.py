"""
Chat Router
Handles: session CRUD, message send/receive, history
"""

import logging
from typing import List, Optional

from fastapi import APIRouter, HTTPException, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.db.database import get_db
from app.models.chat import ChatSession, ChatMessage
from app.models.document import Document
from app.schemas.schemas import (
    ChatSessionCreate, ChatSessionResponse,
    ChatMessageCreate, ChatMessageResponse, ChatResponse
)
from app.services.rag_service import query_document

router = APIRouter()
logger = logging.getLogger(__name__)


# ─────────────────────────────────────────────
# Chat Sessions
# ─────────────────────────────────────────────

@router.post("/sessions", response_model=ChatSessionResponse, status_code=201)
async def create_session(payload: ChatSessionCreate, db: AsyncSession = Depends(get_db)):
    """Create a new chat session"""
    session = ChatSession(
        title=payload.title or "New Chat",
        document_id=payload.document_id,
    )
    db.add(session)
    await db.commit()
    await db.refresh(session)
    return session


@router.get("/sessions", response_model=List[ChatSessionResponse])
async def list_sessions(db: AsyncSession = Depends(get_db)):
    """List all chat sessions (most recent first)"""
    result = await db.execute(
        select(ChatSession).order_by(ChatSession.created_at.desc())
    )
    return result.scalars().all()


@router.get("/sessions/{session_id}", response_model=ChatSessionResponse)
async def get_session(session_id: str, db: AsyncSession = Depends(get_db)):
    session = await db.get(ChatSession, session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
    return session


@router.delete("/sessions/{session_id}")
async def delete_session(session_id: str, db: AsyncSession = Depends(get_db)):
    session = await db.get(ChatSession, session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
    await db.delete(session)
    await db.commit()
    return {"message": "Session deleted"}


# ─────────────────────────────────────────────
# Messages
# ─────────────────────────────────────────────

@router.post("/message", response_model=ChatResponse)
async def send_message(payload: ChatMessageCreate, db: AsyncSession = Depends(get_db)):
    """
    Main chat endpoint:
    1. Save user message
    2. Run RAG query
    3. Save AI response
    4. Return answer + sources
    """
    # Verify session exists
    session = await db.get(ChatSession, payload.session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Chat session not found")

    # Resolve document — use session's document if not specified in message
    doc_id = payload.document_id or session.document_id
    if not doc_id:
        raise HTTPException(status_code=400, detail="No document associated with this session")

    # Check document is ready
    doc = await db.get(Document, doc_id)
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")
    if doc.status != "ready":
        raise HTTPException(
            status_code=422,
            detail=f"Document is not ready yet. Status: {doc.status}"
        )

    # Save user message
    user_msg = ChatMessage(
        session_id=payload.session_id,
        role="user",
        content=payload.content,
    )
    db.add(user_msg)
    await db.commit()

    # Run RAG pipeline
    try:
        answer, sources = await query_document(doc_id, payload.content)
    except Exception as e:
        logger.error(f"RAG query failed: {e}")
        raise HTTPException(status_code=500, detail=f"AI query failed: {str(e)}")

    # Save AI response
    ai_msg = ChatMessage(
        session_id=payload.session_id,
        role="assistant",
        content=answer,
        sources=sources,
    )
    db.add(ai_msg)

    # Update session title from first message
    if session.title == "New Chat":
        session.title = payload.content[:50] + ("..." if len(payload.content) > 50 else "")

    await db.commit()
    await db.refresh(ai_msg)

    return {
        "message": ai_msg,
        "sources": sources,
    }


@router.get("/sessions/{session_id}/messages", response_model=List[ChatMessageResponse])
async def get_messages(session_id: str, db: AsyncSession = Depends(get_db)):
    """Fetch all messages in a session"""
    session = await db.get(ChatSession, session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")

    result = await db.execute(
        select(ChatMessage)
        .where(ChatMessage.session_id == session_id)
        .order_by(ChatMessage.created_at.asc())
    )
    return result.scalars().all()
