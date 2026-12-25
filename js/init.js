// ── Init ──────────────────────────────────────────────────────────────────────
function init(){
  // Auto-detect combo category by time
  const h=new Date().getHours();
  if(h>=11&&h<16)comboCat='lunch';
  else if(h>=17)comboCat='dinner';
  else comboCat='breakfast';
  setComboCat(comboCat);
  applyTheme(localStorage.getItem(pk('theme'))||'default');
  applyGlassLevel();
  applyTextSize();
  window.addEventListener('resize',()=>{const cur=localStorage.getItem(pk('theme'))||'default';const th=THEMES[cur];if(th&&th.photo)_drawPhotoTheme(th.photo);});
  loadGoals();loadReminders();renderProfiles();renderDay();renderRecent();updateProfilePill();
  // Set default date fields
  const t=today();
  ['sugarDate','bpDate','fatDate'].forEach(id=>{const el=document.getElementById(id);if(el)el.value=t;});
  // Set default times
  ['sugarTime','bpTime'].forEach(id=>{const el=document.getElementById(id);if(el)el.value=new Date().toTimeString().slice(0,5);});
  // Service worker
  if('serviceWorker' in navigator){
    navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).then(reg=>{
      reg.update();
      reg.addEventListener('updatefound',()=>{
        const nw=reg.installing;
        nw.addEventListener('statechange',()=>{
          if(nw.state==='installed'&&navigator.serviceWorker.controller){
            nw.postMessage({type:'SKIP_WAITING'});
          }
        });
      });
    });
    navigator.serviceWorker.addEventListener('controllerchange',()=>location.reload());
  }
  // IF timer update interval
  setInterval(()=>{const f=getFasting();if(f.enabled&&f.type==='if16')updateIFTimer();},60000);
  // Start meal reminder checker + background notification systems
  startReminderChecker();
  scheduleTimedNotifs();
  syncSettingsToCache();
  registerPeriodicSync();
  let lastToday=today();
  // Run all checks when user opens/returns to app (page becomes visible)
  document.addEventListener('visibilitychange',()=>{
    if(document.visibilityState==='visible'){
      // Left open overnight: move on to the new day unless the user was viewing another date
      const t=today();
      if(t!==lastToday){if(currentDate===lastToday)currentDate=t;lastToday=t;renderDay();}
      renderGoalAlerts();
      checkReminders();
      checkWaterReminder();
      checkWalkReminder();
      checkStretchReminder();
    }
  });
}
init();

