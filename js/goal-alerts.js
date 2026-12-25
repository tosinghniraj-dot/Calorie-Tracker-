// ── Goal Alerts (Today tab) ───────────────────────────────────────────────────
function getGoalAlerts(hour){
  if(currentDate!==today())return[];
  const data=getDayData(currentDate);
  let cal=0,p=0,n=0;
  ['breakfast','lunch','dinner','extra','fullday'].forEach(m=>(data[m]||[]).forEach(i=>{cal+=i.cal;p+=(i.p||0);n++;}));
  if(!n)return[];
  const g=getGoals();
  const alerts=[];
  const left=Math.round(g.cal-cal);
  const nearLimit=g.cal>0&&cal>=g.cal*0.85&&left>=0;
  if(nearLimit)alerts.push({id:'cal',icon:'🔥',title:left?`${left} kcal left today`:'Calorie goal reached',text:left?`You are at ${Math.round(cal)} of ${g.cal} kcal. Keep the next meal or snack light.`:`You are at your ${g.cal} kcal goal for today.`});
  if(g.p>0&&hour>=17&&p<g.p*0.7&&!getFasting().enabled){
    alerts.push({id:'protein',icon:'💪',title:`${Math.round(g.p-p)}g protein to go`,text:`You are at ${Math.round(p)} of ${g.p}g. ${nearLimit?'Low-calorie picks: low-fat curd, sprouts or egg whites.':'Dal, paneer, curd, sprouts or eggs at dinner would help.'}`});
  }
  return alerts.filter(a=>localStorage.getItem(pk('alert_off_'+a.id))!==today());
}
function renderGoalAlerts(){
  document.getElementById('goalAlerts').innerHTML=[...getGoalAlerts(new Date().getHours()),...getLifeAlerts()].map(a=>`<div class="goal-alert"${a.private?' data-html2canvas-ignore':''}><span class="ga-icon">${a.icon}</span><div class="ga-body"><div class="ga-title">${a.title}</div><div class="ga-text">${a.text}</div></div><button class="ga-close" onclick="dismissGoalAlert('${a.id}')" aria-label="Hide for today">×</button></div>`).join('');
}
function dismissGoalAlert(id){
  localStorage.setItem(pk('alert_off_'+id),today());
  renderGoalAlerts();
}
