// ── Habits: ticked on the Today tab, chosen in Settings ───────────────────────
// Ticks live in the My Day record as g_<id>; the face habits and family time keep their older plain names
const groomKey=x=>['faceAm','faceNight','family'].includes(x.id)?x.id:'g_'+x.id;
const groomEvery=x=>Math.min(365,Math.max(1,parseInt(x.every,10)||1));
const everyText=n=>n===1?'every day':n===7?'every week':n===30?'every month':'every '+n+' days';
LIFE_LISTS.groom_routine={one:'habit',fields:[['name','Habit','text'],['icon','Picture (one emoji)','text'],['every','Repeat every (days): 1 daily, 7 weekly, 30 monthly','number']],statuses:['On','Off'],
  line:x=>[everyText(groomEvery(x))],after:()=>renderMyDay(),
  defaults:[['faceAm','Morning routine',1,'🧼',1],['faceNight','Night face care',1,'🌙',1],['brushNight','Brush at night',1,'🪥',1],['feet','Foot cream',1,'🦶',1],['beard','Beard trim',7,'🧔',1],
    ['moisturiser','Moisturiser',1,'🧴'],['floss','Clean between teeth',1,'🦷'],['deodorant','Antiperspirant',1,'💨'],['nails','Cut nails',7,'✂️'],['haircut','Haircut',30,'💇'],['photos','Hair and skin photos',30,'📸']]
    .map(([id,name,every,icon,on])=>({id,name,every,icon,status:on?'On':'Off'}))};

function groomDaysAgo(x,limit){ // days since last done, counting back from the day being viewed
  const d=new Date(currentDate+'T12:00:00');
  for(let i=0;i<=limit;i++){if(getMyDay(isoDate(d))[groomKey(x)])return i;d.setDate(d.getDate()-1);}
  return null;
}
// pct fills the ring: days done this week for daily habits, time left until due for the others
function groomStatus(x){
  const every=groomEvery(x);
  if(every===1){
    const d=new Date(currentDate+'T12:00:00'),week=[];
    for(let i=0;i<7;i++){week.unshift(!!getMyDay(isoDate(d))[groomKey(x)]);d.setDate(d.getDate()-1);}
    const n=week.filter(Boolean).length;
    return{week,pct:n/7*100,text:n+' of the last 7 days'};
  }
  const ago=groomDaysAgo(x,every+365);
  if(ago===null)return{pct:0,text:everyText(every)};
  const left=every-ago;
  return{pct:Math.max(0,left/every*100),text:left>0?'due in '+plural(left,'day'):left===0?'due today':plural(-left,'day')+' late',overdue:left<=0};
}
function overdueGrooming(){return getLifeList('groom_routine').filter(x=>x.status==='On'&&groomStatus(x).overdue);}
// now: daily, due or already ticked, so it counts towards today. A tough day keeps only night care and family.
function todaysHabits(e){
  const on=getLifeList('groom_routine').filter(x=>x.status==='On'&&(!e.tough||x.id==='faceNight')).sort((a,b)=>groomEvery(a)-groomEvery(b));
  return[...on.map(x=>{const k=groomKey(x),s=groomStatus(x);return{k,s,name:x.name,icon:x.icon||'✨',now:!!(s.week||s.overdue||e[k])};}),
    {k:'family',s:groomStatus({id:'family',every:1}),name:'Family time',icon:'👨‍👩‍👧',now:true}];
}
function renderGroom(){
  const e=getMyDay(currentDate),all=todaysHabits(e),todays=all.filter(h=>h.now),done=todays.filter(h=>e[h.k]).length;
  const el=document.getElementById('groomToday'),focused=el.contains(document.activeElement)&&document.activeElement.dataset.md;
  const html=`
    <div class="seg-row" role="img" aria-label="${done} of ${todays.length} done">${todays.map((_,i)=>`<i class="${i<done?'on':''}"></i>`).join('')}<b>${done===todays.length?'🎉 All done':done+'/'+todays.length}</b></div>
    <div class="tiles">${all.map(({k,s,name,icon})=>`<button class="tile${e[k]?' active':''}${s.overdue?' late':''}" aria-pressed="${!!e[k]}" aria-label="${esc(name)}, ${s.text}" data-md="${k}" onclick="toggleMyDay('${k}',true);renderGoalAlerts()"><span class="ring" style="--p:${Math.round(s.pct)}"><span>${esc(icon)}</span></span><span class="tile-name">${esc(name)}</span>${s.week?`<span class="dots">${s.week.map(d=>`<i class="${d?'on':''}"></i>`).join('')}</span>`:`<small>${s.text}</small>`}</button>`).join('')}</div>`;
  if(el.dataset.html===html)return; // other My Day taps must not replay the tick animation
  el.innerHTML=html;el.dataset.html=html;
  if(focused)el.querySelector(`[data-md="${focused}"]`)?.focus({preventScroll:true});
}

// ── Grooming products (Settings tab) ──────────────────────────────────────────────
LIFE_LISTS.products={one:'product',fields:[['name','Product','text'],['start','Started','date'],['expires','Use before','date'],['note','How it feels (dry, oily, itchy…)','text']],statuses:['Using','Stopped'],
  line:x=>[x.start&&'since '+shortDateY(x.start),x.expires&&'use before '+shortDateY(x.expires)],
  // One change at a time: with two new products you can't tell which one caused a reaction
  check:(item,list)=>{
    if(!item.start)return'';
    const other=list.find(x=>x.status==='Using'&&x.start&&Math.abs(new Date(item.start)-new Date(x.start))<14*864e5);
    return other?'Saved. '+other.name+' is also new: try one change at a time':'';
  }};
function expiringProducts(){
  const d=new Date();d.setDate(d.getDate()+30);
  return getList('products').filter(x=>x.status==='Using'&&x.expires&&x.expires<=isoDate(d));
}
