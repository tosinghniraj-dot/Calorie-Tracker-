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
  renderProfileDrawer();openDrawer('profileDrawer');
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
  const profiles=getProfiles();
  document.getElementById('profileDrawerList').innerHTML=profiles.map(p=>`<div class="ri" onclick="setProfile('${p}');closeDrawer();" style="margin-bottom:4px;"><span style="font-size:14px;font-weight:600;${p===activeProfile?'color:var(--accent);':''}">${p==='default'?'Me':p}</span>${p===activeProfile?'<span style="color:var(--accent);font-size:12px;margin-left:auto;">✓ Active</span>':''}</div>`).join('');
}
const getHeight=()=>parseFloat(localStorage.getItem(pk('height'))||'0');
function renderProfile(){
  const info=getProfileInfo(),photo=getProfilePhoto(),name=info.displayName||(activeProfile==='default'?'Me':activeProfile);
  const av=document.getElementById('profileAvatarLarge');
  if(photo)av.innerHTML=`<img src="${photo}" alt="">`;else av.textContent=name.charAt(0).toUpperCase();
  document.getElementById('profileDisplayName').textContent=name;
  const height=getHeight(),kg=getWeightLog().slice(-1)[0]?.kg,g=weightGoal();
  document.getElementById('profileSubtitle').textContent=[info.age&&info.age+' years',info.gender,height&&height+' cm',info.location&&'📍'+info.location,info.goal&&'🎯 '+info.goal].filter(Boolean).join(' · ')||'Tap Edit to add your details';
  document.getElementById('profileStats').innerHTML=[['🧍',kg&&height?(kg/(height/100)**2).toFixed(1):'–','BMI'],['⚖️',kg?kg+' kg':'–','now'],['🎯',g?g.targetKg+' kg':'–','target']].map(([i,v,l])=>`<div><span>${i}</span><b>${v}</b><small>${l}</small></div>`).join('');
  document.getElementById('profileTarget').innerHTML=g?`<div class="sleep-bar plain" role="img" aria-label="${g.pct}% of the way to target"><i style="width:${g.pct}%"></i></div><div class="md-note">${g.absDiff<0.1?'🎉 At your target weight':`${g.pct}% there · ${g.absDiff} kg to ${g.diff<0?'lose':'gain'}, from ${g.startKg} kg`}</div>`:'<div class="md-note">Add height, target weight and one weight reading to see your progress.</div>';
  renderHealthTiles();renderDue();
}

// ── My health ─────────────────────────────────────────────────────────────────
const HEALTH={
  weight:{icon:'⚖️',name:'Weight',log:getWeightLog,show:e=>e.kg+' kg',every:7,draw:renderWeightHist},
  waist:{icon:'📏',name:'Waist',log:()=>getList('waist_log'),show:e=>e.cm+' cm',every:14,draw:renderWaist},
  bp:{icon:'❤️',name:'BP',log:getBPLog,show:e=>e.sys+'/'+e.dia,every:30,draw:renderBPTable},
  sugar:{icon:'🩸',name:'Sugar',log:getSugarLog,show:e=>e.value+(e.unit==='mmol'?' mmol/L':' mg/dL'),every:90,draw:()=>{renderSugarTable();document.getElementById('foodSugarToday').textContent=getTodaySugar()+'g';}},
  fat:{icon:'📊',name:'Body fat',log:getFatLog,show:e=>e.pct+'%',every:30,draw:renderFatTable},
  medrecords:{icon:'🧪',name:'Lab results',log:getMedRecords,show:()=>plural(new Set(getMedRecords().map(r=>r.test)).size,'test'),every:365,draw:renderMedRecords},
};
// Readings can be typed in for an earlier date, so the last one added is not always the latest
const latestReading=log=>log.reduce((a,b)=>!a||b.date+(b.time||'')>=a.date+(a.time||'')?b:a,null);
function renderHealthTiles(){
  document.getElementById('healthTiles').innerHTML=Object.entries(HEALTH).map(([k,h])=>{const e=latestReading(h.log());
    return`<button class="tile" onclick="openHealth('${k}')"><span class="ring"><span>${h.icon}</span></span><span class="tile-name">${h.name}</span><small>${e?esc(h.show(e)):'Add'}</small></button>`;}).join('');
}
function openHealth(k){
  document.querySelectorAll('.health-win').forEach(el=>{el.hidden=el.id!=='body-'+k;});
  document.getElementById('healthTitle').textContent=HEALTH[k].icon+' '+HEALTH[k].name;
  HEALTH[k].draw();openDrawer('healthDrawer');
  document.getElementById('healthDrawer').scrollTop=0;
}
// Only readings you have started taking can fall due; one never logged is not a miss
function getDue(){
  const rows=Object.entries(HEALTH).map(([k,h])=>({k,h,e:latestReading(h.log())})).filter(x=>x.e).map(({k,h,e})=>{
    const days=Math.round((new Date(today()+'T12:00:00')-new Date(e.date+'T12:00:00'))/864e5);
    return{k,icon:h.icon,name:h.name,sub:days<=0?'today':plural(days,'day')+' ago',due:days>=h.every,tag:days>=h.every?'Check now':'OK'};
  });
  const latest={};
  getMedRecords().forEach(r=>{latest[r.test]=latestReading([...(latest[r.test]?[latest[r.test]]:[]),r]);});
  const watch=Object.values(latest).filter(r=>MED_TESTS[r.test]&&getMedStatus(r.test,r.value)!=='normal').map(r=>({k:'medrecords',icon:'🧪',name:MED_TESTS[r.test].label,sub:r.value+' '+MED_TESTS[r.test].unit+' on '+shortDateY(r.date)+', outside the usual range',due:true,tag:'Watch'}));
  return[...rows,...watch].sort((a,b)=>b.due-a.due);
}
function renderDue(){
  const rows=getDue();
  document.getElementById('dueCard').hidden=!rows.length;
  document.getElementById('dueList').innerHTML=rows.map(x=>`<button class="life-row due-row" onclick="openHealth('${x.k}')"><span class="life-pic">${x.icon}</span><span class="life-main"><span class="life-name">${x.name}</span><span class="life-sub">${x.tag==='Watch'?esc(x.sub):'last added '+x.sub}</span></span><b class="tag${x.due?' late':''}">${x.tag}</b></button>`).join('');
}

// Stored as a BMI (older versions asked for that), shown as kilos
function targetWeight(){
  const h=getHeight(),bmi=parseFloat(localStorage.getItem(pk('target_bmi'))||'0');
  return h&&bmi?Math.round(bmi*(h/100)**2*10)/10:'';
}
function openProfileEdit(){
  const info=getProfileInfo();
  document.getElementById('pfName').value=info.displayName||'';
  document.getElementById('pfAge').value=info.age||'';
  document.getElementById('pfGender').value=info.gender||'';
  document.getElementById('pfLocation').value=info.location||'';
  document.getElementById('pfGoal').value=info.goal||'';
  document.getElementById('pfHeight').value=getHeight()||'';
  document.getElementById('pfTarget').value=targetWeight();
  document.getElementById('profileCardView').style.display='none';
  document.getElementById('profileEditForm').style.display='';
}
function cancelProfileEdit(){
  document.getElementById('profileCardView').style.display='';
  document.getElementById('profileEditForm').style.display='none';
}
function saveProfileEdit(){
  const height=parseFloat(document.getElementById('pfHeight').value)||0,target=parseFloat(document.getElementById('pfTarget').value)||0;
  if(height&&(height<50||height>250)){toast('Check your height in cm');return;}
  if(target&&(target<10||target>300)){toast('Check your target weight in kg');return;}
  if(target&&!height){toast('Add your height to use a target weight');return;}
  const old=targetWeight()||0;
  if(height!==getHeight()||target!==old){
    if(height)localStorage.setItem(pk('height'),height);else localStorage.removeItem(pk('height'));
    if(target)localStorage.setItem(pk('target_bmi'),target/(height/100)**2);else if(old)localStorage.removeItem(pk('target_bmi'));
  }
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
  renderProfile();
  toast('Profile saved!');
}
function triggerPhotoUpload(){document.getElementById('profilePhotoInput').click();}
function handleProfilePhoto(input){
  const file=input.files[0];if(!file)return;
  const reader=new FileReader();
  reader.onload=e=>{
    saveProfilePhoto(e.target.result);
    updateProfilePill();
    renderProfile();
    toast('Photo updated!');
  };
  reader.readAsDataURL(file);
  input.value='';
}
