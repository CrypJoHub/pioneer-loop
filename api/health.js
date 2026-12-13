module.exports=(req,res)=>res.status(200).json({ok:true,app:'pioneer-loop',piKeyConfigured:Boolean(process.env.PI_API_KEY)});
