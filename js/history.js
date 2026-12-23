// ── History ───────────────────────────────────────────────────────────────────
function setPeriod(n){
  histPeriod=n;
  document.getElementById('period-7').classList.toggle('active',n===7);
  document.getElementById('period-30').classList.toggle('active',n===30);
  document.getElementById('period-report').classList.toggle('active',n==='report');
  renderHistory();
}

function getTodaySugar(){
  const data=getDayData(currentDate);let s=0;
  ['breakfast','lunch','dinner','extra','fullday'].forEach(m=>(data[m]||[]).forEach(i=>s+=(i.s||0)));
  return Math.round(s);
}
function renderInsights(){
  const el=document.getElementById('insightsBody');if(!el)return;
  const g=getGoals();const goalCal=g.cal||2000;const goalP=g.p||0;
  const t=new Date(today());
  const dayStat=i=>{
    const d=new Date(t);d.setDate(d.getDate()-i);
    const ds=d.toISOString().slice(0,10);
    const data=getDayData(ds);let cal=0,p=0,n=0;
    ['breakfast','lunch','dinner','extra','fullday'].forEach(m=>(data[m]||[]).forEach(it=>{cal+=it.cal;p+=(it.p||0);n++;}));
    return{ds,cal:Math.round(cal),p:Math.round(p),logged:n>0};
  };
  const cur=[],prev=[];
  for(let i=0;i<7;i++)cur.push(dayStat(i));
  for(let i=7;i<14;i++)prev.push(dayStat(i));
  const curLogged=cur.filter(x=>x.logged);
  const prevLogged=prev.filter(x=>x.logged);
  if(!curLogged.length){el.innerHTML='<div class="empty">Log a few meals this week to see insights here.</div>';return;}
  const avg=(arr,k)=>Math.round(arr.reduce((s,x)=>s+x[k],0)/arr.length);
  const avgCur=avg(curLogged,'cal');
  const avgPrev=prevLogged.length?avg(prevLogged,'cal'):null;
  const avgP=avg(curLogged,'p');
  const inRange=curLogged.filter(x=>Math.abs(x.cal-goalCal)<=goalCal*0.1).length;
  const proteinHit=goalP?curLogged.filter(x=>x.p>=goalP).length:null;
  const closest=curLogged.reduce((best,x)=>Math.abs(x.cal-goalCal)<Math.abs(best.cal-goalCal)?x:best);
  const cutoff=new Date(t);cutoff.setDate(cutoff.getDate()-13);
  const cutStr=cutoff.toISOString().slice(0,10);
  const wIn=getWeightLog().filter(e=>e.date>=cutStr&&e.date<=today());
  const wChange=wIn.length>=2?Math.round((wIn[wIn.length-1].kg-wIn[0].kg)*10)/10:null;

  let verdict;
  if(wChange!==null){
    if(wChange<=-0.2&&avgCur<=goalCal)verdict='Weight is trending down and your average intake is under goal. You are on track.';
    else if(wChange>=0.2&&avgCur>goalCal)verdict='Weight is rising and intake is above goal. Trimming 100–200 kcal a day should help.';
    else verdict='Weight and intake are not moving clearly yet. Keep logging for a clearer trend.';
  }else if(avgCur>goalCal*1.1)verdict='Average intake is above goal this week.';
  else if(avgCur<goalCal*0.9)verdict='Average intake is under goal this week. Make sure you are eating enough.';
  else verdict='Average intake is on target this week.';

  const deltaTxt=avgPrev===null?'':(()=>{
    const d=avgCur-avgPrev;
    if(d===0)return `<span style="color:var(--muted);">same as prior week</span>`;
    return `<span style="color:${d>0?'var(--danger)':'var(--accent)'};">${d>0?'▲':'▼'} ${Math.abs(d)} vs prior week</span>`;
  })();
  const wTxt=wChange===null?'<span style="color:var(--muted);">log 2+ weights to see</span>':
    `<span style="color:${wChange>0?'var(--danger)':wChange<0?'var(--accent)':'var(--muted)'};">${wChange>0?'+':''}${wChange} kg over 14 days</span>`;

  el.innerHTML=`
    <div class="stat-row"><span class="sr-label">Avg calories / logged day</span><span class="sr-val">${avgCur} kcal <span style="font-size:11px;font-weight:500;">${deltaTxt}</span></span></div>
    <div class="stat-row"><span class="sr-label">Days within ±10% of goal</span><span class="sr-val">${inRange}/${curLogged.length}</span></div>
    <div class="stat-row"><span class="sr-label">Avg protein${goalP?' (goal '+goalP+'g)':''}</span><span class="sr-val">${avgP}g${proteinHit!==null?` <span style="font-size:11px;font-weight:500;color:var(--muted);">hit goal ${proteinHit}/${curLogged.length} days</span>`:''}</span></div>
    <div class="stat-row"><span class="sr-label">Logging consistency</span><span class="sr-val">${curLogged.length}/7 days</span></div>
    <div class="stat-row"><span class="sr-label">Closest to goal</span><span class="sr-val">${new Date(closest.ds+'T00:00:00').toLocaleDateString('en-IN',{weekday:'short',day:'numeric',month:'short'})} · ${closest.cal} kcal</span></div>
    <div class="stat-row"><span class="sr-label">Weight</span><span class="sr-val">${wTxt}</span></div>
    <div style="font-size:12px;color:var(--text);margin-top:10px;line-height:1.5;">${verdict}</div>`;
}

function getTrends28(){
  const g=getGoals();const goalCal=g.cal||2000;const goalP=g.p||0;
  const t=new Date(today());
  const days=[];
  for(let i=0;i<28;i++){
    const d=new Date(t);d.setDate(d.getDate()-i);
    const ds=d.toISOString().slice(0,10);
    const data=getDayData(ds);let cal=0,p=0,n=0;
    ['breakfast','lunch','dinner','extra','fullday'].forEach(m=>(data[m]||[]).forEach(it=>{cal+=it.cal;p+=(it.p||0);n++;}));
    days.push({i,cal:Math.round(cal),p:Math.round(p),logged:n>0});
  }
  const logged=days.filter(x=>x.logged);
  const labels=['This week','1 week ago','2 weeks ago','3 weeks ago'];
  const weeks=[0,1,2,3].map(w=>{
    const arr=days.filter(x=>Math.floor(x.i/7)===w&&x.logged);
    return{label:labels[w],n:arr.length,avg:arr.length?Math.round(arr.reduce((s,x)=>s+x.cal,0)/arr.length):null};
  });
  const pHit=goalP&&logged.length?Math.round(logged.filter(x=>x.p>=goalP).length/logged.length*100):null;
  const cutoff=new Date(t);cutoff.setDate(cutoff.getDate()-27);
  const cutStr=cutoff.toISOString().slice(0,10);
  const wIn=getWeightLog().filter(e=>e.date>=cutStr&&e.date<=today());
  const wChange=wIn.length>=2?Math.round((wIn[wIn.length-1].kg-wIn[0].kg)*10)/10:null;
  return{goalCal,logged,weeks,pHit,wChange};
}
function renderTrends30(){
  const el=document.getElementById('trendsBody');if(!el)return;
  const{goalCal,logged,weeks,pHit,wChange}=getTrends28();
  if(!logged.length){el.innerHTML='<div class="empty">Log a few days to see 4-week trends here.</div>';return;}
  const max=Math.max(goalCal*1.3,...weeks.map(w=>w.avg||0));
  const goalPos=goalCal/max*100;
  const rows=weeks.map(w=>{
    if(w.avg===null)return `<div class="stat-row"><span class="sr-label">${w.label}</span><span class="sr-val" style="color:var(--muted);">no data</span></div>`;
    const col=Math.abs(w.avg-goalCal)<=goalCal*0.1?'var(--accent)':w.avg>goalCal?'var(--danger)':'var(--accent2)';
    return `<div style="margin-bottom:12px;">
      <div style="display:flex;justify-content:space-between;font-size:12px;margin-bottom:4px;"><span class="sr-label">${w.label} · ${w.n}/7 logged</span><span class="sr-val">${w.avg} kcal</span></div>
      <div style="position:relative;height:8px;background:var(--border);border-radius:4px;"><div style="height:8px;border-radius:4px;background:${col};width:${Math.min(100,w.avg/max*100)}%;"></div><div style="position:absolute;top:-3px;bottom:-3px;left:${goalPos}%;width:2px;background:var(--text);opacity:.5;"></div></div>
    </div>`;
  }).join('');
  const scored=weeks.filter(w=>w.avg!==null);
  const dev=w=>Math.abs(w.avg-goalCal);
  const best=scored.reduce((b,w)=>dev(w)<dev(b)?w:b);
  const worst=scored.reduce((b,w)=>dev(w)>dev(b)?w:b);
  el.innerHTML=`${rows}
    <div class="stat-row"><span class="sr-label">Days logged (28 days)</span><span class="sr-val">${logged.length}/28</span></div>
    <div class="stat-row"><span class="sr-label">Protein goal hit</span><span class="sr-val">${pHit===null?'—':pHit+'% of logged days'}</span></div>
    <div class="stat-row"><span class="sr-label">Weight change (28 days)</span><span class="sr-val">${wChange===null?'<span style="color:var(--muted);">log 2+ weights</span>':(wChange>0?'+':'')+wChange+' kg'}</span></div>
    <div class="stat-row"><span class="sr-label">Closest week to goal</span><span class="sr-val">${best.label} · ${best.avg} kcal</span></div>
    <div class="stat-row"><span class="sr-label">Furthest week from goal</span><span class="sr-val">${worst.label} · ${worst.avg} kcal</span></div>
    <div style="font-size:11px;color:var(--muted);margin-top:8px;">Bars show weekly average calories on logged days. The white tick marks your calorie goal.</div>`;
}

function renderHistory(){
  renderInsights();
  renderTrends30();
  if(histPeriod==='report'){
    document.getElementById('healthReportSection').style.display='';
    renderHealthReport();return;
  }
  document.getElementById('healthReportSection').style.display='none';
  ['histTrendCard','histMacroCard','histSplitCard'].forEach(id=>document.getElementById(id).style.display='');
  const days=[];const t=today();
  for(let i=histPeriod-1;i>=0;i--){const d=new Date(t);d.setDate(d.getDate()-i);days.push(d.toISOString().slice(0,10));}
  const rows=days.map(d=>{
    const data=getDayData(d);
    let cal=0,p=0,c=0,f=0;
    ['breakfast','lunch','dinner','extra','fullday'].forEach(m=>(data[m]||[]).forEach(i=>{cal+=i.cal;p+=(i.p||0);c+=(i.c||0);f+=(i.f||0);}));
    return{d,cal,p,c,f};
  });
  const labels=rows.map(r=>r.d.slice(5));
  const cals=rows.map(r=>r.cal);
  const ctx=document.getElementById('histChart');
  if(histChart)histChart.destroy();
  histChart=new Chart(ctx,{type:'bar',data:{labels,datasets:[{data:cals,backgroundColor:'rgba(95,184,120,.7)',borderRadius:4}]},options:{plugins:{legend:{display:false}},scales:{x:{ticks:{color:'#8b8f99',font:{size:10}},grid:{color:'#2a2e38'}},y:{ticks:{color:'#8b8f99',font:{size:10}},grid:{color:'#2a2e38'}}},responsive:true,maintainAspectRatio:false}});
  renderMacroCharts(histPeriod);
  const tbody=document.getElementById('histTableBody');
  tbody.innerHTML=rows.slice().reverse().map(r=>`<tr${r.d===t?' class="today-row"':''}><td>${r.d.slice(5)}</td><td class="kcal-cell">${Math.round(r.cal)}</td><td>${Math.round(r.p)}g</td><td>${Math.round(r.c)}g</td><td>${Math.round(r.f)}g</td></tr>`).join('');
  const exLog=getExerciseLog().filter(e=>days.includes(e.date));
  const hEx=document.getElementById('histExercise');
  if(!exLog.length){hEx.innerHTML='<div class="empty">No exercise logged in this period</div>';}
  else{hEx.innerHTML=exLog.slice().reverse().map(e=>`<div class="stat-row"><span class="sr-label">${e.date.slice(5)} · ${e.type}</span><span class="sr-val" style="color:var(--accent);">-${e.burn} kcal</span></div>`).join('');}
}

