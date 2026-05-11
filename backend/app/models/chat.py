"""
Chat ORM Models
ChatSession — a conversation thread
ChatMessage — individual messages within a session
"""

from sqlalchemy import Column, String, DateTime, Text, ForeignKey, JSON
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
from app.db.database import Base
import uuid


class ChatSession(Base):
    __tablename__ = "chat_sessions"

    id          = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    title       = Column(String(255), default="New Chat")
    document_id = Column(String, ForeignKey("documents.id"), nullable=True)
    created_at  = Column(DateTime(timezone=True), server_default=func.now())
    updated_at  = Column(DateTime(timezone=True), onupdate=func.now())

    messages = relationship("ChatMessage", back_populates="session", cascade="all, delete-orphan")


class ChatMessage(Base):
    __tablename__ = "chat_messages"

    id          = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    session_id  = Column(String, ForeignKey("chat_sessions.id"), nullable=False)
    role        = Column(String(20), nullable=False)       # user | assistant
    content     = Column(Text, nullable=False)
    sources     = Column(JSON, nullable=True)              # list of source chunk references
    created_at  = Column(DateTime(timezone=True), server_default=func.now())

    session = relationship("ChatSession", back_populates="messages")
