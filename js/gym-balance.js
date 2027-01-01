// ── Smart gym: muscles trained in the last 7 days, and usual or sometimes exercises from real use ──
// Each major muscle twice a week (ACSM). Muscle names are those in GYM_GUIDE; day is the body part that trains it.
const MUSCLES=[
  {name:'Chest',day:'chest',of:['Chest']},
  {name:'Back',day:'back',of:['Back']}, // not upper back: rear shoulder moves would tick it
  {name:'Shoulders',day:'shoulders',of:['Front shoulder','Side shoulder','Rear shoulder']},
  {name:'Biceps',day:'arms',of:['Biceps']},
  {name:'Triceps',day:'arms',of:['Triceps']},
  {name:'Front of thighs',day:'legs',of:['Quads']},
  {name:'Back of thighs, glutes',day:'legs',of:['Hamstrings','Glutes']},
  {name:'Core',day:'core',of:['Core','Lower back']},
];
const dayBefore=(ds,n)=>{const d=new Date(ds+'T12:00:00');d.setDate(d.getDate()-n);return isoDate(d);};
// Dates each muscle was really worked: 2 sets or more in a day, where a helping muscle counts half a set
function muscleDays(log,end){
  const from=dayBefore(end,6),sets=MUSCLES.map(()=>({}));
  log.filter(e=>e.date>=from&&e.date<=end&&e.unit!=='min').forEach(e=>{
    const g=GYM_GUIDE[e.name];
    MUSCLES.forEach((m,i)=>{
      // Your own exercises have no guide, so they count for the body part you saved them under
      const share=g?m.of.some(x=>g.main.includes(x))?1:m.of.some(x=>g.helps.includes(x))?.5:0:m.day===e.day?1:0;
      if(share)sets[i][e.date]=(sets[i][e.date]||0)+e.sets*share;
    });
  });
  return sets.map(s=>Object.keys(s).filter(d=>s[d]>=2).sort());
}
// Body parts with a muscle still under two days, least trained first. One worked that day or the day before is left to recover.
function nextParts(days,end){
  const recent=dayBefore(end,1),parts={};
  MUSCLES.forEach((m,i)=>{const p=parts[m.day]=parts[m.day]||{left:0,tired:false};p.left=Math.max(p.left,2-days[i].length);if(days[i].some(d=>d>=recent))p.tired=true;});
  return Object.keys(parts).filter(k=>parts[k].left>0&&!parts[k].tired).sort((a,b)=>parts[b].left-parts[a].left).slice(0,2);
}
function renderMuscles(){
  const box=document.getElementById('gymMuscles'),days=muscleDays(getList('gym_log'),gymDate);
  if(!days.some(d=>d.length)){box.innerHTML='<div class="md-note">💪 Your muscle check starts with your first saved exercise.</div>';return;}
  const next=gymDate===today()?nextParts(days,gymDate):[],full=days.filter(d=>d.length>1).length,open=box.querySelector('details')?.open;
  box.innerHTML=(next.length?`<div class="md-note">💡 Good to train next: <strong>${next.map(k=>GYM_CHART[k].icon+' '+GYM_CHART[k].label).join(' or ')}</strong></div>`:'')+
    `<details${open?' open':''}><summary>💪 Muscles in the last 7 days: ${full} of ${MUSCLES.length} trained twice</summary>${MUSCLES.map((m,i)=>{const n=days[i].length;
      return`<div class="muscle" role="img" aria-label="${m.name}: ${plural(n,'day')}"><span>${m.name}</span><span class="wk"><i class="${n>0?'on':''}"></i><i class="${n>1?'on':''}"></i></span><small>${n?plural(n,'day'):'–'}</small></div>`;}).join('')}
    <div class="md-note">Two days a week for each muscle is a good aim, not a rule. With few gym days, add a second body part. Helping muscles count half.</div></details>`;
}

// ── Usual and sometimes ──
// What was done in at least half of a body part's workouts, from 4 to 6. Null until there is a month of them.
function realUsual(log,day,chart,end){
  const all=log.filter(e=>e.day===day&&e.date<=end),from=dayBefore(end,60);
  if(!all.length||all.reduce((a,e)=>e.date<a?e.date:a,end)>dayBefore(end,28))return null;
  const mine=all.filter(e=>e.date>from),dates=new Set(mine.map(e=>e.date)),count=id=>mine.filter(e=>e.id===id).length;
  if(dates.size<4)return null;
  const ranked=chart.filter(e=>count(e.id)).sort((a,b)=>count(b.id)-count(a.id)).map(e=>e.id);
  const list=ranked.filter((id,i)=>i<6&&(i<4||count(id)*2>=dates.size));
  return list.length>=4?list:null;
}
// Offered only when it differs from what is ticked; nothing changes until you tap
function newUsual(day){
  const real=realUsual(getList('gym_log'),day,chartFor(day),today()),now=getPicks(day);
  return real&&(real.length!==now.length||real.some(id=>!now.includes(id)))?real:null;
}
function takeUsual(){
  const ids=newUsual(chartDay);
  if(ids){savePicks(chartDay,ids);renderGym();toast('Usual '+GYM_CHART[chartDay].label+' list updated');}
}
function usualBox(){
  const ids=newUsual(chartDay);
  return ids?`<div class="md-label">⭐ What you really do most</div><div class="md-note">${ids.map(id=>esc(chartFor(chartDay).find(e=>e.id===id).name)).join(', ')}</div><button class="btn-s" onclick="takeUsual()">Make these my usual ones</button>`:'';
}
// Every fourth workout of a body part, one Sometimes exercise is offered in place of a usual one
function varietyBox(list){
  if(gymDate!==today()||Object.keys(gymSwaps()).length)return'';
  const sessions=new Set(getList('gym_log').filter(e=>e.day===gymDay&&e.date<gymDate).map(e=>e.date)).size;
  if(!sessions||(sessions+1)%4)return'';
  for(const ex of list.filter(e=>e.day===gymDay&&!gymEntry(e.id)).reverse()){ // the later, smaller exercises first
    const to=swapOptions(ex,chartFor(gymDay),getPicks(gymDay),gymPain())[0];
    if(to)return`<div class="life-row">${gymThumb(to)}<span class="life-main"><span class="life-name">🔄 For a change: ${esc(to.name)}</span><span class="life-sub">today instead of ${esc(ex.name)}</span></span><button class="btn-sm" onclick="swapGym('${ex.id}','${to.id}')">Use</button></div>`;
  }
  return'';
}
