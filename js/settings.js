// ── Goals/Settings ────────────────────────────────────────────────────────────
function saveGoals(){
  const g={
    cal:parseFloat(document.getElementById('goalCal').value)||0,
    p:parseFloat(document.getElementById('goalP').value)||0,
    c:parseFloat(document.getElementById('goalC').value)||0,
    f:parseFloat(document.getElementById('goalF').value)||0
  };
  localStorage.setItem(pk('goals'),JSON.stringify(g));renderTotals();
}

function loadGoals(){
  const g=getGoals();
  document.getElementById('goalCal').value=g.cal||'';
  document.getElementById('goalP').value=g.p||'';
  document.getElementById('goalC').value=g.c||'';
  document.getElementById('goalF').value=g.f||'';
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

// ── Profiles ──────────────────────────────────────────────────────────────────
function renderProfiles(){
  const profiles=getProfiles();
  const list=document.getElementById('profileList');
  list.innerHTML=profiles.map(p=>`<div class="p-chip${p===activeProfile?' active':''}" onclick="setProfile('${p}')">${p==='default'?'Me':p}${p!=='default'?`<span class="dp" onclick="event.stopPropagation();delProfile('${p}')">✕</span>`:''}  </div>`).join('');
  document.getElementById('profileName').textContent=activeProfile==='default'?'Me':activeProfile;
}
function addProfile(){
  const name=document.getElementById('newProfileName').value.trim();
  if(!name||name==='default'){toast('Enter a valid name');return;}
  const profiles=getProfiles();
  if(profiles.includes(name)){toast('Profile exists');return;}
  profiles.push(name);saveProfiles(profiles);setProfile(name);
  document.getElementById('newProfileName').value='';
}
function delProfile(name){
  const profiles=getProfiles().filter(p=>p!==name);
  saveProfiles(profiles);
  if(activeProfile===name)setProfile('default');
  else renderProfiles();
}
function setProfile(name){
  activeProfile=name;
  loadGoals();loadReminders();renderDay();renderProfiles();
  updateProfilePill();
  switchMainTab(document.querySelector('.tab-pane.active').id.slice(4)); // redraw the open tab for the new profile
}
function cycleProfile(){
  openDrawer('profileDrawer');renderProfileDrawer();
}
// ── Profile Info ──────────────────────────────────────────────────────────────
function getProfileInfo(){return JSON.parse(localStorage.getItem(pk('profile_info'))||'{}');}
function saveProfileInfoData(d){localStorage.setItem(pk('profile_info'),JSON.stringify(d));showSaveDot();}
function getProfilePhoto(){return localStorage.getItem(pk('profile_photo'))||'';}
function saveProfilePhoto(b64){localStorage.setItem(pk('profile_photo'),b64);showSaveDot();}

function updateProfilePill(){
  const info=getProfileInfo();
  const photo=getProfilePhoto();
  const name=info.displayName||(activeProfile==='default'?'Me':activeProfile);
  document.getElementById('profileName').textContent=name;
  const av=document.getElementById('pillAvatar');
  if(photo){av.innerHTML=`<img src="${photo}" style="width:100%;height:100%;object-fit:cover;border-radius:50%;">`;}
  else{av.textContent=name.charAt(0).toUpperCase();}
}

function renderProfileDrawer(){
  // Switch view to card view
  document.getElementById('profileCardView').style.display='';
  document.getElementById('profileEditForm').style.display='none';
  const info=getProfileInfo();
  const photo=getProfilePhoto();
  const name=info.displayName||(activeProfile==='default'?'Me':activeProfile);
  // Avatar
  const av=document.getElementById('profileAvatarLarge');
  if(photo){av.innerHTML=`<img src="${photo}" style="width:100%;height:100%;object-fit:cover;">`;}
  else{av.textContent=name.charAt(0).toUpperCase();}
  document.getElementById('profileDisplayName').textContent=name;
  // Subtitle
  const parts=[];
  if(info.age)parts.push(info.age+'y');
  if(info.gender)parts.push(info.gender);
  if(info.location)parts.push('📍'+info.location);
  document.getElementById('profileSubtitle').textContent=parts.join(' · ')||'Tap ✏️ to add details';
  // Stats
  const wlog=getWeightLog();
  const latestW=wlog.length?wlog[wlog.length-1].kg:null;
  const height=parseFloat(localStorage.getItem(pk('height'))||'0');
  const bmi=latestW&&height?+(latestW/((height/100)**2)).toFixed(1):null;
  const targetBmi=parseFloat(localStorage.getItem(pk('target_bmi'))||'0')||null;
  const goals=getGoals();
  document.getElementById('psBMI').textContent=bmi||'—';
  document.getElementById('psWeight').textContent=latestW||'—';
  document.getElementById('psTargetBMI').textContent=targetBmi||'—';
  document.getElementById('psGoalCal').textContent=goals.cal;
  // Info rows
  const rows=[];
  if(info.goal)rows.push(`<div style="display:flex;align-items:center;gap:8px;padding:7px 0;border-bottom:1px solid var(--border);"><span style="font-size:16px;">🎯</span><div><div style="font-size:11px;color:var(--muted);">Goal</div><div style="font-weight:600;">${info.goal}</div></div></div>`);
  if(info.age)rows.push(`<div style="display:flex;align-items:center;gap:8px;padding:7px 0;border-bottom:1px solid var(--border);"><span style="font-size:16px;">🎂</span><div><div style="font-size:11px;color:var(--muted);">Age</div><div style="font-weight:600;">${info.age} years</div></div></div>`);
  if(info.gender)rows.push(`<div style="display:flex;align-items:center;gap:8px;padding:7px 0;border-bottom:1px solid var(--border);"><span style="font-size:16px;">👤</span><div><div style="font-size:11px;color:var(--muted);">Gender</div><div style="font-weight:600;">${info.gender}</div></div></div>`);
  if(info.location)rows.push(`<div style="display:flex;align-items:center;gap:8px;padding:7px 0;border-bottom:1px solid var(--border);"><span style="font-size:16px;">📍</span><div><div style="font-size:11px;color:var(--muted);">Location</div><div style="font-weight:600;">${info.location}</div></div></div>`);
  if(height)rows.push(`<div style="display:flex;align-items:center;gap:8px;padding:7px 0;border-bottom:1px solid var(--border);"><span style="font-size:16px;">📏</span><div><div style="font-size:11px;color:var(--muted);">Height</div><div style="font-weight:600;">${height} cm</div></div></div>`);
  if(latestW)rows.push(`<div style="display:flex;align-items:center;gap:8px;padding:7px 0;"><span style="font-size:16px;">⚖️</span><div><div style="font-size:11px;color:var(--muted);">Current Weight</div><div style="font-weight:600;">${latestW} kg</div></div></div>`);
  document.getElementById('profileInfoRows').innerHTML=rows.join('')||'<div style="font-size:12px;color:var(--muted);padding:8px 0;">No details added yet.</div>';
  // Profile list
  const profiles=getProfiles();
  document.getElementById('profileDrawerList').innerHTML=profiles.map(p=>`<div class="ri" onclick="setProfile('${p}');closeDrawer();" style="margin-bottom:4px;"><span style="font-size:14px;font-weight:600;${p===activeProfile?'color:var(--accent);':''}">${p==='default'?'Me':p}</span>${p===activeProfile?'<span style="color:var(--accent);font-size:12px;margin-left:auto;">✓ Active</span>':''}</div>`).join('');
}
function openProfileEdit(){
  const info=getProfileInfo();
  document.getElementById('pfName').value=info.displayName||'';
  document.getElementById('pfAge').value=info.age||'';
  document.getElementById('pfGender').value=info.gender||'';
  document.getElementById('pfLocation').value=info.location||'';
  document.getElementById('pfGoal').value=info.goal||'';
  document.getElementById('profileCardView').style.display='none';
  document.getElementById('profileEditForm').style.display='';
}
function cancelProfileEdit(){
  document.getElementById('profileCardView').style.display='';
  document.getElementById('profileEditForm').style.display='none';
}
function saveProfileEdit(){
  const info=getProfileInfo();
  const name=document.getElementById('pfName').value.trim();
  info.displayName=name||info.displayName;
  info.age=document.getElementById('pfAge').value||'';
  info.gender=document.getElementById('pfGender').value;
  info.location=document.getElementById('pfLocation').value.trim();
  info.goal=document.getElementById('pfGoal').value;
  saveProfileInfoData(info);
  updateProfilePill();
  document.getElementById('profileCardView').style.display='';
  document.getElementById('profileEditForm').style.display='none';
  renderProfileDrawer();
  toast('Profile saved!');
}
function triggerPhotoUpload(){document.getElementById('profilePhotoInput').click();}
function handleProfilePhoto(input){
  const file=input.files[0];if(!file)return;
  const reader=new FileReader();
  reader.onload=e=>{
    saveProfilePhoto(e.target.result);
    updateProfilePill();
    renderProfileDrawer();
    toast('Photo updated!');
  };
  reader.readAsDataURL(file);
  input.value='';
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

