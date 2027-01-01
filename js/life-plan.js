// ── Life tab: Vision 2027, what to do next, work timer, goal steps, my apps ───
const AREAS={Health:'❤️',Work:'💼',Family:'👨‍👩‍👧',Growth:'📚',Look:'👔',Money:'💰'};
const VISION_END='2027-12-31';
// The last n finished days, oldest first. Today is still open, so it is never counted as a miss.
function finishedDays(n){
  return Array.from({length:n},(_,i)=>{const d=new Date();d.setDate(d.getDate()-n+i);return isoDate(d);});
}

// ── Life balance ──────────────────────────────────────────────────────────────
// Each ring is 0 to 100, or null when nothing was recorded. A day with no entry is left out, and a tough day only counts for sleep, work and family.
function lifeRings(days,habitKeys,goals,gymTarget=5){
  const share=(list,ok)=>list.length?list.filter(ok).length/list.length*100:null;
  const mean=a=>{const v=a.filter(x=>x!==null);return v.length?Math.round(avgOf(v)):null;};
  const logged=days.filter(e=>Object.keys(e).length),easy=logged.filter(e=>!e.tough);
  const steps=area=>mean(goals.filter(g=>g.area===area&&goalSteps(g).length).map(g=>stepsDone(g)/goalSteps(g).length*100));
  // Active days against the weekly workout target, so planned rest days cost nothing
  const moved=easy.filter(e=>e.move),active=moved.filter(e=>e.move!=='rest').length;
  const movement=moved.length?Math.min(100,active/(gymTarget*moved.length/7)*100):null;
  const sleeps=days.map(sleepMinutes).filter(m=>m!==null),office=days.map(officeTime).filter(Boolean);
  return{
    Health:mean([share(sleeps,m=>m>=420),movement]),
    Work:mean([share(office,o=>o.net<=540)]),
    Family:mean([share(logged,e=>e.family)]),
    Growth:steps('Growth'),
    Look:mean(habitKeys.map(k=>share(easy,e=>e[k]))),
    Money:steps('Money'),
  };
}
const RING_FROM={Health:'Nights of 7 hours or more, and active days against your weekly gym target. Rest days are fine',Work:'Office days of 9 net hours or less',Family:'Days with family time ticked',Growth:'Steps done in goals marked Growth',Look:'Daily habits ticked',Money:'Steps done in goals marked Money'};
// Growth and Money show only when a goal uses them
const lifeAreas=()=>Object.keys(AREAS).filter(a=>!['Growth','Money'].includes(a)||getList('life_goals').some(g=>g.area===a));
function renderVision(){
  const habits=getLifeList('groom_routine').filter(x=>x.status==='On'&&groomEvery(x)===1).map(groomKey);
  const rings=lifeRings(finishedDays(7).map(getMyDay),habits,getList('life_goals').filter(g=>g.status!=='Paused'),+localStorage.getItem(pk('gym_target'))||5);
  const areas=lifeAreas(),left=Math.round((new Date(VISION_END+'T12:00:00')-new Date(today()+'T12:00:00'))/864e5);
  document.getElementById('visionBody').innerHTML=`
    <div class="vision-days"><b>${Math.max(0,left)}</b><span>${left===1?'day':'days'} to 31 December 2027</span></div>
    <div class="tiles tiles-${areas.length===4?4:3}">${areas.map(a=>{const v=rings[a],icon=AREAS[a];return`<div class="tile lit" style="cursor:default"><span class="ring" style="--p:${v??0}"><span aria-hidden="true">${icon}</span></span><span class="tile-name">${a}</span><small>${v===null?'–':v+'%'}</small></div>`;}).join('')}</div>
    <details class="md-note"><summary>How the rings are filled</summary>${areas.map(a=>`<div>${AREAS[a]} <strong>${a}:</strong> ${RING_FROM[a]}</div>`).join('')}<div>They use your last 7 finished days. A day with nothing logged is not a miss. A dash means nothing recorded yet. For a Growth or Money ring, add a goal and choose it under Part of life.</div></details>`;
}

// ── What to do next: the first rule that fits, most useful first ──────────────
function nextAdvice(days,bed){
  const mins=t=>{const[h,m]=t.split(':').map(Number);return h*60+m;};
  const logged=days.filter(e=>Object.keys(e).length);
  if(logged.length<3)return{why:logged.length?'Only '+plural(logged.length,'day')+' of the last 7 '+(logged.length===1?'has':'have')+' entries.':'Nothing is logged in the last 7 days yet.',act:'Fill in My Day for 3 days and a suggestion will show here.'};
  const slept=days.map(sleepMinutes),nights=slept.filter(m=>m!==null),short=nights.filter(m=>m<420).length;
  // Out times after midnight belong to a late evening too
  const office=days.map((e,i)=>({i,ok:officeTime(e),out:e.officeOut&&mins(e.officeOut),in:e.officeIn&&mins(e.officeIn)})).filter(x=>x.ok);
  const late=office.filter(x=>x.out>1200||x.out<x.in);
  const lateShort=late.filter(x=>slept[x.i+1]!=null&&slept[x.i+1]<420).length; // a night is saved on the day you wake up
  if(lateShort>=2)return{why:`You left office after 8 pm on ${late.length} of ${plural(office.length,'office day')}, and slept under 7 hours after ${lateShort} of them.`,act:'Try closing work by 7:30 pm tomorrow.'};
  if(short>=3)return{why:`You slept under 7 hours on ${short} of ${plural(nights.length,'night')}.`,act:`Try being in bed by ${fmtTime(bed)} tonight.`};
  if(late.length>=3)return{why:`You left office after 8 pm on ${late.length} of ${plural(office.length,'office day')}.`,act:'Choose your top 3 before noon and leave by 7:30 pm tomorrow.'};
  const easy=logged.filter(e=>!e.tough),moved=easy.filter(e=>e.move==='gym'||e.move==='light').length;
  if(easy.length>=4&&moved<=1)return{why:`You moved on ${moved} of ${plural(easy.length,'day')} with entries.`,act:'Try one short session tomorrow. Three exercises are enough.'};
  const family=logged.filter(e=>e.family).length;
  if(logged.length>=4&&family<=1)return{why:`Family time is ticked on ${family} of ${plural(logged.length,'day')} with entries.`,act:'Keep 30 minutes for family tomorrow.'};
  return{why:'Sleep, office hours, movement and family time look steady this week.',act:'Keep the same plan tomorrow.'};
}
function renderNext(){
  const a=nextAdvice(finishedDays(7).map(getMyDay),getSleepTarget().bed);
  document.getElementById('nextBody').innerHTML=`${esc(a.why)} <strong>${esc(a.act)}</strong>`;
}

// ── Work timer ────────────────────────────────────────────────────────────────
// work_time:<date> holds seconds per kind; work_run holds the start time, so it keeps counting while the app is closed
const WORK=[['client','Client work','📁'],['apps','App building','💻'],['calls','Calls and talks','📞'],['team','Team','👥']];
const getWork=ds=>JSON.parse(localStorage.getItem(pk('work_time:'+ds))||'{}');
const getRun=()=>JSON.parse(localStorage.getItem(pk('work_run'))||'null');
function addWork(ds,k,secs){
  const w=getWork(ds);w[k]=Math.max(0,(w[k]||0)+secs);
  localStorage.setItem(pk('work_time:'+ds),JSON.stringify(w));showSaveDot();
}
function tapWork(k){
  const run=getRun();
  if(run){
    const secs=Math.max(0,Math.round((Date.now()-run.at)/1000));
    // Over 5 hours usually means the timer was forgotten
    if(secs<=18000||confirm(`The timer has been running for ${fmtSleep(secs/60)}.\n\nOK: save all of it.\nCancel: do not save it. You can type the right time under Correct today's time.`))addWork(isoDate(new Date(run.at)),run.k,secs);
    localStorage.removeItem(pk('work_run'));
  }
  if(run?.k!==k)localStorage.setItem(pk('work_run'),JSON.stringify({k,at:Date.now()}));
  renderWork();
  document.querySelector(`[data-work="${k}"]`).focus({preventScroll:true});
}
function setWork(k,val){
  const w=getWork(today());w[k]=Math.min(1440,Math.max(0,parseInt(val,10)||0))*60;
  localStorage.setItem(pk('work_time:'+today()),JSON.stringify(w));showSaveDot();renderWork(true);
}
function workRunText(){
  const run=getRun();
  return run?`Timing ${WORK.find(w=>w[0]===run.k)[1]}: ${fmtSleep(Math.max(0,Date.now()-run.at)/60000)}. Tap it again to stop.`:'Tap what you are doing now. Tap it again to stop.';
}
function renderWork(open=false){
  const run=getRun(),now=getWork(today()),week=[...finishedDays(6),today()].map(getWork);
  const sum=k=>week.reduce((s,w)=>s+(w[k]||0),0),total=WORK.reduce((s,w)=>s+sum(w[0]),0);
  document.getElementById('workBody').innerHTML=`
    ${total?`<div class="office-bar" aria-hidden="true">${WORK.map(([k],i)=>`<i class="w${i}" style="width:${sum(k)/total*100}%"></i>`).join('')}</div>`:''}
    <div class="tiles tiles-4">${WORK.map(([k,name,icon])=>`<button class="tile lit${run?.k===k?' active':''}" aria-pressed="${run?.k===k}" data-work="${k}" onclick="tapWork('${k}')"><span class="ring" style="--p:${total?sum(k)/total*100:0}"><span aria-hidden="true">${icon}</span></span><span class="tile-name">${name}</span><small>${fmtSleep(sum(k)/60)}</small></button>`).join('')}</div>
    <div class="md-note" id="workRun" role="status">${workRunText()}</div>
    <div class="md-note">Times are for the last 7 days, today included.</div>
    <details class="life-form"${open?' open':''}><summary>Correct today's time</summary>${WORK.map(([k,name])=>`<label>${name} (minutes)<input type="number" inputmode="numeric" min="0" max="1440" value="${Math.round((now[k]||0)/60)}" onchange="setWork('${k}',this.value)"></label>`).join('')}</details>`;
}
setInterval(()=>{const el=document.getElementById('workRun');if(el&&getRun())el.textContent=workRunText();},30000);

// ── Goal steps ────────────────────────────────────────────────────────────────
// A goal with "Check by" moves on by itself after 2 good weeks. The number or time written in the step is the target.
const GOAL_CHECKS={'By hand':null,
  'Gym days a week':(days,n)=>atLeast(days,e=>e.move,e=>e.move==='gym',n),
  'Family days a week':(days,n)=>atLeast(days,e=>true,e=>e.family,n),
  'Night face care days a week':(days,n)=>atLeast(days,e=>true,e=>e.faceNight,n),
  'Average sleep hours':(days,n)=>{const s=days.map(sleepMinutes).filter(m=>m!==null);return s.length<3?null:avgOf(s)>=n*60;},
  'Reach office by':(days,n)=>byTime(days,'officeIn',n),
  'Leave office by':(days,n)=>byTime(days,'officeOut',n)};
const atLeast=(days,logged,ok,n)=>days.some(e=>Object.keys(e).length&&logged(e))?days.filter(ok).length>=n:null;
function byTime(days,k,n){
  const t=days.filter(officeTime).map(e=>{const[h,m]=e[k].split(':').map(Number);return h*60+m+(k==='officeOut'&&e.officeOut<e.officeIn?1440:0);});
  return t.length<3?null:avgOf(t)<=n;
}
const goalSteps=g=>(g.steps||'').split('\n').map(s=>s.trim()).filter(Boolean);
const stepsDone=g=>Math.min(g.step||0,goalSteps(g).length);
const isTimed=g=>/ office by$/.test(g.check||'');
// "Leave by 7:30 pm" gives minutes after midnight; "4 days" gives 4; null when the step has no usable number
function stepTarget(g,step){
  if(!isTimed(g)){const m=step.match(/\d+(\.\d+)?/);return m?+m[0]:null;}
  const m=step.match(/(\d{1,2})(?:[:.](\d{2}))?\s*(am|pm)?/i);
  if(!m||+m[1]>23||+(m[2]||0)>59)return null;
  let h=+m[1];
  if(m[3])h=h%12+(m[3].toLowerCase()==='pm'?12:0);
  else if(g.check==='Leave office by'&&h<12)h+=12; // "Leave by 7" means the evening
  return h*60+ +(m[2]||0);
}
// Finished Monday to Sunday weeks since this step began that met its target
function goodWeeks(g){
  const step=goalSteps(g)[stepsDone(g)],check=GOAL_CHECKS[g.check],n=step&&stepTarget(g,step);
  if(!check||n==null||!g.since)return null;
  let good=0;
  for(const d=new Date(g.since+'T12:00:00');;d.setDate(d.getDate()+7)){
    const week=weekDates(isoDate(d));
    if(week[6]>=today())return good;
    if(check(week.map(getMyDay),n))good++;
  }
}
const thisMonday=()=>weekDates(today())[0];
function moveGoalsOn(){
  const list=getList('life_goals'),moved=[];
  list.forEach(g=>{if(g.status==='Active'&&goodWeeks(g)>=2){g.step=stepsDone(g)+1;g.since=thisMonday();moved.push(g.name);}});
  if(moved.length){saveList('life_goals',list);toast('🎉 Next step: '+moved.join(', '));}
}
function setGoalStep(i,n){
  const list=getList('life_goals'),g=list[i];
  g.step=stepsDone(g)>n?n:n+1;g.since=thisMonday();
  saveList('life_goals',list);renderLifeList('life_goals');renderVision();
  const row=document.getElementById('goal-steps-'+i);row.open=true;row.querySelectorAll('.tick')[n].focus({preventScroll:true});
}
function goalStepsHtml(g,i){
  const steps=goalSteps(g),done=stepsDone(g);
  if(!steps.length)return'';
  const good=goodWeeks(g);
  return`<details class="goal-steps" id="goal-steps-${i}"><summary><b>${done}/${steps.length}</b> ${done===steps.length?'All steps done 🎉':'Now: '+esc(steps[done])+(good===null?'':` · ${good} of 2 good weeks`)}</summary>${steps.map((s,n)=>`<div class="life-row${n<done?' finished':''}"><button class="tick${n<done?' on':''}" aria-pressed="${n<done}" aria-label="Step done: ${esc(s)}" onclick="setGoalStep(${i},${n})"></button><div class="life-main">${esc(s)}</div></div>`).join('')}</details>`;
}
LIFE_LISTS.life_goals={one:'goal',statuses:['Active','Paused','Done'],
  fields:[['name','Goal','text'],['area','Part of life','select',['',...Object.keys(AREAS)]],['target','Target','text'],['due','By','date'],
    ['steps','Steps, one on each line, easiest first','textarea'],['check','Move to the next step by','select',Object.keys(GOAL_CHECKS)],['note','Progress note','text']],
  line:x=>[x.target,x.due&&'by '+shortDateY(x.due)],
  extra:goalStepsHtml,after:()=>renderVision(),
  invalid:g=>GOAL_CHECKS[g.check]&&!goalSteps(g).length?'Add at least one step':GOAL_CHECKS[g.check]&&goalSteps(g).some(s=>stepTarget(g,s)===null)?'Write a '+(isTimed(g)?'time, like 7:30 pm,':'number')+' in every step':'',
  // The two weeks before a change also count, so a goal you already meet moves on straight away
  prepare:(g,old)=>{if(g.steps!==old?.steps||g.check!==old?.check){const d=new Date(thisMonday()+'T12:00:00');d.setDate(d.getDate()-14);g.since=isoDate(d);}}};
LIFE_LISTS.my_apps={one:'app',fields:[['name','App','text'],['note','Next thing to do','text']],statuses:['Idea','Building','Testing','In use'],line:()=>[],
  icon:x=>['💡','🔨','🧪','✅'][LIFE_LISTS.my_apps.statuses.indexOf(x.status)],max:['Building',2]};

function renderLife(){
  moveGoalsOn();
  renderNext();renderWork();renderTop3Edit();
  renderMore();renderReviewTiles();
  ['life_goals','my_apps'].forEach(k=>renderLifeList(k)); // the goals list also draws Vision 2027
}
