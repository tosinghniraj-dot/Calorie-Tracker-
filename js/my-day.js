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

// Folds once the morning part is filled in. Only checked when the day or tab opens, so it never closes while you are tapping.
let myDayFolded=false;
function foldMyDay(fold){
  const e=getMyDay(currentDate);
  myDayFolded=fold??(sleepMinutes(e)!==null&&!!(e.energy||e.tough));
  renderMyDay();
}
function myDayLine(e){
  const slept=sleepMinutes(e),habits=e.tough?['faceNight','family']:['faceAm','faceNight','family'];
  return[e.tough&&'🌧️ Tough day',slept!==null&&'😴 '+fmtSleep(slept),!e.tough&&e.energy&&ENERGY_ICON[e.energy]+' '+{low:'Low',ok:'OK',good:'Good'}[e.energy],
    !e.tough&&e.move&&MOVE_ICON[e.move]+' '+{gym:'Gym',light:'Light',rest:'Rest'}[e.move],'✅ '+habits.filter(k=>e[k]).length+'/'+habits.length].filter(Boolean).map(x=>`<span>${x}</span>`).join('');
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
  const toggle=document.getElementById('mdToggle');
  toggle.innerHTML=(myDayFolded?myDayLine(e):'<span class="md-title">🌿 My Day</span>')+`<b aria-hidden="true">${myDayFolded?'▾':'▴'}</b>`;
  toggle.setAttribute('aria-expanded',!myDayFolded);
  toggle.setAttribute('aria-label',myDayFolded?'My Day: '+[...toggle.querySelectorAll('span')].map(x=>x.textContent).join(', ')+'. Open':'My Day. Fold');
  document.getElementById('mdBody').hidden=myDayFolded;
  document.querySelector('#myDayCard .md-tough').hidden=myDayFolded;
  document.getElementById('myDayCard').classList.toggle('folded',myDayFolded);
  const slept=sleepMinutes(e),target=sleepMinutes(t);
  const bar=document.getElementById('mdSleepBar');
  bar.hidden=slept===null;
  if(slept!==null){bar.firstElementChild.style.width=Math.min(100,slept/540*100)+'%';bar.classList.toggle('low',slept<420);}
  document.getElementById('mdSleepNote').textContent=
    slept===null?`Target: ${fmtTime(t.bed)} to ${fmtTime(t.wake)}`
    :slept>=420?`Slept ${fmtSleep(slept)}. Well rested.`
    :`Slept ${fmtSleep(slept)}${slept>=target?', on target but under 7 hours':''}. Rest or a light session is a good choice today.`;
  renderMyDayWeek();
}
function fmtTime(t){return new Date('2000-01-01T'+t).toLocaleTimeString('en-IN',{hour:'numeric',minute:'2-digit'});}

const MOVE_ICON={gym:'🏋️',light:'🚶',rest:'😌'},ENERGY_ICON={low:'😫',ok:'🙂',good:'😄'};
// Seven days as a picture: sleep bars with a 7-hour line, then one row of marks per habit
function weekGrid(dates){
  const days=dates.map(getMyDay),slept=days.map(sleepMinutes);
  const row=(icon,label,cells,summary)=>`<div class="wg-row" role="img" aria-label="${label}: ${summary}"><span title="${label}">${icon}</span>${cells.join('')}</div>`;
  const dots=(icon,label,k)=>row(icon,label,days.map(e=>`<i class="wg-dot${e[k]?' on':''}"></i>`),days.filter(e=>e[k]).length+' of 7 days');
  const pics=(icon,label,k,map)=>row(icon,label,days.map(e=>map[e[k]]?`<em>${map[e[k]]}</em>`:'<i class="wg-dot"></i>'),days.map(e=>e[k]||'not logged').join(', '));
  return`<div class="week-grid">
    <div class="wg-row wg-sleep" role="img" aria-label="Sleep: ${slept.map(m=>m===null?'not logged':fmtSleep(m)).join(', ')}"><span>😴</span>${slept.map(m=>`<div class="wg-bar">${m===null?'':`<i class="${m<420?'low':''}" style="height:${Math.min(100,m/540*100)}%"></i><small>${(m/60).toFixed(1)}</small>`}</div>`).join('')}</div>
    <div class="wg-row wg-days"><span></span>${dates.map(d=>`<small${d===today()?' class="now"':''}>${new Date(d+'T12:00:00').toLocaleDateString('en-IN',{weekday:'short'}).slice(0,2)}</small>`).join('')}</div>
    ${pics('⚡','Energy','energy',ENERGY_ICON)}${pics('🏃','Movement','move',MOVE_ICON)}
    ${dots('🧼','Morning routine','faceAm')}${dots('🌙','Night face care','faceNight')}${dots('👨‍👩‍👧','Family time','family')}
  </div>`;
}
function renderMyDayWeek(){
  const dates=[];
  for(let i=6;i>=0;i--){const d=new Date(currentDate+'T12:00:00');d.setDate(d.getDate()-i);dates.push(isoDate(d));}
  document.getElementById('mdWeek').innerHTML=weekGrid(dates)+'<div class="md-note">The line is 7 hours of sleep. An empty circle means not logged, not missed.</div>';
}
