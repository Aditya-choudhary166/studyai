"""
Core Configuration — Environment Variables & App Settings
"""

from pydantic_settings import BaseSettings
from typing import List
import os


class Settings(BaseSettings):
    # App
    APP_NAME: str = "StudyAI"
    DEBUG: bool = False
    SECRET_KEY: str = "changeme-in-production-use-strong-secret"

    # Storage — local folders (auto-created on startup)
    UPLOAD_DIR: str = "./uploads"
    VECTORSTORE_DIR: str = "./vectorstore"
    MAX_UPLOAD_SIZE_MB: int = 50

    # Database — local SQLite file
    DATABASE_URL: str = "sqlite+aiosqlite:///./studyai.db"

    # CORS — allow local frontend dev servers
    CORS_ORIGINS: List[str] = [
        "http://localhost:5173",
        "http://localhost:3000",
        "http://127.0.0.1:5173",
        "http://127.0.0.1:3000",
    ]

    # Ollama LLM (running locally)
    OLLAMA_BASE_URL: str = "http://localhost:11434"
    OLLAMA_MODEL: str = "gemma3:1b"       # lightweight model for low-end PCs
    OLLAMA_TEMPERATURE: float = 0.1
    OLLAMA_MAX_TOKENS: int = 2048

    # Embeddings
    EMBEDDING_MODEL: str = "all-MiniLM-L6-v2"
    CHUNK_SIZE: int = 1000
    CHUNK_OVERLAP: int = 200
    RETRIEVAL_K: int = 5                  # Top-K chunks to retrieve

    class Config:
        env_file = ".env"
        case_sensitive = True


settings = Settings()
