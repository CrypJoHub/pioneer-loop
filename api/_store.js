// Pioneer Loop data store.
// Production: set KV_REST_API_URL + KV_REST_API_TOKEN (Vercel KV / Upstash)
// or UPSTASH_REDIS_REST_URL + UPSTASH_REDIS_REST_TOKEN for durable storage.
// Without them: warm-instance memory (demo) — client localStorage stays durable.
const KV_URL = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL || '';
const KV_TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN || '';
const KEY = 'pioneer-loop:db:v1';

const seed = () => ({
  profiles: {
    devkola:      { user:'devkola',      rep:917, bal:42.5,  staked:100, done:31, tier:'Whitelist Elite', updatedAt:Date.now()-864e5 },
    ada_designs:  { user:'ada_designs',  rep:482, bal:18.25, staked:25,  done:24, tier:'Whitelist Elite', updatedAt:Date.now()-432e5 },
    tutor_musa:   { user:'tutor_musa',   rep:263, bal:9.8,   staked:10,  done:17, tier:'Trusted',         updatedAt:Date.now()-216e5 },
    lagos_runner: { user:'lagos_runner', rep:158, bal:5.4,   staked:5,   done:12, tier:'Trusted',         updatedAt:Date.now()-108e5 },
    zuri_labels:  { user:'zuri_labels',  rep:96,  bal:3.15,  staked:2,   done:9,  tier:'Verified',        updatedAt:Date.now()-54e5 },
  },
  tasks: [],        // community-created tasks
  notifications: {},// user -> [{id,title,body,icon,at,read}]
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
