# 📚 StudyAI — Chat with Your Textbooks (Local Setup)

> AI-powered RAG chatbot for students. Upload your PDF textbooks and ask questions.
> The AI answers **only from your uploaded books** — no hallucinations.

**Stack:** FastAPI + React + Ollama (gemma3:1b) + FAISS + SQLite

---

## ⚡ One-Click Start

### Windows
```
Double-click  start.bat
```

### Mac / Linux
```bash
chmod +x start.sh && ./start.sh
```

Then open **http://localhost:5173**

---

## 🛠️ Manual Setup (Step by Step)

### Prerequisites — Install Once

| Tool | Download | Why |
|------|----------|-----|
| Python 3.10+ | https://python.org | Backend |
| Node.js 18+ | https://nodejs.org | Frontend |
| Ollama | https://ollama.com | Local LLM |

---

### Terminal 1 — Ollama (LLM)
```bash
# Pull the lightweight model (~800MB)
ollama pull gemma3:1b

# Start Ollama server
ollama serve
```

---

### Terminal 2 — Backend (FastAPI)
```bash
cd backend

# Create virtual environment (first time only)
python -m venv venv

# Activate it
# Windows:
venv\Scripts\activate
# Mac/Linux:
source venv/bin/activate

# Install dependencies (first time only)
pip install -r requirements.txt

# Start the server
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```
Backend runs at: **http://localhost:8000**
API docs at: **http://localhost:8000/api/docs**

---

### Terminal 3 — Frontend (React)
```bash
cd frontend

# Install packages (first time only)
npm install

# Start dev server
npm run dev
```
Frontend runs at: **http://localhost:5173**

---

## 📁 Project Structure

```
studyai/
├── start.bat              ← Windows one-click start
├── start.sh               ← Mac/Linux one-click start
│
├── backend/
│   ├── .env               ← Environment config
│   ├── requirements.txt   ← Python dependencies
│   ├── studyai.db         ← SQLite DB (auto-created)
│   ├── uploads/           ← Uploaded PDFs (auto-created)
│   ├── vectorstore/       ← FAISS indexes (auto-created)
│   └── app/
│       ├── main.py
│       ├── core/config.py
│       ├── db/database.py
│       ├── models/
│       ├── schemas/
│       ├── services/rag_service.py   ← RAG pipeline
│       └── api/routes/
│
└── frontend/
    ├── package.json
    ├── vite.config.js
    └── src/
        ├── pages/         ← Chat, Notes, Quiz
        ├── components/    ← UI components
        ├── services/api.js
        └── store/useStore.js
```

---

## 🔧 Change LLM Model

Edit `backend/.env`:
```
OLLAMA_MODEL=gemma3:1b    # default (lightweight, fast)
OLLAMA_MODEL=mistral      # better quality, needs 8GB RAM
OLLAMA_MODEL=llama3       # best quality, needs 16GB RAM
```
Then pull the model: `ollama pull mistral`
Then restart the backend.

---

## 🐛 Troubleshooting

**Backend won't start**
```bash
# Make sure venv is activated
source venv/bin/activate   # Mac/Linux
venv\Scripts\activate      # Windows

# Reinstall deps
pip install -r requirements.txt
```

**Ollama connection error**
```bash
# Make sure Ollama is running
ollama serve

# Test it
curl http://localhost:11434/api/tags
```

**Frontend blank page**
```bash
cd frontend
rm -rf node_modules
npm install
npm run dev
```

**Port already in use**
```bash
# Kill process on port 8000 (Mac/Linux)
lsof -ti:8000 | xargs kill

# Kill process on port 8000 (Windows)
netstat -ano | findstr :8000
taskkill /PID <PID> /F
```

---

## 📡 API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/documents/upload` | Upload PDF |
| GET | `/api/documents/` | List books |
| DELETE | `/api/documents/{id}` | Delete book |
| POST | `/api/chat/sessions` | New chat |
| POST | `/api/chat/message` | Ask question |
| GET | `/api/chat/sessions/{id}/messages` | Chat history |
| POST | `/api/notes/generate` | Generate notes |
| POST | `/api/quiz/generate` | Generate quiz |
| GET | `/api/health` | Health check |
