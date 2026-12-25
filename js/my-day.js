// ── My Day (Today tab), and the Work day card on the Life tab ─────────────────
function getMyDay(d){return JSON.parse(localStorage.getItem(pk('myday:'+d))||'{}');}
function getSleepTarget(){return JSON.parse(localStorage.getItem(pk('sleep_target'))||'{"bed":"23:00","wake":"06:00"}');}

// Minutes slept, or null while either time is missing. A bedtime after the wake time was before midnight.
function sleepMinutes(e){
  if(!e.bed||!e.wake)return null;
  const mins=t=>{const[h,m]=t.split(':').map(Number);return h*60+m;};
  return Math.max(0,(mins(e.wake)-mins(e.bed)+1440)%1440-(e.awake||0));
}
const fmtSleep=m=>Math.floor(m/60)+'h '+Math.round(m%60)+'m';

// An empty value removes the field, so "not logged" is never stored as a zero or a miss
function saveMyDayField(key,val){
  const e=getMyDay(currentDate);
  if(val===''||val===null||val===false)delete e[key];else e[key]=val;
  localStorage.setItem(pk('myday:'+currentDate),JSON.stringify(e));
  showSaveDot();renderMyDay();
}
function toggleMyDay(key,val){saveMyDayField(key,getMyDay(currentDate)[key]===val?null:val);}
function saveAwake(v){const n=parseInt(v,10);saveMyDayField('awake',n>0?Math.min(n,600):null);}
function saveFocus(v){const n=parseFloat(v);saveMyDayField('focus',n>0?Math.min(n,16):null);}
function saveSleepTarget(){
  const bed=document.getElementById('mdTargetBed').value,wake=document.getElementById('mdTargetWake').value;
  if(bed&&wake)localStorage.setItem(pk('sleep_target'),JSON.stringify({bed,wake}));
  renderMyDay();
}

function renderMyDay(){
  const e=getMyDay(currentDate),t=getSleepTarget();
  Object.entries({mdBed:e.bed,mdWake:e.wake,mdAwake:e.awake,mdTargetBed:t.bed,mdTargetWake:t.wake,wdIn:e.officeIn,wdOut:e.officeOut,wdFocus:e.focus}).forEach(([id,v])=>{document.getElementById(id).value=v??'';});
  document.querySelectorAll('[data-md]').forEach(b=>{
    const[key,val]=b.dataset.md.split(':');
    const on=val?e[key]===val:!!e[key];
    b.classList.toggle('active',on);b.setAttribute('aria-pressed',on);
  });
  document.querySelectorAll('#myDayCard .md-extra').forEach(x=>{x.hidden=!!e.tough;});
  const slept=sleepMinutes(e),target=sleepMinutes(t);
  document.getElementById('mdSleepNote').textContent=
    slept===null?`Target: ${fmtTime(t.bed)} to ${fmtTime(t.wake)}`
    :slept>=420?`Slept ${fmtSleep(slept)}. Well rested.`
    :`Slept ${fmtSleep(slept)}${slept>=target?', on target but under 7 hours':''}. Rest or a light session is a good choice today.`;
  renderMyDayWeek();
}
function fmtTime(t){return new Date('2000-01-01T'+t).toLocaleTimeString('en-IN',{hour:'numeric',minute:'2-digit'});}

function renderMyDayWeek(){
  const days=[];
  for(let i=0;i<7;i++){const d=new Date(currentDate+'T12:00:00');d.setDate(d.getDate()-i);days.push({d,e:getMyDay(isoDate(d))});}
  const slept=days.map(x=>sleepMinutes(x.e)).filter(m=>m!==null);
  const count=f=>days.filter(x=>f(x.e)).length;
  const move={gym:'🏋️',light:'🚶',rest:'😌'};
  document.getElementById('mdWeek').innerHTML=`
    <table class="md-table"><thead><tr><th>Day</th><th>Sleep</th><th>Move</th><th>Face AM</th><th>Night</th><th>Family</th></tr></thead><tbody>
    ${days.map(({d,e})=>{const m=sleepMinutes(e);return`<tr><td>${d.toLocaleDateString('en-IN',{weekday:'short',day:'numeric'})}${e.tough?' 🌧️':''}</td><td>${m===null?'–':fmtSleep(m)}</td><td>${move[e.move]||'–'}</td><td>${e.faceAm?'✓':'–'}</td><td>${e.faceNight?'✓':'–'}</td><td>${e.family?'✓':'–'}</td></tr>`;}).join('')}
    </tbody></table>
    <div class="md-note">Average sleep: ${slept.length?fmtSleep(slept.reduce((a,b)=>a+b,0)/slept.length)+` (${slept.length} logged)`:'not logged yet'} · Night face care: ${count(e=>e.faceNight)} · Gym: ${count(e=>e.move==='gym')} · Rest: ${count(e=>e.move==='rest')}<br>A dash means not logged, not missed.</div>`;
}
