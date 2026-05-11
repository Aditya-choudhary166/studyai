@echo off
title StudyAI — Local Setup
color 0A

echo.
echo  ========================================
echo    StudyAI — Starting Local Server
echo  ========================================
echo.

:: ── Check Python ──────────────────────────────
python --version >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Python not found. Install from https://python.org
    pause & exit /b 1
)

:: ── Check Node ────────────────────────────────
node --version >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Node.js not found. Install from https://nodejs.org
    pause & exit /b 1
)

:: ── Check Ollama ──────────────────────────────
ollama --version >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Ollama not found. Install from https://ollama.com
    pause & exit /b 1
)

echo [1/5] Pulling Ollama model gemma3:1b ...
ollama pull gemma3:1b

echo.
echo [2/5] Starting Ollama server ...
start "Ollama Server" cmd /k "ollama serve"
timeout /t 3 /nobreak >nul

echo.
echo [3/5] Setting up Python virtual environment ...
cd backend
if not exist venv (
    python -m venv venv
    echo      Created venv
)
call venv\Scripts\activate.bat
pip install -r requirements.txt --quiet
echo      Dependencies installed

echo.
echo [4/5] Starting FastAPI backend on http://localhost:8000 ...
start "StudyAI Backend" cmd /k "cd /d %cd% && call venv\Scripts\activate.bat && uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload"
cd ..

echo.
echo [5/5] Installing frontend dependencies and starting React app ...
cd frontend
if not exist node_modules (
    echo      Installing npm packages (first time only)...
    npm install
)
start "StudyAI Frontend" cmd /k "cd /d %cd% && npm run dev"
cd ..

echo.
echo  ========================================
echo    All services started!
echo    Open: http://localhost:5173
echo  ========================================
echo.
echo  Press any key to open the browser...
pause >nul
start http://localhost:5173
