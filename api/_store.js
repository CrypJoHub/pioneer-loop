// Pioneer Loop data store.
// Production: set KV_REST_API_URL + KV_REST_API_TOKEN (Vercel KV / Upstash)
// or UPSTASH_REDIS_REST_URL + UPSTASH_REDIS_REST_TOKEN for durable storage.
// Without them: warm-instance memory — client localStorage stays durable.
const KV_URL = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL || '';
const KV_TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN || '';
const KEY = 'pioneer-loop:db:v2'; // v2: live only, demo-era profiles dropped

const seed = () => ({
  profiles: {}, // real signed-in Pioneers only — no seeded demo balances
  tasks: [],
  notifications: {},
  payments: {}, // completed Pi testnet payments by username
  payouts: {},  // app-to-user payout records by username
});

let mem = globalThis.__ploopDb || (globalThis.__ploopDb = seed());

async function kv(cmd) {
  const r = await fetch(KV_URL, {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + KV_TOKEN, 'Content-Type': 'application/json' },
    body: JSON.stringify(cmd),
  });
  if (!r.ok) throw new Error('kv ' + r.status);
  return (await r.json()).result;
}

async function load() {
  if (!KV_URL || !KV_TOKEN) return mem;
  try {
    const raw = await kv(['GET', KEY]);
    if (raw) { mem = JSON.parse(raw); return mem; }
    await kv(['SET', KEY, JSON.stringify(mem)]);
  } catch (e) { /* fall back to memory, never break the app */ }
  return mem;
}

async function save(db) {
  mem = db; globalThis.__ploopDb = db;
  if (!KV_URL || !KV_TOKEN) return 'memory';
  try { await kv(['SET', KEY, JSON.stringify(db)]); return 'kv'; }
  catch (e) { return 'memory'; }
}

const durable = () => Boolean(KV_URL && KV_TOKEN);
module.exports = { load, save, seed, durable };
