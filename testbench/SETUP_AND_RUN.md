# Airlock Testbench: Setup and Run

This document gives graders a deterministic setup path.

## 1) Prerequisites

- Node.js 20+
- npm 10+
- OpenAI API key
- macOS/Linux shell

Optional:

- Bun (if you prefer workspace scripts)

## 2) Clone and install

```bash
git clone <YOUR_PUBLIC_REPO_URL> airlock
cd airlock

# fallback install path (works without Bun)
npm --prefix core install
npm --prefix frontend install
```

## 3) Create a demo repository to watch

Use the included script:

```bash
chmod +x testbench/create_demo_repo.sh
testbench/create_demo_repo.sh
```

This creates `/tmp/airlock-demo-repo` with both staged and unstaged updates.

## 4) Configure environment

Create `.env` in project root:

```bash
cat > .env <<'ENV'
DIFF_REPO_PATH=/tmp/airlock-demo-repo
OPENAI_API_KEY=your_openai_api_key
PORT=3001
CORS_ORIGIN=http://localhost:5173
ENV
```

## 5) Start backend and frontend

### Preferred (Bun)

```bash
# terminal 1
bun run dev:core

# terminal 2
bun run dev:frontend
```

### Fallback (no Bun)

```bash
# terminal 1
npx tsx core/src/index.ts

# terminal 2
npm --prefix frontend run dev
```

## 6) Open the app

- URL: `http://localhost:5173`
- Confirm UI zones:
  - Command Deck
  - Repository Bay
  - Change Chamber
  - Control Room

## 7) Quick backend sanity checks

```bash
chmod +x testbench/api_smoke.sh
testbench/api_smoke.sh
```

You should see HTTP 200 for health and valid JSON for diff/quiz endpoints.
