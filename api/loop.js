// Pioneer Loop data API — authoritative signed-in profile state.
// GET /api/loop -> {profile,tasks,leaderboard,notifications,durable}
// POST sync/event/createTask/notify/readNotifications. Pi token required.
const { load, save, durable } = require('./_store');
const { verifyPiUser, unauthorized } = require('./_auth');
const { cors } = require('./_cors');

const clean=(s,n)=>String(s==null?'':s).replace(/[<>"'`]/g,'').trim().slice(0,n);
const num=(v,max)=>Math.max(0,Math.min(max,Number(v)||0));
const idOf=v=>clean(v,80).replace(/[^a-zA-Z0-9:_-]/g,'');
const arr=(v,max)=>Array.isArray(v)?v.slice(0,max):[];
const TASK_XP={t1:20,t2:15,t3:30,t4:20,t5:35,t6:25,t7:15};
const QUEST_XP={q1:30,q2:40,q3:50,q4:60};
const tierFor=rep=>rep>=300?'Whitelist Elite':rep>=150?'Trusted':rep>=50?'Verified':'Newcomer';
const dayKey=at=>new Date(at||Date.now()).toISOString().slice(0,10);

function ensure(db,user){
 db.profiles=db.profiles||{};db.tasks=db.tasks||[];db.notifications=db.notifications||{};
 db.payments=db.payments||{};db.payouts=db.payouts||{};
 const p=db.profiles[user]||(db.profiles[user]={user});
 p.done=arr(p.done,200).map(idOf).filter(Boolean);
 p.doneAt=p.doneAt&&typeof p.doneAt==='object'?p.doneAt:{};
 p.escrow=arr(p.escrow,100);p.quests=arr(p.quests,50).map(idOf).filter(Boolean);
 p.claims=arr(p.claims,50).map(idOf).filter(Boolean);
 p.activity=arr(p.activity,120);p.activeDays=arr(p.activeDays,400);
 p.payouts=arr(p.payouts,100);
 if(!p._v3){p._v3=1;p.legacyRep=num(p.rep,1e7);p.legacyStaked=num(p.staked,1e6);p.legacyBal=num(p.bal,1e6);}
 return p;
}
function mergeIds(a,b,max){return [...new Set([...(a||[]),...(b||[])].map(idOf).filter(Boolean))].slice(0,max);}
function mergeActivity(a,b){
 const map=new Map();
 [...(a||[]),...(b||[])].forEach(x=>{
  if(!x||typeof x!=='object')return;
  const id=idOf(x.id)||('a'+num(x.at,9e15)+clean(x.message,40));
  if(!id)return;
  map.set(id,{id,at:Math.min(Date.now()+6e4,num(x.at,9e15)||Date.now()),
   type:clean(x.type,40)||'activity',message:clean(x.message,300),
   amount:x.amount==null?null:num(x.amount,1e6),xp:x.xp==null?null:num(x.xp,1e5),
   ref:idOf(x.ref),txid:clean(x.txid,120),paymentId:clean(x.paymentId,120)});
 });
 return [...map.values()].filter(x=>x.message).sort((x,y)=>y.at-x.at).slice(0,120);
}
const stateRank=s=>s==='released'?3:String(s).startsWith('disputed')?2:1;
function mergeEscrow(a,b){
 const map=new Map();
 [...(a||[]),...(b||[])].forEach(e=>{
  if(!e||typeof e!=='object')return;
  const id=idOf(e.id)||idOf(e.paymentId)||idOf(e.gigId);
  if(!id)return;const old=map.get(id);
  const item={id,gigId:idOf(e.gigId||e.id),title:clean(e.title,120),
   who:clean(e.who,60),price:num(e.price,1e6),state:clean(e.state,60)||'locked',
   paymentId:clean(e.paymentId,120),txid:clean(e.txid,120),
   at:num(e.at,9e15)||Date.now(),updatedAt:num(e.updatedAt,9e15)||num(e.at,9e15)||Date.now()};
  if(!old||stateRank(item.state)>stateRank(old.state)||
     (stateRank(item.state)===stateRank(old.state)&&item.updatedAt>=old.updatedAt))map.set(id,item);
 });
 return [...map.values()].sort((x,y)=>y.at-x.at).slice(0,100);
}
function mergePayouts(a,b){
 const map=new Map();
 [...(a||[]),...(b||[])].forEach(x=>{
  if(!x||typeof x!=='object')return;
  const id=idOf(x.id)||clean(x.paymentId,120)||idOf(x.ref);
  if(!id)return;const old=map.get(id);
  const item={id,ref:idOf(x.ref),amount:num(x.amount,10),
   state:x.state==='settled'?'settled':'pending',paymentId:clean(x.paymentId,120),
   at:num(x.at,9e15)||Date.now()};
  if(!old||item.state==='settled')map.set(id,item);
 });
 return [...map.values()].sort((x,y)=>y.at-x.at).slice(0,100);
}
function streak(days){
 const set=new Set(days||[]);let d=new Date();let n=0;
 if(!set.has(dayKey(d)))d=new Date(d-864e5);
 while(set.has(dayKey(d))){n++;d=new Date(d-864e5);}
 return n;
}
function derive(db,user,p){
 const customXp={};(db.tasks||[]).forEach(t=>customXp[t.id]=num(t.xp,100));
 let rep=0;p.done.forEach(id=>rep+=TASK_XP[id]||customXp[id]||0);
 p.quests.forEach(id=>rep+=QUEST_XP[id]||0);
 rep+=p.escrow.filter(e=>e.state==='released').length*25;
 const pays=(db.payments[user]||[]).filter(x=>x.state==='completed');
 const staked=Math.max(num(p.legacyStaked,1e6),Math.round(pays.filter(x=>x.metadata&&x.metadata.type==='stake')
  .reduce((s,x)=>s+num(x.amount,1e6),0)*100)/100);
 // Escrow entries backed by a completed Pi payment are authoritative.
 pays.filter(x=>x.metadata&&x.metadata.gig).forEach(x=>{
  if(!p.escrow.some(e=>e.paymentId===x.paymentId))
   p.escrow.unshift({id:x.paymentId,gigId:idOf(x.metadata.gig),
    title:clean(x.memo,120).replace(/^Escrow:\s*/,''),who:'',price:num(x.amount,1e6),
    state:'locked',paymentId:x.paymentId,txid:x.txid||'',at:x.at||Date.now(),
    updatedAt:x.at||Date.now()});
 });
 const payouts=mergePayouts(p.payouts,db.payouts[user]||[]);
 p.payouts=payouts;
 const bal=Math.max(num(p.legacyBal,1e6),Math.round(payouts.filter(x=>x.state==='settled')
  .reduce((s,x)=>s+x.amount,0)*100)/100);
 const pending=Math.round(payouts.filter(x=>x.state!=='settled')
  .reduce((s,x)=>s+x.amount,0)*100)/100;
 rep=Math.max(rep,num(p.legacyRep,1e7));p.rep=rep;p.bal=bal;p.pending=pending;p.staked=staked;p.tier=tierFor(rep);
 p.streakN=streak(p.activeDays);p.weight=rep+Math.round(staked*50);
 p.doneCount=p.done.length;p.updatedAt=Date.now();
 return p;
}
function publicProfile(db,user){
 const p=derive(db,user,ensure(db,user));
 return {user:p.user,bal:p.bal,pending:p.pending,rep:p.rep,staked:p.staked,
  tier:p.tier,streakN:p.streakN,weight:p.weight,done:p.done,doneAt:p.doneAt,
  doneCount:p.doneCount,escrow:p.escrow,quests:p.quests,claims:p.claims,
  activity:p.activity,activeDays:p.activeDays,payouts:p.payouts,updatedAt:p.updatedAt};
}
function leaderboard(db){
 return Object.keys(db.profiles||{}).map(user=>{
  const p=publicProfile(db,user);
  return {user,rep:p.rep,staked:p.staked,done:p.doneCount,tier:p.tier,weight:p.weight};
 }).sort((a,b)=>b.weight-a.weight).slice(0,10)
  .map((p,i)=>({rank:i+1,...p}));
}
function applySync(db,user,s){
 const p=ensure(db,user);s=s&&typeof s==='object'?s:{};
 p.done=mergeIds(p.done,s.done,200);
 const doneAt=s.doneAt&&typeof s.doneAt==='object'?s.doneAt:{};
 p.done.forEach(id=>{const at=num(doneAt[id],9e15)||num(p.doneAt[id],9e15);
  if(at)p.doneAt[id]=Math.min(at,Date.now()+6e4);});
 p.quests=mergeIds(p.quests,s.quests,50);
 p.claims=mergeIds(p.claims,s.claims,50);
 p.escrow=mergeEscrow(p.escrow,s.escrow);
 p.activity=mergeActivity(p.activity,s.activity);
 p.payouts=mergePayouts(p.payouts,s.payouts);
 p.activeDays=mergeIds(p.activeDays,[...(s.activeDays||[]),dayKey()],400);
 return derive(db,user,p);
}

module.exports=async(req,res)=>{
 try{
  if(cors(req,res))return;
  /* Public read-only catalogue for signed-out browsing: community tasks
     and leaderboard only — no profile, notifications or activity. */
  const isPublic=req.method==='GET'&&
   ((req.query&&String(req.query.public)==='1')||
    /[?&]public=1(?:&|$)/.test(String(req.url||'')));
  if(isPublic){
   const db=await load();db.tasks=db.tasks||[];db.profiles=db.profiles||{};
   return res.status(200).json({ok:true,public:true,durable:durable(),
    tasks:db.tasks.slice(-50),leaderboard:leaderboard(db)});
  }
  const me=await verifyPiUser(req);
  if(!me)return unauthorized(res);
  const db=await load();const user=clean(me.username,40);
  ensure(db,user);
  if(req.method==='GET'){
   const profile=publicProfile(db,user);await save(db);
   return res.status(200).json({ok:true,durable:durable(),profile,
    tasks:db.tasks.slice(-50),leaderboard:leaderboard(db),
    notifications:(db.notifications[user]||[]).slice(0,30)});
  }
  if(req.method!=='POST')return res.status(405).json({error:'GET or POST'});
  const b=req.body||{};
  if(b.action==='sync'){
   applySync(db,user,b.state||b.profile||{});
   const mode=await save(db);
   return res.status(200).json({ok:true,storage:mode,durable:durable(),
    profile:publicProfile(db,user),leaderboard:leaderboard(db),
    tasks:db.tasks.slice(-50),notifications:(db.notifications[user]||[]).slice(0,30)});
  }
  if(b.action==='event'&&b.event){
   const p=ensure(db,user);
   p.activity=mergeActivity(p.activity,[b.event]);
   p.activeDays=mergeIds(p.activeDays,[dayKey(b.event.at)],400);
   derive(db,user,p);await save(db);
   return res.status(200).json({ok:true,profile:publicProfile(db,user)});
  }
  if(b.action==='createTask'&&b.task){
   const t=b.task;
   const opts=arr(t.opts,4).map(o=>clean(o,160)).filter(Boolean);
   if(!clean(t.title,90)||opts.length<2)
    return res.status(400).json({error:'title and at least 2 options required'});
   const task={id:'c'+Date.now().toString(36),type:clean(t.type,30)||'Community task',
    title:clean(t.title,90),lang:clean(t.lang,30)||'English',
    pay:Math.round(num(t.pay,10)*100)/100||0.2,xp:Math.round(num(t.xp,100))||20,
    body:clean(t.body,400),opts,by:user,at:Date.now()};
   db.tasks.push(task);db.tasks=db.tasks.slice(-100);
   const mode=await save(db);
   return res.status(200).json({ok:true,storage:mode,task});
  }
  if(b.action==='notify'&&b.notification){
   const n={id:idOf(b.notification.id)||('n'+Date.now().toString(36)),
    title:clean(b.notification.title,90),body:clean(b.notification.body,220),
    icon:clean(b.notification.icon,4)||'π',at:num(b.notification.at,9e15)||Date.now(),
    read:Boolean(b.notification.read)};
   const old=db.notifications[user]||[];
   db.notifications[user]=[n,...old.filter(x=>x.id!==n.id)].slice(0,50);
   await save(db);
   return res.status(200).json({ok:true,notification:n});
  }
  if(b.action==='readNotifications'){
   (db.notifications[user]||[]).forEach(n=>{n.read=true;});
   await save(db);return res.status(200).json({ok:true});
  }
  return res.status(400).json({error:'unknown action'});
 }catch(e){return res.status(500).json({error:e.message});}
};
module.exports._test={applySync,publicProfile,leaderboard,mergeActivity,mergeEscrow,streak};
