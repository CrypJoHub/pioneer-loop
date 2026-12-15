(function(){const st=document.createElement('style');st.textContent='#work{margin-top:18px}#work .opt{display:block;width:100%;text-align:left;background:#fff;border:2px solid #e7e2da;border-radius:18px;padding:16px 18px;margin:10px 0;font:inherit;font-weight:600;color:#17130e;cursor:pointer;box-shadow:0 8px 20px rgba(0,0,0,.05)}#work .opt.sel{border-color:#fa541a;background:#fff4ee;box-shadow:0 10px 24px rgba(250,84,26,.16)}#work .stakerow{margin-top:16px;display:flex;gap:12px;align-items:center;flex-wrap:wrap}';document.head.appendChild(st);})();
/* Pioneer Loop main app — Iconly UI, real Pi testnet flows.
   Browse freely signed-out; main features prompt Pi sign-in. No demo. */
(function(){
'use strict';
const $=id=>document.getElementById(id);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const API_BASE=location.hostname==='pioneer-loop.vercel.app'
 ?'https://pioneer-loop-main.vercel.app':'';
const apiUrl=path=>API_BASE+path;
const blankState=()=>({v:3,bal:0,pending:0,rep:0,done:[],doneAt:{},escrow:[],
 quests:[],claims:[],staked:0,user:null,uid:null,customTasks:[],notifications:[],
 activity:[],activeDays:[],payouts:[],streakN:0,lastDay:null,syncState:'signed-out'});
let S=blankState();
const stateKey=()=>S.uid||S.user?'ploop:v3:'+(S.uid||S.user):null;
function normalizeState(x){
 const b=blankState();if(!x||typeof x!=='object')return b;
 Object.assign(b,x);b.v=3;
 ['done','escrow','quests','claims','customTasks','notifications','activity','activeDays','payouts']
  .forEach(k=>b[k]=Array.isArray(b[k])?b[k]:[]);
 b.doneAt=b.doneAt&&typeof b.doneAt==='object'?b.doneAt:{};
 b.bal=Number(b.bal)||0;b.pending=Number(b.pending)||0;b.rep=Number(b.rep)||0;
 b.staked=Number(b.staked)||0;
 b.activity=b.activity.map(a=>typeof a==='string'
  ?{id:'legacy'+Math.abs([...a].reduce((n,c)=>n*31+c.charCodeAt(0)|0,7)),at:Date.now(),type:'legacy',message:a.replace(/^\[[^\]]+\]\s*/,'')}
  :a).filter(a=>a&&a.message);
 return b;}
function loadUserState(user,uid){
 let raw=null;
 try{raw=JSON.parse(localStorage.getItem('ploop:v3:'+(uid||user))||'null');
  if(!raw&&uid)raw=JSON.parse(localStorage.getItem('ploop:v3:'+user)||'null');
  if(!raw){const legacy=JSON.parse(localStorage.getItem('ploop')||'null');
   if(legacy&&legacy.user===user)raw=legacy;}
 }catch(e){}
 S=normalizeState(raw);S.user=user;S.uid=uid||S.uid||null;
 touchActiveDay(false);save();}
const save=()=>{const k=stateKey();if(!k)return;
 try{localStorage.setItem(k,JSON.stringify(S))}catch(e){}};
const tier=()=>S.rep>=300?'Whitelist Elite':S.rep>=150?'Trusted':S.rep>=50?'Verified':'Newcomer';
const dayKey=(at)=>{const d=new Date(at||Date.now());
 return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');};
function computeStreak(){
 const set=new Set(S.activeDays);let d=new Date();let n=0;
 if(!set.has(dayKey(d)))d=new Date(d-864e5);
 while(set.has(dayKey(d))){n++;d=new Date(d-864e5);}
 S.streakN=n;return n;}
function touchActiveDay(persist=true){
 const today=dayKey();
 if(!S.activeDays.includes(today))S.activeDays.push(today);
 S.activeDays=[...new Set(S.activeDays)].slice(-400);
 S.lastDay=today;computeStreak();if(persist)save();}
function toast(msg){const t=$('toast');if(t){t.textContent=msg;t.classList.add('show');
 clearTimeout(t._h);t._h=setTimeout(()=>t.classList.remove('show'),3200);}}
function log(m,type,meta){
 const event={id:'a'+Date.now().toString(36)+Math.random().toString(36).slice(2,7),
  at:Date.now(),type:type||'activity',message:String(m),...(meta||{})};
 if(isSignedIn()){
  S.activity=[event,...S.activity].slice(0,120);touchActiveDay(false);save();
  renderActivity();syncSoon();
 }
 if(/→|claimed|staked|released|locked:|auth OK|published/.test(m))toast(m);
 notifyFromLog(m);
 return event;}
function renderActivity(){const el=$('activityLog')||document.querySelector('#activity .activity');if(!el)return;
 if(!isSignedIn()){el.innerHTML='<span class="when">[signed out]</span> Sign in with Pi to see your tracked activity.';return;}
 const acts=S.activity.filter(a=>['task','stake','escrow-locked','escrow-released','escrow-disputed','whitelist','quest','payout','payout-pending','task-published','claim'].includes(a.type));
 el.innerHTML=acts.length?acts.map(a=>{
  const when=new Date(a.at||Date.now()).toLocaleString([],{month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'});
  return `<div><span class="when">[${esc(when)}]</span> ${esc(a.message)}</div>`;}).join('')
 :'<span class="when">[ready]</span> No activity yet. Complete a task to start your loop.';}
/* notifications */
function notify(title,body,icon,quiet){
 const n={id:'n'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),
  title,body,icon:icon||'π',at:Date.now(),read:false};
 S.notifications=[n,...S.notifications].slice(0,50);save();renderBell();
 if(!quiet&&isSignedIn())fetch(apiUrl('/api/loop'),{method:'POST',headers:authHeaders(),
  body:JSON.stringify({action:'notify',notification:n})}).catch(()=>{});}
let lastLog='';
function notifyFromLog(first){if(!first||first===lastLog)return;lastLog=first;
 if(/consensus reached/.test(first))notify('Task payout requested',first,'π');
 else if(/escrow locked/.test(first))notify('Escrow locked',first,'⬢');
 else if(/escrow released/.test(first))notify('Escrow released',first,'✓');
 else if(/quest claimed/.test(first))notify('Quest claimed',first,'★');
 else if(/whitelist claimed/.test(first))notify('Whitelist spot claimed',first,'★');
 else if(/^staked/.test(first))notify('Stake updated',first,'π');
 else if(/auth OK/.test(first))notify('Signed in with Pi',first,'π');
 else if(/task published/.test(first))notify('Task published',first,'✦');}
function renderBell(){const b=$('bellBadge');if(!b)return;
 const u=S.notifications.filter(n=>!n.read).length;
 b.textContent=u>9?'9+':u;b.style.display=u?'grid':'none';}
function toggleNotifs(){let p=$('notifPanel');
 if(!p){p=document.createElement('div');p.id='notifPanel';document.body.appendChild(p);}
 const open=p.classList.toggle('open');if(!open)return;
 p.innerHTML='<h3>Notifications</h3>'+(S.notifications.length?
  S.notifications.slice(0,30).map(n=>`<div class="notif${n.read?'':' unread'}"><span>${esc(n.icon)}</span><div><b>${esc(n.title)}</b><p>${esc(n.body)}</p></div></div>`).join('')
  :'<p>Nothing yet. Complete a task and payouts, escrow and whitelist alerts land here.</p>');
 if(S.notifications.some(n=>!n.read))setTimeout(()=>{S.notifications.forEach(n=>n.read=true);
  save();renderBell();
  if(isSignedIn())fetch(apiUrl('/api/loop'),{method:'POST',headers:authHeaders(),
   body:JSON.stringify({action:'readNotifications'})}).catch(()=>{});},900);}
/* ---------- Pi auth (real, server-verified) ---------- */
let piBrowser=/pibrowser|pi-browser/i.test(navigator.userAgent||'');
let authUser=null,authUid=null,accessToken=null,walletAddress=null,walletBal=null;
async function fetchWalletBal(){if(!walletAddress)return;try{const r=await fetch('https://api.testnet.minepi.com/accounts/'+walletAddress);const d=await r.json();const b=(d.balances||[]).find(x=>x.asset_type==='native');if(b){walletBal=parseFloat(b.balance);renderProfile();}}catch(e){}}
const isSignedIn=()=>Boolean(authUser&&accessToken);
const authHeaders=()=>({'Content-Type':'application/json',
 ...(accessToken?{Authorization:'Bearer '+accessToken}:{})});
function requireAuth(action){
 if(isSignedIn())return true;
 toast('Sign in with Pi to use '+action);
 log('sign in with Pi first — '+action+' needs your Pi account (live testnet, no demo mode)');
 const b=$('authBtn');if(b){b.scrollIntoView({behavior:reduced?'auto':'smooth',block:'center'});
  b.focus({preventScroll:true});}
 if(piBrowser)piAuth();
 return false;}
let piInitPromise=null;
function initPi(){
 if(!window.Pi)return Promise.reject(new Error('Pi SDK did not load'));
 if(!piInitPromise){
  const sandbox=/^(localhost|127\.0\.0\.1|sandbox\.minepi\.com)$/.test(location.hostname);
  piInitPromise=Promise.resolve(Pi.init({version:'2.0',sandbox}));
 }
 return piInitPromise;}
async function detectPiBrowser(){
 if(piBrowser)return true;
 try{await initPi();
  if(window.Pi&&Pi.getPiHostAppInfo){
  const info=await Promise.race([Pi.getPiHostAppInfo(),
   new Promise(r=>setTimeout(()=>r(null),2500))]);
  if(info&&info.hostApp==='pi-browser')piBrowser=true;}}catch(e){}
 return piBrowser;}
let piAuthBusy=false;
async function piAuth(){
 if(isSignedIn())return true;
 if(piAuthBusy)return false; piAuthBusy=true;
 try{return await piAuthInner();}finally{piAuthBusy=false;}}
async function piAuthInner(){
 if(!await detectPiBrowser()||!window.Pi){
  toast('Open in Pi Browser to sign in');
  log('Pi Browser not detected — open Pioneer Loop in Pi Browser to sign in. Demo mode is disabled.');
  return false;}
 try{toast('Waiting for Pi sign-in…');
  await initPi();
  const a=await Promise.race([Pi.authenticate(['username','payments','wallet_address'],p=>{window.__ploopIncomplete=p;}),new Promise((_,rej)=>setTimeout(()=>rej(new Error('Pi did not respond — check the app URL in Pi Developer Portal matches this domain, then retry')),45000))]);
  const vr=await fetch(apiUrl('/api/me'),{method:'POST',
   headers:{'Content-Type':'application/json'},
   body:JSON.stringify({accessToken:a.accessToken})});
  const rawMe=await vr.json().catch(()=>({}));const me=rawMe.user||rawMe;
  if(!vr.ok||!me.username||me.username!==a.user.username)
   throw new Error('server verification failed ('+vr.status+'): '+((rawMe&&rawMe.error)||'username mismatch'));
  authUser=me.username;authUid=me.uid||a.user.uid;accessToken=a.accessToken;walletAddress=(a.user&&a.user.wallet_address)||me.wallet_address||null;fetchWalletBal();try{localStorage.setItem('ploopAuth',JSON.stringify({u:authUser,uid:authUid,t:accessToken,w:walletAddress}))}catch(e){}
  loadUserState(authUser,authUid);S.syncState='syncing';save();
  const inc=window.__ploopIncomplete;
  if(inc&&inc.identifier&&inc.transaction&&inc.transaction.txid){
   try{await fetch(apiUrl('/api/payments/complete'),{method:'POST',headers:authHeaders(),
    body:JSON.stringify({paymentId:inc.identifier,txid:inc.transaction.txid})});}catch(e){}
   window.__ploopIncomplete=null;}
  log('Pi auth OK: @'+authUser+' (Pi testnet)','signin');
  if(!S.notifications.length)notify('Welcome to Pioneer Loop',
   'Layer 1 tasks are live on Pi testnet. Earn XP today, then trade and rise.','π',true);
  renderAll();await pull();await syncNow();
  dispatchEvent(new CustomEvent('ploop-auth',{detail:{user:authUser}}));
  return true;
 }catch(e){authUser=null;authUid=null;accessToken=null;try{localStorage.removeItem('ploopAuth')}catch(_){}S=blankState();
  sessionStorage.setItem('ploopAutoAuthFailed','1');toast('Sign-in failed: '+((e&&e.message)||e||'unknown Pi error'));log('Pi sign-in error: '+((e&&e.message)||e));
  renderAll();return false;}}
function piPay(amount,memo,meta){return new Promise((res,rej)=>{
 if(!isSignedIn()||!piBrowser)
  return rej(new Error('sign in with Pi in Pi Browser first — no demo payments'));
 if(!(amount>0))return rej(new Error('enter an amount above 0'));
 Pi.createPayment({amount,memo,metadata:meta},{
  onReadyForServerApproval:id=>fetch(apiUrl('/api/payments/approve'),{method:'POST',
   headers:authHeaders(),body:JSON.stringify({paymentId:id})}),
  onReadyForServerCompletion:(id,tx)=>fetch(apiUrl('/api/payments/complete'),{method:'POST',
   headers:authHeaders(),body:JSON.stringify({paymentId:id,txid:tx})})
   .then(async r=>{const d=await r.json().catch(()=>({}));if(!r.ok)throw new Error(d.error||'server completion failed');res({paymentId:id,txid:tx,payment:d.payment})}).catch(rej),
  onCancel:()=>rej(new Error('cancelled')),onError:e=>rej(e)});});}
async function requestPayout(amount,memo,meta){
 if(!requireAuth('task payouts'))return{settled:false};
 const ref=(meta&&meta.task)||'';
 if(ref&&S.payouts.some(x=>x.ref===ref))return{settled:false,duplicate:true};
 try{const r=await fetch(apiUrl('/api/payments/a2u'),{method:'POST',headers:authHeaders(),
   body:JSON.stringify({amount,memo,metadata:meta||{},uid:authUid})});
  const d=await r.json().catch(()=>({}));
  const payout=d.payout||{id:d.identifier||('payout-'+ref+'-'+Date.now()),ref,
   amount,state:d.settled===true?'settled':'pending',
   paymentId:d.identifier||'',at:Date.now()};
  S.payouts=[payout,...S.payouts.filter(x=>x.id!==payout.id&&x.ref!==ref)].slice(0,100);
  S.pending=S.payouts.filter(x=>x.state!=='settled').reduce((n,x)=>n+Number(x.amount||0),0);
  if(r.ok&&d.settled===true){S.bal+=amount;save();renderAll();syncSoon();return{settled:true,payout}}
  save();renderAll();
  log('payout of '+amount+' π pending app-wallet settlement — balance not credited','payout-pending',{amount,ref,paymentId:payout.paymentId});
  return{settled:false,payout};
 }catch(e){
  const payout={id:'payout-'+ref+'-'+Date.now(),ref,amount,state:'pending',paymentId:'',at:Date.now()};
  S.payouts=[payout,...S.payouts].slice(0,100);
  S.pending=S.payouts.filter(x=>x.state!=='settled').reduce((n,x)=>n+Number(x.amount||0),0);
  save();renderAll();
  log('payout request saved as pending — balance not credited','payout-pending',{amount,ref});
  return{settled:false,payout};}}
window.PioneerLoopAuth={isSignedIn,requireAuth,requestPayout,
 user:()=>authUser,uid:()=>authUid,token:()=>accessToken,headers:authHeaders};
/* ---------- catalogue ---------- */
const TASKS=[
{id:'t1',icon:'bolt',type:'RLHF ranking',title:'Rank two AI answers',lang:'English',pay:.25,xp:20,body:'Which answer better explains saving money to a first-time earner?',opts:['A: "Save 10% of every income before spending. Automate it on payday."','B: "Invest everything in one hot coin and hope it moons."']},
{id:'t2',icon:'tag',type:'Image tagging',title:'Tag market scene',lang:'Visual',pay:.15,xp:15,body:'What is the main activity in this scene? [street market, traders, produce stalls]',opts:['Trading / selling goods','Construction work','A sports match']},
{id:'t3',icon:'globe',type:'Transcription',title:'Yoruba audio check',lang:'Yoruba',pay:.40,xp:30,body:'Audio clip (12s): choose the correct transcription.',opts:['"Ẹ kú ìrọ̀lẹ́, báwo ni ọjà?"','"Ẹ kú òwúrọ̀, báwo ni ilé?"','"Ó dára, a ó ríra lọ́la."']},
{id:'t4',icon:'msg',type:'Sentiment',title:'Regional sentiment check',lang:'Pidgin',pay:.20,xp:20,body:'"Dis new app dey work well-well, I don cash out twice." Sentiment?',opts:['Positive','Negative','Neutral']},
{id:'t5',icon:'bolt',type:'Beta quest',title:'Test a Pi Next hackathon app',lang:'30s quest',pay:.30,xp:35,body:'Open the beta app, complete one core action, report what happened.',opts:['Worked first try','Worked after retry','Blocked — bug reported']},
{id:'t6',icon:'globe',type:'Translate UI',title:'Translate a UI string',lang:'Yoruba',pay:.25,xp:25,body:'"Your payment is held safely in escrow until delivery." Best Yoruba rendering?',opts:['"A tọ́jú owó rẹ láìléwu títí tí wọ́n fi jíṣẹ́."','"Owó rẹ ti sọnù."','"San owó lẹ́ẹ̀kan sí i."']},
{id:'t7',icon:'lock',type:'Review listing',title:'Review a community listing',lang:'Trust check',pay:.15,xp:15,body:'Listing promises 10x Pi returns in 7 days, no product, DM to join. Verdict?',opts:['Scam risk — flag it','Looks legitimate','Needs more info']}];
const GIGS=[
{id:'g1',icon:'pen',title:'Logo + brand kit',who:'@ada_designs',price:12,rep:482,rating:'4.9',stake:25,needXP:0,needStake:0,tags:['design','48h','Layer-1 top 5%']},
{id:'g2',icon:'bolt',title:'Smart contract + Pi app build',who:'@devkola',price:120,rep:917,rating:'5.0',stake:100,needXP:150,needStake:5,tags:['web3','high-value','stake-gated']},
{id:'g3',icon:'msg',title:'Maths tutoring — 5 sessions',who:'@tutor_musa',price:8,rep:263,rating:'4.8',stake:10,needXP:0,needStake:0,tags:['education','local']},
{id:'g4',icon:'globe',title:'Same-day errand / delivery',who:'@lagos_runner',price:3,rep:158,rating:'4.7',stake:5,needXP:0,needStake:0,tags:['local','QR release']}];
const QUESTS=[
{id:'q1',icon:'star',title:'Complete 2 micro-tasks',xp:30,need:()=>S.done.length>=2},
{id:'q2',icon:'lock',title:'Release 1 escrow gig',xp:40,need:()=>S.escrow.some(e=>e.state==='released')},
{id:'q3',icon:'bolt',title:'Stake 1 π or more',xp:50,need:()=>S.staked>=1},
{id:'q4',icon:'star',title:'Reach 150 XP (Trusted)',xp:60,need:()=>S.rep>=150}];
const PROJECTS=[
{id:'p1',name:'DataLab Partner — AI data utility',fund:'2,000 π bounty pool',reward:'whitelist + early allocation',needXP:50,needStake:1},
{id:'p2',name:'Pi DEX tools — launchpad cohort',fund:'utility-token bounty pool',reward:'guaranteed whitelist spot',needXP:150,needStake:5},
{id:'p3',name:'Local commerce app — AMM cohort',fund:'1,000 π beta-testing bounties',reward:'early allocation tier',needXP:30,needStake:0}];
const ICONS={
 bolt:'<svg viewBox="0 0 24 24"><path d="M13 3 5 13.5h5L9.5 21 18 10h-5.5Z"/></svg>',
 tag:'<svg viewBox="0 0 24 24"><path d="M4 4h7l9 9-7 7-9-9Z"/><circle cx="8.5" cy="8.5" r="1.6"/></svg>',
 globe:'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.4 2.3 3.6 5.2 3.6 8.5s-1.2 6.2-3.6 8.5c-2.4-2.3-3.6-5.2-3.6-8.5S9.6 5.8 12 3.5Z"/></svg>',
 msg:'<svg viewBox="0 0 24 24"><path d="M4 6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H9l-5 4Z"/><path d="M8 9h8M8 13h5"/></svg>',
 lock:'<svg viewBox="0 0 24 24"><rect x="5" y="11" width="14" height="9" rx="2.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>',
 star:'<svg viewBox="0 0 24 24"><path d="m12 4 2.3 4.9 5.2.7-3.8 3.6.9 5.3-4.6-2.6-4.6 2.6.9-5.3L4.5 9.6l5.2-.7Z"/></svg>',
 pen:'<svg viewBox="0 0 24 24"><path d="m14.5 5.5 4 4L9 19l-4.5 1L5.5 15.5Z"/></svg>'};
/* ---------- renderers ---------- */
function renderTasks(){const g=$('taskRows');if(!g)return;
 const all=[...TASKS,...S.customTasks.map(t=>({...t,icon:'star',
  body:t.body||'Choose the best answer.'}))];
 g.innerHTML=all.map(t=>{const done=S.done.includes(t.id);
  return `<article class="row"><div class="ric">${ICONS[t.icon]||ICONS.star}</div>
   <h3>${esc(t.title)}</h3><p>${esc(t.type)} · ${esc(t.lang)}${t.by?' · by @'+esc(t.by):''} — ${esc(t.body)}</p>
   <div class="rowfoot"><div class="reward">${Number(t.pay).toFixed(2)} π <span>+${t.xp} XP</span></div>
   <button type="button" class="pillbtn" data-task="${esc(t.id)}" ${done?'disabled':''}>${done?'Done ✓':isSignedIn()?'Start task':'Sign in to start'}</button></div></article>`;}).join('');
 g.querySelectorAll('[data-task]').forEach(b=>b.onclick=()=>openTask(b.dataset.task,all));}
function openTask(id,all){
 if(!requireAuth('earning'))return;
 const t=(all||[...TASKS,...S.customTasks]).find(x=>x.id===id);if(!t)return;
 let w=$('work');
 if(!w){w=document.createElement('div');w.className='panel';w.id='work';
  $('taskRows').after(w);}
 w.style.display='block';
 w.innerHTML=`<h3>${esc(t.title)}</h3><p>${esc(t.body||'Choose the best answer.')}</p>`+
  t.opts.map((o,i)=>`<button type="button" class="opt" data-i="${i}">${esc(o)}</button>`).join('')+
  `<div class="stakerow"><button type="button" id="submitTask" class="pillbtn" disabled>Submit for consensus</button>
   <span class="staked">2 of 3 Pioneer agreement releases payout</span></div>`;
 w.scrollIntoView({behavior:reduced?'auto':'smooth',block:'center'});
 w.querySelectorAll('.opt').forEach(o=>o.onclick=()=>{
  w.querySelectorAll('.opt').forEach(x=>x.classList.remove('sel'));
  o.classList.add('sel');$('submitTask').disabled=false;});
 $('submitTask').onclick=()=>{
  if(!requireAuth('earning'))return;
  const first=!S.done.includes(t.id);
  if(first){S.done.push(t.id);S.doneAt[t.id]=Date.now();S.rep+=Number(t.xp);save();
   requestPayout(Number(t.pay),'Pioneer Loop task '+t.id,{task:t.id});}
  log(`task ${t.id} consensus reached → +${t.xp} XP, ${Number(t.pay).toFixed(2)} π payout requested (testnet)`,'task',{ref:t.id,xp:Number(t.xp),amount:Number(t.pay)});
  w.innerHTML=`<h3>Consensus reached &nbsp;<span class="reward">+${Number(t.pay).toFixed(2)} π</span></h3>
   <p>Testnet payout requested via Pi app-to-user payment; balance updates only on settlement. +${t.xp} Reputation XP added.</p>`;
  renderAll();syncSoon();};}
function renderGigs(){const g=$('gigRows');if(!g)return;
 g.innerHTML=GIGS.map(x=>{const locked=S.rep<x.needXP||S.staked<x.needStake;
  return `<article class="row"><div class="ric">${ICONS[x.icon]}</div>
   <div class="tags">${x.tags.map(t=>`<span>${esc(t)}</span>`).join('')}</div>
   <h3>${esc(x.title)}</h3><p>${esc(x.who)} · rating ${x.rating} · ${x.rep} Layer-1 XP · ${x.stake} π staked</p>
   ${locked?`<div class="unlock">Unlock: ${x.needXP} XP + ${x.needStake} π staked (you: ${S.rep} XP, ${S.staked} π)</div>`:''}
   <div class="rowfoot"><div class="reward">${x.price} π</div>
   <button type="button" class="pillbtn" data-gig="${x.id}" ${locked&&isSignedIn()?'disabled':''}>${!isSignedIn()?'Sign in to hire':locked?'Locked':'Hire · lock escrow'}</button></div></article>`;}).join('');
 g.querySelectorAll('[data-gig]').forEach(b=>b.onclick=async()=>{
  if(!requireAuth('escrow'))return;
  const x=GIGS.find(v=>v.id===b.dataset.gig);
  if(S.escrow.some(e=>e.gigId===x.id&&e.state==='locked')){toast('Escrow already locked for this gig');return;}
  try{const paid=await piPay(x.price,'Escrow: '+x.title,{gig:x.id});
   S.escrow.unshift({id:paid.paymentId,gigId:x.id,title:x.title,who:x.who,
    price:x.price,state:'locked',paymentId:paid.paymentId,txid:paid.txid,
    at:Date.now(),updatedAt:Date.now()});save();
   log(`escrow locked: ${x.price} π hiring ${x.who} for "${x.title}"`,'escrow-locked',{ref:x.id,amount:x.price,paymentId:paid.paymentId,txid:paid.txid});
   renderAll();syncSoon();
  }catch(err){log('payment '+err.message);}});}
function renderEscrow(){const el=$('escrowLedger');if(!el)return;
 el.innerHTML=S.escrow.length?S.escrow.map((e,i)=>
  `<div class="escrowrow"><span><b>${esc(e.title)}</b> — ${e.price} π · ${esc(e.state)}</span>
   ${e.state==='locked'?`<span><button type="button" class="pillbtn" data-rel="${i}">Approve &amp; release</button>
   <button type="button" class="pillbtn ghost" data-dis="${i}">Dispute</button></span>`:''}</div>`).join('')
  :'<p>No active escrow. Hire a worker to lock Pi. Locked escrow can be approved &amp; released on delivery (+25 XP), or disputed for arbitrator review.</p>';
 el.querySelectorAll('[data-rel]').forEach(b=>b.onclick=()=>{
  if(!requireAuth('escrow release'))return;
  const it=S.escrow[b.dataset.rel];if(it.state!=='released'){it.state='released';it.updatedAt=Date.now();S.rep+=25;}save();
  log(`escrow released: ${it.price} π → seller (+25 XP)`,'escrow-released',{ref:it.gigId||it.id,amount:it.price,xp:25,paymentId:it.paymentId||'',txid:it.txid||''});renderAll();syncSoon();});
 el.querySelectorAll('[data-dis]').forEach(b=>b.onclick=()=>{
  if(!requireAuth('disputes'))return;
  const it=S.escrow[b.dataset.dis];it.state='disputed — arbitrator review';it.updatedAt=Date.now();save();
  log('dispute opened, staked arbitrators notified','escrow-disputed',{ref:it.gigId||it.id,amount:it.price});renderAll();syncSoon();});}
function renderQuests(){const g=$('questRows');if(!g)return;
 g.innerHTML=QUESTS.map(q=>{const done=S.quests.includes(q.id),ok=q.need();
  return `<article class="row"><div class="ric">${ICONS[q.icon]}</div>
   <h3>${esc(q.title)}</h3><p>Quest · whitelist weight</p>
   <div class="rowfoot"><div class="reward"><span>+</span>${q.xp} XP</div>
   <button type="button" class="pillbtn" data-q="${q.id}" ${done||(isSignedIn()&&!ok)?'disabled':''}>${done?'Claimed ✓':!isSignedIn()?'Sign in to claim':ok?'Claim':'Locked'}</button></div></article>`;}).join('');
 g.querySelectorAll('[data-q]').forEach(b=>b.onclick=()=>{
  if(!requireAuth('quest claims'))return;
  const q=QUESTS.find(v=>v.id===b.dataset.q);
  if(!S.quests.includes(q.id)){S.quests.push(q.id);S.rep+=q.xp;save();}
  log(`quest claimed: ${q.title} +${q.xp} XP`,'quest',{ref:q.id,xp:q.xp});renderAll();syncSoon();});}
function renderProjects(){const g=$('projectRows');if(!g)return;
 g.innerHTML=PROJECTS.map(p=>{const claimed=S.claims.includes(p.id),
   ok=S.rep>=p.needXP&&S.staked>=p.needStake;
  return `<article class="row"><div class="ric">${ICONS.star}</div>
   <div class="tags"><span>Pre-launch campaign</span></div>
   <h3>${esc(p.name)}</h3><p>funded by project: ${esc(p.fund)} (no upfront cash) · reward: ${esc(p.reward)}</p>
   <div class="unlock">Claim needs ${p.needXP} XP + ${p.needStake} π staked (you: ${S.rep} XP, ${S.staked} π)</div>
   <div class="rowfoot"><div class="reward">${esc(p.reward)}</div>
   <button type="button" class="pillbtn" data-claim="${p.id}" ${claimed||(isSignedIn()&&!ok)?'disabled':''}>${claimed?'Whitelist claimed ✓':!isSignedIn()?'Sign in to claim':ok?'Claim whitelist spot':'Locked'}</button></div></article>`;}).join('');
 g.querySelectorAll('[data-claim]').forEach(b=>b.onclick=()=>{
  if(!requireAuth('whitelist claims'))return;
  const p=PROJECTS.find(v=>v.id===b.dataset.claim);
  if(!S.claims.includes(p.id)){S.claims.push(p.id);save();}
  log(`whitelist claimed: ${p.name} — ${p.reward}`,'whitelist',{ref:p.id});renderAll();syncSoon();});}
let serverBoard=null;
function renderLeaderboard(){const el=$('boardRows');if(!el)return;
 if(!isSignedIn()){
  el.innerHTML=`<div class="empty">
   <div class="boxvisual" style="transform:scale(.62);margin-bottom:-70px"><div class="sparks"><i></i><i></i><i></i></div><div class="box"><div class="pi">π</div></div></div>
   <h3>No Pioneers yet</h3><p>Be the first on the board by signing in below</p>
   <button type="button" class="cta" id="boardSignIn"><span class="plus">+</span> Sign in with Pi</button></div>`;
  const b=$('boardSignIn');if(b)b.onclick=()=>requireAuth('the leaderboard');
  return;}
 const mine={user:authUser,rep:S.rep,staked:S.staked,done:S.done.length,
  tier:tier(),weight:S.rep+Math.round(S.staked*50),streakN:S.streakN};
 let rows=(serverBoard||[]).filter(r=>r.user!==mine.user);
 rows.push(mine);rows.sort((a,b)=>b.weight-a.weight);rows=rows.slice(0,10);
 const max=Math.max(1,rows[0].weight);
 el.innerHTML=rows.map((r,i)=>`<div class="lb-row${r.user===mine.user?' me':''}">
  <span class="lb-rank">${i+1}</span>
  <span class="lb-who"><b>@${esc(r.user)}${r.user===mine.user?' · you':''}</b>
  <span>${esc(r.tier)} · ${r.rep} XP · ${r.staked} π staked · ${r.done} tasks</span>
  <span class="lb-bar"><i style="transform:scaleX(${(r.weight/max).toFixed(3)})"></i></span></span>
  <span class="lb-weight">${Number(r.weight).toLocaleString()}<small>weight</small></span></div>`).join('');}
function renderProfile(){
 const set=(id,v)=>{const e=$(id);if(e)e.textContent=v;};
 computeStreak();
 const signed=isSignedIn();
 set('profBal',(walletBal!=null?walletBal:S.bal).toFixed(2)+' π');set('profRep',S.rep+' XP');
 set('profTier',tier());
 set('profStreak',signed?(S.streakN+' day'+(S.streakN===1?'':'s')):'0 days');
 set('profOrb',(walletBal!=null?walletBal:S.bal).toFixed(2)+' π');set('profXpBig',S.rep+' XP');
 set('profGreet',signed?'Good day, @'+authUser:'Good day, Pioneer');
 set('phoneBal',(walletBal!=null?walletBal:S.bal).toFixed(2));set('phoneTier',tier());
 const phoneGreet=document.querySelector('.phone h4');
 if(phoneGreet)phoneGreet.textContent=signed?'Good day, @'+authUser:'Good day, Pioneer';
 const phoneStreak=document.querySelector('.phone .streak');
 if(phoneStreak)phoneStreak.textContent='streak '+(signed?S.streakN:0)+' day'+((signed?S.streakN:0)===1?'':'s')+' · tier '+tier();
 const weekStart=Date.now()-6*864e5;
 const weekTasks=Object.values(S.doneAt).filter(at=>at>=weekStart).length;
 set('profWeekGoal',weekTasks+' / 7 tasks');
 set('profWeekText',signed?(weekTasks>=7?'Weekly goal complete ✓':(7-weekTasks)+' more task'+(7-weekTasks===1?'':'s')+' this week'):'Sign in to track your week');
 const bars=$('profWeekBars');
 if(bars){
  const counts=Array.from({length:7},(_,i)=>{
   const key=dayKey(Date.now()-(6-i)*864e5);
   return S.activity.filter(a=>dayKey(a.at)===key).length;});
  const max=Math.max(1,...counts);
  bars.innerHTML=counts.map(n=>`<i style="height:${Math.max(12,Math.round(n/max*100))}%" title="${n} activities"></i>`).join('');}
 const note=document.querySelector('.browsenote');
 if(note)note.textContent=!signed
  ?'browse freely · Pi testnet · sign in to sync your profile · no demo balances'
  :'Pi testnet · @'+authUser+' · '+(S.syncState==='synced'?'profile synced ✓':S.syncState==='offline'?'saved on device · sync pending':'syncing…')
   +(S.pending>0?' · '+S.pending.toFixed(2)+' π payout pending settlement':'');}
function renderHeader(){
 const who=$('who'),btn=$('authBtn');
 if(who)who.textContent=isSignedIn()?'signed in as @'+authUser+' · Pi testnet':'browse freely · Pi testnet';
 if(btn){btn.textContent=isSignedIn()?'@'+authUser+' ▾':'Sign in with Pi';
  btn.disabled=false;btn.removeAttribute('data-toast');
  btn.onclick=()=>{if(!isSignedIn()){piAuth();return;}
   let m=document.getElementById('userMenu');
   if(m){m.remove();return;}
   m=document.createElement('div');m.id='userMenu';
   m.style.cssText='position:absolute;top:calc(100% + 8px);right:0;background:#fff;color:#111;border-radius:16px;box-shadow:0 18px 40px rgba(0,0,0,.18);padding:8px;z-index:999;min-width:170px';
   m.innerHTML='<div style="padding:8px 12px;font-weight:700">@'+esc(authUser)+'</div><button type="button" id="signOutBtn" style="display:block;width:100%;text-align:left;background:#fff1ec;color:#c2410c;border:0;border-radius:12px;padding:10px 12px;font:inherit;font-weight:700;cursor:pointer">Sign out</button>';
   btn.parentElement.style.position='relative';btn.parentElement.appendChild(m);
   document.getElementById('signOutBtn').onclick=()=>{m.remove();authUser=null;authUid=null;accessToken=null;walletAddress=null;walletBal=null;localStorage.removeItem('ploopAuth');S=blankState();renderAll();toast('Signed out');};};}
 document.querySelectorAll('[data-stake-btn]').forEach(b=>{
  b.textContent=isSignedIn()?'Stake π':'Sign in to stake π';});
 document.querySelectorAll('[data-staked]').forEach(e=>{
  e.textContent='staked: '+S.staked+' π'+(e.dataset.staked==='weight'
   ?' · whitelist weight: '+(S.rep+Math.round(S.staked*50))+' ('+S.rep+' XP + '+S.staked+' π staked)':'');});
 const be=$('bar-earn'),bt=$('bar-trade'),br=$('bar-rise');
 if(be)be.style.width=Math.min(100,S.done.length/Math.max(7,TASKS.length+S.customTasks.length)*100)+'%';
 if(bt)bt.style.width=Math.min(100,S.escrow.filter(e=>e.state==='released').length/2*100)+'%';
 if(br)br.style.width=Math.min(100,S.quests.length/4*100)+'%';
 const hero=document.querySelector('#home .hero');
 if(hero){const h=hero.querySelector('h1'),sub=hero.querySelector('.sub'),cta=hero.querySelector('[data-signin],.cta');
  if(isSignedIn()){if(h)h.textContent='Your loop is live';if(sub)sub.innerHTML='Signed in as @'+esc(authUser)+' · Pi testnet<br>'+S.rep+' XP · '+S.staked+' π staked';
   if(cta){cta.innerHTML='Go to Earn →';cta.onclick=()=>location.href='earn.html';}}
  else{if(h)h.textContent='No loop yet';if(sub)sub.innerHTML='Earn, trade and rise on Pi testnet<br>by signing in below';
   if(cta){cta.innerHTML='<span class="plus">+</span> Sign in with Pi';cta.onclick=()=>requireAuth('Pioneer Loop');}}}

 const top=document.querySelector('#home .topicons');
 if(top){top.innerHTML='';top.style.display='none';
  let box=document.getElementById('newSectionNotifs');
  if(!box){box=document.createElement('div');box.id='newSectionNotifs';
   const row=document.querySelector('#home .toprow');
   if(row&&row.parentNode)row.parentNode.insertBefore(box,row.nextSibling);
   else if(top.parentNode)top.parentNode.appendChild(box);}
  const earnIds=TASKS.map(x=>x.id),tradeIds=GIGS.map(x=>x.id),
   riseIds=[...PROJECTS,...QUESTS].map(x=>x.id);
  let seen=null;
  try{seen=JSON.parse(localStorage.getItem('ploopSeenSectionsV1')||'null');}catch(e){}
  if(!seen||typeof seen!=='object'){
   /* First visit: everything already published is baseline, not "new". */
   seen={since:Date.now(),earn:earnIds,trade:tradeIds,rise:riseIds};
   try{localStorage.setItem('ploopSeenSectionsV1',JSON.stringify(seen));}catch(e){}}
  seen.earn=Array.isArray(seen.earn)?seen.earn:earnIds;
  seen.trade=Array.isArray(seen.trade)?seen.trade:tradeIds;
  seen.rise=Array.isArray(seen.rise)?seen.rise:riseIds;
  seen.since=Number(seen.since)||Date.now();
  const freshEarn=TASKS.some(x=>!seen.earn.includes(x.id))||
   (S.customTasks||[]).some(t=>Number(t.at)>seen.since&&t.by!==authUser);
  const freshTrade=GIGS.some(x=>!seen.trade.includes(x.id));
  const freshRise=[...PROJECTS,...QUESTS].some(x=>!seen.rise.includes(x.id));
  const rows=[];
  if(freshEarn)rows.push({section:'earn',href:'earn.html',label:"There's a new task in Earn"});
  if(freshTrade)rows.push({section:'trade',href:'trade.html',label:"There's a new job in Trade"});
  if(freshRise)rows.push({section:'rise',href:'rise.html',label:"There's a new opportunity in Rise"});
  box.style.cssText=rows.length?'display:block;margin:14px 0 2px':'display:none';
  box.innerHTML=rows.map(r=>'<a href="'+r.href+'" data-new-section="'+r.section+'" style="display:flex;gap:9px;align-items:center;background:#fff4ee;border:1px solid #ffd9c7;border-radius:14px;padding:10px 13px;margin:6px 0;color:#17130e;font-size:13px;font-weight:700;text-decoration:none;box-shadow:0 6px 16px rgba(250,84,26,.08)"><span style="width:8px;height:8px;border-radius:50%;background:#fa541a;flex:none"></span>'+r.label+'</a>').join('');
  box.querySelectorAll('[data-new-section]').forEach(a=>{a.onclick=()=>{
   if(a.dataset.newSection==='earn'){seen.earn=earnIds;seen.since=Date.now();}
   if(a.dataset.newSection==='trade')seen.trade=tradeIds;
   if(a.dataset.newSection==='rise')seen.rise=riseIds;
   try{localStorage.setItem('ploopSeenSectionsV1',JSON.stringify(seen));}catch(e){}};});}
 renderBell();}
function renderAll(){renderHeader();renderTasks();renderGigs();renderEscrow();
 renderQuests();renderProjects();renderLeaderboard();renderProfile();renderActivity();}
/* stake */
async function doStake(input,btn){
 if(!requireAuth('staking'))return;
 const a=parseFloat(input&&input.value)||0;
 if(!(a>0)){toast('Enter an amount above 0');return;}
 try{const paid=await piPay(a,'Pioneer Loop stake',{type:'stake'});
  S.staked=Math.round((S.staked+a)*100)/100;save();
  log(`staked ${a} π — trust + whitelist weight up`,'stake',{amount:a,paymentId:paid.paymentId,txid:paid.txid});
  if(input)input.value='';
  renderAll();syncSoon();
 }catch(e){log('stake '+e.message);}}
document.querySelectorAll('[data-stake-btn]').forEach(b=>{
 b.removeAttribute('data-toast');
 b.onclick=()=>doStake(b.closest('.stakerow')?.querySelector('input[type=number]'),b);});
/* create task */
const form=$('createTaskForm');
if(form){const clone=form.cloneNode(true);form.replaceWith(clone);
 clone.addEventListener('submit',e=>{
  e.preventDefault();
  if(!requireAuth('posting tasks'))return;
  const opts=$('ctOpts').value.split('\n').map(s=>s.trim()).filter(Boolean).slice(0,4);
  if(opts.length<2){toast('Add at least 2 options, one per line');return;}
  const t={id:'c'+Date.now().toString(36),
   title:$('ctTitle').value.trim().slice(0,90),
   type:$('ctType').value,lang:$('ctLang').value.trim().slice(0,30)||'English',
   pay:Math.max(.05,Math.min(10,parseFloat($('ctPay').value)||.25)),
   xp:Math.max(5,Math.min(100,parseInt($('ctXp').value)||25)),
   body:$('ctBody').value.trim().slice(0,400),opts,by:authUser,at:Date.now()};
  if(!t.title)return;
  S.customTasks.push(t);save();renderTasks();
  log('community task published: '+t.title,'task-published',{ref:t.id});
  toast('Task published ✓ synced to the Loop');
  fetch(apiUrl('/api/loop'),{method:'POST',headers:authHeaders(),
   body:JSON.stringify({action:'createTask',task:t})})
   .then(r=>r.json()).then(d=>{if(d.task&&d.task.id!==t.id){
     const old=t.id;t.id=d.task.id;
     S.done=S.done.map(id=>id===old?t.id:id);
     if(S.doneAt[old]){S.doneAt[t.id]=S.doneAt[old];delete S.doneAt[old];}
     save();renderTasks();syncSoon();}})
   .catch(()=>toast('Published ✓ saved on this device (offline)'));
  clone.reset();$('ctLang').value='English';$('ctPay').value='0.25';$('ctXp').value='25';});}
/* sign-in CTAs + notifications bell */
document.querySelectorAll('[data-signin]').forEach(b=>{
 b.removeAttribute('data-toast');b.onclick=()=>requireAuth('your loop');});
const bell=$('bellBtn');
if(bell){bell.removeAttribute('data-toast');bell.onclick=e=>{
 e.stopPropagation();toggleNotifs();};}
document.addEventListener('click',e=>{const p=$('notifPanel');
 if(p&&p.classList.contains('open')&&!p.contains(e.target))p.classList.remove('open');});
/* ---------- API sync ---------- */
let syncTimer=0,syncing=false,syncQueued=false;
function syncSoon(){clearTimeout(syncTimer);syncTimer=setTimeout(syncNow,500);}
function statePayload(){return {done:S.done,doneAt:S.doneAt,escrow:S.escrow,
 quests:S.quests,claims:S.claims,activity:S.activity,activeDays:S.activeDays,
 payouts:S.payouts};}
function adoptServer(d){
 if(!d)return;
 if(Array.isArray(d.tasks)){
  const serverIds=new Set(d.tasks.map(t=>t.id));
  S.customTasks=[...d.tasks,...S.customTasks.filter(t=>!serverIds.has(t.id))].slice(-100);}
 if(Array.isArray(d.notifications)){
  const map=new Map([...S.notifications,...d.notifications].map(n=>[n.id,n]));
  S.notifications=[...map.values()].sort((a,b)=>b.at-a.at).slice(0,50);}
 if(d.leaderboard)serverBoard=d.leaderboard;
 const p=d.profile;if(!p)return;
 const localActivity=S.activity,localDone=S.done,localEscrow=S.escrow;
 S.bal=Number(p.bal)||0;S.pending=Number(p.pending)||0;
 S.rep=Number(p.rep)||0;S.staked=Number(p.staked)||0;
 S.done=[...new Set([...(p.done||[]),...localDone])];
 S.doneAt={...(p.doneAt||{}),...S.doneAt};
 S.quests=[...new Set([...(p.quests||[]),...S.quests])];
 S.claims=[...new Set([...(p.claims||[]),...S.claims])];
 const esc=new Map([...localEscrow,...(p.escrow||[])].map(e=>[e.id||e.paymentId,e]));
 S.escrow=[...esc.values()];
 const act=new Map([...localActivity,...(p.activity||[])].map(a=>[a.id,a]));
 S.activity=[...act.values()].sort((a,b)=>b.at-a.at).slice(0,120);
 S.activeDays=[...new Set([...(p.activeDays||[]),...S.activeDays])].slice(-400);
 const pay=new Map([...S.payouts,...(p.payouts||[])].map(x=>[x.id,x]));
 S.payouts=[...pay.values()];
 S.syncState='synced';S.lastSyncAt=Date.now();computeStreak();save();renderAll();}
async function syncNow(){
 if(!isSignedIn())return false;
 if(syncing){syncQueued=true;return false;}
 syncing=true;S.syncState='syncing';renderProfile();
 try{const r=await fetch(apiUrl('/api/loop'),{method:'POST',headers:authHeaders(),
   body:JSON.stringify({action:'sync',state:statePayload()})});
  const d=await r.json().catch(()=>({}));
  if(!r.ok)throw new Error(d.error||'sync failed');
  adoptServer(d);return true;
 }catch(e){S.syncState='offline';save();renderProfile();return false;}
 finally{syncing=false;if(syncQueued){syncQueued=false;syncSoon();}}}
async function pull(){
 if(!isSignedIn())return false;
 try{const r=await fetch(apiUrl('/api/loop'),{headers:authHeaders()});
  const d=await r.json().catch(()=>({}));
  if(!r.ok)throw new Error(d.error||'pull failed');
  adoptServer(d);return true;
 }catch(e){S.syncState='offline';renderProfile();return false;}}
/* Signed-out browsing still sees the live catalogue: community tasks and
   leaderboard are public read-only; using them still prompts sign-in.
   This also lets the home "new task" notification fire signed-out. */
async function pullPublic(){
 try{const r=await fetch(apiUrl('/api/loop?public=1'));
  const d=await r.json().catch(()=>({}));
  if(!r.ok||!Array.isArray(d.tasks))return false;
  const serverIds=new Set(d.tasks.map(t=>t.id));
  S.customTasks=[...d.tasks,...S.customTasks.filter(t=>!serverIds.has(t.id))].slice(-100);
  if(Array.isArray(d.leaderboard))serverBoard=d.leaderboard;
  renderAll();return true;
 }catch(e){return false;}}
window.PioneerLoopData={notify,renderLeaderboard,syncNow,pullPublic,state:()=>S};
renderAll();
pullPublic();
detectPiBrowser().then(async ok=>{
 renderHeader();
 /* Restore session across pages without Pi.authenticate (tap-only). */
 try{const saved=JSON.parse(localStorage.getItem('ploopAuth')||'null');
  if(saved&&saved.t&&saved.u){accessToken=saved.t;authUser=saved.u;authUid=saved.uid;walletAddress=saved.w||null;fetchWalletBal();
   const vr=await fetch(apiUrl('/api/me'),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({accessToken})});
   const raw=await vr.json().catch(()=>({}));const me=raw.user||raw;
   if(vr.ok&&me.username===saved.u){authUid=me.uid||saved.uid;loadUserState(authUser,authUid);renderAll();await pull();}
   else{authUser=null;authUid=null;accessToken=null;localStorage.removeItem('ploopAuth');renderAll();}}}catch(e){}
});
})();
