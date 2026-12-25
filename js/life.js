// ── Life tab: weekly review, goals, follow-ups ────────────────────────────────
// Each list below gets the same add/edit form; grooming.js adds the products list.
// fields: [key, label, input type]; the first status is the default and the last means finished
const LIFE_LISTS={
  life_goals:{one:'goal',fields:[['name','Goal','text'],['target','Target','text'],['due','By','date'],['note','Progress note','text']],statuses:['Active','Paused','Done'],
    line:x=>[x.target,x.due&&'by '+shortDateY(x.due)]},
  followups:{one:'follow-up',fields:[['name','What','text'],['due','Due','date'],['note','Note','text']],statuses:['To do','Done'],
    line:x=>[x.due&&(x.status==='To do'&&x.due<today()?'overdue since ':'due ')+shortDateY(x.due)]},
};
const shortDateY=ds=>new Date(ds+'T12:00:00').toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'});

// A list with defaults shows them until the user first changes something
function getLifeList(k){return localStorage.getItem(pk(k))===null?LIFE_LISTS[k].defaults||[]:getList(k);}
function renderLifeList(k,edit=-1){
  const cfg=LIFE_LISTS[k],list=getLifeList(k),cur=list[edit]||{};
  const finished=x=>x.status===cfg.statuses[cfg.statuses.length-1];
  const rows=list.map((x,i)=>({x,i})).sort((a,b)=>finished(a.x)-finished(b.x)||(a.x.due||'9').localeCompare(b.x.due||'9'));
  document.getElementById('list-'+k).innerHTML=
    (rows.map(({x,i})=>`<div class="life-row${finished(x)?' finished':''}"><div class="life-main"><div class="life-name">${esc(x.name)}</div><div class="life-sub">${[...cfg.line(x),x.note].filter(Boolean).map(esc).join(' · ')}</div></div>
      <button class="btn-sm" onclick="cycleLifeStatus('${k}',${i})" title="Tap to change">${esc(x.status)}</button><button class="life-icon" aria-label="Edit" onclick="renderLifeList('${k}',${i})">✏️</button><button class="life-icon" aria-label="Delete" onclick="delLifeItem('${k}',${i})">✕</button></div>`).join('')||`<div class="empty">No ${cfg.one}s yet</div>`)+
    `<details class="life-form"${edit>=0?' open':''}><summary>${edit>=0?'Edit':'+ Add'} ${cfg.one}</summary>
      ${cfg.fields.map(([f,label,type])=>`<label>${label}<input type="${type}" data-f="${f}" maxlength="200" value="${esc(cur[f]||'')}"></label>`).join('')}
      <button class="btn-p" onclick="saveLifeItem('${k}',${edit})">Save</button></details>`;
  if(cfg.after)cfg.after();
}
function saveLifeItem(k,edit){
  const cfg=LIFE_LISTS[k],list=getLifeList(k),item={...(list[edit]||{id:'x'+Date.now(),status:cfg.statuses[0]})};
  document.querySelectorAll(`#list-${k} [data-f]`).forEach(el=>{item[el.dataset.f]=el.value.trim();});
  if(!item.name){toast('Enter a name');return;}
  const msg=cfg.check&&edit<0?cfg.check(item,list):'';
  if(edit>=0)list[edit]=item;else list.push(item);
  saveList(k,list);renderLifeList(k);renderGoalAlerts();toast(msg||'Saved');
}
function cycleLifeStatus(k,i){
  const s=LIFE_LISTS[k].statuses,list=getLifeList(k);
  list[i].status=s[(s.indexOf(list[i].status)+1)%s.length];
  saveList(k,list);renderLifeList(k);renderGoalAlerts();
}
function delLifeItem(k,i){
  const list=getLifeList(k);
  if(!confirm('Delete "'+list[i].name+'"?'))return;
  list.splice(i,1);saveList(k,list);renderLifeList(k);renderGoalAlerts();
}

// Reminders for the Today tab. Private ones stay out of Save as JPG, as they can name health appointments
function getLifeAlerts(){
  const t=today();
  if(currentDate!==t)return[];
  const alerts=[];
  const due=getList('followups').filter(x=>x.status==='To do'&&x.due&&x.due<=t).map(x=>x.name);
  if(due.length)alerts.push({id:'followup',icon:'📌',title:due.length===1?'Follow-up due':due.length+' follow-ups due',text:due.map(esc).join(', '),private:true});
  const old=expiringProducts();
  if(old.length)alerts.push({id:'expiry',icon:'🧴',title:'Check product expiry',text:old.map(x=>esc(x.name)+' ('+shortDateY(x.expires)+')').join(', '),private:true});
  const groom=overdueGrooming();
  if(groom.length)alerts.push({id:'groom',icon:'✂️',title:'Grooming due',text:groom.map(x=>esc(x.name)).join(', '),private:true});
  if(weekdayIndex(t)===6&&!localStorage.getItem(pk('review:'+weekDates(t)[0])))alerts.push({id:'review',icon:'🗓️',title:'Weekly review',text:'Your numbers are ready in the Life tab. Add one win, one problem and one next step.',private:true});
  return alerts.filter(a=>localStorage.getItem(pk('alert_off_'+a.id))!==t);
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
  const mins=k=>days.filter(e=>e[k]).map(e=>{const[h,m]=e[k].split(':').map(Number);return h*60+m;});
  const cals=dates.map(d=>{const x=getDayData(d);return['breakfast','lunch','dinner','extra','fullday'].flatMap(m=>x[m]||[]).reduce((s,i)=>s+i.cal,0);}).filter(c=>c>0);
  const kg=getWeightLog().filter(e=>e.date>=dates[0]&&e.date<=dates[6]);
  const sleeps=days.map(sleepMinutes).filter(m=>m!==null);
  return{sleep:avgOf(sleeps),sleepN:sleeps.length,low:count(e=>e.energy==='low'),good:count(e=>e.energy==='good'),
    gym:count(e=>e.move==='gym'),light:count(e=>e.move==='light'),rest:count(e=>e.move==='rest'),
    faceAm:count(e=>e.faceAm),faceNight:count(e=>e.faceNight),family:count(e=>e.family),tough:count(e=>e.tough),
    officeIn:avgOf(mins('officeIn')),officeOut:avgOf(mins('officeOut')),focus:days.reduce((s,e)=>s+(e.focus||0),0),
    cal:avgOf(cals),calN:cals.length,kg:kg.length>1?Math.round((kg[kg.length-1].kg-kg[0].kg)*10)/10:null};
}
const minsToTime=m=>fmtTime(String(Math.floor(m/60)).padStart(2,'0')+':'+String(Math.round(m)%60).padStart(2,'0'));
function renderReview(){
  const dates=weekDates(reviewDate),s=getWeekStats(dates),r=getReview(dates[0]);
  const prev=new Date(dates[0]+'T12:00:00');prev.setDate(prev.getDate()-7);
  const lastNext=getReview(isoDate(prev)).next;
  const none='not logged',rows=[
    ['😴 Average sleep',s.sleep===null?none:`${fmtSleep(s.sleep)} (${plural(s.sleepN,'night')})`],
    ['⚡ Energy',s.good||s.low?`${s.good} good, ${s.low} low`:none],
    ['🏋️ Movement',s.gym||s.light||s.rest?`${s.gym} gym, ${s.light} light, ${s.rest} rest`:none],
    ['🧼 Face care',s.faceAm||s.faceNight?`${plural(s.faceNight,'night')}, ${plural(s.faceAm,'morning')}`:none],
    ['👨‍👩‍👧 Family time',s.family?plural(s.family,'day'):none],
    ['💼 Office',s.officeIn===null&&s.officeOut===null?none:[s.officeIn!==null&&'in '+minsToTime(s.officeIn),s.officeOut!==null&&'out '+minsToTime(s.officeOut)].filter(Boolean).join(', ')+' (average)'],
    ['🎯 Focused work',s.focus?plural(s.focus,'hour'):none],
    ['🍽️ Average calories',s.cal===null?none:`${Math.round(s.cal)} kcal (${plural(s.calN,'day')})`],
    ['⚖️ Weight change',s.kg===null?'needs 2 weigh-ins':(s.kg>0?'+':'')+s.kg+' kg'],
  ];
  if(s.tough)rows.push(['🌧️ Tough days',s.tough]);
  document.getElementById('reviewBody').innerHTML=`
    <div class="life-week"><button class="nav-btn" aria-label="Previous week" onclick="moveReview(-1)">‹</button><strong>${shortDate(dates[0])} – ${shortDate(dates[6])}</strong><button class="nav-btn" aria-label="Next week" onclick="moveReview(1)"${dates[6]>=today()?' disabled':''}>›</button></div>
    ${lastNext?`<div class="md-note">Last week's next step: <strong>${esc(lastNext)}</strong></div>`:''}
    ${rows.map(([a,b])=>`<div class="stat-row"><span>${a}</span><span class="life-val">${b}</span></div>`).join('')}
    <div class="life-form">${[['win','One win'],['problem','One problem'],['next','One next step']].map(([f,l])=>`<label>${l}<textarea rows="2" maxlength="500" onchange="saveReview('${f}',this.value)">${esc(r[f]||'')}</textarea></label>`).join('')}</div>`;
}

function renderLife(){
  reviewDate=currentDate;
  document.querySelectorAll('.life-date').forEach(el=>{el.textContent=currentDate===today()?'Today':fmt(currentDate);});
  renderReview();renderMyDay();Object.keys(LIFE_LISTS).forEach(k=>renderLifeList(k));
}
