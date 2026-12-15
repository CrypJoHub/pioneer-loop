// Pioneer Loop server — zero-dependency Node. Live Pi testnet only:
// feature APIs require a Pi sign-in verified server-side (api/_auth.js).
// Env: PI_API_KEY (from Pi Developer Portal), PORT. Never commit the key.
const http=require('http'),fs=require('fs'),path=require('path');
const KEY=process.env.PI_API_KEY||'';
const send=(res,code,obj)=>{res.writeHead(code,{'Content-Type':'application/json'});res.end(JSON.stringify(obj))};
// Same handlers as Vercel api/, persisted locally to data/loop-db.json
const loopHandler=require('./api/loop');
const approveHandler=require('./api/payments/approve');
const completeHandler=require('./api/payments/complete');
const a2uHandler=require('./api/payments/a2u');
const healthHandler=require('./api/health');
const meHandler=require('./api/me');
const DB_FILE=path.join(__dirname,'data','loop-db-v2.json'); // v2: demo-era data dropped
try{ if(fs.existsSync(DB_FILE)) globalThis.__ploopDb=JSON.parse(fs.readFileSync(DB_FILE,'utf8')); }catch(e){}
function persistDb(){ try{ fs.mkdirSync(path.dirname(DB_FILE),{recursive:true});
  fs.writeFileSync(DB_FILE,JSON.stringify(globalThis.__ploopDb||{})); }catch(e){} }
const shimFor=res=>({status(c){this._c=c;return this},
  setHeader(k,v){res.setHeader(k,v);return this},
  end(){persistDb();res.writeHead(this._c||204);return res.end()},
  json(o){persistDb();res.writeHead(this._c||200,{'Content-Type':'application/json'});return res.end(JSON.stringify(o))}});
http.createServer(async(req,res)=>{
  const body=await new Promise(r=>{let d='';req.on('data',c=>d+=c);req.on('end',()=>r(d?(()=>{try{return JSON.parse(d)}catch(e){return{}}})():{}))});
  try{
    const apiReq={method:req.method,body,headers:req.headers,
      query:Object.fromEntries(new URL(req.url,'http://x').searchParams)};
    if(req.url==='/api/payments/approve')  return approveHandler(apiReq,shimFor(res));
    if(req.url==='/api/payments/complete') return completeHandler(apiReq,shimFor(res));
    if(req.url==='/api/payments/a2u')      return a2uHandler(apiReq,shimFor(res));
    if(req.url==='/api/me')return meHandler(apiReq,shimFor(res));
    if(req.url.startsWith('/api/loop'))    return loopHandler(apiReq,shimFor(res));
    if(req.url==='/api/health')return healthHandler(apiReq,shimFor(res));
    if(req.url.startsWith('/api/'))return send(res,404,{error:'not found'});
    let rel=req.url==='/'?'index.html':decodeURIComponent(req.url.split('?')[0]).replace(/^\//,'');
    if(rel&&!path.extname(rel))rel+='.html'; // cleanUrls parity with Vercel
    const f=path.join(__dirname,'public',rel);
    if(!f.startsWith(path.join(__dirname,'public')))return send(res,403,{error:'forbidden'});
    if(fs.existsSync(f)&&fs.statSync(f).isFile()){const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.svg':'image/svg+xml'}[path.extname(f)]||'application/octet-stream';res.writeHead(200,{'Content-Type':mime});return res.end(fs.readFileSync(f));}
    res.writeHead(404);res.end('not found');
  }catch(e){send(res,500,{error:e.message})}
}).listen(process.env.PORT||3000,()=>console.log('Pioneer Loop on :'+(process.env.PORT||3000)));
