"""
Document ORM Model
Tracks uploaded PDFs and their processing status
"""

from sqlalchemy import Column, String, Integer, DateTime, Boolean, Text, Float
from sqlalchemy.sql import func
from app.db.database import Base
import uuid


class Document(Base):
    __tablename__ = "documents"

    id          = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    filename    = Column(String(255), nullable=False)
    original_name = Column(String(255), nullable=False)
    file_path   = Column(String(512), nullable=False)
    file_size   = Column(Integer, nullable=False)          # bytes
    page_count  = Column(Integer, default=0)
    status      = Column(String(50), default="pending")    # pending | processing | ready | error
    error_msg   = Column(Text, nullable=True)
    vectorstore_path = Column(String(512), nullable=True)
    chunk_count = Column(Integer, default=0)
    created_at  = Column(DateTime(timezone=True), server_default=func.now())
    updated_at  = Column(DateTime(timezone=True), onupdate=func.now())
