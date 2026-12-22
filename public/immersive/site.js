(()=>{
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)), lerp=(a,b,t)=>a+(b-a)*t;
const ease=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2, out=t=>1-Math.pow(1-t,3);
const fmt=n=>Math.round(n).toLocaleString('en-US');
const splitWords=(el)=>{let i=0;const walk=n=>{[...n.childNodes].forEach(c=>{if(c.nodeType===3){const f=document.createDocumentFragment();c.textContent.split(/(\s+)/).forEach(w=>{if(!w)return;if(/^\s+$/.test(w)){f.append(' ');return}const s=document.createElement('span');s.className='w';s.style.setProperty('--i',i++);s.textContent=w;f.append(s)});c.replaceWith(f)}else walk(c)})};walk(el);return [...el.querySelectorAll('.w')]};

/* ---------- glide: one eased scroll used by the hero, the nav and the buttons ---------- */
let glide=null;
function glideY(y1,ms,lin){
  const y0=scrollY,t0=performance.now();
  if(Math.abs(y1-y0)<2)return;
  ms=ms||clamp(Math.abs(y1-y0)*.7,600,1500);glide=true;
  const step=now=>{if(!glide)return;const t=clamp((now-t0)/ms),e=lin==='out'?1-Math.pow(1-t,3):lin?-(Math.cos(Math.PI*t)-1)/2:t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;scrollTo(0,lerp(y0,y1,e));if(t<1)requestAnimationFrame(step);else glide=null};
  requestAnimationFrame(step);
}
const stopGlide=()=>{glide=null};
addEventListener('wheel',stopGlide,{passive:true});addEventListener('touchstart',stopGlide,{passive:true});
addEventListener('keydown',e=>{if(['ArrowUp','ArrowDown','PageUp','PageDown','Home','End',' '].includes(e.key))stopGlide()});
addEventListener('pointerdown',e=>{if(e.target===document.documentElement)stopGlide()});
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;

/* ---------- hero: the wall ---------- */
// The wall, left to right and top to bottom: a century of office work in one row, today's enterprise in the next two,
// then the agentic enterprise: the same office, emptying, its screens still on (crops of Christina's clip2.mp4). CREDITS.md lists every source.
// [clip and poster name, label, agent?]
const TILES=[
  ['s01','1910'],['s03','1932'],['s07','1951'],['s13','1986'],['s16','2002'],
  ['s19','2019'],['s20','2020'],['s21','2020'],['s22','2020'],['s23','2020'],
  ['s24','2022'],['n01','Today'],['n02','Today'],['n03','Today'],['n04','Today'],
  ['a10','Today',1],['a16','Today',1],['a12','Today',1],['a17','Today',1],['a11','Today',1],
  ['a15','Today',1],['a18','Today',1],['a01','Today',1],['a05','Today',1]];
const N=TILES.length, FIRST_AGENT=TILES.findIndex(t=>t[2]);
const poster=id=>`/agentco/immersive/assets/posters/${id}.${id[0]==='s'?'webp':'jpg'}`;
// rows come from the repo's assets/data/leaderboard.js: its first metric ranks the rows and is the solid bar,
// a second one (if given) the faint bar behind it and its own column; `scale` is the score at the end of the track.
// A row with three numbers [score, lo, hi] carries an interval: an error bar over its bar and the bounds in the last column
const LBD=window.LEADERBOARD||{rows:[]},LBMS=(LBD.metrics&&LBD.metrics.length?LBD.metrics:['pass@1']).slice(0,2),LBM=LBMS[0],LB2=LBMS[1],LBX=+LBD.scale||100;
const score=(r,m)=>((r.scores||{})[m]||[0])[0];
const ciOf=r=>{const s=(r.scores||{})[LBM]||[];return s.length>2&&isFinite(s[1])&&isFinite(s[2])?[+s[1],+s[2]]:null};
const suffix=r=>[r.agent?`(${r.agent})`:'',r.effort||''].filter(Boolean).join(' '); // "(Agent) effort": the rest of the row's name
const MODELS=(LBD.rows||[]).map(r=>[r.model,score(r,LBM),LB2?score(r,LB2):null,ciOf(r),suffix(r)]).sort((x,y)=>y[1]-x[1]);
const HASCI=MODELS.some(m=>m[3]),f1=v=>(+v).toFixed(1),u01=x=>Math.min(1,Math.max(0,x));
const metricName=m=>m.charAt(0).toUpperCase()+m.slice(1),escH=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const wall=$('#wall'),agent=$('#agent'),seed=$('#seed'),res=$('#res'),head=$('#head'),veil=$('#veil'),cue=$('#cue'),sign=$('#sign'),years=$('#years'),track=$('#track'),stage=$('#stage');
// the board's Cost Frontier tab (cost.js): on a switch to it, a mark flies from each row to its point on the chart
const cost=$('#cost'),flyEl=$('#fly'),CV=(cost&&flyEl&&window.COSTVIZ)||null;
if(CV)CV.driven=true;else{const tl=$('#res .tabs');if(tl)tl.hidden=true}
splitWords($('#h1'));
const tiles=[];
for(let i=0;i<N;i++){
  const [id,label,ag]=TILES[i],t=document.createElement('div');t.className=ag?'t ag':'t';
  t.innerHTML=`<div class="i" style="background-image:url(${poster(id)})"><span class="y">${ag?'<i class="tri"></i>':''}${label}</span></div>`;
  wall.appendChild(t);tiles.push({el:t,inner:t.firstChild,id,video:null,a:null,b:null});
}
const LG=window.LOGOS||null; // the makers' marks (logos.js)
const rowEls=MODELS.map(([name,k,k2,ci,ag],i)=>{
  const r=document.createElement('div');r.className='r';
  // the error bar spans lo to hi on the track: light, and dark where it crosses the bar (--at: where the bar ends along it)
  const w=ci&&ci[1]>ci[0]?`<i class="w" style="left:${(u01(ci[0]/LBX)*100).toFixed(3)}%;width:${((u01(ci[1]/LBX)-u01(ci[0]/LBX))*100).toFixed(3)}%;--at:${(u01((k-ci[0])/(ci[1]-ci[0]))*100).toFixed(2)}%"><i></i><i></i></i>`:'';
  r.innerHTML=`<span class="n">${String(i+1).padStart(2,'0')}</span><span class="nm">${LG?LG.svg(name):''}<span class="mn">${escH(name)}</span>${ag?` <span class="ag">${escH(ag)}</span>`:''}</span><span class="tr">${k2!=null?'<i class="b b2"></i>':''}<i class="b b1"></i>${w}</span><span class="v">0.0%</span>${LB2?'<span class="v v2">0.0%</span>':''}${HASCI?`<span class="v ci">${ci?f1(ci[0])+'–'+f1(ci[1]):''}</span>`:''}`;
  $('#rows').appendChild(r);
  return {el:r,bar:r.querySelector('.b1'),bar2:r.querySelector('.b2'),w:r.querySelector('.w'),wo:'',val:r.querySelector('.v'),val2:r.querySelector('.v2'),pct:k,pct2:k2,last:-1,last2:-1};
});
if(!rowEls.length)$('#rows').innerHTML='<p class="none">Results publish at launch.</p>';
else{// column heads: the track's scale in quarters, then the metrics
  if(LB2)res.classList.add('two');
  if(HASCI)res.classList.add('ci');
  if(MODELS.some(m=>m[4]))res.classList.add('ag');
  // the key under the board names what the data carries: a second metric, the interval
  const key=$('#res .foot .key');
  if(key&&LB2)key.insertAdjacentHTML('beforeend','<em><i class="k k2"></i>Pass@3: right in any of three tries</em>');
  if(key&&HASCI)key.insertAdjacentHTML('beforeend',`<em><i class="kw"></i>${escH(LBD.interval||'Interval')}</em>`);
  const h=document.createElement('div');h.className='r hd';h.setAttribute('aria-hidden','true');
  h.innerHTML=`<span class="n">#</span><span class="nm">Model</span><span class="tr ax">${[0,1,2,3,4].map(q=>`<i style="left:${q*25}%">${+(LBX*q/4).toFixed(1)}${q===4?'%':''}</i>`).join('')}</span><span class="v">${metricName(LBM)}</span>${LB2?`<span class="v v2">${metricName(LB2)}</span>`:''}${HASCI?'<span class="v ci">Interval</span>':''}`;
  $('#rows').before(h);
}
// the AgentEnv tag only follows its link once the board is open; before that a click opens the board like the rest of the tile
$('#res a.built').addEventListener('click',e=>{if(target<.98)e.preventDefault();else e.stopPropagation()});
if(CV)rowEls.forEach((r,i)=>{r.name=MODELS[i][0];r.fd=document.createElement('i');r.fd.className=i?'fd':'fd lead';r.fd.innerHTML=LG?LG.svg(r.name):'';r.fon=false;flyEl.appendChild(r.fd)});
let W=0,H=0,A0,A1,dist=1;
function layout(){
  W=stage.clientWidth;H=stage.clientHeight;
  const m=Math.max(20,W*.04,(W-1320)/2),portrait=W/H<.8,phone=portrait&&W<=640,cols=portrait?3:5,rowsN=portrait?9:5,tw=W/cols,th=H/rowsN;
  const perRow=portrait?12:24,sRows=N/perRow,sw=(W-2*m)/perRow,s=sw/tw,sh=th*s,sy=72;
  tiles.forEach((t,i)=>{
    t.el.style.width=tw+'px';t.el.style.height=th+'px';
    const c=i%cols,r=Math.floor(i/cols);
    t.a={x:c*tw,y:r*th};t.b={x:m+(i%perRow)*sw,y:sy+Math.floor(i/perRow)*sh,s};
    t.inner.style.setProperty('--ox',c===0?'0%':c===cols-1?'100%':'50%');
    t.inner.style.setProperty('--oy',r===0?'0%':r>=rowsN-2?'100%':'50%');
    t.el.classList.toggle('mid',portrait?(r===3||r===4):r===2);
  });
  const sb=sy+sh*sRows;
  years.style.left=m+'px';years.style.width=(W-2*m)+'px';years.style.top=(sb+10)+'px';
  {const now=years.querySelector('.now');if(now){now.hidden=portrait;now.style.left=(FIRST_AGENT*sw)+'px'}}
  A0=portrait?{x:1,y:8*th+1,w:tw*cols-2,h:th-2}:{x:4*tw+1,y:4*th+1,w:tw-2,h:th-2};
  // a phone has no years line under the strip (site.css), so the panel starts right under it and runs nearly to the foot
  const py=sb+(phone?12:44);A1={x:m,y:py,w:W-2*m,h:H-py-(phone?10:Math.min(m,56))};
  res.style.width=A1.w+'px';res.style.height=A1.h+'px';
  dist=track.offsetHeight-H;
  if(CV){flyEl.style.clipPath=`inset(${A1.y}px ${W-A1.x-A1.w}px ${H-A1.y-A1.h}px ${A1.x}px)`;if(!cost.hidden)CV.layout()}
  draw(cur,true);moreRows();
}
// on a short phone the rows and the cost chart scroll inside the panel: .more fades the foot of each while there is more below
const moreBoxes=[$('#rows'),$('#cost')];function moreRows(){moreBoxes.forEach(b=>b.classList.toggle('more',b.scrollHeight-b.clientHeight-b.scrollTop>3))}
moreBoxes.forEach(b=>{b.addEventListener('scroll',moreRows,{passive:true});if(window.ResizeObserver)new ResizeObserver(moreRows).observe(b)});
let cur=0,target=0,lastP=-1,openState=false;
// p: the wall opens into the leaderboard
function draw(p,force){
  if(!force&&Math.abs(p-lastP)<.0002)return;lastP=p;
  for(let i=0;i<N;i++){
    const t=tiles[i],e=ease(clamp((p-.03-i/(N-1)*.18)/.5));
    t.el.style.transform=`translate3d(${lerp(t.a.x,t.b.x,e).toFixed(2)}px,${lerp(t.a.y,t.b.y,e).toFixed(2)}px,0) scale(${lerp(1,t.b.s,e).toFixed(4)})`;
  }
  wall.style.setProperty('--dim',(.55*(1-clamp((p-.1)/.5))).toFixed(3));
  wall.style.setProperty('--yo',(1-clamp(p/.25)).toFixed(3));
  wall.style.setProperty('--hs',lerp(1.12,2.2,clamp((p-.5)/.4)).toFixed(2));
  const hf=clamp(p/.22);
  head.style.opacity=(1-hf).toFixed(3);head.classList.toggle('gone',hf>.5);head.style.transform=`translateY(calc(-50% - ${(hf*40).toFixed(1)}px))`;
  veil.style.opacity=(1-clamp(p/.3)).toFixed(3);
  cue.style.opacity=(1-clamp(p/.08)).toFixed(3);
  sign.style.opacity=cue.style.opacity;sign.classList.toggle('gone',p>.04);
  years.style.opacity=clamp((p-.7)/.2).toFixed(3);
  const e=ease(clamp((p-.04)/.76));
  // at rest (e = 0 or 1) on whole pixels, so the leaderboard's text is sharp; in between, smooth sub-pixel motion
  const ax=lerp(A0.x,A1.x,e),ay=lerp(A0.y,A1.y,e),rest=e<=0||e>=1;
  agent.style.transform=`translate3d(${rest?Math.round(ax):ax.toFixed(2)}px,${rest?Math.round(ay):ay.toFixed(2)}px,0)`;
  const ah=lerp(A0.h,A1.h,e),aw=lerp(A0.w,A1.w,e);res.style.transform=`scale(${(aw/A1.w).toFixed(4)})`;
  agent.style.width=aw.toFixed(2)+'px';agent.style.height=ah.toFixed(2)+'px';
  agent.style.borderRadius=(e*10).toFixed(1)+'px';
  agent.style.boxShadow=`inset 0 0 0 1px rgba(244,242,236,${lerp(.7,.2,e).toFixed(3)})`;
  seed.style.opacity=(1-clamp((p-.12)/.22)).toFixed(3);
  res.style.opacity=clamp((p-.3)/.22).toFixed(3);
  // the rows only fade in, all together; the bars filling top to bottom (fillTick) is the motion
  {const t=out(clamp((p-.44)/.25)).toFixed(3);rowEls.forEach(r=>{r.el.style.opacity=t})}
  const o=p>.9;if(o!==openState){openState=o;agent.classList.toggle('open',o);fillFrom(o?performance.now():null)}
}
/* the bars and scores fill on a clock once the board is open, quickly and top to bottom; they empty when it closes */
let fillT0=null,filling=false;
function fillFrom(t0){fillT0=t0;filling=true;fillTick(performance.now())}
function fillTick(now){
  if(!filling)return;let more=false;
  rowEls.forEach((r,k)=>{
    const t=fillT0==null?0:calm?1:out(clamp((now-fillT0-k*35)/420));if(t<1&&fillT0!=null)more=true;
    r.bar.style.transform=`scaleX(${(t*Math.min(1,r.pct/LBX)).toFixed(4)})`; // the track runs 0 to LBX
    if(r.bar2)r.bar2.style.transform=`scaleX(${(t*Math.min(1,r.pct2/LBX)).toFixed(4)})`;
    if(r.w){const o=clamp((t-.82)/.18).toFixed(2);if(o!==r.wo){r.wo=o;r.w.style.opacity=o}} // the error bar comes in as the bar arrives
    const v=(t*r.pct).toFixed(1);if(v!==r.last){r.last=v;r.val.textContent=v+'%'}
    if(r.val2&&r.pct2!=null){const v2=(t*r.pct2).toFixed(1);if(v2!==r.last2){r.last2=v2;r.val2.textContent=v2+'%'}}
  });
  filling=more;
}
function readScroll(){target=clamp((scrollY-track.offsetTop)/dist)}
let idle=0,dir=1,prevY=scrollY;
addEventListener('scroll',()=>{
  if(scrollY!==prevY){dir=scrollY>prevY?1:-1;prevY=scrollY}
  readScroll();clearTimeout(idle);
  // finish the move the way the visitor was going
  if(!glide&&!calm)idle=setTimeout(()=>{// only once the visitor has committed to the move; otherwise the scroll stays theirs
    const to=dir>0?(target>=.2?1:-1):(target>.7?1:0);if(to>=0&&target>.02&&target<.98)glideY(track.offsetTop+to*dist,500+800*Math.abs(to-target),'out')},45);
},{passive:true});
const openRes=()=>{if(calm){scrollTo(0,track.offsetTop+dist);return}if(target<.98)glideY(track.offsetTop+dist,400+1300*(1-target),true)};
agent.addEventListener('click',openRes);

/* ---------- the board's tabs: Pass Rate | Cost Frontier, swapped in place ---------- */
const tabs=$$('#res [role=tab]'),views=tabs.map(t=>$('#'+t.getAttribute('aria-controls')));
let tabAt=0,flyRaf=0,swapT=0,flying=false;
const landAll=()=>{Object.keys(CV.pos).forEach(k=>CV.land(k,true));CV.front(1)};
function flyStop(){cancelAnimationFrame(flyRaf);flying=false;rowEls.forEach(r=>{if(r.fd)r.fd.style.opacity=0})}
// each row's mark lifts off and lands on its point, the top row first; then the frontier draws
function flyIn(){
  flyStop();flying=true;
  const sr=stage.getBoundingClientRect(),cr=cost.getBoundingClientRect(),n=rowEls.length;
  Object.keys(CV.pos).forEach(k=>CV.land(k,false));CV.front(0);
  const legs=rowEls.map((r,i)=>{
    const pt=CV.pos[r.name],mk=r.el.querySelector('.nm .lg')||r.el.querySelector('.nm'),b=mk&&mk.getBoundingClientRect();
    if(!pt||!b||!b.width)return null;
    const ax=b.left+b.width/2-sr.left,ay=b.top+b.height/2-sr.top,bx=cr.left-sr.left+pt.x,by=cr.top-sr.top+pt.y;
    return {r,d:i/Math.max(1,n-1)*.3,ax,ay,bx,by,cx:(ax+bx)/2,cy:Math.min(ay,by)-40,ts:Math.min(b.width,b.height)/(CV.mark||13)};
  }).filter(Boolean);
  const t0=performance.now(),MS=750;
  const step=now=>{
    const t=(now-t0)/MS;
    legs.forEach(l=>{
      const f=clamp((t-l.d)/.55);
      if(f>=1){if(!l.done){l.done=true;l.r.fd.style.opacity=0;CV.land(l.r.name,true)}return}
      l.r.fd.style.opacity=f>0?1:0;if(f<=0)return;
      const g=ease(f),u=1-g;
      l.r.fd.style.setProperty('--g',clamp(g/.3).toFixed(2)); // the disc behind it fades in as it leaves the row
      l.r.fd.style.transform=`translate3d(${(u*u*l.ax+2*u*g*l.cx+g*g*l.bx).toFixed(1)}px,${(u*u*l.ay+2*u*g*l.cy+g*g*l.by).toFixed(1)}px,0) scale(${(lerp(l.ts,1,g)+.35*Math.sin(Math.PI*g)).toFixed(3)})`;
    });
    CV.front(clamp((t-.5)/.5));
    if(t<1)flyRaf=requestAnimationFrame(step);else{flying=false;landAll()}
  };
  flyRaf=requestAnimationFrame(step);
}
function pick(i,focus){
  if(!CV||i===tabAt)return;
  const from=views[tabAt],to=views[i];tabAt=i;
  tabs.forEach((t,k)=>{t.setAttribute('aria-selected',k===i);t.tabIndex=k===i?0:-1});
  if(focus)tabs[i].focus();
  clearTimeout(swapT);flyStop();
  views.forEach(v=>{if(v!==from&&v!==to){v.hidden=true;v.classList.remove('out')}});
  to.hidden=false;
  if(to===cost)CV.layout();
  if(calm){from.hidden=true;from.classList.remove('out');to.classList.remove('out');if(to===cost)landAll();return}
  // a short cross-fade in place; the marks fly while the chart fades in
  to.classList.add('out');
  if(to===cost)flyIn();else fillFrom(performance.now());
  requestAnimationFrame(()=>requestAnimationFrame(()=>{to.classList.remove('out');from.classList.add('out')}));
  swapT=setTimeout(()=>{from.hidden=true;from.classList.remove('out')},300);
}
tabs.forEach((t,i)=>t.addEventListener('click',e=>{if(target<.98)return;e.stopPropagation();pick(i)}));// before the board is open, a click opens it
{const tl=$('#res .tabs');if(tl)tl.addEventListener('keydown',e=>{
  const k=e.key,n=tabs.length,i=k==='ArrowRight'?(tabAt+1)%n:k==='ArrowLeft'?(tabAt+n-1)%n:k==='Home'?0:k==='End'?n-1:-1;
  if(i<0||target<.98)return;e.preventDefault();pick(i,true)})}
// a toggle or a resize inside the chart moves the points: show the ones now in view
if(CV)CV.onchange=()=>{if(tabAt===1&&!flying)landAll()};
agent.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&target<.98){e.preventDefault();openRes()}});
let hovering=null,amb=-1;
function play(t){
  if(!t.video){const v=document.createElement('video');v.muted=true;v.loop=true;v.playsInline=true;v.preload='auto';v.src=`/agentco/immersive/assets/clips/${t.id}.mp4`;v.addEventListener('playing',()=>t.el.classList.add('play'));t.inner.appendChild(v);t.video=v}
  const pr=t.video.play();if(pr)pr.catch(()=>{});
}
function stop(t){if(t.video){t.video.pause();t.el.classList.remove('play')}}
tiles.forEach(t=>{
  t.el.addEventListener('pointerenter',()=>{if(amb>=0){const a=tiles[amb];a.el.classList.remove('amb');stop(a)}hovering=t;t.el.classList.add('on');play(t)});
  t.el.addEventListener('pointerleave',()=>{if(hovering===t)hovering=null;t.el.classList.remove('on');stop(t)});
  t.el.addEventListener('click',()=>{if(target>.98)glideY(track.offsetTop,1500,true);else openRes()});
});
function ambient(){
  if(amb>=0){const a=tiles[amb];a.el.classList.remove('amb');if(a!==hovering)stop(a)}
  if(!hovering&&cur<.04&&!document.hidden&&scrollY<innerHeight){amb=(amb+1)%N;const t=tiles[amb];t.el.classList.add('amb');play(t)}
  setTimeout(ambient,1500);
}

/* ---------- reveal on enter ---------- */
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}}),{rootMargin:'0px 0px -12% 0px',threshold:.08});
const ioQuick=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');ioQuick.unobserve(e.target)}}));
$$('[data-r]').forEach(el=>(el.hasAttribute('data-quick')?ioQuick:io).observe(el));
const once=(el,fn,th=.35)=>{const o=new IntersectionObserver(es=>{if(es[0].isIntersecting){o.disconnect();fn()}},{threshold:th});o.observe(el)};

/* ---------- claim: the words light as the page moves ---------- */
const claimH=$('#claimH'),claimW=splitWords(claimH);
function claimTick(){
  const r=claimH.getBoundingClientRect(),vh=innerHeight;
  if(r.bottom<-50||r.top>vh+50)return;
  const q=clamp((vh*.9-r.top)/(vh*.62)),n=claimW.length;
  claimW.forEach((w,i)=>w.style.setProperty('--o',(.14+.86*clamp(q*(n+3)-i)).toFixed(3)));
}

/* ---------- the company: 90 months, cut at a moment ---------- */
// the readout and app logos sit above the chart: the chart moves inside the timeline component, after its sticky head
{const ts=$('#timeslices'),tr=ts&&ts.querySelector('#tlTracks');if(tr&&ts.querySelector('.tlv-head')){['#cuts','#chartBox','#axis','#legend'].forEach(q=>ts.insertBefore($(q),tr));
  // the readout sticks only while the chart is on screen
  const top=document.createElement('div');top.className='tl-top';ts.insertBefore(top,ts.firstChild);
  while(top.nextSibling&&top.nextSibling.id!=='time-people'&&!(top.nextSibling.querySelector&&top.nextSibling.querySelector('#plist')))top.appendChild(top.nextSibling)}}
/* people: the busiest six first; the component's own button shows everyone */
{const list=$('#plist'),more=$('#pMore'),sort=$('#fSort');if(list&&more){
  const set=()=>{list.classList.toggle('few',!more.hidden&&/^Show all/.test(more.textContent));if(/^Show the first/.test(more.textContent))more.textContent='Show fewer'};
  new MutationObserver(set).observe(list,{childList:true});if(sort){sort.value='records';sort.dispatchEvent(new Event('change',{bubbles:true}))}set();
  if(!calm)new IntersectionObserver((es,o)=>{if(es[0].isIntersecting){o.disconnect();list.classList.add('grow');setTimeout(()=>list.classList.remove('grow'),1600)}},{threshold:.15}).observe(list)}}
const U={"months":["2018-02","2018-03","2018-04","2018-05","2018-06","2018-07","2018-08","2018-09","2018-10","2018-11","2018-12","2019-01","2019-02","2019-03","2019-04","2019-05","2019-06","2019-07","2019-08","2019-09","2019-10","2019-11","2019-12","2020-01","2020-02","2020-03","2020-04","2020-05","2020-06","2020-07","2020-08","2020-09","2020-10","2020-11","2020-12","2021-01","2021-02","2021-03","2021-04","2021-05","2021-06","2021-07","2021-08","2021-09","2021-10","2021-11","2021-12","2022-01","2022-02","2022-03","2022-04","2022-05","2022-06","2022-07","2022-08","2022-09","2022-10","2022-11","2022-12","2023-01","2023-02","2023-03","2023-04","2023-05","2023-06","2023-07","2023-08","2023-09","2023-10","2023-11","2023-12","2024-01","2024-02","2024-03","2024-04","2024-05","2024-06","2024-07","2024-08","2024-09","2024-10","2024-11","2024-12","2025-01","2025-02","2025-03","2025-04","2025-05","2025-06","2025-07"],"series":{"slack":[0,0,13,24,438,186,4,1,3,84,65,81,49,593,230,283,661,1112,712,1294,1802,655,864,1645,1064,2381,3827,2243,5244,12262,13781,8666,9281,10193,8706,9461,10438,7669,5142,5268,5443,4519,3567,3903,2960,4311,3493,4983,4246,6267,6997,9917,8791,11683,11357,10940,12372,12085,15554,19772,16786,13123,10331,12577,9655,9228,5116,3594,3167,4789,5030,6558,7071,6239,2267,1813,1133,973,924,642,762,1001,1067,1761,2351,2908,3256,2483,2984,1495],"gmail":[58,99,17,48,305,290,70,43,109,188,153,108,79,136,140,383,760,535,465,440,1117,454,534,796,976,1145,1240,857,1322,1782,3060,2165,1457,1353,1117,1063,1015,1135,938,905,727,893,995,854,989,964,1065,1598,1768,1874,2060,1737,1640,1795,1731,1614,1557,1610,1892,2791,2365,2092,1386,1243,1244,1901,2889,1752,5524,4287,5132,4147,2659,3328,1838,1464,1585,2456,4475,3076,2821,2784,6245,6292,5468,6486,6401,6400,6881,1675],"github":[0,0,0,0,0,0,0,0,0,0,0,0,32,169,19,0,0,0,0,0,8,0,17,53,116,506,709,727,581,629,532,489,504,541,421,380,356,194,5,0,0,21,158,153,114,95,131,80,82,160,146,389,715,611,707,494,423,521,549,539,556,492,254,869,379,160,165,159,486,747,693,1181,1094,1249,360,240,190,183,71,165,112,12,174,257,1056,1498,1978,1812,1111,1450],"other":[0,0,1,0,14,1079,42,26,45,554,178,98,107,102,127,229,193,168,149,123,196,453,213,335,1292,326,263,215,353,417,499,354,356,297,365,292,230,518,344,253,332,327,290,362,431,370,355,692,1611,1200,731,1052,733,800,771,602,1000,589,841,897,676,818,603,490,855,667,535,366,346,433,437,505,533,324,187,187,162,112,156,154,370,339,200,305,275,370,480,380,273,230]},"slices":[{"k":"s1","cut":"2021-04-18","records":164144,"people":6},{"k":"s2","cut":"2022-05-25","records":256379,"people":9},{"k":"s3","cut":"2023-04-12","records":428125,"people":8},{"k":"s4","cut":"2024-04-07","records":557540,"people":7},{"k":"s5","cut":"2025-07-14","records":664744,"people":8}],"total":667028,"people":46,"apps":11};
// Brand's category colours in their set order (Evergreen Core, Cloud Slate, Foundry Tan); orange, teal and blue belong to AI developers
const LAYERS=[['slack','Slack','#193A29'],['gmail','Gmail','#839CB2'],['github','GitHub','#A8927C'],['other','Other apps','#C7C7C7']];
const CH={
 s1:['Before the first card','Courting the trades.','A six-person remote team looks for its customers among tradespeople: a landing page for plumbers, a sign-up funnel that sorts customers from workers, accident cover for contractors, and Austin or New York for a marketplace pilot.','Four days before the cut, growth points support at emergency plumbing shops, and the calls start.'],
 s2:['Card era','A charge card for contractors.','Eight months after its first customer, the card is the business and the team is near its largest. The work is a lender’s work: a bank link that keeps failing, a declined card at a supply store, repayments that bounce, collections.','The first fraud controls have just shipped, and a late-night bug has the CEO and the founding engineer redesigning the limit check.'],
 s3:['Card era, past the peak','Past the peak, looking at banking.','A CTO and a CRO now work beside the CEO, with underwriting and customer success on the card. The team is weighing what to sell next: bank accounts, alongside the card.','The product and operations lead reports a customer interview about bank accounts; the CTO, CRO and CEO pick it apart.'],
 s4:['Eve of the shutdown','The last week of the card.','Eight days before the shutdown, seven people remain and two engineers are sending their last records. A newsletter calls out the company’s “banking” wording, a misfiring notification sends over 10k emails, and the CEO asks whether automatic repayments will hit frozen accounts.','Four days before the cut, the fix and the apology for the runaway emails come from engineers in their last days.'],
 s5:['The rebuild, now','An AI co-pilot for finance teams.','The universe’s “now”, and the rebuild’s smallest point: the two founders, four engineers (one on a work trial) and two design contractors. Only the founders and one engineer remain from the card years.','In the cut week, the AI engineer ships streaming for the co-pilot’s agent while the CTO holds deploys for a customer demo.']};
const MON=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const M=U.months.length, tot=U.months.map((_,i)=>LAYERS.reduce((a,l)=>a+U.series[l[0]][i],0)), peak=Math.max(...tot);
const cum=[];tot.reduce((a,v,i)=>cum[i]=a+v,0);
const sl=U.slices.map((s,i)=>{const [y,m,d]=s.cut.split('-').map(Number);return {...s,i,pos:clamp((y-2018)*12+(m-2)+d/31,0,M-1),label:`S${i+1} · ${d} ${MON[m-1]} ${y}`}});
const box=$('#chartBox'),cv=$('#chart'),ctx=cv.getContext('2d'),tip=$('#ctip'),knob=$('#knob');
let cw=0,chh=0,dpr=1,reveal=0,rv=null,cut=sl[0].pos,dragT=0,rec=0,mo=0,active=-1,hover=-1,drag=false,chartOn=false,chartRaf=0,tw=null;
const PT=30,PB=4,io3=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;
const cx=i=>i/(M-1)*cw, cyv=v=>PT+(chh-PT-PB)*(1-v/(peak*1.04));
const sliceAt=c=>sl.findIndex(s=>Math.abs(s.pos-c)<.02);
const recAt=c=>{const k=sliceAt(c);if(k>=0)return sl[k].records;const f=Math.min(M-1,Math.floor(c));return lerp(f>0?cum[f-1]:0,cum[f],c-f)};
function sizeChart(){dpr=Math.min(2,devicePixelRatio||1);cw=box.clientWidth;chh=box.clientHeight;cv.width=cw*dpr;cv.height=chh*dpr;kick()}
function areaPath(lo,hi){
  ctx.beginPath();ctx.moveTo(cx(0),cyv(hi[0]));
  for(let i=1;i<M;i++){const xm=(cx(i-1)+cx(i))/2;ctx.bezierCurveTo(xm,cyv(hi[i-1]),xm,cyv(hi[i]),cx(i),cyv(hi[i]))}
  ctx.lineTo(cx(M-1),cyv(lo[M-1]));
  for(let i=M-2;i>=0;i--){const xm=(cx(i+1)+cx(i))/2;ctx.bezierCurveTo(xm,cyv(lo[i+1]),xm,cyv(lo[i]),cx(i),cyv(lo[i]))}
  ctx.closePath();
}
function drawChart(){
  ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,cw,chh);
  const cutX=cx(cut);
  ctx.save();ctx.beginPath();ctx.rect(0,0,cw*reveal,chh);ctx.clip();
  let lo=new Array(M).fill(0);
  LAYERS.forEach(l=>{const hi=lo.map((v,i)=>v+U.series[l[0]][i]);areaPath(lo,hi);ctx.fillStyle=l[2];ctx.fill();lo=hi});
  ctx.restore();
  // everything after the cut does not exist for the agent
  if(cutX<cw-1){
    ctx.fillStyle='rgba(255,255,255,.8)';ctx.fillRect(cutX,0,cw-cutX,chh);
    ctx.save();ctx.beginPath();ctx.rect(cutX,PT,cw-cutX,chh-PT);ctx.clip();ctx.strokeStyle='rgba(0,0,0,.1)';ctx.lineWidth=1;ctx.beginPath();
    for(let x=cutX-chh;x<cw;x+=9){ctx.moveTo(x,chh);ctx.lineTo(x+chh,0)}ctx.stroke();ctx.restore();
  }
  ctx.font='11px Inter, system-ui, sans-serif';ctx.textBaseline='top';
  sl.forEach((s,i)=>{const x=cx(s.pos),on=i===active;ctx.fillStyle=on?'#000':'#575757';ctx.fillRect(Math.round(x)-.5,PT-8,1,chh-PT+8);
    ctx.textAlign=i===sl.length-1?'right':'center';ctx.fillText('S'+(i+1),i===sl.length-1?x-5:x,2)});
  ctx.fillStyle='#000';ctx.fillRect(cutX-1,PT-12,2,chh-PT+12);
  knob.style.transform=`translate3d(${cutX.toFixed(1)}px,${(PT+(chh-PT)*.5).toFixed(1)}px,0)`;
  if(hover>=0&&!drag){
    const x=cx(hover);ctx.fillStyle='rgba(0,0,0,.55)';ctx.fillRect(x-.5,PT,1,chh-PT);
    let a=0;LAYERS.forEach(l=>{a+=U.series[l[0]][hover];ctx.beginPath();ctx.arc(x,cyv(a),3.5,0,7);ctx.fillStyle='#fff';ctx.fill();ctx.strokeStyle='#000';ctx.lineWidth=1.5;ctx.stroke()});
  }
}
const rdR=$('#rdR'),nRec=$('#nRec'),nMonths=$('#nMonths');
const cutBtns=sl.map((s,i)=>{const b=document.createElement('button');b.textContent=s.label;b.setAttribute('aria-pressed','false');b.addEventListener('click',()=>goCut(s.pos));$('#cuts').appendChild(b);return b});
{const ap=$('#tlApps');if(ap&&$('#timeslices').contains($('#cuts')))$('#cuts').appendChild(ap)}
const story=$('#story');
sl.forEach((s,i)=>{const c=CH[s.k],d=document.createElement('div');d.className='ch';
  d.innerHTML=`<div><span class="mono">${s.label} · ${c[0]}</span><h3>${c[1]}</h3></div><div><p>${c[2]}</p><p class="wk"><span class="mono">The week of the cut</span>${c[3]}</p></div>`;story.appendChild(d)});
let chapter=-1;
function mark(c){
  // the pill lights only on an exact moment; the chapter is the one the cut falls in
  active=sliceAt(c);cutBtns.forEach((b,k)=>b.setAttribute('aria-pressed',k===active));
  {const i=clamp(Math.floor(c+.02),0,M-1),[y,m]=U.months[i].split('-');box.setAttribute('aria-valuenow',i);box.setAttribute('aria-valuetext',`${MON[+m-1]} ${y}, ${fmt(recAt(c))} records`)}
  let ch=0;sl.forEach((s,i)=>{if(i>0&&c>=sl[i-1].pos+.02)ch=i});
  toChapter(ch);
}
// the first play-through: four legs, each easing into its moment and resting there
function sweepAt(t){const n=sl.length-1,x=t*n,k=Math.min(n-1,Math.floor(x)),f=clamp((x-k-.12)/.6);return lerp(sl[k].pos,sl[k+1].pos,f<.5?2*f*f:1-Math.pow(-2*f+2,2)/2)}
function toChapter(ch){if(ch===chapter)return;chapter=ch;[...story.children].forEach((x,k)=>x.classList.toggle('on',k===ch));const sb=document.querySelector('#tlSlice button[data-s="s'+(ch+1)+'"]');const was=rdR?+rdR.textContent.replace(/\D/g,''):0;if(sb&&sb.getAttribute('aria-pressed')!=='true')sb.click();
  if(rdR&&!calm&&was){const to=+rdR.textContent.replace(/\D/g,''),t0=performance.now(),id=++rolls,f=n=>{if(id!==rolls)return;const t=clamp((n-t0)/550);rdR.textContent=fmt(lerp(was,to,out(t)));if(t<1)requestAnimationFrame(f)};rdR.textContent=fmt(was);requestAnimationFrame(f)}}
let rolls=0;
function goCut(c,ms=700,late){if(tw&&tw.intro)reveal=1;tw={t0:performance.now(),ms,c0:cut,c1:c,r0:rec,r1:recAt(c),m0:mo,m1:Math.round(c)+1,mk:c};if(!late){active=sliceAt(c);cutBtns.forEach((b,k)=>b.setAttribute('aria-pressed',k===active))}kick()}
function chartTick(now){
  chartRaf=0;let more=false;
  if(rv){const t=clamp((now-rv.t0)/rv.ms);reveal=out(t);if(t<1)more=true;else rv=null}
  if(drag||Math.abs(dragT-cut)>.01&&!tw&&dragT>=0){cut+=(dragT-cut)*.45;if(Math.abs(dragT-cut)<.01)cut=dragT;rec=recAt(cut);mo=cut+1;mark(cut);more=more||drag||cut!==dragT}
  if(tw&&tw.intro){const t=clamp((now-tw.t0)/tw.ms);cut=sweepAt(t);rec=recAt(cut);mo=cut+1;let a=-1;sl.forEach((s,i)=>{if(cut>=s.pos-.02)a=i});
    if(a!==active){active=a;cutBtns.forEach((b,k)=>b.setAttribute('aria-pressed',k===a));if(a>=0)toChapter(a)}if(t<1)more=true;else{mark(tw.c1);tw=null;dragT=-1}}
  else if(tw){const t=clamp((now-tw.t0)/tw.ms),e=io3(t);cut=lerp(tw.c0,tw.c1,e);rec=lerp(tw.r0,tw.r1,e);mo=lerp(tw.m0,tw.m1,e);if(tw.mk!==undefined&&t>=.8){mark(tw.mk);tw.mk=undefined}if(t<1)more=true;else{tw=null;dragT=-1}}
  nRec.textContent=fmt(rec);nMonths.textContent=Math.round(mo);
  drawChart();if(more)kick();
}
function kick(){if(!chartRaf&&chartOn)chartRaf=requestAnimationFrame(chartTick)}
$('#legend').innerHTML=LAYERS.map(l=>`<span style="--c:${l[2]}">${l[1]}</span>`).join('');
$('#axis').innerHTML=[2018,2019,2020,2021,2022,2023,2024,2025].map(y=>`<span style="left:${((y===2018?0:(y-2018)*12-1)/(M-1)*100).toFixed(2)}%">${y}</span>`).join('');
const idxAt=e=>{const r=box.getBoundingClientRect();return clamp((e.clientX-r.left)/r.width)*(M-1)};
dragT=-1;
let pend=null;
box.addEventListener('pointerdown',e=>{if(tw&&tw.intro){reveal=1;mark(cut);tw=null}pend={x:e.clientX,y:e.clientY,id:e.pointerId,c:tw?tw.c1:cut}});
const startDrag=e=>{drag=true;tw=null;box.classList.add('drag');try{box.setPointerCapture(pend.id)}catch(_){}dragT=idxAt(e);tip.style.opacity=0;kick()};
box.addEventListener('pointermove',e=>{
  if(pend&&!drag&&Math.abs(e.clientX-pend.x)>8&&Math.abs(e.clientX-pend.x)>Math.abs(e.clientY-pend.y))startDrag(e);
  if(drag){dragT=idxAt(e);kick();return}
  if(e.pointerType!=='mouse')return;
  showTip(Math.round(idxAt(e)));
});
function showTip(i){
  if(i===hover)return;hover=i;
  const [y,m]=U.months[i].split('-');
  tip.innerHTML=`<b>${MON[+m-1]} ${y} · ${fmt(tot[i])} records</b>`+LAYERS.map(l=>`<i><s style="--c:${l[2]}">${l[1]}</s><span>${fmt(U.series[l[0]][i])}</span></i>`).join('');
  const tw2=tip.offsetWidth;tip.style.transform=`translate3d(${(cx(i)+14+tw2>cw?cx(i)-14-tw2:cx(i)+14).toFixed(0)}px,${PT+6}px,0)`;tip.style.opacity=1;kick();
}
// the cut stays where it is dropped; it only settles onto a moment when released right beside one
const endDrag=e=>{if(!drag){if(pend&&e.type==='pointerup'&&Math.abs(e.clientX-pend.x)<6&&Math.abs(e.clientY-pend.y)<6){const c=idxAt(e),near=sl.find(s=>Math.abs(s.pos-c)<1.2);goCut(near?near.pos:c,500);if(e.pointerType!=='mouse'){showTip(Math.round(c));setTimeout(()=>{hover=-1;tip.style.opacity=0;kick()},2600)}}pend=null;return}
  const back=e.type==='pointercancel'&&pend?pend.c:null;pend=null;drag=false;if(back!==null){box.classList.remove('drag');goCut(back,250);return}box.classList.remove('drag');const near=sl.find(s=>Math.abs(s.pos-dragT)<.7);if(near)goCut(near.pos,350);else kick()};
box.addEventListener('pointerup',endDrag);box.addEventListener('pointercancel',endDrag);
box.addEventListener('pointerleave',e=>{if(e.pointerType!=='mouse')return;hover=-1;tip.style.opacity=0;kick()});
box.tabIndex=0;box.setAttribute('role','slider');box.setAttribute('aria-label','Moment the workspace is cut at');
box.setAttribute('aria-valuemin',0);box.setAttribute('aria-valuemax',M-1);
box.addEventListener('keydown',e=>{const c=tw?tw.c1:cut,k=e.key;let to=null;
  if(k==='ArrowLeft')to=c-1;else if(k==='ArrowRight')to=c+1;else if(k==='Home')to=0;else if(k==='End')to=sl[4].pos;
  else if(k==='PageUp'){const p=[...sl].reverse().find(s=>s.pos<c-.05);to=p?p.pos:sl[0].pos}else if(k==='PageDown'){const n=sl.find(s=>s.pos>c+.05);to=n?n.pos:sl[4].pos}
  if(to===null)return;e.preventDefault();goCut(clamp(to,0,M-1),300)});
const countUp=(el,to,ms=1200)=>{const t0=performance.now();const f=n=>{const t=clamp((n-t0)/ms);el.textContent=fmt(out(t)*to);if(t<1)requestAnimationFrame(f)};requestAnimationFrame(f)};
// the whole outline shows from the start; on arrival the cut sweeps through the five moments, the story and readout with it
mark(sl[0].pos);chartOn=true;reveal=1;cut=sl[0].pos;box.classList.add('on');sizeChart();
once(box,()=>{if(calm){goCut(sl[4].pos,1);return}tw={intro:true,t0:performance.now(),ms:3900,c1:sl[4].pos};kick()},.4);

const bar0=$('#bar'),setHead=()=>document.documentElement.style.setProperty('--head',bar0.offsetHeight+'px');setHead();

/* ---------- close ---------- */
const closeH=$('#closeH');splitWords(closeH);once(closeH,()=>closeH.classList.add('in'),.5);
const reelIn=$('#reelIn');let reelHTML='';
for(let k=0;k<2;k++){TILES.forEach(([id,,ag])=>{reelHTML+=`<div${ag?' class="a"':''} style="background-image:url(${poster(id)})"></div>`});reelHTML+='<div class="ag"><i class="tri"></i></div>'}
reelIn.innerHTML=reelHTML;
let reelX=0,reelHalf=0,lastY=scrollY,vel=0;

/* ---------- nav and the one frame loop ---------- */
const goY={results:()=>track.offsetTop+dist,findings:()=>$('#findings').offsetTop,day:()=>$('#day').offsetTop,company:()=>$('#company').offsetTop,task:()=>$('#task').offsetTop};
$$('[data-go]').forEach(b=>b.addEventListener('click',e=>{e.preventDefault();const y=goY[b.dataset.go]();if(calm)scrollTo(0,y);else glideY(y)}));

/* hero calls to action: sample tasks glides to #task (a plain #task link without JS); the film opens in a dialog */
$('#tasksBtn').addEventListener('click',e=>{e.preventDefault();const y=goY.task();if(calm)scrollTo(0,y);else glideY(y)});
{const dlg=$('#film'),btn=$('#filmBtn'),vid=dlg.querySelector('video'),x=dlg.querySelector('.x'),src=dlg.dataset.src.trim();
  dlg.classList.toggle('empty',!src);
  btn.addEventListener('click',()=>{
    if(src&&!vid.getAttribute('src')){if(dlg.dataset.poster)vid.poster=dlg.dataset.poster;vid.src=src}
    document.documentElement.classList.add('film-open');dlg.showModal();
    if(src){vid.focus();if(!calm)vid.play().catch(()=>{})}else x.focus();
  });
  x.addEventListener('click',()=>dlg.close());
  dlg.addEventListener('click',e=>{if(e.target===dlg)dlg.close()});// the backdrop
  dlg.addEventListener('close',()=>{vid.pause();if(src)vid.currentTime=0;document.documentElement.classList.remove('film-open');btn.focus()});
}
const navB=$$('#menu [data-go]'),prog=$('#prog');
let navY=scrollY;const bar=$('#bar');
function navTick(){
  {const m=scrollY+32,d=$('#day'),e=$('#changed');bar.classList.toggle('lite',scrollY>=track.offsetTop+track.offsetHeight-64&&!(m>=d.offsetTop&&m<e.offsetTop+e.offsetHeight))}
  const y=scrollY+innerHeight*.4,top=q=>$(q).offsetTop;
  const on=y>=top('#close')?'':y>=top('#changed')?'task':y>=top('#day')?'day':y>=top('#company')?'company':y>=top('#how')?'':y>=top('#findings')?'findings':y>=top('#claim')?'':target>.6?'results':'';
  navB.forEach(b=>b.classList.toggle('on',b.dataset.go===on));
  prog.style.transform=`scaleX(${clamp(scrollY/(document.documentElement.scrollHeight-innerHeight)).toFixed(4)})`;
}
let lastT=0;
function tick(now){
  const dt=Math.min(64,now-lastT||16);lastT=now;
  cur+=(target-cur)*(1-Math.exp(-dt/(glide?45:90)));if(Math.abs(target-cur)<.0004)cur=target;
  draw(cur);fillTick(now);claimTick();navTick();
  vel+=((scrollY-lastY)-vel)*.2;lastY=scrollY;
  const rr=reelIn.getBoundingClientRect();
  if(rr.top<innerHeight&&rr.bottom>0){if(!reelHalf)reelHalf=reelIn.scrollWidth/2+1;reelX=(reelX+dt*.035+Math.abs(vel)*.6)%reelHalf;reelIn.style.transform=`translate3d(${(-reelX).toFixed(1)}px,0,0)`}
  requestAnimationFrame(tick);
}
addEventListener('resize',()=>{const t0=target,inHero=scrollY<=track.offsetTop+dist+4;layout();if(inHero)scrollTo(0,track.offsetTop+t0*dist);readScroll();setHead();if(chartOn)sizeChart();reelHalf=0});
layout();readScroll();cur=target;draw(cur,true);
if(document.fonts&&document.fonts.ready)document.fonts.ready.then(()=>{if(chartOn)kick()});
requestAnimationFrame(tick);setTimeout(ambient,1600);

/* ---------- addresses: /agentco#<section> ---------- */
// Stays on the section while late fonts, video and charts move the page, until the reader takes over or 3 s after load.
// viz-task-v3.js opens #task/<task>/<chapter>; this only holds the place.
{let to=null,timer=0;
  const jump=y=>scrollTo({top:y,behavior:'instant'}),hold=()=>{if(to)to()},drop=()=>{to=null};
  const goHash=()=>{
    const k=location.hash.slice(1),sec=/^[\w-]+$/.test(k)&&$('main>section#'+k),board=['leaderboard','results','cost'].includes(k);
    to=board?()=>jump(goY.results()):k.startsWith('task/')?()=>$('#t3Mount').scrollIntoView({block:'start',behavior:'instant'}):sec?()=>jump(sec.offsetTop):null;
    if(!to)return;
    stopGlide();
    if(board&&CV){pick(k==='cost'?1:0);if(k==='cost'){flyStop();landAll()}}
    hold();clearTimeout(timer);if(document.readyState==='complete')timer=setTimeout(drop,3000);
  };
  ['wheel','touchstart','pointerdown','keydown'].forEach(e=>addEventListener(e,drop,{passive:true}));
  addEventListener('hashchange',goHash);
  addEventListener('load',()=>{hold();timer=setTimeout(drop,3000)});
  if(window.ResizeObserver)new ResizeObserver(hold).observe(document.body);
  goHash();
}


})();

/* Security Cam: the page drives playback (its own autoplay never stops): play when 30% is in view; once fully out, pause and go back to where the day opens */
(()=>{
  const el=document.querySelector('.cz-cam');if(!el||!window.CamFloor)return;
  // 9:00 to midnight in about 31 s: a day-in-40-s pace that eases over 8 h into the 75 s pace by 23:36
  const cam=window.CamFloor.mount(el,{autoplay:false,start:9*3600,deskHeight:186,rush:23.6*3600,rushEase:8*3600,rushDay:40});
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const OPEN=9*3600;
  new IntersectionObserver(([e])=>{
    if(e.intersectionRatio>=.3){if(!cam.S.playing)cam.setPlaying(true)}
    else if(!e.isIntersecting){cam.seek(OPEN);cam.setPlaying(false)}
  },{threshold:[0,.3]}).observe(el);
})();

/* Key Findings: stack the cards when they fit, fade a covered card down to its headline strip, and play only the film on show */
(()=>{
  const box=document.querySelector('#finds');if(!box)return;
  const cards=[...box.querySelectorAll('.fc')],calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const films=cards.map(c=>c.querySelector('video')),seen=cards.map(()=>false);
  let stack=false,H=0,strip=0,vw=0,vh=0,due=false;
  function fit(){
    vw=innerWidth;vh=innerHeight;
    box.classList.remove('stack');box.style.removeProperty('--fh');
    const need=Math.max(...cards.map(c=>c.offsetHeight));
    strip=cards[0].querySelector('.fc-ix').offsetHeight;
    const room=vh-(document.querySelector('#bar').offsetHeight+14+(cards.length-1)*strip)-16;
    stack=!calm&&need<=room;
    H=stack?Math.max(need,Math.min(room,620)):Math.max(need,vw>760?460:0);
    box.style.setProperty('--fh',H+'px');box.classList.toggle('stack',stack);paint();
  }
  function paint(){
    due=false;const tops=cards.map(c=>c.getBoundingClientRect().top);
    cards.forEach((c,i)=>{
      // q: 0 while the next card is still below the middle of this one, 1 when only the strip is left
      const q=stack&&i<cards.length-1?Math.min(1,Math.max(0,1-(tops[i+1]-tops[i]-strip)/(H*.4))):0;
      c.style.setProperty('--q',q.toFixed(3));
      const f=films[i];if(calm)return;
      if(seen[i]&&q<1){if(f.paused){const p=f.play();if(p)p.catch(()=>{})}}else if(!f.paused)f.pause();
    });
  }
  const ask=()=>{if(!due){due=true;requestAnimationFrame(paint)}};
  const io=new IntersectionObserver(es=>{es.forEach(e=>seen[cards.indexOf(e.target)]=e.isIntersecting);ask()},{rootMargin:'20% 0px'});
  cards.forEach(c=>io.observe(c));
  addEventListener('scroll',ask,{passive:true});
  // a phone's address bar sliding away changes the height a little: that is not a new layout
  addEventListener('resize',()=>{if(innerWidth!==vw||Math.abs(innerHeight-vh)>120)fit()});
  fit();if(document.fonts&&document.fonts.ready)document.fonts.ready.then(fit);
})();

/* How It Works: put the app logos in, then play each picture once as it comes into view, one after the other when several
   are on screen together. Pointing at a card plays it again */
(()=>{
  const box=document.querySelector('#hw');if(!box)return;
  const ICONS=(window.PY9C&&window.PY9C.ICONS)||{};box.querySelectorAll('[data-app]').forEach(i=>{i.innerHTML=ICONS[i.dataset.app]||''});
  if(matchMedia('(prefers-reduced-motion: reduce)').matches||!window.IntersectionObserver)return;
  const cards=[...box.querySelectorAll('.hw-c')],TAKE=[1150,1050,1650,0],wait=[];let busy=false;
  box.querySelectorAll('.hw-tag,.hw-chk').forEach(l=>[...l.children].forEach((x,k)=>x.style.setProperty('--k',k)));
  box.classList.add('arm');
  const next=()=>{const c=wait.shift();if(!c){busy=false;return}busy=true;c.classList.add('go');setTimeout(next,TAKE[cards.indexOf(c)])};
  const see=new IntersectionObserver(es=>{es.filter(e=>e.isIntersecting).forEach(e=>{see.unobserve(e.target);wait.push(e.target)});wait.sort((a,b)=>cards.indexOf(a)-cards.indexOf(b));if(!busy)next()},{threshold:.55});
  cards.forEach(c=>{see.observe(c);
    c.addEventListener('pointerenter',e=>{if(e.pointerType!=='mouse'||busy||!c.classList.contains('go'))return;c.classList.remove('go');void c.offsetWidth;c.classList.add('go')})});
})();

/* Four facts have changed: the records as points, then what was true before, what is true now, and what each try found.
   It plays once; the finished table is what is in the page */
(()=>{
  const box=document.querySelector('#changed'),cv=document.querySelector('#chC');if(!box||!cv)return;
  const ICONS=(window.PY9C&&window.PY9C.ICONS)||{};box.querySelectorAll('[data-app]').forEach(i=>{i.innerHTML=ICONS[i.dataset.app]||''});
  const N=164144,g=cv.getContext('2d'),calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
  // a small seeded generator, so the field is the same every time
  let s=7;const rnd=()=>{s=(s*16807)%2147483647;return s/2147483647};
  const X=new Float32Array(N),Y=new Float32Array(N),C=new Uint8Array(N);for(let i=0;i<N;i++){X[i]=rnd();Y[i]=rnd();const c=rnd();C[i]=c<.726?0:c<.894?1:c<.937?2:3}
  const INK=[[214,212,205],[131,156,178],[168,146,124],[120,120,116]].map(c=>(255<<24)|(c[2]<<16)|(c[1]<<8)|c[0]);
  let w=0,h=0;
  const draw=()=>{w=cv.width=box.clientWidth;h=cv.height=box.clientHeight;const im=g.createImageData(w,h),px=new Uint32Array(im.data.buffer);for(let i=0;i<N;i++)px[((Y[i]*(h-1))|0)*w+((X[i]*(w-1))|0)]=INK[C[i]];g.putImageData(im,0,0)};
  draw();addEventListener('resize',()=>{if(box.clientWidth!==w||Math.abs(box.clientHeight-h)>120)draw()});
  if(calm||!window.IntersectionObserver)return;
  box.classList.add('arm');new IntersectionObserver((e,o)=>{if(e[0].isIntersecting){o.disconnect();box.classList.add('go')}},{threshold:innerWidth<760?.25:.5}).observe(box);
})();
