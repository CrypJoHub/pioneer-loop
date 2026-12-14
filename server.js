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
// Local data API: same handler as Vercel api/loop.js, persisted to data/loop-db.json
const loopHandler=require('./api/loop');
const DB_FILE=path.join(__dirname,'data','loop-db.json');
try{ if(fs.existsSync(DB_FILE)) globalThis.__ploopDb=JSON.parse(fs.readFileSync(DB_FILE,'utf8')); }catch(e){}
function persistDb(){ try{ fs.mkdirSync(path.dirname(DB_FILE),{recursive:true});
  fs.writeFileSync(DB_FILE,JSON.stringify(globalThis.__ploopDb||{})); }catch(e){} }
http.createServer(async(req,res)=>{
  const body=await new Promise(r=>{let d='';req.on('data',c=>d+=c);req.on('end',()=>r(d?(()=>{try{return JSON.parse(d)}catch(e){return{}}})():{}))});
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
    if(req.url.startsWith('/api/loop')){
      const u=new URL(req.url,'http://x');
      const shim={status(c){this._c=c;return this},json(o){persistDb();return send(res,this._c||200,o)}};
      return loopHandler({method:req.method,body,query:Object.fromEntries(u.searchParams)},shim);}
    if(req.url==='/api/health')return send(res,200,{ok:true,app:'pioneer-loop',piKeyConfigured:Boolean(KEY)});
    if(req.url.startsWith('/api/'))return send(res,404,{error:'not found'});
    const f=path.join(__dirname,'public',req.url==='/'?'index.html':decodeURIComponent(req.url.split('?')[0]));
    if(!f.startsWith(path.join(__dirname,'public')))return send(res,403,{error:'forbidden'});
    if(fs.existsSync(f)&&fs.statSync(f).isFile()){const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.svg':'image/svg+xml'}[path.extname(f)]||'application/octet-stream';res.writeHead(200,{'Content-Type':mime});return res.end(fs.readFileSync(f));}
    res.writeHead(404);res.end('not found');
  }catch(e){send(res,500,{error:e.message})}
}).listen(process.env.PORT||3000,()=>console.log('Pioneer Loop on :'+(process.env.PORT||3000)));
