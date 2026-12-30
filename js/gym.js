// ── Gym workouts (Gym tab) and waist (Body → BMI) ─────────────────────
// The user picks the kind of day (chest, legs…); weekdays never decide it.
const GYM_MIN=3,GYM_MAX=8;
let gymDay='chest',gymDraft={};
const weekdayIndex=ds=>(new Date(ds+'T12:00:00').getDay()+6)%7; // Monday is 0
const shortDate=ds=>new Date(ds+'T12:00:00').toLocaleDateString('en-IN',{day:'numeric',month:'short'});
const daysAgo=ds=>{const n=Math.round((new Date(today())-new Date(ds))/864e5);return n===0?'today':n===1?'yesterday':n+' days ago';};

function standardChart(){
  return Object.entries(GYM_CHART).flatMap(([day,c])=>c.list.split('\n').map((l,i)=>{
    const[name,kind,reps,unit]=l.split('|'),[lo,hi]=reps.split('-').map(Number);
    return{id:day+i,day,name,kind,sets:unit==='min'?1:3,lo,hi,unit:unit||'reps'};
  }));
}
// shortcut: the first edit stores the whole chart, so exercises added to the standard list later won't reach that profile
function getChart(){const l=getList('gym_chart');return l.length?l:standardChart();}
const chartFor=day=>getChart().filter(e=>e.day===day);
function getPicks(day){
  const all=JSON.parse(localStorage.getItem(pk('gym_picks'))||'{}'),ids=chartFor(day).map(e=>e.id);
  return(all[day]||ids.slice(0,5)).filter(id=>ids.includes(id));
}
function savePicks(day,ids){
  const all=JSON.parse(localStorage.getItem(pk('gym_picks'))||'{}');
  localStorage.setItem(pk('gym_picks'),JSON.stringify({...all,[day]:ids}));showSaveDot();
}

const fmtSet=e=>`${e.sets}×${e.reps}${e.unit==='reps'?'':' '+e.unit}${e.kg?' @ '+e.kg+' kg':''}`;

// Next target: add reps until the top of the range, then add weight and start again from the lowest reps
function nextTarget(ex,last,step,hold){
  if(!last)return{sets:ex.sets,reps:ex.lo,kg:null};
  const same={sets:last.sets,reps:last.reps,kg:last.kg};
  if(hold)return same;
  if(last.kg&&last.reps>=ex.hi&&last.sets>=ex.sets)return{sets:last.sets,reps:ex.lo,kg:last.kg+step};
  if(last.kg&&last.reps>=ex.hi)return{...same,sets:last.sets+1};
  const more={reps:1,sec:5,min:2}[ex.unit];
  return{...same,reps:last.reps<ex.hi?Math.min(ex.hi,last.reps+more):last.reps+(ex.unit==='reps'?1:0)};
}
// A short night, low energy or a tough day is not the day to add weight
function isTiredToday(){
  const e=getMyDay(today()),m=sleepMinutes(e);
  return!!e.tough||e.energy==='low'||(m!==null&&m<360);
}

// Estimate: MET × 3.5 × body weight ÷ 200 per minute, counting 2.5 minutes a set with rest
const setMinutes=e=>e.unit==='min'?e.sets*e.reps:e.sets*2.5;
function gymCalories(e,kind){
  const kg=(getWeightLog().slice(-1)[0]||{kg:70}).kg;
  return Math.round((kind==='c'?6:3.5)*3.5*kg/200*setMinutes(e));
}
// Today's workout is one line in the exercise history, so calories burned reach the Reports tab
function syncGymToExerciseLog(){
  const t=today(),done=getList('gym_log').filter(e=>e.date===t);
  const log=getExerciseLog().filter(e=>!(e.gym&&e.date===t));
  if(done.length)log.push({date:t,type:'Gym',duration:Math.round(done.reduce((s,e)=>s+setMinutes(e),0)),burn:done.reduce((s,e)=>s+e.kcal,0),gym:true});
  saveExerciseLog(log);syncMovement();renderExerciseList();
}
// Movement in My Day follows today's log: a workout ticks Gym; only a walk or yoga ticks Light, unless something is already picked
function movementFor(types,move){
  if(types.some(t=>!['Walking','Yoga','Other'].includes(t)))return'gym';
  const kept=move==='gym'?undefined:move;
  return kept||(types.length?'light':undefined);
}
function syncMovement(){
  const t=today(),d=getMyDay(t);
  d.move=movementFor(getExerciseLog().filter(e=>e.date===t).map(e=>e.type),d.move);
  localStorage.setItem(pk('myday:'+t),JSON.stringify(d));renderMyDay();
}

function pickGymDay(day){gymDay=day;renderGym();}
function setGymTarget(n){localStorage.setItem(pk('gym_target'),n);renderGym();}
function draftGym(id,field,val){const k=pk(id);gymDraft[k]={...gymDraft[k],[field]:val};}
function saveGymSet(id){
  const ex=getChart().find(e=>e.id===id),row=document.getElementById('gx-'+id);
  const num=f=>parseFloat(row.querySelector(`[data-g=${f}]`).value)||0;
  const sets=num('sets'),reps=num('reps'),kg=num('kg');
  if(!(sets>=1&&sets<=20&&reps>=1&&reps<=600&&kg>=0&&kg<=500)){toast('Check sets, '+ex.unit+' and weight');return;}
  const e={date:today(),day:ex.day,id,name:ex.name,sets,reps,unit:ex.unit,kg:kg||null};
  e.kcal=gymCalories(e,ex.kind);
  const before=getList('gym_log').filter(x=>x.id===id&&x.date<today()&&x.kg);
  saveList('gym_log',[...getList('gym_log'),e]);
  delete gymDraft[pk(id)];
  syncGymToExerciseLog();renderGym();
  toast(kg&&before.length&&kg>Math.max(...before.map(x=>x.kg))?'🏆 New best: '+kg+' kg':ex.name+' done');
}
function delGymSet(i){const l=getList('gym_log');l.splice(i,1);saveList('gym_log',l);syncGymToExerciseLog();renderGym();}

function togglePick(id){
  const picks=getPicks(gymDay);
  if(!picks.includes(id)&&picks.length>=GYM_MAX){toast('Up to '+GYM_MAX+' exercises a day. Remove one first');renderGym();return;}
  savePicks(gymDay,picks.includes(id)?picks.filter(x=>x!==id):[...picks,id]);renderGym();
}
function saveChartItem(id){
  const val=f=>document.querySelector(`#gymForm [data-c=${f}]`).value.trim();
  const name=val('name'),lo=parseInt(val('lo'),10),hi=parseInt(val('hi'),10),sets=parseInt(val('sets'),10);
  if(!name||!(sets>=1&&sets<=20&&lo>=1&&hi>=lo&&hi<=600)){toast('Enter a name, sets, and a low to high range');return;}
  const chart=getChart(),item={id:id||'x'+Date.now(),day:gymDay,name,kind:val('kind'),sets,lo,hi,unit:val('unit')};
  const i=chart.findIndex(e=>e.id===id),picks=getPicks(gymDay);
  if(i>=0)chart[i]=item;else chart.push(item);
  saveList('gym_chart',chart);
  if(i<0&&picks.length<GYM_MAX)savePicks(gymDay,[...picks,item.id]);
  renderGym();toast(name+' saved');
}
function delChartItem(id){
  const chart=getChart(),ex=chart.find(e=>e.id===id);
  if(chartFor(gymDay).length<=GYM_MIN){toast('Keep at least '+GYM_MIN+' exercises');return;}
  if(!confirm('Remove "'+ex.name+'" from the chart? Past workouts stay.'))return;
  const picks=getPicks(gymDay).filter(x=>x!==id);
  saveList('gym_chart',chart.filter(e=>e.id!==id));savePicks(gymDay,picks);renderGym();
}

function renderGym(editId){
  const t=today(),log=getList('gym_log').map((e,i)=>({...e,i})),chart=chartFor(gymDay),picks=getPicks(gymDay),tired=isTiredToday();
  const week=weekDates(t),target=+localStorage.getItem(pk('gym_target'))||5;
  const trained=new Set(log.filter(e=>e.date>=week[0]&&e.date<=t).map(e=>e.date)).size;
  document.getElementById('gymWeek').innerHTML=`<span class="wk" role="img" aria-label="${trained} of ${target} workout days this week">${Array.from({length:Math.max(target,trained)},(_,i)=>`<i class="${i<trained?'on':''}"></i>`).join('')}</span> <strong>${trained}/${target}</strong> this week <select aria-label="Workout days a week" onchange="setGymTarget(this.value)">${[2,3,4,5,6].map(n=>`<option value="${n}"${n===target?' selected':''}>${n} days</option>`).join('')}</select>`;
  document.getElementById('gymDayPicks').innerHTML=Object.entries(GYM_CHART).map(([k,c])=>{
    const last=log.filter(e=>e.day===k).pop();
    return`<button class="period-btn${k===gymDay?' active':''}" aria-pressed="${k===gymDay}" onclick="pickGymDay('${k}')"><span class="gym-pic">${c.icon}</span>${c.label}<small>${last?daysAgo(last.date):'not yet'}</small></button>`;
  }).join('');
  document.getElementById('gymToday').innerHTML=`<div class="md-label">${GYM_CHART[gymDay].label} day · ${picks.length} exercises${picks.length<GYM_MIN?` (pick at least ${GYM_MIN})`:''}</div>${tired?'<div class="md-note">Short sleep or low energy today: repeat last time\'s weights, or go lighter.</div>':''}`+
    chart.filter(e=>picks.includes(e.id)).map(ex=>{
      const all=log.filter(e=>e.id===ex.id),done=all.filter(e=>e.date===t),past=all.filter(e=>e.date<t),last=past[past.length-1];
      const v={...nextTarget(ex,last,GYM_CHART[gymDay].step,tired),...gymDraft[pk(ex.id)]};
      const box=(f,label,step)=>`<label>${label}<input type="number" data-g="${f}" min="0" step="${step}" inputmode="decimal" value="${esc(v[f]??'')}" oninput="draftGym('${ex.id}','${f}',this.value)"></label>`;
      const kgs=past.filter(e=>e.kg).map(e=>e.kg);
      return`<div class="gym-ex${done.length?' done':''}" id="gx-${ex.id}"><div class="life-name">${esc(ex.name)}</div>
        <div class="life-sub">${last?`Last (${shortDate(last.date)}): ${fmtSet(last)}`:`Aim for ${ex.sets}×${ex.lo}–${ex.hi}${ex.unit==='reps'?'':' '+ex.unit}. Start light.`}${kgs.length>1?` · Started ${kgs[0]} kg, best ${Math.max(...kgs)} kg`:''}</div>
        ${done.map(e=>`<div class="gym-done"><span class="tick on"></span>${fmtSet(e)} · ~${e.kcal} kcal <button class="del" aria-label="Undo" onclick="delGymSet(${e.i})">✕</button></div>`).join('')||`<div class="gym-nums">${box('sets','Sets',1)}${box('reps',{reps:'Reps',sec:'Seconds',min:'Minutes'}[ex.unit],1)}${ex.unit==='min'?'<input type="hidden" data-g="kg" value="">':box('kg','Weight kg',0.5)}<button class="tick" aria-label="Done: ${esc(ex.name)}" onclick="saveGymSet('${ex.id}')"></button></div>`}</div>`;
    }).join('');
  const now=log.filter(e=>e.date===t);
  document.getElementById('gymTotal').textContent=now.length?`Today: ${now.length} exercises · ~${now.reduce((s,e)=>s+e.kcal,0)} kcal · ${Math.round(now.reduce((s,e)=>s+(e.unit==='reps'&&e.kg?e.sets*e.reps*e.kg:0),0)).toLocaleString('en-IN')} kg lifted in total`:'';
  const cur=chart.find(e=>e.id===editId)||{kind:'c',sets:3,lo:8,hi:12,unit:'reps'};
  const opt=(f,o)=>`<select data-c="${f}">${o.map(([v,l])=>`<option value="${v}"${cur[f]===v?' selected':''}>${l}</option>`).join('')}</select>`;
  document.getElementById('gymChart').innerHTML=chart.map(ex=>`<div class="life-row"><label class="gym-pick"><input type="checkbox"${picks.includes(ex.id)?' checked':''} onchange="togglePick('${ex.id}')"><span>${esc(ex.name)}<small>${ex.sets}×${ex.lo}–${ex.hi}${ex.unit==='reps'?'':' '+ex.unit}</small></span></label><button class="life-icon" aria-label="Edit ${esc(ex.name)}" onclick="renderGym('${ex.id}')">✏️</button><button class="life-icon" aria-label="Remove ${esc(ex.name)}" onclick="delChartItem('${ex.id}')">✕</button></div>`).join('')+
    `<details class="life-form" id="gymForm"${editId?' open':''}><summary>${editId?'Edit exercise':'+ Add your own exercise'}</summary>
      <label>Name<input type="text" data-c="name" maxlength="60" value="${esc(cur.name||'')}"></label>
      <div class="gym-nums"><label>Sets<input type="number" data-c="sets" value="${cur.sets}"></label><label>From<input type="number" data-c="lo" value="${cur.lo}"></label><label>To<input type="number" data-c="hi" value="${cur.hi}"></label></div>
      <div class="gym-nums"><label>Counted in${opt('unit',[['reps','Reps'],['sec','Seconds'],['min','Minutes']])}</label><label>Effort${opt('kind',[['c','Heavy, many muscles'],['i','Light, one muscle']])}</label></div>
      <button class="btn-p" onclick="saveChartItem('${editId||''}')">Save</button></details>`;
  const dates=[...new Set(log.filter(e=>e.date<t).map(e=>e.date))].sort().reverse().slice(0,6);
  document.getElementById('gymHist').innerHTML=dates.map(d=>`<div class="md-label">${shortDate(d)}</div>`+log.filter(e=>e.date===d).map(e=>`<div class="stat-row"><span>${esc(e.name)}</span><span>${fmtSet(e)} <button class="del" aria-label="Delete" onclick="delGymSet(${e.i})">✕</button></span></div>`).join('')).join('')||'<div class="empty">Past workouts will show here</div>';
}

// ── Waist ─────────────────────────────────────────────────────────────────────
function saveWaist(){
  const cm=parseFloat(document.getElementById('waistInput').value);
  if(!(cm>=40&&cm<=200)){toast('Enter waist in cm (40 to 200)');return;}
  saveList('waist_log',[...getList('waist_log').filter(e=>e.date!==today()),{date:today(),cm}]);
  document.getElementById('waistInput').value='';renderWaist();toast('Waist saved');
}
function delWaist(i){const l=getList('waist_log');l.splice(i,1);saveList('waist_log',l);renderWaist();}
function renderWaist(){
  const log=getList('waist_log');
  document.getElementById('waistHist').innerHTML=log.map((e,i)=>`<div class="stat-row"><span class="sr-label">${shortDate(e.date)}</span><span>${e.cm} cm${i?` (${e.cm-log[0].cm>0?'+':''}${Math.round((e.cm-log[0].cm)*10)/10} since start)`:''} <button class="del" aria-label="Delete" onclick="delWaist(${i})">✕</button></span></div>`).reverse().slice(0,6).join('');
}
