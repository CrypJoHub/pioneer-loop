const ORIGINS=new Set(['https://pioneer-loop.vercel.app','https://pioneer-loop-main.vercel.app','https://pioneer-loop-iconly-mock.vercel.app']);
function cors(req,res){
 const origin=(req.headers&&(req.headers.origin||req.headers.Origin))||'';
 if(ORIGINS.has(origin)||/^https:\/\/pioneer-loop[a-z0-9-]*\.vercel\.app$/.test(origin)||/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)){
  res.setHeader('Access-Control-Allow-Origin',origin);
  res.setHeader('Vary','Origin');
  res.setHeader('Access-Control-Allow-Methods','GET,POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers','Authorization,Content-Type');
 }
 if(req.method==='OPTIONS'){res.status(204).end();return true;}
 return false;
}
module.exports={cors};
