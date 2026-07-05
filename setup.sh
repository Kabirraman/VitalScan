#!/usr/bin/env bash
# VitalScan AI — one-click local setup
# Usage: ./setup.sh
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$ROOT_DIR"

bold() { printf "\033[1m%s\033[0m\n" "$1"; }
info() { printf "  → %s\n" "$1"; }
ok()   { printf "  \033[32m✓\033[0m %s\n" "$1"; }

bold "🩸 VitalScan AI — Setup"
echo

# --- 1. Env files -----------------------------------------------------------
if [ ! -f backend/.env ]; then
  cp backend/.env.example backend/.env
  ok "Created backend/.env (edit this with your GEMINI_API_KEY + Supabase credentials)"
else
  info "backend/.env already exists, skipping"
fi

if [ ! -f frontend/.env.local ]; then
  cp frontend/.env.example frontend/.env.local
  ok "Created frontend/.env.local"
else
  info "frontend/.env.local already exists, skipping"
fi

echo
read -p "Set up with Docker Compose? [Y/n] " use_docker
use_docker=${use_docker:-Y}

if [[ "$use_docker" =~ ^[Yy]$ ]]; then
  if ! command -v docker &> /dev/null; then
    echo "Docker is not installed. Install Docker Desktop or Docker Engine first: https://docs.docker.com/get-docker/"
    exit 1
  fi
  bold "Building and starting containers..."
  docker compose up --build -d
  echo
  ok "Backend running at  http://localhost:8000/docs"
  ok "Frontend running at http://localhost:3000"
  echo
  echo "⚠️  Before it works end-to-end:"
  echo "   1. Add your GEMINI_API_KEY and Supabase credentials to backend/.env"
  echo "   2. Run the SQL in backend/supabase_schema.sql in your Supabase project"
  echo "   3. Restart: docker compose restart backend"
  exit 0
fi

# --- 2. Manual (no Docker) setup --------------------------------------------
bold "Setting up backend (Python)..."
cd "$ROOT_DIR/backend"
if command -v python3 &> /dev/null; then
  python3 -m venv .venv
  source .venv/bin/activate
  pip install --upgrade pip -q
  pip install -r requirements.txt -q
  ok "Backend dependencies installed in backend/.venv"
else
  echo "python3 not found — please install Python 3.11+"
  exit 1
fi

bold "Setting up frontend (Node.js)..."
cd "$ROOT_DIR/frontend"
if command -v npm &> /dev/null; then
  npm install --silent
  ok "Frontend dependencies installed"
else
  echo "npm not found — please install Node.js 20+"
  exit 1
fi

echo
bold "🎉 Setup complete!"
echo
echo "Next steps:"
echo "  1. Edit backend/.env with your GEMINI_API_KEY + Supabase credentials"
echo "  2. Edit frontend/.env.local with your Supabase + API URL"
echo "  3. Run the SQL in backend/supabase_schema.sql in your Supabase project"
echo "  4. Start the backend:  cd backend && source .venv/bin/activate && uvicorn app.main:app --reload"
echo "  5. Start the frontend: cd frontend && npm run dev"
echo "  6. Open http://localhost:3000"
