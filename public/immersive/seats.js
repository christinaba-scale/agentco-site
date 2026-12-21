/* Seats flip to agents (#seats). Everyone who worked at the company, one desk each, grouped by team. As the section scrolls,
   the desks turn into agents, team by team; each keeps its holder's initials, small, under the agent's mark.
   People, roles and teams come from the shared ../assets/py9/data.js (window.PY9.personas); names are pseudonymised.
   The five personas with no team (one email each, or a mailbox that never sent) have no desk.
   With reduced motion there is no pin: one still floor, every seat already an agent. */
(()=>{
const root=document.getElementById('seats'),floor=document.getElementById('floor');
if(!root||!floor||!window.PY9||!window.PY9.personas)return;
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const people=Object.values(window.PY9.personas).filter(p=>/\w/.test(p.team||''));
// where each team sits on the floor (largest first), and the order agents arrive in: the teams that adopt them first, leadership last
const SIT=['Engineering','Ops','Growth','Sales','Design','Finance','CX','Exec'];
const ARRIVE=['CX','Engineering','Ops','Finance','Sales','Growth','Design','Exec'];
const SENIOR=/\b(lead|head|chief|founder|co-founder|ceo|cto|cro|vp|director|advisor)\b/i;
const NAME={Engineering:'Engineering',Ops:'Operations',Growth:'Growth',Sales:'Sales',Design:'Design',Finance:'Finance',CX:'Customer success',Exec:'Leadership'};
const teams=[...new Set(people.map(p=>p.team))].sort((a,b)=>(SIT.indexOf(a)+99)%99-(SIT.indexOf(b)+99)%99);
const ini=n=>{const w=n.split(' ').filter(Boolean);return (w[0][0]+w[w.length-1][0]).toUpperCase()};
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const desks=[];
floor.innerHTML='';
teams.forEach(t=>{
  const ps=people.filter(p=>p.team===t).sort((a,b)=>b.total-a.total);
  const pod=document.createElement('div');pod.className='pod'+(ps.length<2?' one':'');
  pod.innerHTML=`<span class="mono">${NAME[t]||esc(t)}</span><div class="desks"></div>`;
  const box=pod.querySelector('.desks');
  ps.forEach(p=>{
    const d=document.createElement('div');d.className='desk';d.title=`${p.name}, ${p.role}`;
    d.innerHTML=`<b>${esc(ini(p.name))}</b><i class="tri"></i>`;
    box.appendChild(d);desks.push({el:d,team:t,total:p.total,senior:SENIOR.test(p.role||'')});
  });
  floor.appendChild(pod);
});
// arrival order: by team, then routine roles before leads, founders and advisors, busiest first within each
const order=desks.slice().sort((a,b)=>((ARRIVE.indexOf(a.team)+99)%99-(ARRIVE.indexOf(b.team)+99)%99)||a.senior-b.senior||b.total-a.total);
// teams overlap: each starts once the one before is about 40% through; leadership still waits for everyone
const OVERLAP=.6;let seen=0,end=0;
ARRIVE.forEach((t,i)=>{
  const ts=order.filter(d=>d.team===t),t0=i===ARRIVE.length-1?end+1:seen*OVERLAP;
  ts.forEach((d,j)=>{d.u=t0+j;end=Math.max(end,d.u)});seen+=ts.length;
});
order.sort((a,b)=>a.u-b.u);
const A=.06,B=.9,n=order.length;
order.forEach(d=>{d.at=A+(B-A)*(d.u+.5)/(end+1)});
const cap=root.querySelector('.cap'),track=root.querySelector('.track');
const CAP0=cap.textContent;
if(calm){root.classList.add('still');order.forEach(d=>d.el.classList.add('ag'));cap.textContent='Agents in every seat';return}
let last=-1;
function update(){
  const r=track.getBoundingClientRect(),span=r.height-innerHeight;
  if(r.bottom<-50||r.top>innerHeight+50)return;
  const p=Math.min(1,Math.max(0,-r.top/Math.max(1,span)));
  let k=0;while(k<n&&order[k].at<=p)k++;
  if(k===last)return;last=k;
  order.forEach((d,i)=>d.el.classList.toggle('ag',i<k));
  cap.textContent=k===0?CAP0:k===n?'Agents in every seat':'Agents in '+(NAME[order[k-1].team]||order[k-1].team).toLowerCase().replace(/^./,c=>c.toUpperCase());
}
addEventListener('scroll',update,{passive:true});addEventListener('resize',()=>{last=-1;update()});
update();
})();
