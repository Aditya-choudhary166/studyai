"""
Pydantic Schemas — Request/Response validation
"""

from pydantic import BaseModel, Field
from typing import Optional, List, Any
from datetime import datetime


# ───────────── Document Schemas ─────────────

class DocumentBase(BaseModel):
    filename: str
    original_name: str

class DocumentResponse(BaseModel):
    id: str
    filename: str
    original_name: str
    file_size: int
    page_count: int
    status: str
    chunk_count: int
    created_at: datetime

    class Config:
        from_attributes = True

class DocumentListResponse(BaseModel):
    documents: List[DocumentResponse]
    total: int


# ───────────── Chat Schemas ─────────────

class ChatSessionCreate(BaseModel):
    document_id: Optional[str] = None
    title: Optional[str] = "New Chat"

class ChatSessionResponse(BaseModel):
    id: str
    title: str
    document_id: Optional[str]
    created_at: datetime
    updated_at: Optional[datetime]

    class Config:
        from_attributes = True

class SourceReference(BaseModel):
    page: int
    chunk_index: int
    content_preview: str
    document_name: str

class ChatMessageCreate(BaseModel):
    session_id: str
    content: str = Field(..., min_length=1, max_length=4000)
    document_id: Optional[str] = None

class ChatMessageResponse(BaseModel):
    id: str
    session_id: str
    role: str
    content: str
    sources: Optional[List[SourceReference]] = []
    created_at: datetime

    class Config:
        from_attributes = True

class ChatResponse(BaseModel):
    message: ChatMessageResponse
    sources: List[SourceReference] = []


# ───────────── Notes / Quiz Schemas ─────────────

class GenerateRequest(BaseModel):
    document_id: str
    topic: Optional[str] = None        # optional focus topic

class NotesResponse(BaseModel):
    document_id: str
    topic: Optional[str]
    notes: str

class QuizQuestion(BaseModel):
    question: str
    options: List[str]
    answer: str
    explanation: str

class QuizResponse(BaseModel):
    document_id: str
    topic: Optional[str]
    questions: List[QuizQuestion]
