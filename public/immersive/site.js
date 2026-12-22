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
  ['a10','Agent',1],['a16','Agent',1],['a12','Agent',1],['a17','Agent',1],['a11','Agent',1],
  ['a15','Agent',1],['a18','Agent',1],['a01','Agent',1],['a05','Agent',1]];
const N=TILES.length, FIRST_AGENT=TILES.findIndex(t=>t[2]);
const poster=id=>`/agentco/immersive/assets/posters/${id}.${id[0]==='s'?'webp':'jpg'}`;
// rows come from the repo's assets/data/leaderboard.js: its first metric ranks the rows and is the solid bar,
// its second (pass@3) the faint bar behind it and the last column; `scale` is the score at the end of the track
const LBD=window.LEADERBOARD||{rows:[]},LBMS=(LBD.metrics&&LBD.metrics.length?LBD.metrics:['pass@1']).slice(0,2),LBM=LBMS[0],LB2=LBMS[1],LBX=+LBD.scale||100;
const score=(r,m)=>((r.scores||{})[m]||[0])[0];
const MODELS=(LBD.rows||[]).map(r=>[r.model,score(r,LBM),LB2?score(r,LB2):null]).sort((x,y)=>y[1]-x[1]);
const metricName=m=>m.charAt(0).toUpperCase()+m.slice(1),escH=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const wall=$('#wall'),agent=$('#agent'),seed=$('#seed'),res=$('#res'),head=$('#head'),veil=$('#veil'),cue=$('#cue'),years=$('#years'),track=$('#track'),stage=$('#stage');
// the second panel (cost.js): the hero slides it up under the leaderboard and flies a dot from each row to its point.
// P1 and P2 are the two legs of the track in svh: the wall opening into the leaderboard, then the hand-off to the cost chart
const cost=$('#cost'),flyEl=$('#fly'),CV=(cost&&flyEl&&window.COSTVIZ)||null,costIn=cost&&cost.querySelector('.cin'),P1=110,P2=130;
if(CV){track.classList.add('two');CV.driven=!calm}
splitWords($('#h1'));
const tiles=[];
for(let i=0;i<N;i++){
  const [id,label,ag]=TILES[i],t=document.createElement('div');t.className=ag?'t ag':'t';
  t.innerHTML=`<div class="i" style="background-image:url(${poster(id)})"><span class="y">${ag?'<i class="tri"></i>':''}${label}</span></div>`;
  wall.appendChild(t);tiles.push({el:t,inner:t.firstChild,id,video:null,a:null,b:null});
}
const LG=window.LOGOS||null; // the makers' marks (logos.js)
const rowEls=MODELS.map(([name,k,k2],i)=>{
  const r=document.createElement('div');r.className='r';
  r.innerHTML=`<span class="n">${String(i+1).padStart(2,'0')}</span><span class="nm">${LG?LG.svg(name):''}<span class="mn">${escH(name)}</span></span><span class="tr">${k2!=null?'<i class="b b2"></i>':''}<i class="b b1"></i></span><span class="v">0.0%</span>${LB2?'<span class="v v2">0.0%</span>':''}`;
  $('#rows').appendChild(r);
  return {el:r,bar:r.querySelector('.b1'),bar2:r.querySelector('.b2'),val:r.querySelector('.v'),val2:r.querySelector('.v2'),pct:k,pct2:k2,last:-1,last2:-1};
});
if(!rowEls.length)$('#rows').innerHTML='<p class="none">Results publish at launch.</p>';
else{// column heads: the track's scale in quarters, then the metrics
  if(LB2)res.classList.add('two');
  const h=document.createElement('div');h.className='r hd';h.setAttribute('aria-hidden','true');
  h.innerHTML=`<span class="n">#</span><span class="nm">Model</span><span class="tr ax">${[0,1,2,3,4].map(q=>`<i style="left:${q*25}%">${+(LBX*q/4).toFixed(1)}${q===4?'%':''}</i>`).join('')}</span><span class="v">${metricName(LBM)}</span>${LB2?`<span class="v v2">${metricName(LB2)}</span>`:''}`;
  $('#rows').before(h);
}
if(LBD.updated)$('#lbMeta').textContent=LBD.updated;
if(CV)rowEls.forEach((r,i)=>{r.name=MODELS[i][0];r.fd=document.createElement('i');r.fd.className=i?'fd':'fd lead';r.fd.innerHTML=LG?LG.svg(r.name):'';r.fon=false;flyEl.appendChild(r.fd)});
let W=0,H=0,A0,A1,dist=1,dist2=0,D2=0,costOn=null;
function layout(){
  W=stage.clientWidth;H=stage.clientHeight;
  const m=Math.max(20,W*.04,(W-1320)/2),portrait=W/H<.8,cols=portrait?3:5,rowsN=portrait?9:5,tw=W/cols,th=H/rowsN;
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
  const py=sb+44;A1={x:m,y:py,w:W-2*m,h:H-py-Math.min(m,56)};
  res.style.width=A1.w+'px';res.style.height=A1.h+'px';
  const total=track.offsetHeight-H;
  if(CV){
    dist2=total*P2/(P1+P2);dist=total-dist2;D2=A1.h+12;
    cost.style.width=A1.w+'px';cost.style.height=A1.h+'px';
    // at rest the cost panel's top edge shows in the margin under the leaderboard, with its question when there is room
    const peek=H-A1.y-D2;cost.style.setProperty('--peek',Math.max(0,peek)+'px');cost.classList.toggle('cue',peek>=26);
    flyEl.style.clipPath=`inset(${A1.y.toFixed(1)}px 0 0 0)`;
    CV.layout();
    // where each row's mark sits inside the leaderboard, and how big it is next to the chart's: the place and size its copy lifts off at
    const rows=$('#rows');
    rowEls.forEach(r=>{
      const nm=r.el.querySelector('.nm'),ls=parseFloat(getComputedStyle(nm).fontSize)*1.15;let x=0,y=0;
      for(let e=nm;e&&e!==res;e=e.offsetParent){x+=e.offsetLeft;y+=e.offsetTop}
      r.tx=x+ls/2;r.ty=y-rows.scrollTop+nm.offsetHeight/2;r.ts=ls/(CV.mark||13);
    });
  }else dist=total;
  draw(cur,cur2,true);
}
let cur=0,target=0,cur2=0,target2=0,lastP=-1,lastQ=-1,openState=false;
// p: the wall opens into the leaderboard. q: the leaderboard hands over to the cost chart.
function draw(p,q,force){
  if(!force&&Math.abs(p-lastP)<.0002&&Math.abs(q-lastQ)<.0002)return;lastP=p;lastQ=q;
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
  years.style.opacity=clamp((p-.7)/.2).toFixed(3);
  const e=ease(clamp((p-.04)/.76));
  // at rest (e = 0 or 1) on whole pixels, so the leaderboard's text is sharp; in between, smooth sub-pixel motion
  const ax=lerp(A0.x,A1.x,e),ay=lerp(A0.y,A1.y,e),rest=e<=0||e>=1;
  agent.style.transform=`translate3d(${rest?Math.round(ax):ax.toFixed(2)}px,${rest?Math.round(ay):ay.toFixed(2)}px,0)`;
  // s: how far the leaderboard has scrolled away under its own top edge (the panel shortens from below as it goes)
  const s=CV?D2*ease(clamp(q/.75)):0,ah=lerp(A0.h,A1.h,e);
  const aw=lerp(A0.w,A1.w,e);res.style.transform=`translate3d(0,${(-s).toFixed(1)}px,0) scale(${(aw/A1.w).toFixed(4)})`;
  agent.style.width=aw.toFixed(2)+'px';agent.style.height=Math.max(0,ah-s).toFixed(2)+'px';
  agent.style.borderRadius=(e*10).toFixed(1)+'px';
  agent.style.boxShadow=`inset 0 0 0 1px rgba(244,242,236,${lerp(.7,.2,e).toFixed(3)})`;
  seed.style.opacity=(1-clamp((p-.12)/.22)).toFixed(3);
  res.style.opacity=clamp((p-.3)/.22).toFixed(3);
  rowEls.forEach((r,k)=>{
    const t=out(clamp((p-.44-k*.01)/.25));
    r.el.style.opacity=t.toFixed(3);r.el.style.transform=`translate3d(0,${((1-t)*14).toFixed(1)}px,0)`;
    r.bar.style.transform=`scaleX(${(t*Math.min(1,r.pct/LBX)).toFixed(4)})`; // the track runs 0 to LBX
    if(r.bar2)r.bar2.style.transform=`scaleX(${(t*Math.min(1,r.pct2/LBX)).toFixed(4)})`;
    const v=(t*r.pct).toFixed(1);if(v!==r.last){r.last=v;r.val.textContent=v+'%'}
    if(r.val2&&r.pct2!=null){const v2=(t*r.pct2).toFixed(1);if(v2!==r.last2){r.last2=v2;r.val2.textContent=v2+'%'}}
  });
  const o=p>.9;if(o!==openState){openState=o;agent.classList.toggle('open',o)}
  if(CV){
    agent.style.opacity=clamp((ah-s)/48).toFixed(3);
    // whole pixels only: the panel is its own layer, and a fractional offset blurs every line and letter in it
    cost.style.transform=`translate3d(${Math.round(A1.x)}px,${Math.round(A1.y+D2-s)}px,0)`;
    cost.style.opacity=clamp((p-.86)/.14).toFixed(3);
    cost.style.setProperty('--in',clamp(q/.12).toFixed(3));
    const on=q>.5;if(on!==costOn){costOn=on;cost.classList.toggle('on',on);if(costIn)costIn.inert=!on}
    // each row's mark lifts off and lands on its point on the chart, the top row first; then the frontier draws
    const n=rowEls.length;
    rowEls.forEach((r,i)=>{
      const pt=CV.pos[r.name],f=calm?1:clamp((q-(.14+i/Math.max(1,n-1)*.28))/.36);
      CV.land(r.name,f>=1);
      const on=!!pt&&f>0&&f<1;
      if(on!==r.fon){r.fon=on;r.fd.style.opacity=on?1:0;r.el.classList.toggle('fl',on)}
      if(!on)return;
      const g=ease(f),u=1-g,ax=A1.x+r.tx,ay=A1.y+r.ty-s,bx=A1.x+pt.x,by=A1.y+D2-s+pt.y,cx=(ax+bx)/2,cy=ay-48;
      r.fd.style.setProperty('--g',clamp(g/.3).toFixed(2)); // the disc behind it fades in as it leaves the row
      r.fd.style.transform=`translate3d(${(u*u*ax+2*u*g*cx+g*g*bx).toFixed(1)}px,${(u*u*ay+2*u*g*cy+g*g*by).toFixed(1)}px,0) scale(${(lerp(r.ts,1,g)+.35*Math.sin(Math.PI*g)).toFixed(3)})`;
    });
    CV.front(calm?1:clamp((q-.82)/.18));
  }
}
function readScroll(){const y=scrollY-track.offsetTop;target=clamp(y/dist);target2=dist2?clamp((y-dist)/dist2):0}
let idle=0,dir=1,prevY=scrollY;
addEventListener('scroll',()=>{
  if(scrollY!==prevY){dir=scrollY>prevY?1:-1;prevY=scrollY}
  readScroll();clearTimeout(idle);
  // finish the move the way the visitor was going
  if(!glide&&!calm)idle=setTimeout(()=>{// only once the visitor has committed to the move; otherwise the scroll stays theirs
    if(target2>.02&&target2<.98){const to2=dir>0?(target2>=.1?1:-1):(target2>.9?1:0);if(to2>=0)glideY(track.offsetTop+dist+to2*dist2,500+900*Math.abs(to2-target2),'out');return}
    const to=dir>0?(target>=.2?1:-1):(target>.7?1:0);if(to>=0&&target>.02&&target<.98)glideY(track.offsetTop+to*dist,500+800*Math.abs(to-target),'out')},45);
},{passive:true});
const openRes=()=>{if(calm){scrollTo(0,track.offsetTop+dist);return}if(target<.98)glideY(track.offsetTop+dist,400+1300*(1-target),true)};
agent.addEventListener('click',openRes);
if(CV){
  // the cost panel's edge under the leaderboard is a way in; a toggle or a resize in the chart moves the landing points
  cost.addEventListener('click',()=>{if(target>.98&&target2<.5){const y=track.offsetTop+dist+dist2;if(calm)scrollTo(0,y);else glideY(y,500+900*(1-target2),true)}});
  CV.onchange=()=>draw(cur,cur2,true);
}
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
$$('[data-r]').forEach(el=>io.observe(el));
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
{const ts=$('#timeslices'),tr=ts&&ts.querySelector('#tlTracks');if(tr&&ts.querySelector('.tlv-head')){['#cuts','#chartBox','#axis','#legend'].forEach(q=>ts.insertBefore($(q),tr))}}
const U={"months":["2018-02","2018-03","2018-04","2018-05","2018-06","2018-07","2018-08","2018-09","2018-10","2018-11","2018-12","2019-01","2019-02","2019-03","2019-04","2019-05","2019-06","2019-07","2019-08","2019-09","2019-10","2019-11","2019-12","2020-01","2020-02","2020-03","2020-04","2020-05","2020-06","2020-07","2020-08","2020-09","2020-10","2020-11","2020-12","2021-01","2021-02","2021-03","2021-04","2021-05","2021-06","2021-07","2021-08","2021-09","2021-10","2021-11","2021-12","2022-01","2022-02","2022-03","2022-04","2022-05","2022-06","2022-07","2022-08","2022-09","2022-10","2022-11","2022-12","2023-01","2023-02","2023-03","2023-04","2023-05","2023-06","2023-07","2023-08","2023-09","2023-10","2023-11","2023-12","2024-01","2024-02","2024-03","2024-04","2024-05","2024-06","2024-07","2024-08","2024-09","2024-10","2024-11","2024-12","2025-01","2025-02","2025-03","2025-04","2025-05","2025-06","2025-07"],"series":{"slack":[0,0,13,24,438,186,4,1,3,84,65,81,49,593,230,283,661,1112,712,1294,1802,655,864,1645,1064,2381,3827,2243,5244,12262,13781,8666,9281,10193,8706,9461,10438,7669,5142,5268,5443,4519,3567,3903,2960,4311,3493,4983,4246,6267,6997,9917,8791,11683,11357,10940,12372,12085,15554,19772,16786,13123,10331,12577,9655,9228,5116,3594,3167,4789,5030,6558,7071,6239,2267,1813,1133,973,924,642,762,1001,1067,1761,2351,2908,3256,2483,2984,1495],"gmail":[58,99,17,48,305,290,70,43,109,188,153,108,79,136,140,383,760,535,465,440,1117,454,534,796,976,1145,1240,857,1322,1782,3060,2165,1457,1353,1117,1063,1015,1135,938,905,727,893,995,854,989,964,1065,1598,1768,1874,2060,1737,1640,1795,1731,1614,1557,1610,1892,2791,2365,2092,1386,1243,1244,1901,2889,1752,5524,4287,5132,4147,2659,3328,1838,1464,1585,2456,4475,3076,2821,2784,6245,6292,5468,6486,6401,6400,6881,1675],"github":[0,0,0,0,0,0,0,0,0,0,0,0,32,169,19,0,0,0,0,0,8,0,17,53,116,506,709,727,581,629,532,489,504,541,421,380,356,194,5,0,0,21,158,153,114,95,131,80,82,160,146,389,715,611,707,494,423,521,549,539,556,492,254,869,379,160,165,159,486,747,693,1181,1094,1249,360,240,190,183,71,165,112,12,174,257,1056,1498,1978,1812,1111,1450],"other":[0,0,1,0,14,1079,42,26,45,554,178,98,107,102,127,229,193,168,149,123,196,453,213,335,1292,326,263,215,353,417,499,354,356,297,365,292,230,518,344,253,332,327,290,362,431,370,355,692,1611,1200,731,1052,733,800,771,602,1000,589,841,897,676,818,603,490,855,667,535,366,346,433,437,505,533,324,187,187,162,112,156,154,370,339,200,305,275,370,480,380,273,230]},"slices":[{"k":"s1","cut":"2021-04-18","records":164144,"people":6},{"k":"s2","cut":"2022-05-25","records":256379,"people":9},{"k":"s3","cut":"2023-04-12","records":428125,"people":8},{"k":"s4","cut":"2024-04-07","records":557540,"people":7},{"k":"s5","cut":"2025-07-14","records":664744,"people":8}],"total":667028,"people":46,"apps":11};
// the Scale Labs data-viz palette in the universe viewer's app order; the small apps share Grey 80
const LAYERS=[['slack','Slack','#E27553'],['gmail','Gmail','#65C2B9'],['github','GitHub','#598DD2'],['other','Other apps','#C7C7C7']];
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
    ctx.fillStyle='rgba(242,242,242,.86)';ctx.fillRect(cutX,0,cw-cutX,chh);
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
const nRec=$('#nRec'),nMonths=$('#nMonths');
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
  if(ch!==chapter){chapter=ch;[...story.children].forEach((x,k)=>x.classList.toggle('on',k===ch));const sb=document.querySelector('#tlSlice button[data-s="s'+(ch+1)+'"]');if(sb&&sb.getAttribute('aria-pressed')!=='true')sb.click()}
}
function goCut(c,ms=700,late){if(tw&&tw.intro)reveal=1;tw={t0:performance.now(),ms,c0:cut,c1:c,r0:rec,r1:recAt(c),m0:mo,m1:Math.round(c)+1,mk:c};if(!late){active=sliceAt(c);cutBtns.forEach((b,k)=>b.setAttribute('aria-pressed',k===active))}kick()}
function chartTick(now){
  chartRaf=0;let more=false;
  if(rv){const t=clamp((now-rv.t0)/rv.ms);reveal=out(t);if(t<1)more=true;else rv=null}
  if(drag||Math.abs(dragT-cut)>.01&&!tw&&dragT>=0){cut+=(dragT-cut)*.45;if(Math.abs(dragT-cut)<.01)cut=dragT;rec=recAt(cut);mo=cut+1;mark(cut);more=more||drag||cut!==dragT}
  if(tw&&tw.intro){const t=clamp((now-tw.t0)/tw.ms),e=io3(t);cut=lerp(0,tw.c1,e);reveal=cut/(M-1);rec=recAt(cut);mo=cut+1;let a=-1;sl.forEach((s,i)=>{if(cut>=s.pos-.02)a=i});if(a!==active){active=a;cutBtns.forEach((b,k)=>b.setAttribute('aria-pressed',k===a))}if(t<1)more=true;else{mark(tw.c1);tw=null;dragT=-1}}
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
// the chart wipes in, then the cut sweeps from the first moment to now with the count riding on it
once(box,()=>{chartOn=true;box.classList.add('on');$('#stats').classList.add('on');sizeChart();cut=0;rec=0;mo=0;countUp($('#nPeople'),U.people,1800);countUp($('#nApps'),U.apps,1800);
  tw={intro:true,t0:performance.now(),ms:1800,c1:sl[4].pos};kick()},.25);
// the story sits above the chart now, so its first chapter shows before the chart's intro starts
if(story.children[0])story.children[0].classList.add('on');

const bar0=$('#bar'),setHead=()=>document.documentElement.style.setProperty('--head',bar0.offsetHeight+'px');setHead();

/* ---------- close ---------- */
const closeH=$('#closeH');splitWords(closeH);once(closeH,()=>closeH.classList.add('in'),.5);
const reelIn=$('#reelIn');let reelHTML='';
for(let k=0;k<2;k++){TILES.forEach(([id,,ag])=>{reelHTML+=`<div${ag?' class="a"':''} style="background-image:url(${poster(id)})"></div>`});reelHTML+='<div class="ag"><i class="tri"></i></div>'}
reelIn.innerHTML=reelHTML;
let reelX=0,reelHalf=0,lastY=scrollY,vel=0;

/* ---------- nav and the one frame loop ---------- */
const goY={results:()=>track.offsetTop+dist,findings:()=>$('#findings').offsetTop,day:()=>$('#day').offsetTop-70,company:()=>$('#company').offsetTop,task:()=>$('#task').offsetTop};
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
const navB=$$('#bar nav button'),prog=$('#prog');
let navY=scrollY;const bar=$('#bar');
function navTick(){
  bar.classList.toggle('lite',scrollY>=track.offsetTop+track.offsetHeight-64);
  const y=scrollY+innerHeight*.4,top=q=>$(q).offsetTop;
  const on=y>=top('#close')?'':y>=top('#day')?'day':y>=top('#company')?'company':y>=top('#task')?'task':y>=top('#findings')?'findings':y>=top('#claim')?'':target>.6?'results':'';
  navB.forEach(b=>b.classList.toggle('on',b.dataset.go===on));
  prog.style.transform=`scaleX(${clamp(scrollY/(document.documentElement.scrollHeight-innerHeight)).toFixed(4)})`;
}
let lastT=0;
function tick(now){
  const dt=Math.min(64,now-lastT||16);lastT=now;
  cur+=(target-cur)*(1-Math.exp(-dt/(glide?45:90)));if(Math.abs(target-cur)<.0004)cur=target;
  cur2+=(target2-cur2)*(1-Math.exp(-dt/(glide?45:90)));if(Math.abs(target2-cur2)<.0004)cur2=target2;
  draw(cur,cur2);claimTick();navTick();
  vel+=((scrollY-lastY)-vel)*.2;lastY=scrollY;
  const rr=reelIn.getBoundingClientRect();
  if(rr.top<innerHeight&&rr.bottom>0){if(!reelHalf)reelHalf=reelIn.scrollWidth/2+1;reelX=(reelX+dt*.035+Math.abs(vel)*.6)%reelHalf;reelIn.style.transform=`translate3d(${(-reelX).toFixed(1)}px,0,0)`}
  requestAnimationFrame(tick);
}
addEventListener('resize',()=>{const t0=target,q0=target2,inHero=scrollY<=track.offsetTop+dist+dist2+4;layout();if(inHero)scrollTo(0,track.offsetTop+t0*dist+q0*dist2);readScroll();setHead();if(chartOn)sizeChart();reelHalf=0});
layout();readScroll();cur=target;cur2=target2;draw(cur,cur2,true);
if(document.fonts&&document.fonts.ready)document.fonts.ready.then(()=>{if(chartOn)kick()});
requestAnimationFrame(tick);setTimeout(ambient,1600);

})();

/* Security Cam: the page drives playback (its own autoplay never stops): play when 30% is in view; once fully out, pause and go back to 7:00 */
(()=>{
  const el=document.querySelector('.cz-cam');if(!el||!window.CamFloor)return;
  const cam=window.CamFloor.mount(el,{autoplay:false,rush:11*3600,rushEase:2.5*3600});
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const OPEN=7*3600;
  new IntersectionObserver(([e])=>{
    if(e.intersectionRatio>=.3){if(!cam.S.playing)cam.setPlaying(true)}
    else if(!e.isIntersecting){cam.seek(OPEN);cam.setPlaying(false)}
  },{threshold:[0,.3]}).observe(el);
})();
