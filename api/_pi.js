const {cors}=require('./_cors');
async function pi(pathname, method='GET', body){
  const key=process.env.PI_API_KEY||'';
  if(!key) return {status:503,data:{error:'PI_API_KEY not configured'}};
  const r=await fetch('https://api.minepi.com/v2'+pathname,{method,headers:{Authorization:'Key '+key,'Content-Type':'application/json'},body:body?JSON.stringify(body):undefined});
  return {status:r.status,data:await r.json().catch(()=>({}))};
}
function handler(fn){return async(req,res)=>{
  if(cors(req,res))return;
  if(req.method!=='POST') return res.status(405).json({error:'POST only'});
  try{const out=await fn(req.body||{},req,res); if(out) return res.status(out.status).json(out.data); return;}
  catch(e){return res.status(500).json({error:e.message});}
};}
module.exports={pi,handler};
