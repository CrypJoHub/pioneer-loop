// Pioneer Loop data API — profiles, community tasks, leaderboard, notifications.
// Pi sign-in required (Bearer access token, verified server-side).
// GET  /api/loop                 -> {tasks, leaderboard, durable}
// POST /api/loop {action:'sync', profile:{user,bal,rep,staked,done,tier}}
// POST /api/loop {action:'createTask', task:{...}}
// POST /api/loop {action:'notify', user, notification:{title,body,icon}}
// POST /api/loop {action:'readNotifications', user}
const { load, save, durable } = require('./_store');
const { verifyPiUser, unauthorized } = require('./_auth');

const clean = (s, n) => String(s == null ? '' : s).replace(/[<>"'`]/g, '').trim().slice(0, n);
const num = (v, max) => Math.max(0, Math.min(max, Number(v) || 0));

function leaderboard(db) {
  return Object.values(db.profiles)
    .sort((a, b) => (b.rep + b.staked * 50) - (a.rep + a.staked * 50))
    .slice(0, 10)
    .map((p, i) => ({ rank: i + 1, user: p.user, rep: p.rep, staked: p.staked,
      done: p.done, tier: p.tier, weight: p.rep + Math.round(p.staked * 50) }));
}

module.exports = async (req, res) => {
  try {
    const me = await verifyPiUser(req);
    if (!me) return unauthorized(res);
    const db = await load();
    if (req.method === 'GET') {
      const user = clean(me.username, 40);
      return res.status(200).json({
        ok: true, durable: durable(), tasks: db.tasks.slice(-50),
        leaderboard: leaderboard(db),
        notifications: user ? (db.notifications[user] || []).slice(0, 30) : [],
      });
    }
    if (req.method !== 'POST') return res.status(405).json({ error: 'GET or POST' });
    const b = req.body || {};

    if (b.action === 'sync' && b.profile && b.profile.user) {
      const p = b.profile, user = clean(me.username, 40);
      const prev = db.profiles[user] || {};
      db.profiles[user] = {
        user,
        bal: Math.max(num(p.bal, 1e6), prev.bal || 0),
        rep: Math.max(num(p.rep, 1e7), prev.rep || 0),
        staked: Math.max(num(p.staked, 1e6), prev.staked || 0),
        done: Math.max(num(p.done, 1e6), prev.done || 0),
        tier: clean(p.tier, 30) || prev.tier || 'Newcomer',
        updatedAt: Date.now(),
      };
      const mode = await save(db);
      return res.status(200).json({ ok: true, storage: mode, leaderboard: leaderboard(db) });
    }

    if (b.action === 'createTask' && b.task) {
      const t = b.task;
      const opts = (Array.isArray(t.opts) ? t.opts : []).map(o => clean(o, 160)).filter(Boolean).slice(0, 4);
      if (!clean(t.title, 90) || opts.length < 2)
        return res.status(400).json({ error: 'title and at least 2 options required' });
      const task = {
        id: 'c' + Date.now().toString(36),
        type: clean(t.type, 30) || 'Community task',
        title: clean(t.title, 90),
        lang: clean(t.lang, 30) || 'English',
        pay: Math.round(num(t.pay, 10) * 100) / 100 || 0.2,
        xp: Math.round(num(t.xp, 100)) || 20,
        body: clean(t.body, 400),
        opts, by: clean(me.username, 40), at: Date.now(),
      };
      db.tasks.push(task); db.tasks = db.tasks.slice(-100);
      const mode = await save(db);
      return res.status(200).json({ ok: true, storage: mode, task });
    }

    if (b.action === 'notify' && b.notification) {
      const user = clean(me.username, 40);
      const n = { id: 'n' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
        title: clean(b.notification.title, 90), body: clean(b.notification.body, 220),
        icon: clean(b.notification.icon, 4) || 'π', at: Date.now(), read: false };
      db.notifications[user] = [n, ...(db.notifications[user] || [])].slice(0, 50);
      await save(db);
      return res.status(200).json({ ok: true, notification: n });
    }

    if (b.action === 'readNotifications') {
      const user = clean(me.username, 40);
      (db.notifications[user] || []).forEach(n => { n.read = true; });
      await save(db);
      return res.status(200).json({ ok: true });
    }

    return res.status(400).json({ error: 'unknown action' });
  } catch (e) { return res.status(500).json({ error: e.message }); }
};
