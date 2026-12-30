// ── Goals/Settings ────────────────────────────────────────────────────────────
function saveGoals(){
  const g={
    cal:parseFloat(document.getElementById('goalCal').value)||0,
    p:parseFloat(document.getElementById('goalP').value)||0,
    c:parseFloat(document.getElementById('goalC').value)||0,
    f:parseFloat(document.getElementById('goalF').value)||0,
    water:Math.min(5,Math.max(0,parseFloat(document.getElementById('goalWater').value)||0))
  };
  localStorage.setItem(pk('goals'),JSON.stringify(g));renderTotals();renderWaterGlasses();
}

function loadGoals(){
  const g=getGoals();
  document.getElementById('goalCal').value=g.cal||'';
  document.getElementById('goalP').value=g.p||'';
  document.getElementById('goalC').value=g.c||'';
  document.getElementById('goalF').value=g.f||'';
  document.getElementById('goalWater').value=g.water||2;
}

// ── Notifications ─────────────────────────────────────────────────────────────
function saveReminders(){
  localStorage.setItem(pk('reminders'),JSON.stringify({
    bf:document.getElementById('remBf').value,
    lu:document.getElementById('remLu').value,
    dn:document.getElementById('remDn').value,
    ex:document.getElementById('remExercise').value,
    sl:document.getElementById('remSleep').value,
    mo:document.getElementById('remMorning').value
  }));
  ['water_notif','walk_notif','stretch_notif','exercise_notif','sleep_notif','morning_notif'].forEach(k=>{
    const id={water_notif:'waterNotifToggle',walk_notif:'walkNotifToggle',stretch_notif:'stretchNotifToggle',exercise_notif:'exerciseNotifToggle',sleep_notif:'sleepNotifToggle',morning_notif:'morningNotifToggle'}[k];
    localStorage.setItem(pk(k),document.getElementById(id).checked?'1':'0');
  });
  scheduleTimedNotifs();
  syncSettingsToCache();
}
function loadReminders(){
  const r=JSON.parse(localStorage.getItem(pk('reminders'))||'{}');
  if(r.bf)document.getElementById('remBf').value=r.bf;
  if(r.lu)document.getElementById('remLu').value=r.lu;
  if(r.dn)document.getElementById('remDn').value=r.dn;
  if(r.ex)document.getElementById('remExercise').value=r.ex;
  if(r.sl)document.getElementById('remSleep').value=r.sl;
  if(r.mo)document.getElementById('remMorning').value=r.mo;
  document.getElementById('notifToggle').checked=localStorage.getItem(pk('notif'))==='1';
  document.getElementById('waterNotifToggle').checked=localStorage.getItem(pk('water_notif'))==='1';
  document.getElementById('walkNotifToggle').checked=localStorage.getItem(pk('walk_notif'))==='1';
  document.getElementById('stretchNotifToggle').checked=localStorage.getItem(pk('stretch_notif'))==='1';
  document.getElementById('exerciseNotifToggle').checked=localStorage.getItem(pk('exercise_notif'))==='1';
  document.getElementById('sleepNotifToggle').checked=localStorage.getItem(pk('sleep_notif'))==='1';
  document.getElementById('morningNotifToggle').checked=localStorage.getItem(pk('morning_notif'))==='1';
}
function toggleNotifications(){
  const on=document.getElementById('notifToggle').checked;
  if(on){
    Notification.requestPermission().then(p=>{
      if(p==='granted'){localStorage.setItem(pk('notif'),'1');document.getElementById('notifStatus').textContent='Notifications enabled ✓';syncSettingsToCache();scheduleTimedNotifs();registerPeriodicSync();}
      else{document.getElementById('notifToggle').checked=false;document.getElementById('notifStatus').textContent='Permission denied. Enable in browser settings.';}
    });
  }else{localStorage.setItem(pk('notif'),'0');document.getElementById('notifStatus').textContent='Notifications disabled';}
}

// ── Export ────────────────────────────────────────────────────────────────────
function exportCSV(){
  let csv='Date,Meal,Food,Cal,Protein,Carbs,Fat,Sugar\n';
  const t=today();const rows=[];
  for(let i=89;i>=0;i--){const d=new Date(t);d.setDate(d.getDate()-i);const ds=d.toISOString().slice(0,10);
    const data=getDayData(ds);
    ['breakfast','lunch','dinner','extra','fullday'].forEach(m=>(data[m]||[]).forEach(item=>rows.push(`${ds},${m},${item.name},${item.cal},${item.p||0},${item.c||0},${item.f||0},${item.s||0}`)));
  }
  csv+=rows.join('\n');
  const blob=new Blob([csv],{type:'text/csv'});
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='calorie-tracker.csv';a.click();
  URL.revokeObjectURL(a.href);toast('CSV exported');
}

