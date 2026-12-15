const {cors}=require('./_cors');
module.exports=async(req,res)=>{
 if(cors(req,res))return;
 if(req.method!=='POST')return res.status(405).json({error:'POST only'});
 try{const r=await fetch('https://api.minepi.com/v2/me',{headers:{Authorization:'Bearer '+((req.body||{}).accessToken||'')}});
 const d=await r.json().catch(()=>({}));const u=d.user||d;return res.status(r.status).json(r.ok?{uid:u.uid,username:u.username,credentials:u.credentials,wallet_address:u.wallet_address||null}:d);}
 catch(e){return res.status(500).json({error:e.message});}
};
