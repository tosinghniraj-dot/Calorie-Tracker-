// ── Feature 1: Backup & Restore ───────────────────────────────────────────────
function backupData(){
  const data={};
  for(let i=0;i<localStorage.length;i++){
    const key=localStorage.key(i);
    if(activeProfile==='default'){
      if(!key.startsWith('p:'))data[key]=localStorage.getItem(key);
    }else{
      const prefix='p:'+activeProfile+':';
      if(key.startsWith(prefix))data[key]=localStorage.getItem(key);
    }
  }
  const payload=JSON.stringify({version:'3.3',profile:activeProfile,date:today(),data},null,2);
  const blob=new Blob([payload],{type:'application/json'});
  const a=document.createElement('a');
  a.href=URL.createObjectURL(blob);
  a.download='calorie-backup-'+activeProfile+'-'+today()+'.json';
  a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),2000);
}
function handleRestore(input){
  const file=input.files[0];if(!file)return;
  const reader=new FileReader();
  reader.onload=function(e){
    try{
      const bk=JSON.parse(e.target.result);
      if(!bk.data||!bk.profile)throw new Error('Invalid backup');
      const count=Object.keys(bk.data).length;
      if(!confirm('Restore '+count+' records from backup ('+bk.date+') for profile "'+bk.profile+'"?\nThis will overwrite existing data for that profile.'))return;
      const known=getProfiles();
      Object.entries(bk.data).forEach(([k,v])=>localStorage.setItem(k,v));
      // A main-profile backup replaces the profile list, and other backups don't carry one
      saveProfiles([...new Set([...known,...getProfiles(),bk.profile])]);
      activeProfile=bk.profile;
      applyTheme(localStorage.getItem(pk('theme'))||'default');applyGlassLevel();applyTextSize();
      loadGoals();loadReminders();renderProfiles();renderDay();renderRecent();updateProfilePill();
      alert('✅ Restore complete! '+count+' records loaded.');
    }catch(err){alert('❌ Could not restore: '+err.message);}
  };
  reader.readAsText(file);
  input.value='';
}

// ── Feature 2: Reminders & Habits ────────────────────────────────────────────
function _rfFired(key){return localStorage.getItem(pk('rf_'+key))===today();}
function _rfMark(key){localStorage.setItem(pk('rf_'+key),today());}

// Use SW showNotification when available so it works in background on mobile
function showNotif(title,body){
  if(typeof Notification==='undefined'||Notification.permission!=='granted')return;
  const opts={body,icon:'./icon.svg',badge:'./icon.svg',vibrate:[200,100,200]};
  if('serviceWorker' in navigator&&navigator.serviceWorker.controller){
    navigator.serviceWorker.ready.then(r=>r.showNotification(title,opts)).catch(()=>new Notification(title,opts));
  }else{
    new Notification(title,opts);
  }
}

// Sync reminder settings to Cache API so service worker can read them for PBS
async function syncSettingsToCache(){
  if(!('caches' in window))return;
  try{
    const r=JSON.parse(localStorage.getItem(pk('reminders'))||'{}');
    const s={
      notif:localStorage.getItem(pk('notif'))==='1',
      morning:localStorage.getItem(pk('morning_notif'))==='1',
      exercise:localStorage.getItem(pk('exercise_notif'))==='1',
      sleep:localStorage.getItem(pk('sleep_notif'))==='1',
      bf:r.bf||'08:00',lu:r.lu||'13:00',dn:r.dn||'20:00',
      mo:r.mo||'06:30',ex:r.ex||'',sl:r.sl||''
    };
    const c=await caches.open('ct-settings');
    await c.put('/sw-settings',new Response(JSON.stringify(s),{headers:{'Content-Type':'application/json'}}));
  }catch(e){}
}

async function registerPeriodicSync(){
  if(!('serviceWorker' in navigator))return;
  try{
    const reg=await navigator.serviceWorker.ready;
    if(!('periodicSync' in reg))return;
    await reg.periodicSync.register('check-reminders',{minInterval:60*60*1000});
  }catch(e){}
}

// Schedule OS-level timed notifications via Notification Triggers API (Chrome/Android PWA).
// These fire even when the app is closed — no background JS needed.
async function scheduleTimedNotifs(){
  if(!('serviceWorker' in navigator))return;
  if(localStorage.getItem(pk('notif'))!=='1')return;
  if(typeof Notification==='undefined'||Notification.permission!=='granted')return;
  if(!('TimestampTrigger' in window))return;
  try{
    const reg=await navigator.serviceWorker.ready;
    const existing=await reg.getNotifications({includeTriggered:true});
    existing.forEach(n=>{if(n.tag&&n.tag.startsWith('sched-'))n.close();});
    const r=JSON.parse(localStorage.getItem(pk('reminders'))||'{}');
    function nextFire(hhmm){
      const[h,m]=hhmm.split(':').map(Number);
      const d=new Date();d.setSeconds(0,0);d.setHours(h,m);
      if(d<=new Date())d.setDate(d.getDate()+1);
      return d.getTime();
    }
    const jobs=[
      ['sched-bf','🌅 Breakfast time!','Log your breakfast to stay on track.',r.bf||'08:00'],
      ['sched-lu','☀️ Lunch time!','Time to log your lunch.',r.lu||'13:00'],
      ['sched-dn','🌙 Dinner time!','Log your dinner for the day.',r.dn||'20:00'],
    ];
    if(localStorage.getItem(pk('morning_notif'))==='1'){
      const idx=Math.floor((new Date().getDate()+new Date().getMonth())%_morningMsgs.length);
      jobs.push(['sched-mo','🌞 Good morning!',_morningMsgs[idx],r.mo||'06:30']);
    }
    if(r.ex&&localStorage.getItem(pk('exercise_notif'))==='1')
      jobs.push(['sched-ex','🏃 Exercise time!','Time for your workout! Even 20 min makes a big difference.',r.ex]);
    if(r.sl&&localStorage.getItem(pk('sleep_notif'))==='1')
      jobs.push(['sched-sl','🌛 Wind down time','Time to put the phone away and prepare for sleep. Aim for 7–8 hours!',r.sl]);
    for(const[tag,title,body,hhmm]of jobs){
      await reg.showNotification(title,{body,tag,icon:'./icon.svg',badge:'./icon.svg',vibrate:[200,100,200],showTrigger:new TimestampTrigger(nextFire(hhmm))});
    }
  }catch(e){}
}

function startReminderChecker(){
  setInterval(checkReminders,60000);
  setInterval(checkWaterReminder,60000);
  setInterval(checkWalkReminder,60000);
  setInterval(checkStretchReminder,60000);
  checkReminders();
  setTimeout(checkWaterReminder,5000);
  setTimeout(checkWalkReminder,8000);
  setTimeout(checkStretchReminder,11000);
}

function checkWaterReminder(){
  if(localStorage.getItem(pk('notif'))!=='1')return;
  if(localStorage.getItem(pk('water_notif'))!=='1')return;
  if(typeof Notification==='undefined'||Notification.permission!=='granted')return;
  const hour=new Date().getHours();
  if(hour<7||hour>=22)return;
  const nowMs=Date.now();
  const lastFired=parseInt(localStorage.getItem(pk('water_notif_at'))||'0',10);
  if(nowMs-lastFired<55*60*1000)return;
  const lastLog=parseInt(localStorage.getItem(pk('water_last_log'))||'0',10);
  if(nowMs-lastLog>=60*60*1000){
    localStorage.setItem(pk('water_notif_at'),nowMs.toString());
    showNotif('💧 Drink water!','No water logged in the last hour. Stay hydrated — aim for 8+ glasses today!');
  }
}

const _morningMsgs=[
  'Rise and shine! Drink a glass of water first thing — your body will thank you.',
  'New day, new energy! Set one small intention for today and own it.',
  'Good morning! Take a deep breath, stretch a little — the day is yours.',
  'Start strong! Log your meals today and stay on track with your health goals.',
  'You woke up — that\'s step one! Make today count, one healthy choice at a time.',
  'Morning glow! Eat a good breakfast, move your body, drink your water.',
  'Every morning is a fresh start. What one healthy thing will you do today?',
  'Good morning! A healthy day starts with a healthy morning routine.',
];
const _walkMsgs=['Take a 5-min walk — it boosts focus and digestion!','Step away from the screen, take a short stroll.','Time to move! A quick walk helps your body and mind.','Don\'t sit too long — a little walk goes a long way!'];
function checkWalkReminder(){
  if(localStorage.getItem(pk('notif'))!=='1')return;
  if(localStorage.getItem(pk('walk_notif'))!=='1')return;
  if(typeof Notification==='undefined'||Notification.permission!=='granted')return;
  const hour=new Date().getHours();
  if(hour<9||hour>=20)return;
  const nowMs=Date.now();
  const lastFired=parseInt(localStorage.getItem(pk('walk_notif_at'))||'0',10);
  if(nowMs-lastFired<110*60*1000)return;
  localStorage.setItem(pk('walk_notif_at'),nowMs.toString());
  showNotif('🚶 Time to walk!',_walkMsgs[Math.floor(Math.random()*_walkMsgs.length)]);
}

const _stretchMsgs=['Roll your shoulders, stretch your neck — feel better in 2 min!','Straighten your back and take a deep breath. You\'ve got this!','Time for a posture check and a quick stretch!','Look away from the screen, stretch your arms — give your body a break.'];
function checkStretchReminder(){
  if(localStorage.getItem(pk('notif'))!=='1')return;
  if(localStorage.getItem(pk('stretch_notif'))!=='1')return;
  if(typeof Notification==='undefined'||Notification.permission!=='granted')return;
  const hour=new Date().getHours();
  if(hour<9||hour>=18)return;
  const nowMs=Date.now();
  const lastFired=parseInt(localStorage.getItem(pk('stretch_notif_at'))||'0',10);
  if(nowMs-lastFired<85*60*1000)return;
  localStorage.setItem(pk('stretch_notif_at'),nowMs.toString());
  showNotif('🧘 Stretch break!',_stretchMsgs[Math.floor(Math.random()*_stretchMsgs.length)]);
}

function checkReminders(){
  if(localStorage.getItem(pk('notif'))!=='1')return;
  if(typeof Notification==='undefined'||Notification.permission!=='granted')return;
  const now=new Date();
  const hhmm=String(now.getHours()).padStart(2,'0')+':'+String(now.getMinutes()).padStart(2,'0');
  const r=JSON.parse(localStorage.getItem(pk('reminders'))||'{}');
  const tasks=[
    {time:r.bf||'08:00',title:'🌅 Breakfast time!',body:'Log your breakfast to stay on track.'},
    {time:r.lu||'13:00',title:'☀️ Lunch time!',body:'Time to log your lunch.'},
    {time:r.dn||'20:00',title:'🌙 Dinner time!',body:'Log your dinner for the day.'},
  ];
  if(r.ex&&localStorage.getItem(pk('exercise_notif'))==='1')
    tasks.push({time:r.ex,title:'🏃 Exercise time!',body:'Time for your workout! Even 20 min makes a big difference.'});
  if(r.sl&&localStorage.getItem(pk('sleep_notif'))==='1')
    tasks.push({time:r.sl,title:'🌛 Wind down time',body:'Time to put the phone away and prepare for sleep. Aim for 7–8 hours!'});
  if(localStorage.getItem(pk('morning_notif'))==='1'){
    const moTime=r.mo||'06:30';
    const idx=Math.floor((new Date().getDate()+new Date().getMonth())%_morningMsgs.length);
    tasks.push({time:moTime,title:'🌞 Good morning!',body:_morningMsgs[idx]});
  }
  const nowMins=new Date().getHours()*60+new Date().getMinutes();
  tasks.forEach(m=>{
    if(!m.time)return;
    const[th,tm]=m.time.split(':').map(Number);
    const diff=nowMins-(th*60+tm);
    if(diff>=0&&diff<=2&&!_rfFired(m.time)){
      _rfMark(m.time);
      showNotif(m.title,m.body);
    }
  });
}

