// ── Reports tab ───────────────────────────────────────────────────────────────
let reportTab='food';
function switchReport(k){reportTab=k;renderReports();}
function setPeriod(n){histPeriod=n;renderReports();}
function renderReports(){
  document.querySelectorAll('#repTabs .sub-tab').forEach(b=>{
    const on=b.dataset.rep===reportTab;
    b.classList.toggle('active',on);b.setAttribute('aria-pressed',on);
    document.getElementById('rep-'+b.dataset.rep).hidden=!on;
  });
  document.querySelector('#repTabs .active').scrollIntoView({block:'nearest',inline:'center'});
  document.getElementById('repPeriod').hidden=reportTab==='health'||reportTab==='weekly'; // health is always 30 days, weekly has its own arrows
  [7,30].forEach(n=>{const b=document.getElementById('period-'+n);b.classList.toggle('active',n===histPeriod);b.setAttribute('aria-pressed',n===histPeriod);});
  ({food:renderFoodReport,gym:renderGymReport,work:renderWorkReport,health:renderHealthReport,weekly:renderReview})[reportTab]();
}
function lastDays(n){return Array.from({length:n},(_,i)=>{const d=new Date();d.setDate(d.getDate()-(n-1-i));return isoDate(d);});}
// One bar a day. null means not logged: it leaves a gap and is never read as a zero
function dayBars(name,dates,vals,{warn=()=>false,line=0,show=Math.round}={}){
  const max=Math.max(line,1,...vals.map(v=>v||0)),few=dates.length<=7,day=(d,o)=>new Date(d+'T12:00:00').toLocaleDateString('en-IN',o);
  return`<div class="bars${few?'':' many'}" role="img" aria-label="${name}: ${dates.map((d,i)=>shortDate(d)+' '+(vals[i]===null?'not logged':show(vals[i]))).join(', ')}">
    ${line?`<hr style="bottom:${line/max*84}px">`:''}${vals.map(v=>`<div><i class="${v!==null&&warn(v)?'warn':''}" style="height:${(v||0)/max*84}px"></i></div>`).join('')}</div>
    <div class="bar-days">${few?dates.map((d,i)=>`<small${d===today()?' class="now"':''}><b>${vals[i]===null?'–':show(vals[i])}</b>${day(d,{weekday:'short'}).slice(0,2)}</small>`).join(''):[dates[0],dates[dates.length-1]].map(d=>`<small>${shortDate(d)}</small>`).join('')}</div>`;
}
const statTiles=a=>`<div class="stat-tiles">${a.map(([i,v,l])=>`<div><span>${i}</span><b>${v}</b><small>${l}</small></div>`).join('')}</div>`;

function renderFoodReport(){
  const t=today(),goal=getGoals().cal||2000;
  const rows=lastDays(histPeriod).map(d=>{
    const items=Object.values(getDayData(d)).flat(),sum=k=>items.reduce((s,i)=>s+(i[k]||0),0);
    return{d,logged:items.length>0,cal:sum('cal'),p:sum('p'),c:sum('c'),f:sum('f')};
  });
  document.getElementById('repCalories').innerHTML=dayBars('Calories',rows.map(r=>r.d),rows.map(r=>r.logged?r.cal:null),{line:goal,warn:v=>v>goal})+`<div class="md-note">The line is your goal of ${goal} kcal. Bars above it are over your goal.</div>`;
  document.getElementById('histTableBody').innerHTML=rows.reverse().map(r=>`<tr${r.d===t?' class="today-row"':''}><td>${r.d.slice(5)}</td>${r.logged?`<td class="kcal-cell">${Math.round(r.cal)}</td><td>${Math.round(r.p)}g</td><td>${Math.round(r.c)}g</td><td>${Math.round(r.f)}g</td>`:'<td>–</td><td>–</td><td>–</td><td>–</td>'}</tr>`).join('');
  renderInsights();renderTrends30();renderStreaks();renderBalanceReport();renderMacroCharts(histPeriod);
}

function renderGymReport(){
  const dates=lastDays(histPeriod),log=getExerciseLog().filter(e=>dates.includes(e.date)),sum=(l,k)=>l.reduce((s,e)=>s+(e[k]||0),0);
  document.getElementById('repGym').innerHTML=dayBars('Minutes',dates,dates.map(d=>sum(log.filter(e=>e.date===d),'duration')||null))
    +statTiles([['📅',new Set(log.map(e=>e.date)).size,'active days'],['⏱️',Math.round(sum(log,'duration')),'minutes'],['🔥',Math.round(sum(log,'burn')),'kcal burned']]);
  const lifts={};
  getList('gym_log').filter(e=>e.kg).sort((a,b)=>a.date.localeCompare(b.date)).forEach(e=>{(lifts[e.id]=lifts[e.id]||[]).push(e);});
  const rows=Object.values(lifts).map(l=>({name:l[l.length-1].name,first:l[0],last:l[l.length-1]})).filter(x=>x.first.date!==x.last.date).sort((a,b)=>b.last.date.localeCompare(a.last.date));
  document.getElementById('repLifts').innerHTML=rows.map(x=>{const up=Math.round((x.last.kg-x.first.kg)*10)/10;
    return`<div class="stat-row"><span class="sr-label">${esc(x.name)}<br><small>since ${shortDate(x.first.date)}</small></span><span class="sr-val">${x.first.kg} → ${x.last.kg} kg ${up>0?'📈 +'+up:up<0?up:''}</span></div>`;}).join('')
    ||'<div class="empty">Log an exercise with weight on two days to see progress</div>';
}

function renderWorkReport(){
  const dates=lastDays(histPeriod),days=dates.map(getMyDay),s=getWeekStats(dates);
  const slept=days.map(sleepMinutes),office=days.map(e=>officeTime(e)?.net??null),hours=m=>(m/60).toFixed(1),count=a=>a.filter(m=>m!==null).length;
  document.getElementById('repSleep').innerHTML=dayBars('Sleep hours',dates,slept,{line:420,warn:m=>m<420,show:hours})
    +statTiles([['😴',s.sleep===null?'–':fmtSleep(s.sleep),'average'],['🌟',slept.filter(m=>m>=420).length+' of '+count(slept),'nights of 7 h or more']])
    +'<div class="md-note">The line is 7 hours. A gap means not logged, not missed.</div>';
  document.getElementById('repOffice').innerHTML=dayBars('Net office hours',dates,office,{line:540,warn:m=>m>540,show:hours})
    +statTiles([['💼',count(office)?fmtSleep(avgOf(office.filter(m=>m!==null))):'–','average net day'],['🟢',s.officeIn===null?'–':minsToTime(s.officeIn),'reached office'],['🔴',s.officeOut===null?'–':minsToTime(s.officeOut),'left office'],['🎯',s.focus?s.focus+' h':'–','focused work']])
    +'<div class="md-note">Lunch and breaks are taken off. The line is 9 hours.</div>';
}

function renderHealthReport(){
  const from=lastDays(30)[0],recent=l=>l.filter(e=>e.date>=from&&e.date<=today()).sort((a,b)=>a.date.localeCompare(b.date));
  const change=(l,k,u)=>{const x=recent(l);if(x.length<2)return'–';const d=Math.round((x[x.length-1][k]-x[0][k])*10)/10;return(d>0?'+':'')+d+' '+u;};
  const bp=recent(getBPLog());
  document.getElementById('repWeight').innerHTML=statTiles([['⚖️',change(getWeightLog(),'kg','kg'),'weight, 30 days'],['📏',change(getList('waist_log'),'cm','cm'),'waist, 30 days'],['❤️',bp.length?Math.round(avgOf(bp.map(e=>e.sys)))+'/'+Math.round(avgOf(bp.map(e=>e.dia))):'–','average BP, 30 days']]);
  renderWeightGoal();renderHealthIndicators(netBalance30().net);renderWeightChart();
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

// ── Weekly review ─────────────────────────────────────────────────────────────
let reviewDate=null;
function weekDates(ds){ // Monday to Sunday
  const mon=new Date(ds+'T12:00:00');mon.setDate(mon.getDate()-weekdayIndex(ds));
  return[0,1,2,3,4,5,6].map(i=>{const d=new Date(mon);d.setDate(d.getDate()+i);return isoDate(d);});
}
function getReview(monday){return JSON.parse(localStorage.getItem(pk('review:'+monday))||'{}');}
function saveReview(field,val){
  const key=pk('review:'+weekDates(reviewDate)[0]);
  const r={...JSON.parse(localStorage.getItem(key)||'{}'),[field]:val.trim()};
  if(r.win||r.problem||r.next)localStorage.setItem(key,JSON.stringify(r));else localStorage.removeItem(key);
  showSaveDot();renderGoalAlerts();
}
function moveReview(weeks){
  const d=new Date(reviewDate+'T12:00:00');d.setDate(d.getDate()+weeks*7);
  if(weekDates(isoDate(d))[0]<=today()){reviewDate=isoDate(d);renderReview();}
}
const plural=(n,w)=>n+' '+w+(n===1?'':'s');
const avgOf=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:null;
function getWeekStats(dates){
  const days=dates.map(getMyDay),count=f=>days.filter(f).length;
  const mins=k=>days.filter(e=>e[k]&&(officeTime(e)||!e.officeIn||!e.officeOut)).map(e=>{const[h,m]=e[k].split(':').map(Number);return h*60+m;});
  const cals=dates.map(d=>{const x=getDayData(d);return['breakfast','lunch','dinner','extra','fullday'].flatMap(m=>x[m]||[]).reduce((s,i)=>s+i.cal,0);}).filter(c=>c>0);
  const kg=getWeightLog().filter(e=>e.date>=dates[0]&&e.date<=dates[dates.length-1]);
  const sleeps=days.map(sleepMinutes).filter(m=>m!==null);
  return{sleep:avgOf(sleeps),gym:count(e=>e.move==='gym'),
    family:count(e=>e.family),tough:count(e=>e.tough),
    officeIn:avgOf(mins('officeIn')),officeOut:avgOf(mins('officeOut')),office:days.reduce((s,e)=>s+(officeTime(e)?.net||0),0),focus:days.reduce((s,e)=>s+(e.focus||0),0),
    cal:avgOf(cals),kg:kg.length>1?Math.round((kg[kg.length-1].kg-kg[0].kg)*10)/10:null};
}
const minsToTime=m=>fmtTime(String(Math.floor(m/60)).padStart(2,'0')+':'+String(Math.round(m)%60).padStart(2,'0'));
function renderReview(){
  const dates=weekDates(reviewDate),s=getWeekStats(dates),r=getReview(dates[0]);
  const prev=new Date(dates[0]+'T12:00:00');prev.setDate(prev.getDate()-7);
  const lastNext=getReview(isoDate(prev)).next;
  const tiles=[
    ['😴',s.sleep===null?'–':fmtSleep(s.sleep),'average sleep'],
    ['🏋️',s.gym,'gym days'],
    ['🎯',s.focus?s.focus+' h':'–','focused work'],
    ['💼',s.office?fmtSleep(s.office):'–','net office time'],
    ['🟢',s.officeIn===null?'–':minsToTime(s.officeIn),'reached office'],
    ['🔴',s.officeOut===null?'–':minsToTime(s.officeOut),'left office'],
    ['🍽️',s.cal===null?'–':Math.round(s.cal),'kcal a day'],
    ['⚖️',s.kg===null?'–':(s.kg>0?'+':'')+s.kg+' kg','weight change'],
    ['👨‍👩‍👧',s.family,'family days'],
    ['🌧️',s.tough,'tough days'],
  ];
  document.getElementById('reviewBody').innerHTML=`
    <div class="life-week"><button class="nav-btn" aria-label="Previous week" onclick="moveReview(-1)">‹</button><strong>${shortDate(dates[0])} – ${shortDate(dates[6])}</strong><button class="nav-btn" aria-label="Next week" onclick="moveReview(1)"${dates[6]>=today()?' disabled':''}>›</button></div>
    ${weeklyGradeHtml(dates)}
    ${lastNext?`<div class="md-note">Last week's next step: <strong>${esc(lastNext)}</strong></div>`:''}
    ${weekGrid(dates)}
    ${statTiles(tiles)}
    <div class="life-form">${[['win','🏆 One win'],['problem','🧩 One problem'],['next','👣 One next step']].map(([f,l])=>`<label>${l}<textarea rows="2" maxlength="500" onchange="saveReview('${f}',this.value)">${esc(r[f]||'')}</textarea></label>`).join('')}</div>`;
}
