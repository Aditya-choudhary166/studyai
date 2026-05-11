#!/bin/bash
# StudyAI — Mac/Linux local startup script

set -e

GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m'

echo ""
echo "========================================"
echo "  StudyAI — Starting Local Server"
echo "========================================"
echo ""

# ── Check prerequisites ───────────────────
command -v python3 >/dev/null 2>&1 || { echo -e "${RED}[ERROR] Python3 not found. Install from https://python.org${NC}"; exit 1; }
command -v node    >/dev/null 2>&1 || { echo -e "${RED}[ERROR] Node.js not found. Install from https://nodejs.org${NC}"; exit 1; }
command -v ollama  >/dev/null 2>&1 || { echo -e "${RED}[ERROR] Ollama not found. Install from https://ollama.com${NC}"; exit 1; }

echo -e "${GREEN}[1/5]${NC} Pulling Ollama model gemma3:1b ..."
ollama pull gemma3:1b

echo ""
echo -e "${GREEN}[2/5]${NC} Starting Ollama server ..."
ollama serve &>/tmp/ollama.log &
sleep 2
echo "     Ollama running in background"

echo ""
echo -e "${GREEN}[3/5]${NC} Setting up Python virtual environment ..."
cd backend
if [ ! -d "venv" ]; then
    python3 -m venv venv
    echo "     Created venv"
fi
source venv/bin/activate
pip install -r requirements.txt -q
echo "     Dependencies installed"

echo ""
echo -e "${GREEN}[4/5]${NC} Starting FastAPI backend on http://localhost:8000 ..."
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload &>/tmp/backend.log &
BACKEND_PID=$!
echo "     Backend PID: $BACKEND_PID"
sleep 3
cd ..

echo ""
echo -e "${GREEN}[5/5]${NC} Starting React frontend on http://localhost:5173 ..."
cd frontend
if [ ! -d "node_modules" ]; then
    echo "     Installing npm packages (first time only)..."
    npm install
fi
npm run dev &>/tmp/frontend.log &
FRONTEND_PID=$!
echo "     Frontend PID: $FRONTEND_PID"
cd ..

echo ""
echo "========================================"
echo -e "  ${GREEN}All services started!${NC}"
echo "  Open: http://localhost:5173"
echo "========================================"
echo ""
echo "Logs:"
echo "  Ollama:   tail -f /tmp/ollama.log"
echo "  Backend:  tail -f /tmp/backend.log"
echo "  Frontend: tail -f /tmp/frontend.log"
echo ""
echo "Press Ctrl+C to stop all services"
echo ""

# Wait and keep script alive
wait $BACKEND_PID $FRONTEND_PID
