// ── Medical Records ───────────────────────────────────────────────────────────
const MED_TESTS={
  hb:{label:'Hemoglobin',unit:'g/dL',normal:[12,17.5],low:10,high:20},
  fbg:{label:'Fasting Blood Sugar',unit:'mg/dL',normal:[70,100],warn:126,high:400},
  ppbg:{label:'PP Blood Sugar (2h)',unit:'mg/dL',normal:[70,140],warn:200,high:500},
  hba1c:{label:'HbA1c',unit:'%',normal:[4,5.7],warn:6.5,high:15},
  tchol:{label:'Total Cholesterol',unit:'mg/dL',normal:[0,200],warn:240,high:400},
  ldl:{label:'LDL Cholesterol',unit:'mg/dL',normal:[0,100],warn:160,high:300},
  hdl:{label:'HDL Cholesterol',unit:'mg/dL',normalMin:40,low:35,high:100},
  trig:{label:'Triglycerides',unit:'mg/dL',normal:[0,150],warn:200,high:500},
  creat:{label:'Creatinine',unit:'mg/dL',normal:[0.7,1.3],warn:2,high:10},
  tsh:{label:'TSH',unit:'mIU/L',normal:[0.4,4.0],warn:10,high:50},
  uric:{label:'Uric Acid',unit:'mg/dL',normal:[3.5,7.0],warn:9,high:12},
  wbc:{label:'WBC Count',unit:'×10³/µL',normal:[4.5,11],warn:15,high:30}
};

function getMedRecords(){return JSON.parse(localStorage.getItem(pk('med_records'))||'[]');}
function saveMedRecords(r){localStorage.setItem(pk('med_records'),JSON.stringify(r));}

// Show hint when test selection changes
document.addEventListener('change',e=>{
  if(e.target.id==='medTest'){
    const t=MED_TESTS[e.target.value];
    const hint=document.getElementById('medRangeHint');
    if(t&&hint){
      if(t.normal)hint.textContent=`Normal range: ${t.normal[0]}–${t.normal[1]} ${t.unit}`;
      else if(t.normalMin)hint.textContent=`Normal: >${t.normalMin} ${t.unit}`;
    }
  }
});

function logMedRecord(){
  const date=document.getElementById('medDate').value||today();
  const test=document.getElementById('medTest').value;
  const value=parseFloat(document.getElementById('medValue').value);
  if(!value&&value!==0){toast('Enter a value');return;}
  const records=getMedRecords();
  records.push({date,test,value});
  saveMedRecords(records);
  renderMedRecords();renderSuggestions();toast('Lab result saved');
  document.getElementById('medValue').value='';
}

function getMedStatus(test,value){
  const t=MED_TESTS[test];if(!t)return'normal';
  if(t.normalMin)return value>=t.normalMin?'normal':'low';
  if(t.normal){
    if(value<t.normal[0])return'low';
    if(t.warn&&value>=t.warn)return'danger';
    if(value>t.normal[1])return'warning';
    return'normal';
  }
  return'normal';
}

function renderMedRecords(){
  const records=getMedRecords();
  const el=document.getElementById('medRecordsList');
  if(!el)return;
  if(!records.length){el.innerHTML='<div class="empty">No lab results yet</div>';return;}
  // Group by test type, show latest + trend
  const byTest={};
  records.forEach(r=>{if(!byTest[r.test])byTest[r.test]=[];byTest[r.test].push(r);});
  el.innerHTML=Object.entries(byTest).map(([test,recs])=>{
    const t=MED_TESTS[test]||{label:test,unit:''};
    const sorted=recs.sort((a,b)=>a.date.localeCompare(b.date));
    const latest=sorted[sorted.length-1];
    const prev=sorted[sorted.length-2];
    const status=getMedStatus(test,latest.value);
    const trend=prev?(latest.value>prev.value?'↑':'↓'):'—';
    const trendColor=test==='hdl'?(latest.value>prev?.value?'var(--accent)':'var(--danger)'):(latest.value>prev?.value?'var(--danger)':'var(--accent)');
    const statusColors={normal:'var(--accent)',warning:'var(--accent2)',low:'#7b8ef7',danger:'var(--danger)'};
    return`<div style="padding:10px 0;border-bottom:1px solid var(--border);">
      <div style="display:flex;justify-content:space-between;align-items:center;">
        <div><div style="font-size:13px;font-weight:600;">${t.label}</div><div style="font-size:11px;color:var(--muted);">${latest.date.slice(5)} · ${recs.length} reading${recs.length!==1?'s':''}</div></div>
        <div style="text-align:right;"><div style="font-size:16px;font-weight:700;color:${statusColors[status]};">${latest.value} ${t.unit}</div><div style="font-size:11px;color:${trendColor};">${prev?trend+' from '+prev.value:'First reading'}</div></div>
      </div>
      <div style="display:flex;gap:6px;margin-top:6px;overflow-x:auto;">
        ${sorted.slice(-5).map((r,i,arr)=>{const s=getMedStatus(test,r.value);return`<div style="text-align:center;min-width:48px;"><div style="font-size:11px;font-weight:700;color:${statusColors[s]};">${r.value}</div><div style="font-size:9px;color:var(--muted);">${r.date.slice(5)}</div></div>`}).join('<div style="color:var(--border);align-self:center;">›</div>')}
      </div>
      <button onclick="delMedRecord('${test}','${latest.date}')" style="background:none;border:none;color:var(--danger);font-size:11px;cursor:pointer;margin-top:4px;">Remove latest</button>
    </div>`;
  }).join('');
}

function delMedRecord(test,date){
  const records=getMedRecords().filter(r=>!(r.test===test&&r.date===date));
  saveMedRecords(records);renderMedRecords();renderSuggestions();
}

// ── Reset ─────────────────────────────────────────────────────────────────────
document.getElementById('resetDayBtn').onclick=()=>{
  if(!confirm('Clear all meals for today?'))return;
  saveDayData(currentDate,{breakfast:[],lunch:[],dinner:[],extra:[]});
  renderMeals();renderTotals();toast("Today's log cleared");
};

