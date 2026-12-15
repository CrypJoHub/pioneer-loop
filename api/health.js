const {cors}=require('./_cors');const {durable}=require('./_store');
module.exports=(req,res)=>{if(cors(req,res))return;return res.status(200).json({ok:true,app:'pioneer-loop',piKeyConfigured:Boolean(process.env.PI_API_KEY),durable:durable(),network:'pi-testnet'});};
