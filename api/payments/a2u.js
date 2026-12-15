const { pi, handler } = require('../_pi');
const { verifyPiUser, unauthorized } = require('../_auth');
const { load, save } = require('../_store');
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
  let payout=null;
  if(out.status>=200&&out.status<300){
    const db=await load();db.payouts=db.payouts||{};
    const user=String(me.username).slice(0,40);
    payout={id:String(out.data.identifier||b.metadata?.task||Date.now()),
      ref:String(b.metadata?.task||''),amount,state:'pending',
      paymentId:String(out.data.identifier||''),at:Date.now()};
    db.payouts[user]=[payout,...(db.payouts[user]||[])
      .filter(x=>x.id!==payout.id)].slice(0,100);
    await save(db);
  }
  return { status: out.status,
    data: { ...out.data, settled: false, payout,
      note: 'payment created; awaiting app-wallet settlement' } };
});
