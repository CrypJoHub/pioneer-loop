const {cors}=require('./_cors');
module.exports=async(req,res)=>{
 if(cors(req,res))return;
 if(req.method!=='POST')return res.status(405).json({error:'POST only'});
 try{const r=await fetch('https://api.minepi.com/v2/me',{headers:{Authorization:'Bearer '+((req.body||{}).accessToken||'')}});
 return res.status(r.status).json(await r.json().catch(()=>({})));}
 catch(e){return res.status(500).json({error:e.message});}
};
