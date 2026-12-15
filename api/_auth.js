// Server-side Pi sign-in verification. Every feature endpoint requires a
// Pi access token (Authorization: Bearer <token> or body.accessToken),
// verified against Pi Platform API /v2/me. No demo/anonymous access.
async function verifyPiUser(req) {
  const header = (req.headers && (req.headers.authorization || req.headers.Authorization)) || '';
  const token = header.startsWith('Bearer ') ? header.slice(7)
    : ((req.body || {}).accessToken || '');
  if (!token) return null;
  try {
    const r = await fetch('https://api.minepi.com/v2/me',
      { headers: { Authorization: 'Bearer ' + token } });
    if (!r.ok) return null;
    const d = await r.json().catch(() => null);
    const me = d && (d.user || d);
    return me && me.username ? me : null;
  } catch (e) { return null; }
}
const unauthorized = res =>
  res.status(401).json({ error: 'Pi sign-in required' });
module.exports = { verifyPiUser, unauthorized };
