// Pioneer Loop server — zero-dependency Node. Pi Platform API stubs.
// Env: PI_API_KEY (from Pi Developer Portal), PORT. Never commit the key.
const http=require('http'),fs=require('fs'),path=require('path');
const KEY=process.env.PI_API_KEY||'';
async function pi(pathname,method='GET',body){
  const r=await fetch('https://api.minepi.com/v2'+pathname,{method,
    headers:{Authorization:'Key '+KEY,'Content-Type':'application/json'},
    body:body?JSON.stringify(body):undefined});
  return {status:r.status,data:await r.json().catch(()=>({}))};}
const send=(res,code,obj)=>{res.writeHead(code,{'Content-Type':'application/json'});res.end(JSON.stringify(obj))};
http.createServer(async(req,res)=>{
  const body=await new Promise(r=>{let d='';req.on('data',c=>d+=c);req.on('end',()=>r(d?JSON.parse(d):{}))});
  try{
    if(req.url==='/api/payments/approve')  // user-to-app: approve before user signs
      return send(res,200,await pi(`/payments/${body.paymentId}/approve`,'POST'));
    if(req.url==='/api/payments/complete') // confirm with txid after broadcast
      return send(res,200,await pi(`/payments/${body.paymentId}/complete`,'POST',{txid:body.txid}));
    if(req.url==='/api/payments/a2u')      // app-to-user micro-task payout (needs app wallet seed server-side)
      return send(res,200,await pi('/payments','POST',{payment:{amount:body.amount,memo:body.memo,
        metadata:body.metadata||{},uid:body.uid}}));
    if(req.url==='/api/me')                // verify Pi access token from Pi.authenticate
      {const r=await fetch('https://api.minepi.com/v2/me',{headers:{Authorization:'Bearer '+body.accessToken}});
       return send(res,r.status,await r.json().catch(()=>({})));}
    if(req.url.startsWith('/api/'))return send(res,404,{error:'not found'});
    const f=path.join(__dirname,'public',req.url==='/'?'index.html':req.url);
    if(fs.existsSync(f)&&fs.statSync(f).isFile()){const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.svg':'image/svg+xml'}[path.extname(f)]||'application/octet-stream';res.writeHead(200,{'Content-Type':mime});return res.end(fs.readFileSync(f));}
    res.writeHead(404);res.end('not found');
  }catch(e){send(res,500,{error:e.message})}
}).listen(process.env.PORT||3000,()=>console.log('Pioneer Loop on :'+(process.env.PORT||3000)));
