/* The board's Cost Frontier tab (#cost, inside #res). One point per model, drawn as its maker's mark
   (logos.js) on a small disc: its cost per run (USD at list prices, log scale) against its pass rate or mean score,
   from ../assets/data/cost.js (window.COST). Four toggles, as in the chart the data came from: scope, x axis (cost,
   or the model's output tokens per run), y axis and cost (mean or median; the tokens are a mean only, so it is off
   on that axis). The line is the frontier: the models no other model beats on both the x axis (cost or tokens) and
   score. Models with no list price are plotted on the token axis only.
   The hero (site.js) owns the tabs: on a switch to this one it fades the points in where they sit, left to right,
   through window.COSTVIZ (pos, land, front, layout). Left alone, the chart simply shows every dot.
   Hover, focus or tap a dot for its numbers; the same numbers are in a table for screen readers. */
(()=>{
const root=document.getElementById('cost'),flyEl=document.getElementById('fly'),D=window.COST,LG=window.LOGOS||null;
if(!root||!D||!Array.isArray(D.models)||!D.models.length)return;
const $=(s,r=root)=>r.querySelector(s);
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const SCOPES=D.scopes||[['ST','ST'],['SLH','SLH'],['all','All']];
const XS=[['cost','Cost'],['out','Output tokens']],YS=[['pass','Pass rate'],['score','Mean score']],CS=[['mean','Mean'],['median','Median']];
const st={scope:D.scope||SCOPES[SCOPES.length-1][0],x:'cost',y:'pass',c:'mean'};
// a run's place on the x axis: its cost in USD, or its output tokens (the data file holds them in thousands)
const outT=d=>d.outK>0?d.outK*1e3:null,xv=d=>st.x==='cost'?d[st.c]:outT(d);
const tok=v=>{if(v==null)return 'no count';const u=v>=1e9?[1e9,'B']:v>=1e6?[1e6,'M']:v>=1e3?[1e3,'K']:[1,''];return +(v/u[0]).toPrecision(3)+u[1]};
const shown=m=>m.lb||m.name; // the name the page shows is the leaderboard's
const usd=v=>v==null?'no list price':v<10?'$'+v.toFixed(2):'$'+Math.round(v);
const pct=v=>(v*100).toFixed(1)+'%';
const plural=(n,w)=>n+' '+w+(n===1?'':'s');
// the leaderboard's first row keeps its sand colour here
const lead=(()=>{const L=window.LEADERBOARD;if(!L||!L.rows||!L.rows.length)return null;const m=(L.metrics||['pass@1'])[0],v=r=>((r.scores||{})[m]||[0])[0];return [...L.rows].sort((a,b)=>v(b)-v(a))[0].model})();

/* ---------- the panel's parts ---------- */
// the scopes' full names, shown as a tooltip on their short buttons (21 Dec 2026)
const FULL={ST:'Single Turn',SLH:'Super Long Horizon'};
const seg=(key,label,opts)=>`<span class="seg" role="group" aria-label="${label}"><span class="lab mono">${label}</span><span class="sg">${opts.map(([v,t])=>{const f=key==='scope'&&FULL[v];return `<button type="button" data-k="${key}" data-v="${esc(v)}" aria-pressed="false"${f?` data-tip="${esc(f)}" aria-label="${esc(f)} (${esc(t)})"`:''}>${esc(t)}</button>`}).join('')}</span></span>`;
const ctl=$('#costCtl'),plot=$('#costPlot'),note=$('#costNote'),tbl=$('#costTable'),meta=$('#costMeta'),keyEl=$('#costKey'),basisEl=$('#costBasis');
ctl.innerHTML=seg('scope','Scope',SCOPES)+seg('x','X axis',XS)+seg('y','Y axis',YS)+seg('c','Cost',CS);
if(meta)meta.innerHTML=(D.draft?'Draft':'')+(D.asOf?`<i>${D.draft?' · ':''}runs as of ${esc(D.asOf)}</i>`:'');
plot.innerHTML='<svg class="cg" aria-hidden="true"></svg><div class="pts"></div><div class="tip" hidden></div>';
const svg=$('.cg'),layer=$('.pts'),tip=$('.tip');
const dots={},labels={},state={};
D.models.forEach(m=>{
  const k=shown(m),b=document.createElement('button'),l=document.createElement('span');
  b.type='button';b.className='pt'+(k===lead?' lead':'');b.dataset.m=k;b.hidden=true;b.innerHTML='<i class="ch">'+(LG?LG.svg(k):'')+'</i>';
  l.className='lb'+(k===lead?' lead':'');l.textContent=k;l.hidden=true;
  layer.append(b,l);dots[k]=b;labels[k]=l;
});

const api=window.COSTVIZ={pos:{},driven:false,onchange:null,chip:22,mark:13,layout,land,front:drawFront};
let W=0,H=0,R=11,F=1,L=0,Ykey='pass',cur={},P=[];
const frontier=list=>new Set(list.filter(a=>!list.some(b=>b!==a&&b.c<=a.c&&b.v>=a.v&&(b.c<a.c||b.v>a.v))).map(a=>a.k));

/* the plot's box can fall between pixels on screen (the panel's padding and headline are fluid sizes, and the pinned
   stage leaves from a fractional height): nudge it back onto whole pixels, or every grid line, number and the hover
   box is drawn soft. Measured where it really is: on layout, on hover, and once scrolling stops */
function snap(){
  plot.style.translate='';
  const pr=plot.getBoundingClientRect();if(!pr.width)return;
  const nx=Math.round(pr.left)-pr.left,ny=Math.round(pr.top)-pr.top;
  if(Math.abs(nx)>.01||Math.abs(ny)>.01)plot.style.translate=`${nx.toFixed(3)}px ${ny.toFixed(3)}px`;
}
let snapT=0;addEventListener('scroll',()=>{clearTimeout(snapT);snapT=setTimeout(snap,160)},{passive:true});
function layout(){
  W=plot.clientWidth;H=plot.clientHeight;if(!W||!H)return;snap();
  // a point is a disc `chip` wide holding a mark `mark` wide; the copies in flight (#fly) take the same sizes
  const small=W<520,C=small?18:22,mk=small?11:13;R=C/2;api.chip=C;api.mark=mk;
  [root,flyEl].forEach(e=>{if(e){e.style.setProperty('--chip',C+'px');e.style.setProperty('--mark',mk+'px')}});
  const M=small?{l:44,r:12,t:24,b:42}:{l:54,r:16,t:26,b:46};
  const rows=D.models.filter(m=>m[st.scope]).map(m=>({k:shown(m),d:m[st.scope]}));
  const onCost=st.x==='cost',pts=rows.filter(r=>xv(r.d)!=null),unp=rows.filter(r=>xv(r.d)==null),none=D.models.filter(m=>!m[st.scope]).map(shown);
  // a scope where nothing passes yet has no pass rates to compare: it shows mean score
  const forced=st.y==='pass'&&pts.length>0&&pts.every(r=>!r.d.pass);Ykey=forced?'score':st.y;
  cur=Object.fromEntries(rows.map(r=>[r.k,r]));
  ctl.querySelectorAll('button').forEach(b=>{const k=b.dataset.k,v=b.dataset.v;
    b.setAttribute('aria-pressed',k==='y'?v===Ykey:st[k]===v);if(k==='y'&&v==='pass')b.disabled=forced;if(k==='c')b.disabled=!onCost});
  if(keyEl)keyEl.textContent=onCost?'Cost frontier: no model scores more for less':'Token frontier: no model scores more on fewer';
  if(basisEl)basisEl.textContent=onCost?'Model cost per run, at list prices':'The model\u2019s own output tokens per run, mean';
  if(!pts.length){svg.innerHTML='';Object.keys(dots).forEach(k=>{dots[k].hidden=labels[k].hidden=true});api.pos={};note.textContent=onCost?'No priced runs in this scope.':'No runs with a token count in this scope.';return}

  // the x axis: the 1-3-10 ticks that just hold the costs (or token counts) on show
  const T=onCost?[.1,.3,1,3,10,30,100,300,1000,3000]:[1e3,3e3,1e4,3e4,1e5,3e5,1e6,3e6,1e7,3e7,1e8],costs=pts.map(r=>xv(r.d));
  const lo=[...T].reverse().find(t=>t<=Math.min(...costs))||T[0],hi=T.find(t=>t>=Math.max(...costs))||T[T.length-1];
  const xt=T.filter(t=>t>=lo&&t<=hi),lg=Math.log10;
  const sx=c=>M.l+(lg(c)-lg(lo))/(lg(hi)-lg(lo))*(W-M.l-M.r);
  const ymax=Ykey==='pass'?Math.max(.3,Math.ceil(Math.max(...pts.map(r=>r.d.pass))*10+.5)/10):1;
  const zy=H-M.b-R-4,sy=v=>zy-v/ymax*(zy-M.t-R); // zero sits a dot's height above the axis line
  const step=Ykey==='pass'?(ymax<=.3&&H>=240?.05:.1):(H>=200?.2:.5),yt=[];
  for(let v=0;v<=ymax+1e-9;v+=step)yt.push(+v.toFixed(2));

  // each mark at its point; marks that would overlap move apart a little, never far
  P=pts.map(r=>({k:r.k,c:xv(r.d),v:r.d[Ykey],x0:sx(xv(r.d)),y0:sy(r.d[Ykey])}));P.forEach(p=>{p.x=p.x0;p.y=p.y0});
  const gap=2*R+2;
  for(let it=0;it<120;it++){
    let moved=false;
    for(let i=0;i<P.length;i++)for(let j=i+1;j<P.length;j++){
      const a=P[i],b=P[j];let dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy);
      if(d>=gap)continue;
      if(d<.01){dx=0;dy=-1;d=1}
      const k=(gap-d)/2/d;a.x-=dx*k;a.y-=dy*k;b.x+=dx*k;b.y+=dy*k;moved=true;
    }
    P.forEach(p=>{p.x+=(p.x0-p.x)*.03;p.y+=(p.y0-p.y)*.03});
    if(!moved)break;
  }
  P.forEach(p=>{const dx=p.x-p.x0,dy=p.y-p.y0,d=Math.hypot(dx,dy),cap=small?7:10;if(d>cap){p.x=p.x0+dx/d*cap;p.y=p.y0+dy/d*cap}});
  const fset=frontier(P),fl=P.filter(p=>fset.has(p.k)).sort((a,b)=>a.c-b.c);

  // names: the leader, then the frontier, then by score; the first free place around the dot, or none (hover shows it)
  const ctx=(layout.c=layout.c||document.createElement('canvas').getContext('2d'));
  const FS=small?12:13;ctx.font=`400 ${FS}px ${getComputedStyle(root).fontFamily}`;
  const boxes=P.map(p=>[p.x-R-2,p.y-R-2,p.x+R+2,p.y+R+2]),line=[];
  for(let i=1;i<fl.length;i++){const a=fl[i-1],b=fl[i],n=Math.ceil(Math.hypot(b.x0-a.x0,b.y0-a.y0)/6);
    for(let k=0;k<=n;k++){const x=a.x0+(b.x0-a.x0)*k/n,y=a.y0+(b.y0-a.y0)*k/n;line.push([x-2,y-2,x+2,y+2])}}
  const hits=(b,list)=>list.some(o=>b[0]<o[2]&&b[2]>o[0]&&b[1]<o[3]&&b[3]>o[1]);
  // a name may touch its own disc's margin (the corner places do), never another disc or name
  const free=(b,onLine,own)=>b[0]>=M.l-4&&b[2]<=W-2&&b[1]>=0&&b[3]<=H-M.b+2&&!hits(b,boxes.filter(o=>o!==own))&&(onLine||!hits(b,line));
  const order=[...P].sort((a,b)=>((b.k===lead)-(a.k===lead))||(fset.has(b.k)-fset.has(a.k))||(a.y0-b.y0)||(a.x0-b.x0));
  const named=new Set(order.slice(0,small?7:99).map(p=>p.k));
  order.forEach(p=>{
    p.label=null;if(!named.has(p.k))return;const own=boxes[P.indexOf(p)];
    const w=Math.ceil(ctx.measureText(p.k).width),h=FS+2,g=R+5;
    const ring=[[p.x+g,p.y-h/2],[p.x-g-w,p.y-h/2],[p.x-w/2,p.y-g-h],[p.x-w/2,p.y+g],[p.x+g-3,p.y-g-h+5],[p.x+g-3,p.y+g-5],[p.x-g-w+3,p.y-g-h+5],[p.x-g-w+3,p.y+g-5]];
    const place=onLine=>ring.find(([x,y])=>free([x-2,y-1,x+w+2,y+h+1],onLine,own));
    const at=place(false)||place(true); // clear of the frontier line if it can be; its halo keeps it readable over the line
    if(at){p.label=[Math.round(at[0]),Math.round(at[1])];boxes.push([at[0]-2,at[1]-1,at[0]+w+2,at[1]+h+1])}
  });

  // axes, grid and the frontier
  // every 1px line sits on a whole pixel (n + .5), so the grid, the ticks and the axes stay sharp
  const s=[],f1=n=>n.toFixed(1),px=n=>(Math.round(n)+.5).toFixed(1),TK=5,ax=H-M.b,ox=px(M.l),oy=px(ax);
  yt.forEach(v=>{const y=px(sy(v));s.push(`<line class="gl" x1="${ox}" x2="${W-M.r}" y1="${y}" y2="${y}"/><line class="tk" x1="${M.l-TK}" x2="${ox}" y1="${y}" y2="${y}"/><text x="${M.l-TK-6}" y="${f1(sy(v)+FS*.36)}" text-anchor="end">${Ykey==='pass'?Math.round(v*100)+'%':v.toFixed(1)}</text>`)});
  xt.forEach(v=>{const x=px(sx(v));s.push(`<line class="gl gx" x1="${x}" x2="${x}" y1="${M.t}" y2="${oy}"/><line class="tk" x1="${x}" x2="${x}" y1="${oy}" y2="${ax+TK}"/><text x="${f1(sx(v))}" y="${f1(ax+TK+FS+2)}" text-anchor="middle">${onCost?'$'+v:tok(v)}</text>`)});
  s.push(`<line class="axl" x1="${ox}" x2="${ox}" y1="${M.t}" y2="${oy}"/><line class="axl" x1="${M.l}" x2="${W-M.r}" y1="${oy}" y2="${oy}"/>`);
  s.push(`<text class="ax" x="0" y="${FS}">${Ykey==='pass'?'Pass rate':'Mean score'}</text><text class="ax" x="${W-M.r}" y="${H-3}" text-anchor="end">${onCost?(st.c==='mean'?'Mean':'Median')+' cost per run, USD (log scale)':'Mean output tokens per run (log scale)'}</text>`);
  if(fl.length>1)s.push(`<path class="fr" d="${fl.map((p,i)=>(i?'L':'M')+f1(p.x0)+','+f1(p.y0)).join('')}"/>`);
  svg.setAttribute('viewBox',`0 0 ${W} ${H}`);svg.innerHTML=s.join('');
  const fp=svg.querySelector('.fr');L=fp?fp.getTotalLength():0;
  if(fp){fp.style.strokeDasharray=L;fp.style.strokeDashoffset=(L*(1-F)).toFixed(1)}

  // dots and names
  const here=Object.fromEntries(P.map(p=>[p.k,p]));api.pos={};
  Object.keys(dots).forEach(k=>{
    const p=here[k],b=dots[k],l=labels[k];
    if(!p){b.hidden=l.hidden=true;b.classList.remove('in');l.classList.remove('in');state[k]=false;return}
    const d=cur[k].d;
    const bx=Math.round(p.x-R),by=Math.round(p.y-R); // whole pixels, so the ring and the mark stay sharp
    b.hidden=false;b.style.transform=`translate(${bx}px,${by}px)`;
    b.setAttribute('aria-label',`${k}: ${onCost?usd(d[st.c])+' '+st.c+' cost per run':tok(outT(d))+' output tokens per run'}, pass rate ${pct(d.pass)}, mean score ${d.score.toFixed(3)}, ${plural(d.runs,'run')}`);
    l.hidden=!p.label;if(p.label){l.style.left=p.label[0]+'px';l.style.top=p.label[1]+'px'}
    api.pos[k]={x:plot.offsetLeft+bx+R,y:plot.offsetTop+by+R};
    if(!api.driven){b.classList.add('in');l.classList.add('in');state[k]=true}
  });

  // the line under the chart, and the table behind it
  const rs=pts.map(r=>r.d.runs),a=Math.min(...rs),b=Math.max(...rs),bits=[];
  if(forced)bits.push('No model passes a task in this scope yet, so this shows mean score.');
  bits.push('ST is single-turn tasks, SLH super-long-horizon tasks, All both.');
  bits.push(a===b?`${plural(a,'run')} per model.`:`${a} to ${b} runs per model.`);
  bits.push('Pass rate counts three runs per task; a run that did not finish counts as a fail.');
  if(unp.length)bits.push((onCost?'No list price, not plotted: ':'No token count, not plotted: ')+unp.map(r=>r.k).join(', ')+'.');
  if(none.length)bits.push('No runs here: '+none.join(', ')+'.');
  note.textContent=bits.join(' ');
  const scopeName=(SCOPES.find(x=>x[0]===st.scope)||[0,st.scope])[1];
  tbl.innerHTML=`<table><caption>Cost and output tokens per run and score by model, scope ${esc(scopeName)}</caption><tr><th>Model</th><th>Runs</th><th>Tasks</th><th>Pass rate</th><th>Mean score</th><th>Mean cost per run</th><th>Median cost per run</th><th>Mean output tokens per run</th></tr>`+
    [...rows].sort((x,y)=>y.d.pass-x.d.pass||y.d.score-x.d.score).map(r=>`<tr><th>${esc(r.k)}</th><td>${r.d.runs}</td><td>${r.d.tasks}</td><td>${pct(r.d.pass)}</td><td>${r.d.score.toFixed(3)}</td><td>${usd(r.d.mean)}</td><td>${usd(r.d.median)}</td><td>${tok(outT(r.d))}</td></tr>`).join('')+'</table>';
}

/* ---------- what the hero drives: a dot has landed; how much of the frontier is drawn ---------- */
function land(k,on){
  const b=dots[k];if(!b||b.hidden||state[k]===on)return;
  state[k]=on;b.classList.toggle('in',on);labels[k].classList.toggle('in',on);
}
function drawFront(v){
  if(v===F)return;F=v;
  const fp=svg.querySelector('.fr');if(fp){fp.style.transition='none';fp.style.strokeDashoffset=(L*(1-F)).toFixed(1)}
}

/* ---------- a dot's numbers ---------- */
function hl(k){
  root.classList.toggle('hl',!!k);
  Object.keys(dots).forEach(x=>{dots[x].classList.toggle('on',x===k);labels[x].classList.toggle('on',x===k)});
}
function show(k){
  const r=cur[k],p=P.find(x=>x.k===k);if(!r||!p)return;hl(k);snap();
  const d=r.d,scopeName=(SCOPES.find(x=>x[0]===st.scope)||[0,st.scope])[1],by=LG?LG.maker(k):'';
  tip.innerHTML=`<b>${esc(k)}</b><span>${by?esc(by)+' · ':''}${esc(scopeName)} · ${plural(d.runs,'run')}, ${plural(d.tasks,'task')}</span><dl><dt>Pass rate</dt><dd>${pct(d.pass)}</dd><dt>Mean score</dt><dd>${d.score.toFixed(3)}</dd><dt>Mean cost per run</dt><dd>${usd(d.mean)}</dd><dt>Median cost per run</dt><dd>${usd(d.median)}</dd><dt>Output tokens per run</dt><dd>${tok(outT(d))}</dd></dl>`;
  tip.hidden=false;
  const tw=tip.offsetWidth,th=tip.offsetHeight;let x=p.x+R+8;if(x+tw>W)x=p.x-R-8-tw;
  tip.style.left=Math.round(clamp(x,0,Math.max(0,W-tw)))+'px';tip.style.top=Math.round(clamp(p.y-th/2,0,Math.max(0,H-th)))+'px';
}
let pinned=null;
const hide=()=>{tip.hidden=true;hl(null)};
Object.entries(dots).forEach(([k,b])=>{
  b.addEventListener('pointerenter',e=>{if(e.pointerType!=='touch')show(k)});
  b.addEventListener('pointerleave',e=>{if(e.pointerType!=='touch'&&pinned!==k)hide()});
  b.addEventListener('focus',()=>show(k));b.addEventListener('blur',()=>{if(pinned!==k)hide()});
  b.addEventListener('click',e=>{e.stopPropagation();if(pinned===k){pinned=null;hide()}else{pinned=k;show(k)}});
});
document.addEventListener('click',e=>{if(pinned&&!(e.target.closest&&e.target.closest('#cost .pt'))){pinned=null;hide()}});

/* ---------- the four toggles: the dots glide to their new places, the names and the frontier follow ---------- */
let swapT=0;
ctl.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b||b.disabled)return;
  const k=b.dataset.k,v=b.dataset.v;if(st[k]===v&&(k!=='y'||Ykey===v))return;
  st[k]=v;pinned=null;hide();
  Object.values(labels).forEach(l=>l.classList.remove('in'));
  layout();
  clearTimeout(swapT);swapT=setTimeout(()=>Object.keys(labels).forEach(x=>{if(state[x]&&!dots[x].hidden)labels[x].classList.add('in')}),380);
  const fp=svg.querySelector('.fr');
  if(fp&&F>=1){fp.style.transition='none';fp.style.strokeDashoffset=L;requestAnimationFrame(()=>requestAnimationFrame(()=>{fp.style.transition='stroke-dashoffset .9s ease .3s';fp.style.strokeDashoffset=0}))}
  api.onchange&&api.onchange();
});

let rt=0;
if(window.ResizeObserver)new ResizeObserver(()=>{clearTimeout(rt);rt=setTimeout(()=>{layout();api.onchange&&api.onchange()},100)}).observe(plot);
if(document.fonts&&document.fonts.ready)document.fonts.ready.then(()=>{layout();api.onchange&&api.onchange()});
layout();
})();
