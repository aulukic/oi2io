#!/usr/bin/env bash
set -euo pipefail

cleanup() {
  echo ""
  echo "[oi2io] Gasim servise..."
  kill $(jobs -p) 2>/dev/null || true
}
trap cleanup EXIT INT TERM

echo "[oi2io] Provjeravam ovisnosti..."
(cd backend && uv sync --quiet)
if [ ! -d frontend/node_modules ] || [ frontend/package.json -nt frontend/node_modules ]; then
  (cd frontend && npm install --no-audit --no-fund && touch node_modules)
fi

wait_for_url() {
  local name="$1"
  local url="$2"
  for _ in $(seq 1 40); do
    if curl -sf "$url" >/dev/null 2>&1; then
      echo "[oi2io] $name spreman ($url)"
      return 0
    fi
    sleep 0.5
  done
  echo "[oi2io] GRESKA: $name se nije pokrenuo na $url"
  exit 1
}

open_browser() {
  local url="$1"
  if command -v wslview >/dev/null 2>&1; then
    wslview "$url" >/dev/null 2>&1 &
  elif command -v cmd.exe >/dev/null 2>&1; then
    cmd.exe /c start "" "$url" >/dev/null 2>&1 &
  elif command -v xdg-open >/dev/null 2>&1; then
    xdg-open "$url" >/dev/null 2>&1 &
  elif command -v open >/dev/null 2>&1; then
    open "$url" >/dev/null 2>&1 &
  fi
}

echo "[oi2io] Pokrecem backend (Granian)..."
(cd backend && uv run granian --interface asgi --reload --host 127.0.0.1 --port 8000 app.main:app) &
wait_for_url "Backend" "http://127.0.0.1:8000/api/health"

echo "[oi2io] Pokrecem frontend (Vite)..."
(cd frontend && npm run dev -- --host 127.0.0.1 --port 5173) &
wait_for_url "Frontend" "http://127.0.0.1:5173"

echo "[oi2io] Sve radi! Otvaram http://localhost:5173 (Ctrl+C za izlaz)..."
open_browser "http://localhost:5173"
wait
