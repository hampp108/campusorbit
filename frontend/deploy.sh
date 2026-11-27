#!/usr/bin/env bash
set -euo pipefail

echo "========================================"
echo " Campus Copilot Frontend Build & Deploy "
echo "========================================"

if ! command -v node >/dev/null 2>&1; then
  echo "Error: Node.js is required but not installed." >&2
  exit 1
fi

if ! command -v npm >/dev/null 2>&1; then
  echo "Error: npm is required but not installed." >&2
  exit 1
fi

echo "[1/5] Checking environment configuration..."
if [ ! -f ".env" ] && [ -f ".env.example" ]; then
  echo "Notice: .env not found. Using defaults from .env.example for build."
fi

echo "[2/5] Installing dependencies..."
npm ci --no-audit --no-fund || npm install --no-audit --no-fund

echo "[3/5] Running unit tests..."
npm test

echo "[4/5] Running TypeScript verification..."
npm run lint

echo "[5/5] Building production bundle..."
npm run build

echo "Build complete. Production artifacts ready in ./dist"
