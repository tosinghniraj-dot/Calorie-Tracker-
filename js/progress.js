// ── Feature 3: Weight Goal Tracker ───────────────────────────────────────────
function weightGoal(){ // null until weight, height and target are all known
  const log=getWeightLog(),height=parseFloat(localStorage.getItem(pk('height'))||'0'),targetBMI=parseFloat(localStorage.getItem(pk('target_bmi'))||'0');
  if(!log.length||!height||!targetBMI)return null;
  const currentKg=log[log.length-1].kg,targetKg=+(targetBMI*(height/100)**2).toFixed(1),diff=+(targetKg-currentKg).toFixed(1),absDiff=Math.abs(diff);
  const pct=absDiff<0.1?100:Math.min(100,Math.max(0,Math.round((1-absDiff/Math.max(absDiff,Math.abs(log[0].kg-targetKg)))*100)));
  return{currentKg,targetKg,diff,absDiff,pct,startKg:log[0].kg};
}
function renderWeightGoal(){
  const card=document.getElementById('weightGoalCard'),body=document.getElementById('weightGoalBody'),g=weightGoal();
  card.style.display=g?'block':'none';
  if(!g)return;
  const{currentKg,targetKg,diff,absDiff,pct}=g,direction=diff<0?'lose':'gain';
  // Avg daily calorie balance over last 14 logged days
  const goals=JSON.parse(localStorage.getItem(pk('goals'))||'{}');
  const goalCal=goals.cal||2000;
  let totalBal=0,loggedDays=0;
  for(let i=1;i<=14;i++){
    const d=new Date();d.setDate(d.getDate()-i);
    const ds=isoDate(d);
    const data=getDayData(ds);
    let cal=0;
    ['breakfast','lunch','dinner','extra','fullday'].forEach(m=>(data[m]||[]).forEach(it=>cal+=it.cal));
    if(cal>0){totalBal+=cal-goalCal;loggedDays++;}
  }
  const avgBal=loggedDays>0?Math.round(totalBal/loggedDays):0;
  // 7700 kcal ≈ 1 kg fat
  const kcalNeeded=absDiff*7700;
  let etaText='—';
  if(absDiff<0.1){etaText='✅ At target weight!';}
  else if(direction==='lose'&&avgBal<-50){
    const days=Math.round(kcalNeeded/Math.abs(avgBal));
    const eta=new Date();eta.setDate(eta.getDate()+days);
    etaText='~'+days+' days ('+eta.toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'})+')';
  }else if(direction==='gain'&&avgBal>50){
    const days=Math.round(kcalNeeded/avgBal);
    const eta=new Date();eta.setDate(eta.getDate()+days);
    etaText='~'+days+' days ('+eta.toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'})+')';
  }else if(loggedDays<3){
    etaText='Log more days to estimate';
  }else{
    etaText='Adjust diet to create a '+(direction==='lose'?'deficit':'surplus');
  }
  const col=diff<0?'var(--accent2)':'var(--accent)';
  body.innerHTML=`
    <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px;text-align:center;margin-bottom:12px;">
      <div><div style="font-size:18px;font-weight:800;color:var(--text);">${currentKg}</div><div style="font-size:10px;color:var(--muted);">Current kg</div></div>
      <div><div style="font-size:18px;font-weight:800;color:${col};">${targetKg}</div><div style="font-size:10px;color:var(--muted);">Target kg</div></div>
      <div><div style="font-size:18px;font-weight:800;color:${col};">${diff>0?'+':''}${diff}</div><div style="font-size:10px;color:var(--muted);">To ${direction}</div></div>
    </div>
    <div style="height:8px;background:var(--border);border-radius:4px;overflow:hidden;margin-bottom:4px;">
      <div style="height:100%;width:${pct}%;background:${col};border-radius:4px;transition:width .4s;"></div>
    </div>
    <div style="font-size:11px;color:var(--muted);margin-bottom:10px;text-align:right;">${pct}% of goal reached</div>
    <div class="stat-row"><span class="sr-label">Avg daily balance</span><span class="sr-val" style="color:${avgBal<0?'var(--accent)':'var(--accent2)'};">${avgBal>0?'+':''}${avgBal} kcal/day</span></div>
    <div class="stat-row"><span class="sr-label">Total to burn/gain</span><span class="sr-val">${Math.round(kcalNeeded).toLocaleString()} kcal</span></div>
    <div class="stat-row"><span class="sr-label">Estimated ETA</span><span class="sr-val" style="color:var(--accent);">${etaText}</span></div>
    ${loggedDays>0?`<div style="font-size:10px;color:var(--muted);margin-top:6px;">Based on ${loggedDays} logged day${loggedDays!==1?'s':''} in last 2 weeks</div>`:''}
  `;
}

// ── Feature 9: Progress Charts ────────────────────────────────────────────────
let macroTrendChart=null,macroDonutChart=null;
function renderMacroCharts(days){
  if(!window.Chart)return; // chart library not downloaded yet
  const labels=[],pData=[],cData=[],fData=[];
  const n=typeof days==='number'?days:7;
  for(let i=n-1;i>=0;i--){
    const d=new Date();d.setDate(d.getDate()-i);
    const ds=isoDate(d);
    const data=getDayData(ds);
    let p=0,c=0,f=0;
    ['breakfast','lunch','dinner','extra','fullday'].forEach(m=>(data[m]||[]).forEach(it=>{p+=(it.p||0);c+=(it.c||0);f+=(it.f||0);}));
    labels.push(d.toLocaleDateString('en-IN',{weekday:'short',day:'numeric'}));
    pData.push(Math.round(p));cData.push(Math.round(c));fData.push(Math.round(f));
  }
  const ctx1=document.getElementById('macroTrendChart');
  if(!ctx1)return;
  if(macroTrendChart)macroTrendChart.destroy();
  macroTrendChart=new Chart(ctx1,{type:'bar',data:{labels,datasets:[
    {label:'Protein',data:pData,backgroundColor:'rgba(91,156,246,.85)',stack:'s'},
    {label:'Carbs',data:cData,backgroundColor:'rgba(232,163,61,.85)',stack:'s'},
    {label:'Fat',data:fData,backgroundColor:'rgba(255,124,92,.85)',stack:'s'},
  ]},options:{plugins:{legend:{position:'bottom',labels:{color:'#8b8f99',boxWidth:10,font:{size:10}}}},scales:{x:{stacked:true,ticks:{color:'#8b8f99',font:{size:9}},grid:{color:'#2a2e38'}},y:{stacked:true,ticks:{color:'#8b8f99',font:{size:10}},grid:{color:'#2a2e38'}}},responsive:true,maintainAspectRatio:false}});
  const totP=pData.reduce((s,x)=>s+x,0),totC=cData.reduce((s,x)=>s+x,0),totF=fData.reduce((s,x)=>s+x,0);
  const tot=totP+totC+totF||1;
  const ctx2=document.getElementById('macroDonutChart');
  if(!ctx2)return;
  if(macroDonutChart)macroDonutChart.destroy();
  macroDonutChart=new Chart(ctx2,{type:'doughnut',data:{labels:['Protein','Carbs','Fat'],datasets:[{data:[totP,totC,totF],backgroundColor:['rgba(91,156,246,.9)','rgba(232,163,61,.9)','rgba(255,124,92,.9)'],borderWidth:0,hoverOffset:4}]},options:{plugins:{legend:{display:false}},cutout:'65%',responsive:true,maintainAspectRatio:false}});
  const pct=v=>Math.round(v/tot*100);
  const avg=v=>Math.round(v/n);
  document.getElementById('macroDonutLegend').innerHTML=
    `<div><span style="color:#5b9cf6;">●</span> P&nbsp;<b>${avg(totP)}g</b>&nbsp;<span style="color:var(--muted);font-size:10px;">${pct(totP)}%</span></div>
     <div><span style="color:#e8a33d;">●</span> C&nbsp;<b>${avg(totC)}g</b>&nbsp;<span style="color:var(--muted);font-size:10px;">${pct(totC)}%</span></div>
     <div><span style="color:#ff7c5c;">●</span> F&nbsp;<b>${avg(totF)}g</b>&nbsp;<span style="color:var(--muted);font-size:10px;">${pct(totF)}%</span></div>
     <div style="font-size:10px;color:var(--muted);margin-top:4px;">avg/day</div>`;
}

// ── Feature 16: Weekly Report Card ────────────────────────────────────────────
// Only finished days are graded, so a new week is not marked down for days still to come
function getWeeklyReportStats(dates){
  const goalCal=getGoals().cal||2000;
  const dayScores=dates.map(ds=>{const items=Object.values(getDayData(ds)).flat();return{ds,cal:items.reduce((s,i)=>s+i.cal,0),hasLog:items.length>0};});
  const done=dayScores.filter(d=>d.ds<today()),logged=done.filter(d=>d.hasLog);
  const loggedDays=logged.length,goodWaterDays=done.filter(d=>getWater(d.ds)>=waterGoal()).length;
  const avgAdh=avgOf(logged.map(d=>Math.max(0,100-Math.abs(d.cal-goalCal)/goalCal*100)))||0;
  const conPct=done.length?loggedDays/done.length*100:0,watPct=done.length?goodWaterDays/done.length*100:0;
  const score=loggedDays?Math.round(avgAdh*0.5+conPct*0.3+watPct*0.2):null;
  const[,grade,gc,gm]=score===null?[0,'–','var(--muted)','The grade comes after the first full day with food logged']
    :[[90,'A+','#5cffa1','Outstanding week!'],[80,'A','#5cffa1','Great discipline!'],[70,'B','#5b9cf6','Good effort!'],[55,'C','#e8a33d','Room to improve.'],[0,'D','#ff7c5c','Keep going!']].find(g=>score>=g[0]);
  return{goalCal,doneDays:done.length,loggedDays,goodWaterDays,dayScores,avgAdh,conPct,watPct,score,grade,gc,gm};
}
function weeklyGradeHtml(dates){
  const{goalCal,doneDays,loggedDays,goodWaterDays,dayScores,avgAdh,conPct,watPct,score,grade,gc,gm}=getWeeklyReportStats(dates);
  const bar=(v,c)=>`<div style="height:6px;border-radius:3px;background:var(--border);margin:3px 0 10px;"><div style="height:6px;border-radius:3px;background:${c};width:${Math.min(100,v)}%;transition:width .4s;"></div></div>`;
  return`
    <div style="display:flex;align-items:center;gap:16px;margin-bottom:14px;">
      <div style="font-size:60px;font-weight:900;color:${gc};line-height:1;">${grade}</div>
      <div>
        <div style="font-size:14px;font-weight:700;">${gm}</div>
        <div style="font-size:11px;color:var(--muted);">${score===null?'':`Score: ${score}/100 · ${doneDays} finished day${doneDays===1?'':'s'}`}</div>
      </div>
    </div>
    <div>
      <div style="display:flex;justify-content:space-between;font-size:12px;"><span>🍽 Calorie accuracy</span><span style="font-weight:700;color:#5cffa1;">${score===null?'–':Math.round(avgAdh)+'%'}</span></div>${bar(avgAdh,'#5cffa1')}
      <div style="display:flex;justify-content:space-between;font-size:12px;"><span>📅 Logging consistency</span><span style="font-weight:700;color:#5b9cf6;">${loggedDays}/${doneDays} days</span></div>${bar(conPct,'#5b9cf6')}
      <div style="display:flex;justify-content:space-between;font-size:12px;"><span>💧 Water goal (${waterGoal()/4} L)</span><span style="font-weight:700;color:#4fc3f7;">${goodWaterDays}/${doneDays} days</span></div>${bar(watPct,'#4fc3f7')}
    </div>
    <div style="margin-top:10px;display:flex;gap:4px;">
      ${dayScores.map(d=>{
        const col=d.cal<=0?'var(--border)':d.cal<=goalCal*1.1?'#5cffa1':'#e8a33d';
        const day=new Date(d.ds+'T00:00:00').toLocaleDateString('en-IN',{weekday:'short'});
        return `<div style="flex:1;text-align:center;padding:6px 2px;border-radius:8px;background:var(--border);">
          <div style="font-size:9px;color:var(--muted);">${day}</div>
          <div style="font-size:10px;font-weight:700;color:${col};">${d.cal?Math.round(d.cal):'—'}</div>
        </div>`;
      }).join('')}
    </div>`;
}

