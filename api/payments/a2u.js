const { pi, handler } = require('../_pi');
const { verifyPiUser, unauthorized } = require('../_auth');
// App-to-user payout request. Creates the Pi payment for the signed-in
// Pioneer only. settled:false until the app-wallet signing step submits
// the testnet transaction and /complete confirms it — the client must
// not credit any balance before then.
module.exports = handler(async (b, req, res) => {
  const me = await verifyPiUser(req);
  if (!me) return unauthorized(res);
  const amount = Math.round(Math.max(0, Math.min(10, Number(b.amount) || 0)) * 100) / 100;
  if (!amount) return { status: 400, data: { error: 'amount required' } };
  const out = await pi('/payments', 'POST', { payment: {
    amount, memo: String(b.memo || 'Pioneer Loop payout').slice(0, 140),
    metadata: b.metadata || {}, uid: me.uid } });
  return { status: out.status,
    data: { ...out.data, settled: false,
      note: 'payment created; awaiting app-wallet settlement' } };
});
