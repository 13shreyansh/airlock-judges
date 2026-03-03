# Airlock Testbench: Testing and Inference Guide

This guide is for graders to evaluate real behavior quickly.

## A) Functional checks

### 1. Repository interaction

- In Repository Bay, verify staged and unstaged updates are listed.
- Click files in both sections and confirm Change Chamber updates.
- Use `+`/`-` actions to stage/unstage and confirm list movement.

### 2. Viewer controls

- Toggle Stacked/Split in Change Chamber toolbar.
- Confirm selected patch renders correctly in both modes.

### 3. AI Control Room

- Explain tab: ask a question about current changes.
- Review tab: run Generate Review and inspect findings.
- Quiz tab: generate quiz, answer questions, submit, and view results.

## B) Governance checks (Launch Control)

### 1. Block path

- Enable Launch Control.
- Attempt commit/push before quiz completion.
- Expected: blocked by strict gating.

### 2. Pass path

- Complete and submit quiz for current change set.
- Click Clear for Launch.
- Confirm Flight Check updates to ready state.
- Attempt commit/push again.

## C) Backend endpoint checks

Run from project root:

```bash
curl -s http://localhost:3001/health
curl -s http://localhost:3001/repo
curl -s http://localhost:3001/diffs/latest
curl -s http://localhost:3001/quiz/results
```

Expected:

- Health returns `{"ok":true}`
- Repo returns configured repo path
- Diffs latest returns staged/unstaged payload + `diffHash`
- Quiz results returns `{"results":[...]}` structure

## D) Build/lint checks

```bash
npm --prefix frontend run build
npm --prefix frontend run lint
```

Expected:

- Build succeeds
- Lint succeeds (the known react-hooks warning may appear if unchanged)

## E) Inference quality checks

Use these prompt examples in Explain tab:

1. `What are the highest-risk changes in this update?`
2. `List security flaws with impacted files and why they matter.`
3. `Give me a safe remediation order for these findings.`

What to verify:

- Responses reference real changed files
- Recommendations are actionable and scoped to shown changes
- No fabricated files/functions are introduced
