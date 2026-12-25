// ── Weight/BMI ────────────────────────────────────────────────────────────────
function logWeight(){
  const val=parseFloat(document.getElementById('weightInput').value);
  if(!val||val<10||val>300){toast('Enter a valid weight');return;}
  const log=getWeightLog();
  log.push({date:today(),kg:val});
  saveWeightLog(log);
  document.getElementById('weightInput').value='';
  renderWeightChart();renderBMI();renderWeightGoal();toast('Weight saved');
}

function saveHeight(){const v=parseFloat(document.getElementById('heightInput').value);if(v)localStorage.setItem(pk('height'),v);}
function saveTargetBMI(){const v=parseFloat(document.getElementById('targetBMI').value);if(v)localStorage.setItem(pk('target_bmi'),v);}

function renderBMI(){
  const log=getWeightLog();if(!log.length)return;
  const kg=log[log.length-1].kg;
  const h=parseFloat(localStorage.getItem(pk('height'))||'0')/100;
  if(!h)return;
  const bmi=Math.round(kg/h/h*10)/10;
  const card=document.getElementById('bmiCard');card.style.display='block';
  document.getElementById('bmiValue').textContent=bmi;
  let status,color;
  if(bmi<18.5){status='Underweight';color='#5b9cf6';}
  else if(bmi<23){status='Normal';color='#5fb878';}
  else if(bmi<27.5){status='Overweight';color='#e8a33d';}
  else{status='Obese';color='#e05c5c';}
  document.getElementById('bmiStatus').textContent=status;
  document.getElementById('bmiStatus').style.color=color;
  document.getElementById('bmiCircle').style.borderColor=color;
  // Marker position: scale 16-35 → 0-100%
  const pct=Math.min(100,Math.max(0,(bmi-16)/(35-16)*100));
  document.getElementById('bmiMarker').style.left=pct+'%';
  const targetBMI=parseFloat(localStorage.getItem(pk('target_bmi'))||'0');
  const tInfo=document.getElementById('bmiTargetInfo');
  if(targetBMI&&h){
    const targetKg=Math.round(targetBMI*h*h*10)/10;
    const diff=Math.round((targetKg-kg)*10)/10;
    tInfo.innerHTML=`<div class="stat-row"><span class="sr-label">Target BMI</span><span class="sr-val">${targetBMI}</span></div><div class="stat-row"><span class="sr-label">Target Weight</span><span class="sr-val">${targetKg} kg</span></div><div class="stat-row"><span class="sr-label">To ${diff>0?'gain':'lose'}</span><span class="sr-val" style="color:${diff>0?'var(--accent)':'var(--accent2)'};">${Math.abs(diff)} kg</span></div>`;
  }else{tInfo.innerHTML='';}
}

function renderWeightChart(){
  const log=getWeightLog().slice(-30);
  if(!log.length)return;
  const ctx=document.getElementById('weightChart');
  if(!ctx)return;
  if(weightChart)weightChart.destroy();
  weightChart=new Chart(ctx,{type:'line',data:{labels:log.map(e=>e.date.slice(5)),datasets:[{data:log.map(e=>e.kg),borderColor:'#5fb878',backgroundColor:'rgba(95,184,120,.1)',tension:.3,fill:true,pointRadius:3}]},options:{plugins:{legend:{display:false}},scales:{x:{ticks:{color:'#8b8f99',font:{size:10}},grid:{color:'#2a2e38'}},y:{ticks:{color:'#8b8f99',font:{size:10}},grid:{color:'#2a2e38'}}},responsive:true,maintainAspectRatio:false}});
  const tbl=document.getElementById('weightHistTable');
  tbl.innerHTML='<tr><td style="color:var(--muted);font-size:11px;">Date</td><td style="color:var(--muted);font-size:11px;">Weight</td><td style="color:var(--muted);font-size:11px;text-align:right;">Change</td></tr>'+
    log.slice().reverse().map((e,i,arr)=>{
      const prev=arr[i+1];const diff=prev?Math.round((e.kg-prev.kg)*10)/10:0;
      return`<tr><td>${e.date.slice(5)}</td><td>${e.kg} kg</td><td style="text-align:right;color:${diff>0?'var(--danger)':diff<0?'var(--accent)':'var(--muted)'}">${diff>0?'+':''}${diff||'—'}</td></tr>`;
    }).join('');
  renderBMI();renderWeightGoal();
}

function renderBodyLogs(){
  const h=localStorage.getItem(pk('height'))||'';
  const tb=localStorage.getItem(pk('target_bmi'))||'';
  if(document.getElementById('heightInput'))document.getElementById('heightInput').value=h;
  if(document.getElementById('targetBMI'))document.getElementById('targetBMI').value=tb;
  renderBMI();renderWeightGoal();renderWaist();
}

// ── Exercise ──────────────────────────────────────────────────────────────────
document.addEventListener('input',e=>{if(e.target.id==='exerciseDuration'){
  const t=e.target.value;const type=document.getElementById('exerciseType').value;
  const burn=Math.round((EXERCISE_BURNS[type]||5)*t);
  document.getElementById('exerciseBurnPreview').textContent=t?'Estimated burn: '+burn+' kcal':'';
}});
document.addEventListener('change',e=>{if(e.target.id==='exerciseType'){
  const t=document.getElementById('exerciseDuration').value;const type=e.target.value;
  const burn=Math.round((EXERCISE_BURNS[type]||5)*t);
  document.getElementById('exerciseBurnPreview').textContent=t?'Estimated burn: '+burn+' kcal':'';
}});

function logExercise(){
  const type=document.getElementById('exerciseType').value;
  const dur=parseInt(document.getElementById('exerciseDuration').value)||0;
  if(!dur){toast('Enter duration');return;}
  const burn=Math.round((EXERCISE_BURNS[type]||5)*dur);
  const log=getExerciseLog();
  log.push({date:today(),type,duration:dur,burn});
  saveExerciseLog(log);
  document.getElementById('exerciseDuration').value='';
  document.getElementById('exerciseBurnPreview').textContent='';
  renderExerciseList();toast(type+' logged — '+burn+' kcal burned');
}

function renderExerciseList(){
  const el=document.getElementById('exerciseHistList');
  const log=getExerciseLog().slice().reverse().slice(0,20);
  if(!log.length){el.innerHTML='<div class="empty">No exercise logged yet</div>';return;}
  el.innerHTML=log.map((e,i)=>`<div class="stat-row"><div><div style="font-size:13px;font-weight:600;">${e.type} · ${e.duration} min</div><div style="font-size:11px;color:var(--muted);">${e.date}</div></div><div style="display:flex;align-items:center;gap:8px;"><span style="color:var(--accent);font-weight:700;">-${e.burn} kcal</span><button onclick="delExercise(${getExerciseLog().length-1-i})" style="background:none;border:none;color:var(--danger);cursor:pointer;font-size:13px;">✕</button></div></div>`).join('');
}
function delExercise(i){const l=getExerciseLog();l.splice(i,1);saveExerciseLog(l);renderExerciseList();}

// ── Sugar ─────────────────────────────────────────────────────────────────────
function logSugar(){
  const date=document.getElementById('sugarDate').value||today();
  const time=document.getElementById('sugarTime').value||new Date().toTimeString().slice(0,5);
  const type=document.getElementById('sugarType').value;
  const val=parseFloat(document.getElementById('sugarValue').value);
  const unit=document.getElementById('sugarUnit').value;
  if(!val){toast('Enter a value');return;}
  const log=getSugarLog();
  log.push({date,time,type,value:val,unit});
  saveSugarLog(log);renderSugarTable();toast('Blood glucose saved');
  document.getElementById('sugarValue').value='';
}
function sugarStatus(type,val,unit){
  const mg=unit==='mmol'?val*18:val;
  if(type==='fasting'){return mg<100?'normal':mg<126?'pre-diabetic':'diabetic';}
  return mg<140?'normal':mg<200?'pre-diabetic':'diabetic';
}
const statusColor={normal:'var(--accent)',pre:'var(--accent2)','pre-diabetic':'var(--accent2)',diabetic:'var(--danger)'};
function renderSugarTable(){
  const log=getSugarLog().slice().reverse();
  const tbody=document.getElementById('sugarTableBody');
  if(!log.length){tbody.innerHTML='<tr><td colspan="5" class="empty" style="padding:12px;text-align:center;">No readings yet</td></tr>';return;}
  tbody.innerHTML=log.map((e,i)=>{
    const st=sugarStatus(e.type,e.value,e.unit);
    return`<tr><td>${e.date.slice(5)}</td><td>${e.time}</td><td>${e.type}</td><td style="font-weight:700;color:${statusColor[st]||'var(--text)'};">${e.value} ${e.unit==='mmol'?'mmol/L':'mg/dL'}</td><td><button onclick="delSugar(${getSugarLog().length-1-i})" style="background:none;border:none;color:var(--danger);cursor:pointer;font-size:12px;">✕</button></td></tr>`;
  }).join('');
}
function delSugar(i){const l=getSugarLog();l.splice(i,1);saveSugarLog(l);renderSugarTable();}

// ── Blood Pressure ────────────────────────────────────────────────────────────
function logBP(){
  const date=document.getElementById('bpDate').value||today();
  const time=document.getElementById('bpTime').value||new Date().toTimeString().slice(0,5);
  const sys=parseInt(document.getElementById('bpSys').value)||0;
  const dia=parseInt(document.getElementById('bpDia').value)||0;
  if(!sys||!dia){toast('Enter systolic and diastolic');return;}
  const log=getBPLog();log.push({date,time,sys,dia});
  saveBPLog(log);renderBPTable();toast('BP saved');
  document.getElementById('bpSys').value='';document.getElementById('bpDia').value='';
}
function bpStatus(sys,dia){
  if(sys<120&&dia<80)return{label:'Normal',color:'var(--accent)'};
  if(sys<130&&dia<80)return{label:'Elevated',color:'var(--accent2)'};
  if(sys<140&&dia<90)return{label:'High S1',color:'#e8803d'};
  return{label:'High S2',color:'var(--danger)'};
}
function renderBPTable(){
  const log=getBPLog().slice().reverse();
  const tbody=document.getElementById('bpTableBody');
  if(!log.length){tbody.innerHTML='<tr><td colspan="6" class="empty" style="padding:12px;text-align:center;">No readings yet</td></tr>';return;}
  tbody.innerHTML=log.map((e,i)=>{
    const st=bpStatus(e.sys,e.dia);
    return`<tr><td>${e.date.slice(5)}</td><td>${e.time}</td><td>${e.sys}</td><td>${e.dia}</td><td style="font-weight:600;color:${st.color};">${st.label}</td><td><button onclick="delBP(${getBPLog().length-1-i})" style="background:none;border:none;color:var(--danger);cursor:pointer;font-size:12px;">✕</button></td></tr>`;
  }).join('');
}
function delBP(i){const l=getBPLog();l.splice(i,1);saveBPLog(l);renderBPTable();}

// ── Body Fat ──────────────────────────────────────────────────────────────────
function logFat(){
  const date=document.getElementById('fatDate').value||today();
  const pct=parseFloat(document.getElementById('fatPct').value);
  if(!pct){toast('Enter body fat %');return;}
  const log=getFatLog();log.push({date,pct});
  saveFatLog(log);renderFatTable();toast('Body fat saved');
  document.getElementById('fatPct').value='';
}
function renderFatTable(){
  const log=getFatLog().slice().reverse();
  const tbody=document.getElementById('fatTableBody');
  if(!log.length){tbody.innerHTML='<tr><td colspan="3" class="empty" style="padding:12px;text-align:center;">No readings yet</td></tr>';return;}
  tbody.innerHTML=log.map((e,i)=>`<tr><td>${e.date.slice(5)}</td><td style="font-weight:700;">${e.pct}%</td><td><button onclick="delFat(${getFatLog().length-1-i})" style="background:none;border:none;color:var(--danger);cursor:pointer;font-size:12px;">✕</button></td></tr>`).join('');
}
function delFat(i){const l=getFatLog();l.splice(i,1);saveFatLog(l);renderFatTable();}

