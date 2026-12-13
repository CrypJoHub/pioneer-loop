const {pi,handler}=require('../_pi');
module.exports=handler(b=>pi('/payments','POST',{payment:{amount:b.amount,memo:b.memo,metadata:b.metadata||{},uid:b.uid}}));
