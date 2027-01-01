// ── Init ──────────────────────────────────────────────────────────────────────
// Reload into a new version, but never while something is being typed; then it waits until the app is next opened
let updateReady=false;
function applyUpdate(){
  if(updateReady&&!bodyBusy&&!document.querySelector('.drawer.open')&&!/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName))location.reload();
}
async function checkForUpdate(){
  if(updateReady){location.reload();return;}
  toast('Checking…');
  try{
    if(!navigator.onLine)throw new Error('offline');
    const reg=await navigator.serviceWorker.getRegistration();
    await reg.update();
    toast(reg.installing||reg.waiting||updateReady?'New version found. Opening it…':'You have the latest version');
  }catch(e){toast('Could not check. Connect to the internet and try again');}
}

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
    navigator.serviceWorker.addEventListener('controllerchange',()=>{updateReady=true;applyUpdate();});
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
      // A phone app brought back from the background does not restart, so look for a new version here too
      applyUpdate();
      navigator.serviceWorker?.getRegistration().then(r=>r?.update()).catch(()=>{});
      // Left open overnight: move on to the new day unless the user was viewing another date
      const t=today();
      if(t!==lastToday){if(currentDate===lastToday)currentDate=t;if(gymDate===lastToday)openGymDate(t);lastToday=t;renderDay();}
      renderGoalAlerts();
      checkReminders();
      checkWaterReminder();
      checkWalkReminder();
      checkStretchReminder();
    }
  });
}
init();

