const { pi, handler } = require('../_pi');
const { verifyPiUser, unauthorized } = require('../_auth');
const { load, save } = require('../_store');
module.exports = handler(async (b, req, res) => {
  const me = await verifyPiUser(req);
  if (!me) return unauthorized(res);
  const id = encodeURIComponent(b.paymentId || '');
  if (!b.paymentId || !b.txid) return {status:400,data:{error:'paymentId and txid required'}};
  const pay = await pi('/payments/' + id, 'GET');
  if (pay.status !== 200) return pay;
  if (pay.data.user_uid && me.uid && pay.data.user_uid !== me.uid)
    return { status: 403, data: { error: 'payment belongs to another Pioneer' } };
  const out = await pi('/payments/' + id + '/complete', 'POST', { txid: b.txid });
  if (out.status >= 200 && out.status < 300) {
    const db = await load(); db.payments = db.payments || {};
    const user = String(me.username).slice(0,40);
    const rec = { paymentId:String(b.paymentId), txid:String(b.txid),
      amount:Number(pay.data.amount)||0, memo:String(pay.data.memo||'').slice(0,140),
      metadata:pay.data.metadata||{}, state:'completed', at:Date.now() };
    db.payments[user] = [rec, ...(db.payments[user]||[])
      .filter(x=>x.paymentId!==rec.paymentId)].slice(0,100);
    await save(db);
    return {status:out.status,data:{...out.data,payment:rec}};
  }
  return out;
});
