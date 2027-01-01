// ── Gym sets: goal, weight range for each set, one-tap ticks, rest timer ──────
const GYM_GOALS={
  fit:{label:'Normal fitness',reps:12,rest:90,tip:'Finish each exercise feeling you could do about 2 more reps.'},
  strong:{label:'Get stronger',reps:8,rest:150,tip:'Fewer reps, more weight and a longer rest.'},
  fat:{label:'Lose fat',reps:12,rest:60,tip:'Short rest, then 15 minutes of brisk walking. Food matters most.'},
};
const gymGoal=()=>GYM_GOALS[localStorage.getItem(pk('gym_goal'))]||GYM_GOALS.fit;
function setGymGoal(k){localStorage.setItem(pk('gym_goal'),k);showSaveDot();renderGym();}
const restText=s=>Math.floor(s/60)+':'+String(s%60).padStart(2,'0');

// Finished sets of a log entry. Entries before v5.6 hold one line for all sets; newer ones keep every set in rows.
const setsOf=e=>e.rows?e.rows.filter(r=>r.ok):Array.from({length:e.sets},()=>({kg:e.kg,reps:e.reps}));
const gymReps=(ex,goal)=>Math.min(ex.hi,Math.max(ex.lo,goal.reps));

const usesBar=ex=>/barbell|deadlift|close-grip|decline bench/i.test(ex.name)&&!/curl/i.test(ex.name);
// Light to real weight: 20, 30, 40 kg for a top of 40. A full bar is 20 kg, so barbell sets don't go below it.
function weightRange(ex,top,step){
  const bar=usesBar(ex)&&top>=20?20:0;
  return Array.from({length:ex.sets},(_,i)=>i===ex.sets-1?top:Math.min(top,Math.max(bar,step,Math.floor(top*(.5+.5*i/(ex.sets-1))/step)*step)));
}
// The next workout: same weight until every set reaches the reps, then one step more on the last set
function planSets(ex,last,goal,step,hold){
  const rows=(kgs,reps)=>Array.from({length:ex.sets},(_,i)=>({kg:kgs?kgs[i]:null,reps}));
  if(ex.unit!=='reps'){
    const more=hold?0:ex.unit==='sec'?5:2;
    return rows(last&&last.kg?Array(ex.sets).fill(last.kg):null,!last?ex.lo:last.reps>=ex.hi?last.reps:Math.min(ex.hi,last.reps+more));
  }
  const aim=gymReps(ex,goal);
  if(!last)return rows(null,aim);
  const done=setsOf(last),all=done.length>=ex.sets;
  if(!last.kg)return rows(null,Math.min(...done.map(r=>r.reps))+(all&&!hold?1:0)); // body weight gains reps
  const top=Math.max(...(last.rows||[last]).map(r=>r.kg||0)); // the planned top, even if only the light sets were done
  return rows(weightRange(ex,top+(!hold&&all&&done.every(r=>r.reps>=aim)?step:0),step),aim);
}

// ── Today's rows: saved sets first, then what is typed, then the plan ──
const gymEntry=id=>getList('gym_log').find(e=>e.id===id&&e.date===gymDate);
const gymStep=ex=>GYM_CHART[ex.day].step||1;
function rowsFor(ex){
  const entry=gymEntry(ex.id),typed=gymDraft[pk(gymDate+ex.id)]||{};
  const last=getList('gym_log').filter(e=>e.id===ex.id&&e.date<gymDate).sort((a,b)=>a.date.localeCompare(b.date)).pop();
  const rows=entry&&entry.rows?entry.rows:planSets(ex,last,gymGoal(),gymStep(ex),isTired());
  return rows.map((r,j)=>r.ok?r:{...r,...typed[j]});
}
function draftGym(id,j,field,val){
  const k=pk(gymDate+id),d=gymDraft[k]=gymDraft[k]||{};
  d[j]={...d[j],[field]:val===''?null:+val};
}
// Top weight fills the lighter sets too. Boxes are updated in place, so a tap on ✓ right after typing still counts.
function setTopWeight(id,val){
  const ex=getChart().find(e=>e.id===id),top=Math.min(500,Math.max(0,+val||0));
  const kgs=top?weightRange(ex,top,gymStep(ex)):[];
  rowsFor(ex).forEach((r,j)=>{
    if(r.ok)return;
    draftGym(id,j,'kg',kgs[j]??'');
    document.querySelector(`#gx-${id} [data-kg="${j}"]`).value=kgs[j]??'';
  });
}
function stepTopWeight(id,dir){
  const ex=getChart().find(e=>e.id===id),box=document.querySelector(`#gx-${id} [data-top]`),now=+box.value||0;
  const start=!now&&dir>0&&usesBar(ex)?20:now+dir*gymStep(ex);
  box.value=start>0?Math.min(500,start):'';setTopWeight(id,box.value);
}
function tickGymSet(id,j){
  const ex=getChart().find(e=>e.id===id),rows=rowsFor(ex).map(r=>({...r})),r=rows[j];
  if(!r.ok&&!(r.reps>=1&&r.reps<=600&&(r.kg===null||(r.kg>=0&&r.kg<=500)))){toast('Check '+ex.unit+' and weight');return;}
  if(r.ok)delete r.ok;else r.ok=1;
  const others=getList('gym_log').filter(e=>!(e.id===id&&e.date===gymDate)),done=rows.filter(x=>x.ok);
  const key=pk(gymDate+id);
  if(done.length){
    const top=done.reduce((a,b)=>(b.kg||0)>=(a.kg||0)?b:a); // sets, reps and kg stay, for reports
    const e={date:gymDate,day:ex.day,id,name:ex.name,sets:done.length,reps:top.reps,unit:ex.unit,kg:top.kg||null,rows};
    e.kcal=gymCalories(e,ex.kind);
    saveList('gym_log',[...others,e]);delete gymDraft[key];
    const before=others.filter(x=>x.id===id&&x.date<gymDate&&x.kg).map(x=>x.kg);
    if(r.ok&&r.kg&&before.length&&r.kg>Math.max(...before))toast('🏆 New best: '+r.kg+' kg');
  }else{saveList('gym_log',others);gymDraft[key]={...rows};}
  if(r.ok&&done.length<rows.length&&gymDate===today()&&ex.unit!=='min')startRest(id);else stopRest();
  syncGymToExerciseLog();renderGym();
  document.querySelector(`#gx-${id} [data-set="${j}"]`).focus({preventScroll:true});
}

// ── Rest timer: counts to a clock time, so it is still right after the screen was off ──
let gymRestTimer=null; // {id,end,tick}
function startRest(id){
  stopRest();
  gymRestTimer={id,end:Date.now()+gymGoal().rest*1000,tick:setInterval(showRest,500)};
}
function stopRest(){if(gymRestTimer)clearInterval(gymRestTimer.tick);gymRestTimer=null;document.querySelectorAll('.gym-rest').forEach(e=>e.remove());}
function showRest(){
  const el=document.getElementById('gymRestLeft'),left=Math.ceil((gymRestTimer.end-Date.now())/1000);
  if(left<=0){stopRest();if(navigator.vibrate)navigator.vibrate([200,100,200]);toast('Rest over. Start the next set');return;}
  if(el)el.textContent=restText(left);
}

// ── One exercise: closed it shows the range, open it shows the sets ──
let gymOpen=new Set();
function gymExercise(ex,log){
  const past=log.filter(e=>e.id===ex.id&&e.date<gymDate),last=past[past.length-1],entry=gymEntry(ex.id);
  const rows=rowsFor(ex),n=entry?setsOf(entry).length:0,full=n>=ex.sets||!!(entry&&!entry.rows);
  const kgs=rows.map(r=>r.kg).filter(Boolean),unit=ex.unit==='reps'?'':' '+ex.unit,best=past.filter(e=>e.kg).map(e=>e.kg);
  const plan=`${rows.length} ${rows.length===1?'set':'sets'} × ${rows[rows.length-1].reps||'–'}${unit}${kgs.length?' · '+[...new Set(kgs)].join(' → ')+' kg':''}`;
  const sub=entry&&!entry.rows?fmtSet(entry):plan;
  let body;
  if(entry&&!entry.rows)body=`<div class="gym-done"><span class="tick on"></span>${fmtSet(entry)} · ~${entry.kcal} kcal <button class="del" aria-label="Undo" onclick="delGymSet(${getList('gym_log').findIndex(e=>e.id===ex.id&&e.date===gymDate)})">✕</button></div>`;
  else{
    const next=full?planSets(ex,entry,gymGoal(),gymStep(ex),false):null,nextKg=next&&next[next.length-1].kg;
    const box=(j,f,v,label,off)=>`<input type="number" ${f==='kg'?'data-kg':'data-reps'}="${j}" aria-label="Set ${j+1} ${label}" inputmode="decimal" min="0" step="${f==='kg'?.5:1}" placeholder="${f==='kg'?'kg':''}" value="${v??''}" oninput="draftGym('${ex.id}',${j},'${f}',this.value)"${off?' disabled':''}>`;
    body=(ex.unit==='reps'&&!full?`<div class="gym-top"><span>Top weight, kg</span><button aria-label="Less weight" onclick="stepTopWeight('${ex.id}',-1)">−</button><input type="number" data-top aria-label="Top weight in kg" inputmode="decimal" min="0" max="500" step="0.5" value="${rows[rows.length-1].kg??''}" oninput="setTopWeight('${ex.id}',this.value)"><button aria-label="More weight" onclick="stepTopWeight('${ex.id}',1)">+</button></div>${kgs.length?'':`<div class="md-note">First time: choose a weight you can lift ${gymReps(ex,gymGoal())} times. No weight needed? Just tap ✓.</div>`}`:'')+
      `<div class="gym-set gym-head${ex.unit==='min'?' no-kg':''}" aria-hidden="true"><span></span>${ex.unit==='min'?'':'<span>kg</span>'}<span>${ex.unit}</span></div>`+
      rows.map((r,j)=>`<div class="gym-set${ex.unit==='min'?' no-kg':''}${r.ok?' done':''}"><strong>Set ${j+1}</strong>${ex.unit==='min'?'':box(j,'kg',r.kg,'kg',r.ok)}${box(j,'reps',r.reps,ex.unit,r.ok)}<button class="tick${r.ok?' on':''}" data-set="${j}" aria-pressed="${!!r.ok}" aria-label="Set ${j+1} done" onclick="tickGymSet('${ex.id}',${j})"></button></div>`).join('')+
      (gymRestTimer&&gymRestTimer.id===ex.id?`<div class="gym-rest" role="timer">⏱️ Rest <strong id="gymRestLeft">${restText(Math.max(0,Math.ceil((gymRestTimer.end-Date.now())/1000)))}</strong><button class="btn-sm" onclick="stopRest()">Skip</button></div>`:'')+
      (full?`<div class="md-note">🎉 All sets done. Next time: ${nextKg?(nextKg>entry.kg?nextKg+' kg on the last set':'same '+nextKg+' kg, aim for '+next[0].reps+' reps in every set'):next[0].reps+(unit||' reps')}.</div>`:'');
  }
  return`<details class="gym-ex${full?' done':''}" id="gx-${ex.id}"${gymOpen.has(ex.id)?' open':''} ontoggle="gymOpen[this.open?'add':'delete']('${ex.id}')"><summary>${gymThumb(ex)}<span class="life-main"><span class="life-name">${esc(ex.name)}</span><span class="life-sub">${sub}</span>${!full&&hurts(ex,gymPain())?`<span class="life-sub">⚠️ Loads your ${JOINTS[gymPain()].toLowerCase()}</span>`:''}</span><b>${full?'✓':n?n+'/'+rows.length:''}</b></summary>
    ${gymPicture(ex)}<div class="life-sub gym-last">${last?`Last time (${shortDate(last.date)}): ${fmtSet(last)}`:'First time'}${best.length>1?` · Started ${best[0]} kg, best ${Math.max(...best)} kg`:''}</div>${body}${full?'':gymSwapBox(ex,n>0)}${gymHowTo(ex,!last)}</details>`;
}
