#!/usr/bin/env bash
set -euo pipefail

BASE_URL="${BASE_URL:-http://localhost:3001}"

echo "[1/4] health"
curl -sS "$BASE_URL/health" | sed 's/.*/  &/'

echo "[2/4] repo"
curl -sS "$BASE_URL/repo" | sed 's/.*/  &/'

echo "[3/4] diffs/latest"
curl -sS "$BASE_URL/diffs/latest" | sed 's/.*/  &/'

echo "[4/4] quiz/results"
curl -sS "$BASE_URL/quiz/results" | sed 's/.*/  &/'

echo "Smoke checks complete."
