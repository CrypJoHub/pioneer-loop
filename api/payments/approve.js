const {pi,handler}=require('../_pi');
module.exports=handler(b=>pi(`/payments/${encodeURIComponent(b.paymentId)}/approve`,'POST'));
