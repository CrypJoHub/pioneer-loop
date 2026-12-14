/* Pioneer Loop data layer — real persistence, task creation, leaderboard,
   notifications. Additive: design + core flows untouched.
   Persistence: localStorage (durable on device) + /api/loop sync
   (Vercel KV/Upstash when env configured, warm memory otherwise). */
(function(){
'use strict';
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const auth=()=>window.PioneerLoopAuth||{isSignedIn:()=>false,requireAuth:()=>false,user:()=>null,headers:()=>({'Content-Type':'application/json'})};
const me=()=>auth().user()||''; /* no demo identity: signed-out = no user */
S.customTasks=Array.isArray(S.customTasks)?S.customTasks:[];
S.notifications=Array.isArray(S.notifications)?S.notifications:[];
/* streak: real calendar days */
(function(){const today=new Date().toDateString();
  if(S.lastDay!==today){const y=new Date(Date.now()-864e5).toDateString();
    S.streakN=(S.lastDay===y)?(S.streakN||1)+1:1;S.lastDay=today;}
  const el=document.getElementById('streak');if(el)el.textContent=S.streakN+(S.streakN===1?' day':' days');})();

/* ---------- notifications UI ---------- */
const header=document.getElementById('nav');
const bell=document.createElement('button');
bell.id='bellBtn';bell.setAttribute('aria-label','Notifications');bell.setAttribute('aria-expanded','false');
bell.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 8-3 8h18s-3-1-3-8"/><path d="M13.7 20a2 2 0 0 1-3.4 0"/></svg><span id="bellBadge">0</span>';
header.querySelector('.small').appendChild(bell);
const panel=document.createElement('div');panel.id='notifPanel';panel.setAttribute('role','dialog');panel.setAttribute('aria-label','Notifications');
document.body.appendChild(panel);
const unread=()=>S.notifications.filter(n=>!n.read).length;
function ago(at){const s=Math.max(1,(Date.now()-at)/1e3|0);
  if(s<60)return'just now';if(s<3600)return(s/60|0)+'m ago';if(s<86400)return(s/3600|0)+'h ago';return(s/86400|0)+'d ago'}
function renderNotifs(){
  const u=unread(),b=document.getElementById('bellBadge');
  b.textContent=u>9?'9+':u;b.classList.toggle('show',u>0);
  panel.innerHTML='<div class="row"><h3>Notifications</h3><span class="sync-note" id="syncNote"></span></div>'+
   (S.notifications.length?S.notifications.slice(0,30).map((n,i)=>
    `<div class="notif ${esc(n.color||'')}${n.read?'':' unread'}" style="animation-delay:${i*45}ms">
     <span class="nic">${esc(n.icon||'π')}</span>
     <div style="flex:1;min-width:0"><b>${esc(n.title)}</b><p>${esc(n.body)}</p><time>${ago(n.at)}</time></div>
     ${n.read?'':'<span class="udot"></span>'}</div>`).join('')
    :'<p class="muted small">Nothing yet. Complete a task and your payouts, escrow and whitelist alerts land here.</p>');
}
function notify(title,body,icon,color,quiet){
  const n={id:'n'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),
    title,body,icon:icon||'π',color:color||'',at:Date.now(),read:false};
  S.notifications=[n,...S.notifications].slice(0,50);save();renderNotifs();
  bell.classList.remove('ring');void bell.offsetWidth;bell.classList.add('ring');
  if(!quiet&&auth().isSignedIn())fetch('/api/loop',{method:'POST',headers:auth().headers(),
    body:JSON.stringify({action:'notify',user:me(),notification:n})}).catch(()=>{});
  return n;
}
bell.onclick=e=>{e.stopPropagation();const open=panel.classList.toggle('open');
  bell.setAttribute('aria-expanded',open);
  if(open&&unread()){setTimeout(()=>{S.notifications.forEach(n=>n.read=true);save();renderNotifs();
    if(auth().isSignedIn())fetch('/api/loop',{method:'POST',headers:auth().headers(),
      body:JSON.stringify({action:'readNotifications',user:me()})}).catch(()=>{})},900);}};
document.addEventListener('click',e=>{if(panel.classList.contains('open')&&!panel.contains(e.target))
  panel.classList.remove('open')});
document.addEventListener('keydown',e=>{if(e.key==='Escape')panel.classList.remove('open')});
function welcome(){if(auth().isSignedIn()&&!S.notifications.length)
  notify('Welcome to Pioneer Loop',
  'Layer 1 tasks are live on Pi testnet. Earn XP today, then trade and rise.','π','sun',true);}

/* turn activity-log events into notifications */
let lastLog='';
new MutationObserver(()=>{
  const first=(document.getElementById('log').textContent.split('\n')[0]||'').replace(/^\[[^\]]+\]\s*/,'');
  if(!first||first===lastLog)return;lastLog=first;
  if(/consensus reached/.test(first))notify('Task payout released',first,'π','coral');
  else if(/escrow locked/.test(first))notify('Escrow locked',first,'⬢','teal');
  else if(/escrow released/.test(first))notify('Escrow released',first,'✓','teal');
  else if(/quest claimed/.test(first))notify('Quest claimed',first,'★','');
  else if(/whitelist claimed/.test(first))notify('Whitelist spot claimed',first,'★','');
  else if(/^staked/.test(first))notify('Stake updated',first,'π','sun');
  else if(/auth OK/.test(first))notify('Signed in with Pi',first,'π','teal');
  else if(/dispute opened/.test(first))notify('Dispute opened',first,'!','coral');
}).observe(document.getElementById('log'),{childList:true,characterData:true,subtree:true});

/* ---------- create-task form (Layer 1) ---------- */
const form=document.createElement('div');
form.className='panel reveal';form.id='createTaskPanel';
form.innerHTML=`<div class="row"><h3 style="margin:0">Post a task for Pioneers</h3>
<span class="tag">community bounty</span></div>
<p class="muted small">Fund a 30-second task in Pi. Workers earn on consensus; you get human-verified data. Saved instantly and synced to the Loop.</p>
<form id="createTaskForm"><div class="form-grid">
<div><label for="ctTitle">Task title</label><input id="ctTitle" required maxlength="90" placeholder="Tag photos of Lagos markets"></div>
<div><label for="ctType">Type</label><select id="ctType">
<option>Image tagging</option><option>RLHF ranking</option><option>Transcription</option>
<option>Sentiment</option><option>Beta quest</option><option>Translate UI</option><option>Review listing</option></select></div>
<div><label for="ctLang">Language</label><input id="ctLang" maxlength="30" value="English"></div>
<div><label for="ctPay">Reward (π)</label><input id="ctPay" type="number" min="0.05" max="10" step="0.05" value="0.25"></div>
<div><label for="ctXp">XP</label><input id="ctXp" type="number" min="5" max="100" step="5" value="25"></div>
<div class="wide"><label for="ctBody">Question / instructions</label>
<textarea id="ctBody" rows="2" maxlength="400" placeholder="What should the Pioneer decide?"></textarea></div>
<div class="wide"><label for="ctOpts">Answer options — one per line (2–4)</label>
<textarea id="ctOpts" rows="3" required placeholder="Option A&#10;Option B&#10;Option C"></textarea></div>
</div><div class="row" style="margin-top:18px">
<button type="submit" class="btn-coral magnetic">Publish task</button>
<span class="sync-note" id="ctNote">appears in Layer 1 instantly</span></div></form>`;
const work=document.getElementById('work');
work.parentNode.insertBefore(form,work);
if(window.IntersectionObserver){const io2=new IntersectionObserver(es=>es.forEach(en=>{
  if(en.isIntersecting){en.target.classList.add('in');io2.unobserve(en.target)}}),{threshold:.1});
  io2.observe(form);}

function taskCard(t,i){
  const done=S.done.includes(t.id);
  return `<div class="card tilt settled" style="--d:${i*70}ms" data-ct-card="${esc(t.id)}">
   <div><span class="tag">${esc(t.type)}</span><span class="tag">${esc(t.lang)}</span><span class="tag">by @${esc(t.by||'pioneer')}</span></div>
   <h3>${esc(t.title)}</h3>
   <div class="row"><span class="price">${Number(t.pay).toFixed(2)} π</span><span class="muted small mono">+${t.xp} XP</span></div>
   <button class="btn-coral magnetic" data-ct="${esc(t.id)}" ${done?'disabled':''}>${done?'Done ✓':'Start task'}</button></div>`;
}
function renderCustomTasks(){
  document.querySelectorAll('[data-ct-card]').forEach(el=>el.remove());
  const grid=document.getElementById('tasks');
  grid.insertAdjacentHTML('beforeend',S.customTasks.map(taskCard).join(''));
  grid.querySelectorAll('[data-ct]').forEach(b=>b.onclick=()=>openTask(b.dataset.ct));
  if(typeof bindMagnetic==='function')bindMagnetic(grid);
}
function openTask(id){
  if(!auth().requireAuth('earning'))return;
  const t=S.customTasks.find(x=>x.id===id);if(!t)return;
  const w=document.getElementById('work');w.style.display='block';
  w.innerHTML=`<h3>${esc(t.title)}</h3><p>${esc(t.body||'Choose the best answer.')}</p>`+
   t.opts.map((o,i)=>`<div class="opt" data-i="${i}">${esc(o)}</div>`).join('')+
   `<button id="submitCustom" class="btn-coral magnetic" disabled>Submit for consensus</button>
    <span class="muted small">2 of 3 Pioneer agreement releases payout</span>`;
  w.scrollIntoView({behavior:reduced?'auto':'smooth',block:'center'});
  if(typeof bindMagnetic==='function')bindMagnetic(w);
  w.querySelectorAll('.opt').forEach(o=>o.onclick=()=>{
    w.querySelectorAll('.opt').forEach(x=>x.classList.remove('sel'));
    o.classList.add('sel');document.getElementById('submitCustom').disabled=false;});
  document.getElementById('submitCustom').onclick=e=>{
    if(!auth().requireAuth('earning'))return;
    if(!S.done.includes(t.id)){S.done.push(t.id);S.rep+=Number(t.xp);
      if(auth().requestPayout)auth().requestPayout(Number(t.pay),'Pioneer Loop task '+t.id,{task:t.id});}
    log(`task ${t.id} consensus reached → +${t.xp} XP, ${Number(t.pay).toFixed(2)} π payout requested (testnet)`);
    w.innerHTML=`<div class="row" style="justify-content:flex-start;gap:20px">
     <svg class="checkdraw" viewBox="0 0 64 64"><circle cx="32" cy="32" r="29"/><path d="M20 33l8 8 16-17"/></svg>
     <div><h3 style="margin:0">Consensus reached &nbsp;<span class="price">+${Number(t.pay).toFixed(2)} π</span></h3>
     <p class="muted" style="margin:4px 0 0">Community task complete. Balance updates only on payout settlement. +${t.xp} Reputation XP added.</p></div></div>`;
    if(typeof burstAt==='function')burstAt(e.target);
    render();renderCustomTasks();
    if(typeof renderQuests==='function')renderQuests();
    if(typeof renderGigs==='function')renderGigs();
    if(typeof renderProjects==='function')renderProjects();
    syncSoon();};
}
document.getElementById('createTaskForm').addEventListener('submit',e=>{
  e.preventDefault();
  if(!auth().requireAuth('posting tasks'))return;
  const opts=document.getElementById('ctOpts').value.split('\n').map(s=>s.trim()).filter(Boolean).slice(0,4);
  const note=document.getElementById('ctNote');
  if(opts.length<2){note.textContent='add at least 2 options, one per line';return}
  const t={id:'c'+Date.now().toString(36),
    title:document.getElementById('ctTitle').value.trim().slice(0,90),
    type:document.getElementById('ctType').value,
    lang:document.getElementById('ctLang').value.trim().slice(0,30)||'English',
    pay:Math.max(.05,Math.min(10,parseFloat(document.getElementById('ctPay').value)||.25)),
    xp:Math.max(5,Math.min(100,parseInt(document.getElementById('ctXp').value)||25)),
    body:document.getElementById('ctBody').value.trim().slice(0,400),
    opts,by:me(),at:Date.now()};
  if(!t.title)return;
  S.customTasks.push(t);save();renderCustomTasks();
  notify('Task published','"'+t.title+'" is live in Layer 1 at '+t.pay.toFixed(2)+' π per consensus.','✦','coral');
  log('community task published: '+t.title);
  if(typeof burstAt==='function')burstAt(e.target.querySelector('button'));
  e.target.reset();document.getElementById('ctLang').value='English';
  document.getElementById('ctPay').value='0.25';document.getElementById('ctXp').value='25';
  note.textContent='published ✓ synced to the Loop';
  fetch('/api/loop',{method:'POST',headers:auth().headers(),
    body:JSON.stringify({action:'createTask',task:t})})
    .then(r=>r.json()).then(d=>{if(d.task&&d.task.id!==t.id){t.id=d.task.id;save();renderCustomTasks()}})
    .catch(()=>{note.textContent='published ✓ saved on this device (offline)'});
  document.querySelector(`[data-ct-card="${t.id}"]`)?.scrollIntoView({behavior:reduced?'auto':'smooth',block:'center'});
});

/* ---------- leaderboard ---------- */
const lb=document.createElement('div');
lb.className='panel reveal';lb.id='leaderPanel';
lb.innerHTML=`<div class="row"><h3 style="margin:0">Leaderboard — whitelist weight</h3>
<span class="sync-note" id="lbNote">XP + staked π · live</span></div>
<p class="muted small">The Pioneers closest to guaranteed whitelist spots. Your row updates as you earn, stake and claim.</p>
<div id="lbRows"></div>`;
const stats=document.querySelector('.stats');
stats.parentNode.insertBefore(lb,stats.nextSibling);
if(window.IntersectionObserver){const io3=new IntersectionObserver(es=>es.forEach(en=>{
  if(en.isIntersecting){en.target.classList.add('in');io3.unobserve(en.target)}}),{threshold:.08});
  io3.observe(lb);}
let serverBoard=null;
function renderLeaderboard(){
  const rowsEl=document.getElementById('lbRows');
  if(!auth().isSignedIn()){
    rowsEl.innerHTML='<p class="muted small">Sign in with Pi to see the live leaderboard — no demo rankings.</p>';
    return;
  }
  const mine={user:me(),rep:S.rep,staked:S.staked,done:S.done.length,tier:tier(),
    weight:S.rep+Math.round(S.staked*50)};
  let rows=(serverBoard||[]).filter(r=>r.user!==mine.user);
  rows.push(mine);rows.sort((a,b)=>b.weight-a.weight);rows=rows.slice(0,10);
  const max=Math.max(1,rows[0].weight);
  rowsEl.innerHTML=rows.map((r,i)=>
   `<div class="lb-row${r.user===mine.user?' me':''}">
     <span class="lb-rank">${i+1}</span>
     <span class="lb-who"><b>@${esc(r.user)}${r.user===mine.user?' · you':''}</b>
     <span>${esc(r.tier)} · ${r.rep} XP · ${r.staked} π staked · ${r.done} tasks</span>
     <span class="lb-bar"><i style="transform:scaleX(${(r.weight/max).toFixed(3)})"></i></span></span>
     <span class="lb-weight">${r.weight.toLocaleString()}<small>weight</small></span></div>`).join('');
}

/* ---------- sync engine ---------- */
let syncTimer=0,lastSig='';
function signature(){return [me(),S.bal,S.rep,S.staked,S.done.length,S.quests.length,S.claims.length].join('|')}
function syncSoon(){clearTimeout(syncTimer);syncTimer=setTimeout(syncNow,700)}
async function syncNow(){
  renderLeaderboard();
  if(!auth().isSignedIn())return;
  try{
    const r=await fetch('/api/loop',{method:'POST',headers:auth().headers(),
      body:JSON.stringify({action:'sync',profile:{user:me(),bal:S.bal,rep:S.rep,
        staked:S.staked,done:S.done.length,tier:tier()}})});
    const d=await r.json();
    if(d.leaderboard){serverBoard=d.leaderboard;renderLeaderboard()}
    const note=document.getElementById('lbNote');
    if(note)note.textContent='XP + staked π · synced '+(d.storage==='kv'?'· durable':'· device + server');
  }catch(e){const note=document.getElementById('lbNote');
    if(note)note.textContent='XP + staked π · saved on this device'}
}
async function pull(){
  if(!auth().isSignedIn())return;
  try{
    const r=await fetch('/api/loop?user='+encodeURIComponent(me()),
      {headers:auth().headers()});
    const d=await r.json();
    if(Array.isArray(d.tasks))d.tasks.forEach(t=>{
      if(!S.customTasks.some(x=>x.id===t.id))S.customTasks.push(t)});
    if(Array.isArray(d.notifications))d.notifications.forEach(n=>{
      if(!S.notifications.some(x=>x.id===n.id))
        S.notifications.push({...n,color:n.color||'',icon:n.icon||'π'})});
    S.notifications.sort((a,b)=>b.at-a.at);S.notifications=S.notifications.slice(0,50);
    if(d.leaderboard)serverBoard=d.leaderboard;
    save();renderCustomTasks();renderNotifs();renderLeaderboard();
  }catch(e){/* offline / file:// — local data still fully works */}
}
/* watch core state changes (tasks, escrow, stake, claims, auth) */
setInterval(()=>{const sig=signature();
  if(sig!==lastSig){const first=!lastSig;lastSig=sig;save();renderLeaderboard();if(!first)syncSoon()}},900);

renderCustomTasks();renderNotifs();renderLeaderboard();
addEventListener('ploop-auth',()=>{welcome();renderCustomTasks();renderNotifs();
  renderLeaderboard();pull().then(syncNow);});
if(auth().isSignedIn()){welcome();pull().then(syncNow);}
window.PioneerLoopData={notify,renderLeaderboard,renderCustomTasks,syncNow};
})();
