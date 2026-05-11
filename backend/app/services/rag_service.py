
"""
RAG Service — Core Retrieval-Augmented Generation Pipeline
Updated for langchain 0.3.x + langchain-ollama
"""

import os
import json
import logging
from typing import List, Tuple, Optional

from langchain_community.document_loaders import PyPDFLoader
from langchain_text_splitters import RecursiveCharacterTextSplitter
from langchain_community.vectorstores import FAISS
from langchain_huggingface import HuggingFaceEmbeddings
from langchain_ollama import OllamaLLM
from langchain.prompts import PromptTemplate

from app.core.config import settings

logger = logging.getLogger(__name__)

_embeddings = None

def get_embeddings():
    global _embeddings
    if _embeddings is None:
        logger.info(f"Loading embedding model: {settings.EMBEDDING_MODEL}")
        _embeddings = HuggingFaceEmbeddings(
            model_name=settings.EMBEDDING_MODEL,
            model_kwargs={"device": "cpu"},
            encode_kwargs={"normalize_embeddings": True},
        )
    return _embeddings

RAG_PROMPT = PromptTemplate(
    input_variables=["context", "question"],
    template="""You are an AI teacher helping students understand their textbooks.

STRICT RULES:
1. Answer ONLY from the provided context below.
2. If the answer is not in the context, respond EXACTLY: "I could not find this in the uploaded book."
3. Explain in simple, clear language suitable for students.
4. Use bullet points or numbered lists when explaining steps or multiple points.
5. Do NOT make up information or hallucinate.

Context from the book:
{context}

Student's Question: {question}

Answer:"""
)

async def ingest_document(file_path: str, doc_id: str) -> dict:
    logger.info(f"[{doc_id}] Starting ingestion: {file_path}")
    loader = PyPDFLoader(file_path)
    pages = loader.load()
    page_count = len(pages)

    for i, page in enumerate(pages):
        page.metadata.update({"doc_id": doc_id, "source": os.path.basename(file_path), "page": i + 1})

    splitter = RecursiveCharacterTextSplitter(
        chunk_size=settings.CHUNK_SIZE,
        chunk_overlap=settings.CHUNK_OVERLAP,
        separators=["\n\n", "\n", ". ", " ", ""],
    )
    chunks = splitter.split_documents(pages)
    for idx, chunk in enumerate(chunks):
        chunk.metadata["chunk_index"] = idx

    embeddings = get_embeddings()
    vectorstore = FAISS.from_documents(chunks, embeddings)
    vs_path = _vectorstore_path(doc_id)
    os.makedirs(vs_path, exist_ok=True)
    vectorstore.save_local(vs_path)

    return {"page_count": page_count, "chunk_count": len(chunks), "vectorstore_path": vs_path}

def load_vectorstore(doc_id: str) -> FAISS:
    vs_path = _vectorstore_path(doc_id)
    if not os.path.exists(vs_path):
        raise FileNotFoundError(f"No vectorstore found for document {doc_id}")
    return FAISS.load_local(vs_path, get_embeddings(), allow_dangerous_deserialization=True)

async def query_document(doc_id: str, question: str) -> Tuple[str, List[dict]]:
    vectorstore = load_vectorstore(doc_id)
    relevant_docs = vectorstore.as_retriever(search_kwargs={"k": settings.RETRIEVAL_K}).invoke(question)

    if not relevant_docs:
        return "I could not find this in the uploaded book.", []

    context = "\n\n---\n\n".join([doc.page_content for doc in relevant_docs])
    llm = OllamaLLM(base_url=settings.OLLAMA_BASE_URL, model=settings.OLLAMA_MODEL, temperature=settings.OLLAMA_TEMPERATURE)

    try:
        answer = llm.invoke(RAG_PROMPT.format(context=context, question=question))
    except Exception as e:
        raise RuntimeError(f"LLM failed: {str(e)}")

    sources = [{"page": d.metadata.get("page", 0), "chunk_index": d.metadata.get("chunk_index", 0),
                "content_preview": d.page_content[:200] + "...", "document_name": d.metadata.get("source", "Unknown")}
               for d in relevant_docs]

    return answer, sources

async def generate_notes(doc_id: str, topic=None) -> str:
    docs = load_vectorstore(doc_id).similarity_search(topic or "main topics key concepts", k=8)
    context = "\n\n".join([d.page_content for d in docs])
    prompt = f"Generate structured study notes with headings and bullet points.\n{f'Focus on: {topic}' if topic else ''}\n\nContent:\n{context}\n\nNotes:"
    return OllamaLLM(base_url=settings.OLLAMA_BASE_URL, model=settings.OLLAMA_MODEL, temperature=0.3).invoke(prompt)

async def generate_quiz(doc_id: str, topic=None) -> List[dict]:
    docs = load_vectorstore(doc_id).similarity_search(topic or "important concepts", k=6)
    context = "\n\n".join([d.page_content for d in docs])
    prompt = f"""Generate 5 MCQ questions. Return ONLY a JSON array:
[{{"question":"...","options":["A. ...","B. ...","C. ...","D. ..."],"answer":"A. ...","explanation":"..."}}]
{f'Focus on: {topic}' if topic else ''}
Content: {context}
JSON:"""
    raw = OllamaLLM(base_url=settings.OLLAMA_BASE_URL, model=settings.OLLAMA_MODEL, temperature=0.2).invoke(prompt)
    try:
        return json.loads(raw.strip().strip("```json").strip("```").strip())
    except:
        return [{"question": raw, "options": [], "answer": "", "explanation": ""}]

def _vectorstore_path(doc_id: str) -> str:
    return os.path.join(settings.VECTORSTORE_DIR, doc_id)

def delete_vectorstore(doc_id: str):
    import shutil
    vs_path = _vectorstore_path(doc_id)
    if os.path.exists(vs_path):
        shutil.rmtree(vs_path)