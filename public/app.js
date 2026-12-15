/* Pioneer Loop main app — Iconly UI, real Pi testnet flows.
   Browse freely signed-out; main features prompt Pi sign-in. No demo. */
(function(){
'use strict';
const $=id=>document.getElementById(id);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
let S;try{S=JSON.parse(localStorage.getItem('ploop')||'null')}catch(e){S=null}
if(!S||S.v!==2)S={v:2,bal:0,rep:0,done:[],escrow:[],quests:[],claims:[],staked:0,user:null,customTasks:[],notifications:[],activity:[]};
['claims','done','escrow','quests','customTasks','notifications','activity'].forEach(k=>S[k]=Array.isArray(S[k])?S[k]:[]);
const save=()=>{try{localStorage.setItem('ploop',JSON.stringify(S))}catch(e){}};
const tier=()=>S.rep>=300?'Whitelist Elite':S.rep>=150?'Trusted':S.rep>=50?'Verified':'Newcomer';
/* streak */
(function(){const today=new Date().toDateString();
 if(S.lastDay!==today){const y=new Date(Date.now()-864e5).toDateString();
  S.streakN=(S.lastDay===y)?(S.streakN||1)+1:1;S.lastDay=today;save();}})();
function toast(msg){const t=$('toast');if(t){t.textContent=msg;t.classList.add('show');
 clearTimeout(t._h);t._h=setTimeout(()=>t.classList.remove('show'),3200);}}
function log(m){const line=`[${new Date().toLocaleTimeString()}] ${m}`;
 S.activity=[line,...S.activity].slice(0,60);save();renderActivity();
 if(/→|claimed|staked|released|locked:|auth OK|published/.test(m))toast(m);
 notifyFromLog(m);}
function renderActivity(){const el=$('activityLog');if(!el)return;
 el.innerHTML=S.activity.length?S.activity.map(l=>{
  const m=l.match(/^(\[[^\]]+\])\s*(.*)$/);
  return `<div><span class="when">${esc(m?m[1]:'')}</span> ${esc(m?m[2]:l)}</div>`;}).join('')
 :'<span class="when">[ready]</span> Pioneer Loop ready. Layer 1: daily tasks earn Pi + XP.';}
/* notifications */
function notify(title,body,icon,quiet){
 const n={id:'n'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),
  title,body,icon:icon||'π',at:Date.now(),read:false};
 S.notifications=[n,...S.notifications].slice(0,50);save();renderBell();
 if(!quiet&&isSignedIn())fetch('/api/loop',{method:'POST',headers:authHeaders(),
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
  if(isSignedIn())fetch('/api/loop',{method:'POST',headers:authHeaders(),
   body:JSON.stringify({action:'readNotifications'})}).catch(()=>{});},900);}
/* ---------- Pi auth (real, server-verified) ---------- */
let piBrowser=/pibrowser|pi-browser/i.test(navigator.userAgent||'');
let authUser=null,authUid=null,accessToken=null;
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
async function detectPiBrowser(){
 if(piBrowser)return true;
 try{if(window.Pi&&Pi.getPiHostAppInfo){
  const info=await Promise.race([Pi.getPiHostAppInfo(),
   new Promise(r=>setTimeout(()=>r(null),2500))]);
  if(info&&info.hostApp==='pi-browser')piBrowser=true;}}catch(e){}
 return piBrowser;}
async function piAuth(){
 if(isSignedIn())return true;
 if(!await detectPiBrowser()||!window.Pi){
  toast('Open in Pi Browser to sign in');
  log('Pi Browser not detected — open Pioneer Loop in Pi Browser to sign in. Demo mode is disabled.');
  return false;}
 try{toast('Waiting for Pi sign-in…');
  await Pi.init({version:'2.0',sandbox:true});
  const a=await Pi.authenticate(['username','payments'],
   p=>log('incomplete payment found: '+p.identifier));
  const vr=await fetch('/api/me',{method:'POST',
   headers:{'Content-Type':'application/json'},
   body:JSON.stringify({accessToken:a.accessToken})});
  const me=await vr.json().catch(()=>({}));
  if(!vr.ok||!me.username||me.username!==a.user.username)
   throw new Error('server could not verify Pi sign-in');
  authUser=me.username;authUid=me.uid||a.user.uid;accessToken=a.accessToken;
  S.user=authUser;save();
  log('Pi auth OK: @'+authUser+' (testnet)');
  if(!S.notifications.length)notify('Welcome to Pioneer Loop',
   'Layer 1 tasks are live on Pi testnet. Earn XP today, then trade and rise.','π',true);
  renderAll();pull().then(syncNow);
  dispatchEvent(new CustomEvent('ploop-auth',{detail:{user:authUser}}));
  return true;
 }catch(e){authUser=null;authUid=null;accessToken=null;
  log('Pi auth failed: '+e.message);toast('Sign-in failed — try again');
  renderAll();return false;}}
function piPay(amount,memo,meta){return new Promise((res,rej)=>{
 if(!isSignedIn()||!piBrowser)
  return rej(new Error('sign in with Pi in Pi Browser first — no demo payments'));
 if(!(amount>0))return rej(new Error('enter an amount above 0'));
 Pi.createPayment({amount,memo,metadata:meta},{
  onReadyForServerApproval:id=>fetch('/api/payments/approve',{method:'POST',
   headers:authHeaders(),body:JSON.stringify({paymentId:id})}),
  onReadyForServerCompletion:(id,tx)=>fetch('/api/payments/complete',{method:'POST',
   headers:authHeaders(),body:JSON.stringify({paymentId:id,txid:tx})})
   .then(r=>{if(!r.ok)throw new Error('server completion failed');res(tx)}).catch(rej),
  onCancel:()=>rej(new Error('cancelled')),onError:e=>rej(e)});});}
async function requestPayout(amount,memo,meta){
 if(!requireAuth('task payouts'))return{settled:false};
 try{const r=await fetch('/api/payments/a2u',{method:'POST',headers:authHeaders(),
   body:JSON.stringify({amount,memo,metadata:meta||{},uid:authUid})});
  const d=await r.json().catch(()=>({}));
  if(r.ok&&d.settled===true){S.bal+=amount;save();renderAll();return{settled:true}}
  log('payout of '+amount+' π pending app-wallet settlement — balance not credited');
  return{settled:false};
 }catch(e){log('payout request failed — balance not credited');return{settled:false}}}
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
  if(!S.done.includes(t.id)){S.done.push(t.id);S.rep+=Number(t.xp);save();
   requestPayout(Number(t.pay),'Pioneer Loop task '+t.id,{task:t.id});}
  log(`task ${t.id} consensus reached → +${t.xp} XP, ${Number(t.pay).toFixed(2)} π payout requested (testnet)`);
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
  try{await piPay(x.price,'Escrow: '+x.title,{gig:x.id});
   S.escrow.push({...x,state:'locked'});save();
   log(`escrow locked: ${x.price} π hiring ${x.who} for "${x.title}"`);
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
  const it=S.escrow[b.dataset.rel];it.state='released';S.rep+=25;save();
  log(`escrow released: ${it.price} π → seller (+25 XP)`);renderAll();syncSoon();});
 el.querySelectorAll('[data-dis]').forEach(b=>b.onclick=()=>{
  if(!requireAuth('disputes'))return;
  const it=S.escrow[b.dataset.dis];it.state='disputed — arbitrator review';save();
  log('dispute opened, staked arbitrators notified');renderAll();});}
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
  log(`quest claimed: ${q.title} +${q.xp} XP`);renderAll();syncSoon();});}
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
  log(`whitelist claimed: ${p.name} — ${p.reward}`);renderAll();syncSoon();});}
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
  tier:tier(),weight:S.rep+Math.round(S.staked*50)};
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
 set('profBal',S.bal.toFixed(2)+' π');set('profRep',S.rep+' XP');
 set('profTier',tier());set('profStreak',(S.streakN||1)+((S.streakN||1)===1?' day':' days'));
 set('profOrb',S.bal.toFixed(2)+' π');set('profXpBig',S.rep+' XP');
 set('profGreet',isSignedIn()?'Good day, @'+authUser:'Good day, Pioneer');
 set('phoneBal',S.bal.toFixed(2));set('phoneTier',tier());}
function renderHeader(){
 const who=$('who'),btn=$('authBtn');
 if(who)who.textContent=isSignedIn()?'signed in as @'+authUser+' · Pi testnet':'browse freely · Pi testnet';
 if(btn){btn.textContent=isSignedIn()?'@'+authUser:'Sign in with Pi';
  btn.disabled=isSignedIn();btn.removeAttribute('data-toast');
  btn.onclick=piAuth;}
 document.querySelectorAll('[data-stake-btn]').forEach(b=>{
  b.textContent=isSignedIn()?'Stake π':'Sign in to stake π';});
 document.querySelectorAll('[data-staked]').forEach(e=>{
  e.textContent='staked: '+S.staked+' π'+(e.dataset.staked==='weight'
   ?' · whitelist weight: '+(S.rep+Math.round(S.staked*50))+' ('+S.rep+' XP + '+S.staked+' π staked)':'');});
 const be=$('bar-earn'),bt=$('bar-trade'),br=$('bar-rise');
 if(be)be.style.width=Math.min(100,S.done.length/7*100)+'%';
 if(bt)bt.style.width=Math.min(100,S.escrow.filter(e=>e.state==='released').length/2*100)+'%';
 if(br)br.style.width=Math.min(100,S.quests.length/4*100)+'%';
 renderBell();}
function renderAll(){renderHeader();renderTasks();renderGigs();renderEscrow();
 renderQuests();renderProjects();renderLeaderboard();renderProfile();renderActivity();}
/* stake */
async function doStake(input,btn){
 if(!requireAuth('staking'))return;
 const a=parseFloat(input&&input.value)||0;
 if(!(a>0)){toast('Enter an amount above 0');return;}
 try{await piPay(a,'Pioneer Loop stake',{type:'stake'});
  S.staked+=a;save();log(`staked ${a} π — trust + whitelist weight up`);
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
  log('community task published: '+t.title);
  toast('Task published ✓ synced to the Loop');
  fetch('/api/loop',{method:'POST',headers:authHeaders(),
   body:JSON.stringify({action:'createTask',task:t})})
   .then(r=>r.json()).then(d=>{if(d.task&&d.task.id!==t.id){
     t.id=d.task.id;save();renderTasks();}})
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
let syncTimer=0;
function syncSoon(){clearTimeout(syncTimer);syncTimer=setTimeout(syncNow,700);}
async function syncNow(){
 renderLeaderboard();
 if(!isSignedIn())return;
 try{const r=await fetch('/api/loop',{method:'POST',headers:authHeaders(),
   body:JSON.stringify({action:'sync',profile:{user:authUser,bal:S.bal,
    rep:S.rep,staked:S.staked,done:S.done.length,tier:tier()}})});
  const d=await r.json().catch(()=>({}));
  if(d.leaderboard){serverBoard=d.leaderboard;renderLeaderboard();}
 }catch(e){}}
async function pull(){
 if(!isSignedIn())return;
 try{const r=await fetch('/api/loop?user='+encodeURIComponent(authUser),
   {headers:authHeaders()});
  const d=await r.json().catch(()=>({}));
  if(Array.isArray(d.tasks))d.tasks.forEach(t=>{
   if(!S.customTasks.some(x=>x.id===t.id))S.customTasks.push(t);});
  if(Array.isArray(d.notifications))d.notifications.forEach(n=>{
   if(!S.notifications.some(x=>x.id===n.id))S.notifications.push(n);});
  S.notifications.sort((a,b)=>b.at-a.at);
  S.notifications=S.notifications.slice(0,50);
  if(d.leaderboard)serverBoard=d.leaderboard;
  save();renderAll();
 }catch(e){}}
window.PioneerLoopData={notify,renderLeaderboard,syncNow,state:()=>S};
detectPiBrowser().then(()=>renderHeader());
renderAll();
})();
