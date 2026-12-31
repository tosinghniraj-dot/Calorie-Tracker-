// ── Life tab: monthly and quarterly review ────────────────────────────────────
// Saved as review_month:2026-12 and review_quarter:2027-Q1. The weekly review stays in Reports.
function periodOf(kind,ds){
  const[y,m]=ds.split('-').map(Number),len=kind==='month'?1:3,first=kind==='month'?m:Math.floor((m-1)/3)*3+1;
  const dates=[],end=new Date(y,first-1+len,1);
  for(const d=new Date(y,first-1,1,12);d<end;d.setDate(d.getDate()+1))dates.push(isoDate(d));
  const name=(mo,opt)=>new Date(y,mo-1,1).toLocaleDateString('en-IN',{month:opt});
  return{dates,key:`review_${kind}:${y}-`+(kind==='month'?String(m).padStart(2,'0'):'Q'+((first+2)/3)),
    label:kind==='month'?name(m,'long')+' '+y:name(first,'short')+' to '+name(first+2,'short')+' '+y};
}
function shiftPeriod(kind,dates,by){
  const d=new Date((by<0?dates[0]:dates[dates.length-1])+'T12:00:00');d.setDate(d.getDate()+by);
  return isoDate(d);
}
const getPeriodReview=key=>JSON.parse(localStorage.getItem(pk(key))||'{}');
// In the first week of a month the period that just ended is the one to review
function periodToReview(kind,t){
  const now=periodOf(kind,t),before=periodOf(kind,shiftPeriod(kind,now.dates,-1));
  return now.dates.indexOf(t)<7&&loggedIn(before)?before:now;
}
const loggedIn=p=>p.dates.filter(d=>Object.keys(getMyDay(d)).length).length;
// Due from the last day of the period until a week after it, and only when enough was recorded to look back on
function reviewsDue(t){
  return[['month',7],['quarter',30]].filter(([kind,min])=>{
    const p=periodToReview(kind,t);
    return t>=p.dates[p.dates.length-1]&&loggedIn(p)>=min&&!localStorage.getItem(pk(p.key));
  }).map(([kind])=>kind);
}

function renderReviewTiles(){
  document.getElementById('reviewTiles').innerHTML=[['month','🗓️','Monthly'],['quarter','🧭','Quarterly']].map(([kind,icon,name])=>{
    const p=periodToReview(kind,today()),done=!!localStorage.getItem(pk(p.key)),end=p.dates[p.dates.length-1];
    return`<button class="tile lit${done?' active':reviewsDue(today()).includes(kind)?' late':''}" onclick="openPeriodReview('${kind}')"><span class="ring"><span aria-hidden="true">${icon}</span></span><span class="tile-name">${name}</span><small>${p.label}<br>${done?'written':end<=today()?'ready now':'due '+shortDate(end)}</small></button>`;
  }).join('');
}
let periodKind='month',periodDate='';
function openPeriodReview(kind){
  periodKind=kind;periodDate=periodToReview(kind,today()).dates[0];
  renderPeriodReview();openLifeWindow(kind==='month'?'🗓️ Monthly review':'🧭 Quarterly review','periodReview');
}
function movePeriod(by){periodDate=shiftPeriod(periodKind,periodOf(periodKind,periodDate).dates,by);renderPeriodReview();}
function savePeriodReview(change){
  const key=periodOf(periodKind,periodDate).key,r={...getPeriodReview(key),...change};
  if(r.keep||r.change||Object.keys(r.rate||{}).length)localStorage.setItem(pk(key),JSON.stringify(r));else localStorage.removeItem(pk(key));
  showSaveDot();renderReviewTiles();renderGoalAlerts();
}
function ratePeriod(area,n){
  const rate={...getPeriodReview(periodOf(periodKind,periodDate).key).rate};
  if(rate[area]===n)delete rate[area];else rate[area]=n;
  savePeriodReview({rate});renderPeriodReview();
  document.querySelector(`[data-rate="${area}${n}"]`).focus({preventScroll:true});
}
function renderPeriodReview(){
  const p=periodOf(periodKind,periodDate),before=periodOf(periodKind,shiftPeriod(periodKind,p.dates,-1));
  const r=getPeriodReview(p.key),old=getPeriodReview(before.key),s=getWeekStats(p.dates),was=getWeekStats(before.dates);
  const tile=(icon,name,k,show=v=>v)=>[icon,s[k]?show(s[k]):'–',name+(was[k]?`<br>was ${show(was[k])}`:'')];
  document.getElementById('periodReview').innerHTML=`<div class="card">
    <div class="life-week"><button class="nav-btn" aria-label="Previous" onclick="movePeriod(-1)">‹</button><strong>${p.label}</strong><button class="nav-btn" aria-label="Next" onclick="movePeriod(1)"${p.dates[p.dates.length-1]>=today()?' disabled':''}>›</button></div>
    ${statTiles([tile('😴','average sleep','sleep',fmtSleep),tile('🏋️','gym days','gym'),tile('👨‍👩‍👧','family days','family'),tile('💼','net office time','office',m=>Math.round(m/60)+' h'),tile('🔴','left office','officeOut',minsToTime),tile('⚖️','weight change','kg',v=>(v>0?'+':'')+v+' kg')])}
    <div class="md-note">Days with nothing logged are left out. "Was" is the ${periodKind} before.</div></div>
  <div class="card"><div class="card-title">Rate each part of life</div>
    ${lifeAreas().map(a=>`<div class="rate" role="group" aria-label="${a}"><span>${AREAS[a]} ${a}${old.rate?.[a]?`<small> was ${old.rate[a]}</small>`:''}</span>${[1,2,3,4,5].map(n=>`<button class="${n<=(r.rate?.[a]||0)?'on':''}" data-rate="${a}${n}" aria-pressed="${r.rate?.[a]===n}" aria-label="${a} ${n} of 5" onclick="ratePeriod('${a}',${n})">${n}</button>`).join('')}</div>`).join('')}
    <div class="md-note">1 needs work, 5 is going very well.</div></div>
  <div class="card life-form">${old.change?`<div class="md-note">Last ${periodKind} you chose to change: <strong>${esc(old.change)}</strong></div>`:''}
    ${[['keep','✅ Keep what works'],['change','👣 Change one thing']].map(([f,l])=>`<label>${l}<textarea rows="3" maxlength="600" onchange="savePeriodReview({${f}:this.value.trim()})">${esc(r[f]||'')}</textarea></label>`).join('')}</div>`;
}
