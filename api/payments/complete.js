const { pi, handler } = require('../_pi');
const { verifyPiUser, unauthorized } = require('../_auth');
module.exports = handler(async (b, req, res) => {
  const me = await verifyPiUser(req);
  if (!me) return unauthorized(res);
  const id = encodeURIComponent(b.paymentId || '');
  const pay = await pi('/payments/' + id, 'GET');
  if (pay.status !== 200) return pay;
  if (pay.data.user_uid && me.uid && pay.data.user_uid !== me.uid)
    return { status: 403, data: { error: 'payment belongs to another Pioneer' } };
  return pi('/payments/' + id + '/complete', 'POST', { txid: b.txid });
});
