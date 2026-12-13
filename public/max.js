/* Pioneer Loop MAX — GLSL shader sky · Anime.js kinetic type · Matter.js physics vault
   · D3 reputation gauge · p5 flow-field · WebAudio chimes. Libraries vendored from
   ~/workspace/tools (three/animejs/matter-js/d3/p5), no CDN. */
(function(){
'use strict';
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const $=id=>document.getElementById(id);

/* ---------- inject MAX panels ---------- */
const stats=document.querySelector('.stats');
if(stats)stats.insertAdjacentHTML('afterend',
`<div class="max-panel reveal" id="gaugePanel"><span class="max-tag">D3 · LIVE REPUTATION ENGINE</span>
<h3>Your loop, measured</h3><p class="muted small" style="margin:0 0 8px">Every task, escrow release and stake moves this gauge in real time. Whitelist weight is not a promise — watch it grow.</p>
<div id="gaugeWrap"><svg id="d3gauge" viewBox="0 0 220 220" role="img" aria-label="Whitelist weight gauge"></svg>
<div>
<div class="row"><span class="small mono muted">REPUTATION XP</span><b id="gXp">0</b></div><div class="gauge-bar"><i id="gXpBar" style="background:linear-gradient(90deg,#ff4d3d,#ffb300)"></i></div>
<div class="row"><span class="small mono muted">STAKED π</span><b id="gStake">0 π</b></div><div class="gauge-bar"><i id="gStakeBar" style="background:linear-gradient(90deg,#00a58f,#0284c7)"></i></div>
<div class="row"><span class="small mono muted">LOOP COMPLETION</span><b id="gLoop">0%</b></div><div class="gauge-bar"><i id="gLoopBar" style="background:linear-gradient(90deg,#7c3aed,#ec4899)"></i></div>
</div></div></div>`);

const earnHead=document.querySelector('#earn .sec-head');
if(earnHead)earnHead.insertAdjacentHTML('afterend',
`<div class="max-panel reveal"><span class="max-tag">p5.js · GENERATIVE FLOW</span>
<h3>The Pioneer current</h3><p class="muted small" style="margin:0 0 14px">Thousands of Pioneers, one current. Move your pointer through it — tasks, translations and beta tests flowing into verified reputation.</p>
<div id="p5flow"></div></div>`);

const rise=$('rise');
if(rise)rise.insertAdjacentHTML('beforeend',
`<div class="max-panel reveal"><span class="max-tag">MATTER.JS · PHYSICS VAULT</span>
<h3>Drop π into the vault</h3><p class="muted small" style="margin:0 0 14px">Real physics, real weight. Drag the coins, throw them, stack your stake. Every payout and stake in the app drops a coin here too.</p>
<div id="vaultBox" aria-label="Interactive physics vault of Pi coins"></div>
<div class="row" style="margin-top:16px"><button id="dropCoin" class="btn-violet magnetic">Drop a π coin</button>
<span class="small mono muted" id="vaultCount">0 coins in the vault</span></div></div>`);

const footer=document.querySelector('footer');
if(footer)footer.insertAdjacentHTML('beforebegin',
`<div id="finale"><div class="big-pi">π</div>
<h2>Your loop starts today.</h2>
<p>Earn in 30 seconds. Trade with escrow confidence. Rise into the launches everyone else will queue for. One Pioneer, one reputation, compounding daily.</p>
<button class="magnetic" onclick="goLayer('earn')">Start Layer 1 — it's free</button></div>`);

document.body.insertAdjacentHTML('beforeend','<button id="soundBtn" aria-label="Toggle sound" title="Sound on/off">♪</button>');
if(window.bindMagnetic)bindMagnetic(document);

/* ---------- GLSL shader sky (raw WebGL, fbm aurora + pointer ripple) ---------- */
(function shaderSky(){
  if(reduced)return;
  const cv=document.createElement('canvas');cv.id='shaderBg';document.body.prepend(cv);
  const gl=cv.getContext('webgl',{alpha:false,antialias:false});if(!gl){cv.remove();return}
  const vs='attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
  const fs=`precision highp float;uniform vec2 R;uniform float T;uniform vec2 M;uniform float S;
  float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
  float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
  float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<3;i++){v+=a*noise(p);p=p*2.03+vec2(11.3,7.7);a*=.5;}return v;}
  void main(){vec2 uv=gl_FragCoord.xy/R;vec2 p=uv;p.x*=R.x/R.y;
    float t=T*.045;
    vec2 q=vec2(fbm(p*2.2+t),fbm(p*2.2-t+5.2));
    vec2 r=vec2(fbm(p*2.2+2.6*q+vec2(1.7,9.2)+t*1.4),fbm(p*2.2+2.6*q+vec2(8.3,2.8)-t*1.2));
    float f=fbm(p*2.2+2.8*r);
    float d=distance(uv,M);float ripple=sin(d*46.-T*2.6)*exp(-d*4.5)*.06;
    f+=ripple;
    vec3 cream=vec3(1.,.99,.965),coral=vec3(1.,.55,.42),sun=vec3(1.,.78,.30),
         teal=vec3(.25,.85,.72),violet=vec3(.62,.45,1.),pink=vec3(1.,.55,.80);
    vec3 col=cream;
    col=mix(col,sun,smoothstep(.35,.85,f)*.55);
    col=mix(col,coral,smoothstep(.45,.95,length(q))*.50);
    col=mix(col,teal,smoothstep(.40,.90,r.x)*.42);
    col=mix(col,violet,smoothstep(.45,.95,r.y)*.40*(.6+.4*sin(S*3.14159)));
    col=mix(col,pink,smoothstep(.62,1.05,f)*.35);
    col=mix(cream,col,.82);
    gl_FragColor=vec4(col,1.);}`;
  function sh(type,src){const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);return s}
  const prog=gl.createProgram();
  gl.attachShader(prog,sh(gl.VERTEX_SHADER,vs));gl.attachShader(prog,sh(gl.FRAGMENT_SHADER,fs));
  gl.linkProgram(prog);gl.useProgram(prog);
  const buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
  const loc=gl.getAttribLocation(prog,'p');gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,2,gl.FLOAT,false,0,0);
  const uR=gl.getUniformLocation(prog,'R'),uT=gl.getUniformLocation(prog,'T'),
        uM=gl.getUniformLocation(prog,'M'),uS=gl.getUniformLocation(prog,'S');
  let mx=.7,my=.7,tx=.7,ty=.7;
  addEventListener('pointermove',e=>{tx=e.clientX/innerWidth;ty=1-e.clientY/innerHeight},{passive:true});
  function size(){const d=Math.min(1.25,devicePixelRatio||1);
    cv.width=innerWidth*d*.42;cv.height=innerHeight*d*.42;gl.viewport(0,0,cv.width,cv.height)}
  size();addEventListener('resize',size);
  let lastT=0;
  (function frame(t){
    requestAnimationFrame(frame);
    if(document.hidden||document.body.classList.contains('minfx'))return;
    const dt=Math.min(50,t-lastT);lastT=t;
    const k=1-Math.exp(-dt*.004);mx+=(tx-mx)*k;my+=(ty-my)*k;
    const h=document.documentElement.scrollHeight-innerHeight;
    gl.uniform2f(uR,cv.width,cv.height);gl.uniform1f(uT,t*.001);
    gl.uniform2f(uM,mx,my);gl.uniform1f(uS,h>0?scrollY/h:0);
    gl.drawArrays(gl.TRIANGLES,0,3);
  })(0);
})();

/* ---------- Anime.js kinetic type + entrance choreography ---------- */
(function kinetic(){
  if(!window.anime||reduced)return;
  const A=window.anime;
  document.querySelectorAll('.hero h1 .line>span').forEach(span=>{
    const text=span.textContent;span.textContent='';
    [...text].forEach(ch=>{const s=document.createElement('span');s.className='ch';s.textContent=ch;span.appendChild(s)});
  });
  A.animate('.hero h1 .ch',{
    y:[{from:90},{to:0}],rotate:[{from:14},{to:0}],opacity:[0,1],
    delay:A.stagger(46,{from:'first'}),duration:1150,ease:'outElastic(1,.62)'});
  document.querySelectorAll('.hero h1 .line').forEach(line=>{
    line.addEventListener('pointerenter',()=>{
      A.animate(line.querySelectorAll('.ch'),{y:[0,-26,0],rotate:[0,-6,0],
        delay:A.stagger(38),duration:620,ease:'outElastic(1,.5)'});
    });
  });
  A.animate('.float-card',{y:[0,-14],rotate:[-1.5,1.5],duration:2600,
    delay:A.stagger(420),loop:true,alternate:true,ease:'inOutSine'});
  A.animate('.stage',{y:[70,0],opacity:[0,1],rotate:[1.2,0],
    delay:A.stagger(140),duration:1050,ease:'outExpo'});
})();

/* ---------- D3 live reputation gauge ---------- */
(function gauge(){
  if(!window.d3)return;
  const svg=d3.select('#d3gauge');if(svg.empty())return;
  const g=svg.append('g').attr('transform','translate(110,110)');
  const arc=d3.arc().innerRadius(82).outerRadius(100).cornerRadius(9).startAngle(-Math.PI*.75);
  const grad=svg.append('defs').append('linearGradient').attr('id','gaugeGrad')
    .attr('x1','0%').attr('y1','0%').attr('x2','100%').attr('y2','100%');
  [['0%','#ff4d3d'],['35%','#ffb300'],['65%','#00a58f'],['100%','#7c3aed']]
    .forEach(([o,c])=>grad.append('stop').attr('offset',o).attr('stop-color',c));
  g.append('path').attr('d',arc({endAngle:Math.PI*.75})).attr('fill','#f0e9db');
  const fg=g.append('path').attr('fill','url(#gaugeGrad)');
  const num=g.append('text').attr('text-anchor','middle').attr('dy','2')
    .attr('font-size','44').attr('font-weight','900').attr('fill','#16102e').text('0');
  g.append('text').attr('text-anchor','middle').attr('dy','28')
    .attr('font-size','12').attr('font-family','monospace').attr('fill','#7d759c').text('WHITELIST WEIGHT');
  let cur=0,lastWeight=-1;
  function update(){
    let S={};try{S=JSON.parse(localStorage.getItem('ploop')||'{}')}catch(e){}
    const rep=S.rep||0,staked=S.staked||0,weight=rep+Math.round(staked*50);
    const loop=Math.min(100,Math.round(((S.done||[]).length/7+(S.quests||[]).length/4+(S.claims||[]).length/3)/3*100));
    if(weight===lastWeight&&cur>0)return; lastWeight=weight;
    const target=Math.min(1,weight/400);
    const obj={v:cur};
    if(window.anime&&!reduced){
      anime.animate(obj,{v:target,duration:1100,ease:'outExpo',onUpdate:()=>{
        fg.attr('d',arc({endAngle:-Math.PI*.75+obj.v*Math.PI*1.5}));
        num.text(Math.round(weight*Math.min(1,obj.v/Math.max(target,.001)||1)));
      }});
    }else{fg.attr('d',arc({endAngle:-Math.PI*.75+target*Math.PI*1.5}));num.text(weight)}
    cur=target;
    $('gXp').textContent=rep+' XP';$('gXpBar').style.transform=`scaleX(${Math.min(1,rep/300)})`;
    $('gStake').textContent=staked+' π';$('gStakeBar').style.transform=`scaleX(${Math.min(1,staked/10)})`;
    $('gLoop').textContent=loop+'%';$('gLoopBar').style.transform=`scaleX(${loop/100})`;
  }
  update();setInterval(update,2000);
  addEventListener('click',()=>setTimeout(update,350));
})();

/* ---------- Matter.js physics vault ---------- */
window.__dropVaultCoin=null;
(function vault(){
  const box=$('vaultBox');if(!box||!window.Matter)return;
  const {Engine,Bodies,Body,Composite,Mouse,MouseConstraint}=Matter;
  const engine=Engine.create({enableSleeping:true});
  engine.gravity.y=1.15;
  let W=box.clientWidth,H=box.clientHeight;
  const wallOpts={isStatic:true,friction:.6,restitution:.35};
  let walls=[];
  function buildWalls(){
    walls.forEach(w=>Composite.remove(engine.world,w));
    walls=[Bodies.rectangle(W/2,H+110,W*3,220,wallOpts),
           Bodies.rectangle(-110,H/2,220,H*4,wallOpts),
           Bodies.rectangle(W+110,H/2,220,H*4,wallOpts)];
    Composite.add(engine.world,walls);
  }
  buildWalls();
  const coins=[];const classes=['','v','t','c'];
  function drop(x){
    if(coins.length>=42){const old=coins.shift();Composite.remove(engine.world,old.body);old.el.remove()}
    const el=document.createElement('div');
    el.className='coin-body '+classes[coins.length%4];el.textContent='π';
    box.appendChild(el);
    const body=Bodies.circle(x??(40+Math.random()*(W-80)),-40,26,
      {restitution:.62,friction:.35,frictionAir:.012,density:.0016});
    Body.setAngularVelocity(body,(Math.random()-.5)*.35);
    Composite.add(engine.world,body);
    coins.push({body,el});
    $('vaultCount').textContent=coins.length+' coins in the vault';
  }
  window.__dropVaultCoin=()=>drop();
  $('dropCoin').onclick=e=>{drop();if(window.burstAt)burstAt(e.target)};
  const mouse=Mouse.create(box);
  const mc=MouseConstraint.create(engine,{mouse,constraint:{stiffness:.22,render:{visible:false}}});
  Composite.add(engine.world,mc);
  mouse.element.removeEventListener('mousewheel',mouse.mousewheel);
  mouse.element.removeEventListener('DOMMouseScroll',mouse.mousewheel);
  let started=false;
  new IntersectionObserver((es,o)=>{if(es[0].isIntersecting&&!started){
    started=true;o.disconnect();
    for(let i=0;i<9;i++)setTimeout(()=>drop(),i*190);
  }},{threshold:.25}).observe(box);
  addEventListener('resize',()=>{W=box.clientWidth;H=box.clientHeight;buildWalls()});
  let vaultVisible=false,lastT=performance.now(),acc=0;
  new IntersectionObserver(es=>{vaultVisible=es[0].isIntersecting;lastT=performance.now()}).observe(box);
  (function loop(now){
    requestAnimationFrame(loop);
    if(!vaultVisible||document.hidden)return;
    acc+=Math.min(50,(now||performance.now())-lastT);lastT=now||performance.now();
    let steps=0;
    while(acc>=1000/60&&steps<3){Engine.update(engine,1000/60);acc-=1000/60;steps++}
    if(acc>1000/60)acc=0;
    for(const {body,el} of coins){
      if(body.isSleeping&&el.dataset.slept)continue;
      el.dataset.slept=body.isSleeping?'1':'';
      el.style.transform=`translate3d(${(body.position.x-26).toFixed(1)}px,${(body.position.y-26).toFixed(1)}px,0) rotate(${body.angle.toFixed(3)}rad)`;
    }
  })();
})();

/* ---------- p5 flow-field (lazy) ---------- */
(function flow(){
  const host=$('p5flow');if(!host||reduced)return;
  let started=false;
  new IntersectionObserver((es,o)=>{
    if(!es[0].isIntersecting||started)return;started=true;o.disconnect();
    const s=document.createElement('script');s.src='vendor/p5.min.js';
    s.onload=()=>{
      new p5(p=>{
        let parts=[];const cols=['#ff6a55','#ffb300','#2ee6c8','#38bdf8','#c4b0ff','#ff8fc7'];
        p.setup=()=>{p.pixelDensity(1);const c=p.createCanvas(host.clientWidth,170);c.parent(host);
          p.background(22,16,46);
          for(let i=0;i<220;i++)parts.push({x:p.random(p.width),y:p.random(p.height),
            c:cols[i%cols.length],s:p.random(1,2.6)});};
        p.draw=()=>{
          p.noStroke();p.fill(22,16,46,9);p.rect(0,0,p.width,p.height);
          const t=p.frameCount*.0035;
          for(const q of parts){
            const a=p.noise(q.x*.0035,q.y*.0035,t)*p.TWO_PI*2.2;
            const mx=p.mouseX,my=p.mouseY,dx=q.x-mx,dy=q.y-my,d2=dx*dx+dy*dy;
            if(d2<9000&&mx>0){q.x+=dx/Math.sqrt(d2+1)*2.4;q.y+=dy/Math.sqrt(d2+1)*2.4}
            q.x+=Math.cos(a)*1.7;q.y+=Math.sin(a)*1.7;
            if(q.x<0||q.x>p.width||q.y<0||q.y>p.height){q.x=p.random(p.width);q.y=p.random(p.height)}
            p.fill(q.c);p.circle(q.x,q.y,q.s*2.1);
          }
        };
        p.windowResized=()=>p.resizeCanvas(host.clientWidth,170);
        new IntersectionObserver(es=>{es[0].isIntersecting?p.loop():p.noLoop()}).observe(host);
      });
    };
    document.body.appendChild(s);
  },{threshold:.2}).observe(host);
})();

/* ---------- WebAudio chime + coin drop hook + cursor trail ---------- */
(function extras(){
  let ctx=null,sound=true;
  $('soundBtn').onclick=e=>{sound=!sound;e.target.textContent=sound?'♪':'∅';
    e.target.style.opacity=sound?1:.5};
  function chime(){
    if(!sound||reduced)return;
    try{
      ctx=ctx||new (window.AudioContext||window.webkitAudioContext)();
      if(ctx.state==='suspended')ctx.resume();
      [659.25,830.61,987.77,1318.51].forEach((f,i)=>{
        const o=ctx.createOscillator(),g=ctx.createGain();
        o.type='sine';o.frequency.value=f;
        const t=ctx.currentTime+i*.085;
        g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.14,t+.02);
        g.gain.exponentialRampToValueAtTime(.0001,t+.65);
        o.connect(g).connect(ctx.destination);o.start(t);o.stop(t+.7);
      });
    }catch(e){}
  }
  document.addEventListener('click',e=>{
    if(e.target.closest('#submitTask,[data-rel],[data-q],[data-claim],#stakeBtn,#stakeBtn2,[data-gig]')){
      setTimeout(()=>{chime();if(window.__dropVaultCoin)window.__dropVaultCoin()},420);
    }
  });
  if(reduced||!matchMedia('(pointer:fine)').matches)return;
  let last=0;const glyphs=['π','✦','●'],cols=['#ff4d3d','#ffb300','#00a58f','#7c3aed','#ec4899'];
  addEventListener('pointermove',e=>{
    const now=performance.now();if(now-last<96)return;last=now;
    const s=document.createElement('span');s.className='trail';
    s.textContent=glyphs[Math.floor(Math.random()*3)];
    s.style.cssText=`left:${e.clientX}px;top:${e.clientY}px;color:${cols[Math.floor(Math.random()*5)]};font-size:${9+Math.random()*10}px`;
    document.body.appendChild(s);
    s.animate([{transform:'translate(-50%,-50%) scale(1)',opacity:.9},
      {transform:`translate(calc(-50% + ${(Math.random()-.5)*46}px),calc(-50% - ${34+Math.random()*42}px)) rotate(${(Math.random()-.5)*180}deg) scale(.3)`,opacity:0}],
      {duration:780,easing:'cubic-bezier(.22,1,.36,1)'}).onfinish=()=>s.remove();
  },{passive:true});
})();

/* reveal injected panels */
const io=new IntersectionObserver(es=>es.forEach(en=>{
  if(en.isIntersecting){en.target.classList.add('in');io.unobserve(en.target)}
}),{threshold:.1});
document.querySelectorAll('.max-panel,#finale').forEach(el=>{
  el.classList.add('reveal');io.observe(el);
});
})();
