// ── Grooming routine (Life tab) ───────────────────────────────────────────────
// Ticks live in the My Day record as g_<id>; the two face habits are the same ones as on the Today tab
const groomKey=x=>x.id==='faceAm'||x.id==='faceNight'?x.id:'g_'+x.id;
const groomEvery=x=>Math.min(365,Math.max(1,parseInt(x.every,10)||1));
const everyText=n=>n===1?'every day':n===7?'every week':n===30?'every month':'every '+n+' days';
LIFE_LISTS.groom_routine={one:'habit',fields:[['name','Habit','text'],['every','Repeat every (days): 1 daily, 7 weekly, 30 monthly','number']],statuses:['On','Off'],
  line:x=>[everyText(groomEvery(x))],after:renderGroom,
  defaults:[['faceAm','Morning face wash',1,1],['faceNight','Night face care',1,1],['sunscreen','Sunscreen',1,1],['brushNight','Brush teeth at night',1,1],['beard','Beard trim and shape',7,1],
    ['moisturiser','Moisturiser',1],['floss','Clean between teeth',1],['deodorant','Antiperspirant or deodorant',1],['feet','Foot cream on heels',1],['nails','Cut nails',7],['haircut','Haircut',30],['photos','Hair and skin photos (kept in your gallery)',30]]
    .map(([id,name,every,on])=>({id,name,every,status:on?'On':'Off'}))};

function groomDaysAgo(x,limit){ // days since last done, counting back from the day being viewed
  const d=new Date(currentDate+'T12:00:00');
  for(let i=0;i<=limit;i++){if(getMyDay(isoDate(d))[groomKey(x)])return i;d.setDate(d.getDate()-1);}
  return null;
}
function groomStatus(x){
  const every=groomEvery(x);
  if(every===1){
    let n=0;const d=new Date(currentDate+'T12:00:00');
    for(let i=0;i<7;i++){if(getMyDay(isoDate(d))[groomKey(x)])n++;d.setDate(d.getDate()-1);}
    return{text:n+' of the last 7 days'};
  }
  const ago=groomDaysAgo(x,every+365);
  if(ago===null)return{text:everyText(every)+' · not logged yet'};
  const left=every-ago;
  return{text:(ago?'done '+plural(ago,'day')+' ago':'done today')+' · '+(left>0?'due in '+plural(left,'day'):left===0?'due today':plural(-left,'day')+' overdue'),overdue:left<=0};
}
function overdueGrooming(){return getLifeList('groom_routine').filter(x=>x.status==='On'&&groomStatus(x).overdue);}
function renderGroom(){
  const e=getMyDay(currentDate),on=getLifeList('groom_routine').filter(x=>x.status==='On').sort((a,b)=>groomEvery(a)-groomEvery(b));
  document.getElementById('groomToday').innerHTML=on.map(x=>{
    const k=groomKey(x),s=groomStatus(x),done=!!e[k];
    return`<div class="life-row"><div class="life-main"><div class="life-name">${esc(x.name)}</div><div class="life-sub${s.overdue?' overdue':''}">${s.text}</div></div><button class="period-btn groom-btn${done?' active':''}" aria-pressed="${done}" aria-label="${esc(x.name)}" data-md="${k}" onclick="toggleMyDay('${k}',true);renderGroom();renderGoalAlerts()">${done?'✓ Done':'Done'}</button></div>`;
  }).join('')||'<div class="empty">Turn on a habit below to start</div>';
}

// ── Grooming products (Life tab) ──────────────────────────────────────────────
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
