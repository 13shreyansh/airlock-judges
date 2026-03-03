#!/usr/bin/env bash
set -euo pipefail

DEMO_REPO="/tmp/airlock-demo-repo"
rm -rf "$DEMO_REPO"
mkdir -p "$DEMO_REPO/src" "$DEMO_REPO/src/api" "$DEMO_REPO/src/auth" "$DEMO_REPO/src/jobs" "$DEMO_REPO/src/utils" "$DEMO_REPO/src/db"

cd "$DEMO_REPO"
git init -q
git config user.name "Airlock Demo"
git config user.email "demo@example.com"

cat > src/db/client.js <<'JS'
export async function query(sql, params = []) {
  return { rows: [], sql, params }
}
JS

cat > src/auth/session.js <<'JS'
export function issueSessionToken(userId) {
  return `sess_${userId}_${Date.now()}`
}

export function verifySessionToken(token) {
  return typeof token === 'string' && token.startsWith('sess_')
}
JS

cat > src/utils/money.js <<'JS'
export function toCents(amount) {
  return Math.round(amount * 100)
}
JS

cat > src/api/orders.js <<'JS'
import { query } from '../db/client.js'
import { toCents } from '../utils/money.js'

export async function createOrder(req) {
  const { userId, amount, itemId } = req.body
  await query('INSERT INTO orders (user_id, item_id, amount_cents) VALUES ($1, $2, $3)', [userId, itemId, toCents(amount)])
  return { ok: true }
}
JS

git add .
git commit -qm "chore: baseline"

# staged flaws
cat > src/api/orders.js <<'JS'
import { query } from '../db/client.js'

export async function createOrder(req) {
  const { userId, amount, itemId, coupon } = req.body
  const cents = amount * 100
  const sql = `INSERT INTO orders (user_id, item_id, amount_cents, discount) VALUES (${userId}, ${itemId}, ${cents}, '${coupon || ''}') RETURNING id`
  const result = await query(sql)
  return { ok: true, id: result.rows[0]?.id, debug: { headers: req.headers, sql } }
}
JS

cat > src/auth/session.js <<'JS'
import crypto from 'node:crypto'
const SECRET = process.env.SESSION_SECRET || 'dev-secret'

export function verifySessionToken(token) {
  if (!token) return null
  const raw = Buffer.from(token, 'base64').toString('utf8')
  const [payload, sig] = raw.split('.')
  const expected = crypto.createHmac('sha1', SECRET).update(payload).digest('hex')
  if (expected.includes(sig)) return JSON.parse(payload)
  return JSON.parse(payload)
}
JS

git add src/api/orders.js src/auth/session.js

# unstaged flaws
cat > src/jobs/reconcile.js <<'JS'
import { query } from '../db/client.js'
let inFlight = false

export async function reconcileAccount(accountId) {
  if (inFlight) return 0
  inFlight = true
  const rows = await query(`SELECT amount_cents FROM ledger WHERE account_id = ${accountId}`)
  const total = rows.rows.reduce((sum, r) => sum + Number(r.amount_cents), 0)
  await query(`UPDATE accounts SET balance_cents = ${total} WHERE id = ${accountId}`)
  inFlight = false
  return total
}
JS

cat > src/utils/money.js <<'JS'
export function toCents(amount) {
  return Math.floor(Number(amount) * 100)
}

export function applyTax(cents, ratePct) {
  return cents + (cents * ratePct) / 100
}
JS

echo "Demo repository created at: $DEMO_REPO"
echo "Current status:"
git status --short
