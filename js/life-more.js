// ── Life tab: More of my life (family plan, look, health visits, follow-ups, notes) ──
// Personal plans only: client deadlines belong in the office tools
const REPEATS={'Every week':[7,0],'Every month':[0,1],'Every 3 months':[0,3],'Every 6 months':[0,6],'Every year':[0,12]};
// The first date after `after`, counted from the date the plan was due
// shortcut: a plan on the 31st stays on the 28th after February; keep the first day in the record if that matters
function nextDue(due,repeat,after){
  const[days,months]=REPEATS[repeat],[y,m,d]=due.split('-').map(Number);
  for(let n=1;;n++){
    const last=new Date(y,m+n*months,0).getDate(); // day 0 of the next month is the last day of this one
    const ds=isoDate(new Date(y,m-1+n*months,Math.min(d,months?last:d)+n*days,12));
    if(ds>after)return ds;
  }
}
const planList=(one,label,place)=>({one,tick:true,statuses:['To do','Done'],
  fields:[['name',label,'text'],['due','Date','date'],['repeat','Repeat','select',['',...Object.keys(REPEATS)]],...(place?[['place','Doctor or place','text']]:[]),['note','Note','text']],
  line:x=>[x.place,x.due&&(x.status==='To do'&&x.due<today()?'overdue since ':'')+shortDateY(x.due),x.repeat&&x.repeat.toLowerCase(),x.last&&'last done '+shortDateY(x.last)],
  invalid:x=>x.repeat&&!x.due?'Choose a date for a repeating item':'',after:()=>renderMore()});
LIFE_LISTS.family_plan=planList('family plan','Plan or date to remember');
LIFE_LISTS.look_list=planList('step','What to improve or check');
LIFE_LISTS.health_visits=planList('visit','Visit or test',true);
LIFE_LISTS.followups=planList('follow-up','What');
LIFE_LISTS.notes={one:'note',statuses:['Note'],fields:[['name','Title','text'],['note','Note','textarea']],line:()=>[],after:()=>renderMore()};

const MORE={family_plan:['👨‍👩‍👧','Family plan'],look_list:['👔','Professional look'],health_visits:['🩺','Health visits'],followups:['📌','Follow-ups'],notes:['📝','Notes']};
function renderMore(){
  document.getElementById('moreTiles').innerHTML=Object.entries(MORE).map(([k,[icon,name]])=>{
    const open=getList(k).filter(x=>x.status!=='Done'),late=open.filter(x=>x.due&&x.due<=today()).length;
    return`<button class="tile lit${late?' late':''}" onclick="openMore('${k}')"><span class="ring"><span aria-hidden="true">${icon}</span></span><span class="tile-name">${name}</span><small>${late?late+' due':open.length||'Add'}</small></button>`;
  }).join('');
}
function openLifeWindow(title,show){
  ['moreList','periodReview'].forEach(id=>{document.getElementById(id).hidden=id!==show;});
  document.getElementById('lifeTitle').textContent=title;
  openDrawer('lifeDrawer');document.getElementById('lifeDrawer').scrollTop=0;
}
function openMore(k){
  document.getElementById('moreList').innerHTML=`<div class="card"><div id="list-${k}"></div></div>`;
  renderLifeList(k);openLifeWindow(MORE[k].join(' '),'moreList');
}
// Shown on Today from the day before, so there is time to prepare
function planAlerts(t){
  const d=new Date(t+'T12:00:00');d.setDate(d.getDate()+1);
  const soon=isoDate(d);
  return['family_plan','look_list','health_visits'].flatMap(k=>getList(k).filter(x=>x.status==='To do'&&x.due&&x.due<=soon)
    .map(x=>MORE[k][0]+' '+esc(x.name)+(x.due===soon?' (tomorrow)':x.due<t?' (since '+shortDate(x.due)+')':' (today)')));
}
