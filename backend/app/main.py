"""
StudyAI - Main FastAPI Application Entry Point
Production-level RAG chatbot for students
"""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from contextlib import asynccontextmanager
import logging
import os

from app.core.config import settings
from app.db.database import init_db
from app.api.routes import documents, chat, notes, quiz
from app.core.logging import setup_logging

# Setup structured logging
setup_logging()
logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Startup and shutdown events"""
    logger.info("🚀 Starting StudyAI Backend...")
    
    # Initialize database
    await init_db()
    logger.info("✅ Database initialized")
    
    # Ensure upload directory exists
    os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
    os.makedirs(settings.VECTORSTORE_DIR, exist_ok=True)
    logger.info("✅ Storage directories ready")
    
    yield
    
    logger.info("🛑 Shutting down StudyAI Backend...")


# Create FastAPI app instance
app = FastAPI(
    title="StudyAI API",
    description="AI-powered RAG chatbot for students",
    version="1.0.0",
    lifespan=lifespan,
    docs_url="/api/docs",
    redoc_url="/api/redoc",
)

# CORS middleware — allow frontend origin
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Serve uploaded files statically
app.mount("/uploads", StaticFiles(directory=settings.UPLOAD_DIR), name="uploads")

# Register API routers
app.include_router(documents.router, prefix="/api/documents", tags=["Documents"])
app.include_router(chat.router,      prefix="/api/chat",      tags=["Chat"])
app.include_router(notes.router,     prefix="/api/notes",     tags=["Notes"])
app.include_router(quiz.router,      prefix="/api/quiz",      tags=["Quiz"])


@app.get("/api/health")
async def health_check():
    """Health check endpoint"""
    return {"status": "healthy", "version": "1.0.0", "service": "StudyAI"}


@app.get("/")
async def root():
    return {"message": "StudyAI API is running. Visit /api/docs for documentation."}
