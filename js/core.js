// ── State ─────────────────────────────────────────────────────────────────────
let activeProfile='default';
function pk(k){return activeProfile==='default'?k:`p:${activeProfile}:${k}`;}
// Calendar date where the user is; toISOString alone gives the UTC date, which is yesterday until 5:30 am in India
const isoDate=d=>new Date(d-d.getTimezoneOffset()*60000).toISOString().slice(0,10);
const today=()=>isoDate(new Date());
let currentDate=today();
let currentMeal='breakfast';
let selFood=null;
let activeAddTab='search';
let histPeriod=7;
let comboCat='breakfast';
let newComboItems=[];
let histChart=null,weightChart=null;

// ── Storage helpers ───────────────────────────────────────────────────────────
function getDayData(d){const def='{"breakfast":[],"lunch":[],"dinner":[],"extra":[],"fullday":[]}';const v=JSON.parse(localStorage.getItem(pk('day:'+d))||def);if(!v.fullday)v.fullday=[];return v;}
function getFullDayMode(){return localStorage.getItem(pk('fullday_mode:'+currentDate))==='1';}
function setFullDayMode(on){localStorage.setItem(pk('fullday_mode:'+currentDate),on?'1':'0');renderFullDayModeUI();}
function renderFullDayModeUI(){
  const on=getFullDayMode();
  const rm=document.getElementById('regularMeals');
  const fd=document.getElementById('fullDaySection');
  const btn=document.getElementById('fullDayModeBtn');
  if(rm)rm.style.display=on?'none':'block';
  if(fd)fd.style.display=on?'block':'none';
  if(btn){btn.style.borderColor=on?'var(--accent2)':'var(--border)';btn.style.color=on?'var(--accent2)':'var(--muted)';btn.querySelector('span').textContent=on?'Full Day: ON':'Full Day Log';}
}
function toggleFullDayMode(){setFullDayMode(!getFullDayMode());renderMeals();renderTotals();}
function saveDayData(d,data){localStorage.setItem(pk('day:'+d),JSON.stringify(data));showSaveDot();}
function getGoals(){return JSON.parse(localStorage.getItem(pk('goals'))||'{"cal":2000,"p":50,"c":250,"f":70}');}
function getWater(d){return parseInt(localStorage.getItem(pk('water:'+(d||currentDate)))||'0',10);}
function setWater(n,d){localStorage.setItem(pk('water:'+(d||currentDate)),String(Math.max(0,Math.min(20,n))));renderWaterSmall();renderWater();renderWaterGlasses();showSaveDot();}
function addWater(glasses){setWater(getWater()+glasses);if(glasses>0)localStorage.setItem(pk('water_last_log'),Date.now().toString());}
function addWaterCustom(inputId){
  const el=document.getElementById(inputId);
  const ml=parseInt(el.value,10);
  if(!ml||ml<=0){el.focus();return;}
  const glasses=ml/250;
  setWater(getWater()+glasses);
  localStorage.setItem(pk('water_last_log'),Date.now().toString());
  el.value='';
}
// Lists typed in by the user; names must go through esc() before innerHTML
function getList(k){return JSON.parse(localStorage.getItem(pk(k))||'[]');}
function saveList(k,l){localStorage.setItem(pk(k),JSON.stringify(l));showSaveDot();}
function esc(s){return String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');}
function getProfiles(){return JSON.parse(localStorage.getItem('profiles')||'["default"]');}
function saveProfiles(p){localStorage.setItem('profiles',JSON.stringify(p));}
function getWeightLog(){return JSON.parse(localStorage.getItem(pk('weight_log'))||'[]');}
function saveWeightLog(l){localStorage.setItem(pk('weight_log'),JSON.stringify(l));}
function getExerciseLog(){return JSON.parse(localStorage.getItem(pk('exercise_log'))||'[]');}
function saveExerciseLog(l){localStorage.setItem(pk('exercise_log'),JSON.stringify(l));}
function getSugarLog(){return JSON.parse(localStorage.getItem(pk('sugar_log'))||'[]');}
function saveSugarLog(l){localStorage.setItem(pk('sugar_log'),JSON.stringify(l));}
function getBPLog(){return JSON.parse(localStorage.getItem(pk('bp_log'))||'[]');}
function saveBPLog(l){localStorage.setItem(pk('bp_log'),JSON.stringify(l));}
function getFatLog(){return JSON.parse(localStorage.getItem(pk('fat_log'))||'[]');}
function saveFatLog(l){localStorage.setItem(pk('fat_log'),JSON.stringify(l));}
function getCustomCombos(){return JSON.parse(localStorage.getItem(pk('custom_combos'))||'[]');}
function saveCustomCombos(c){localStorage.setItem(pk('custom_combos'),JSON.stringify(c));}
function getFasting(){return JSON.parse(localStorage.getItem(pk('fasting_'+currentDate))||'{"enabled":false,"type":""}');}
function saveFasting(f){localStorage.setItem(pk('fasting_'+currentDate),JSON.stringify(f));}

// ── Tab navigation ────────────────────────────────────────────────────────────
function switchMainTab(t){
  document.querySelectorAll('.tab-pane').forEach(p=>p.classList.remove('active'));
  document.querySelectorAll('.bnav-btn').forEach(b=>b.classList.remove('active'));
  document.getElementById('tab-'+t).classList.add('active');
  document.getElementById('nav-'+t).classList.add('active');
  if(t==='history')renderHistory();
  if(t==='body'){renderWeightChart();renderBodyLogs();}
  if(t==='today')foldMyDay();
  if(t==='life')renderLife();
  if(t==='settings')renderThemeRow();
}
function switchBodySub(s){
  const ids=['weight','water','exercise','sugar','bp','fat','medrecords'];
  document.querySelectorAll('#tab-body .sub-tab').forEach((b,i)=>{
    b.classList.toggle('active',ids[i]===s);
  });
  ids.forEach(id=>{const el=document.getElementById('body-'+id);if(el)el.style.display=id===s?'':'none';});
  if(s==='water')renderWater();
  if(s==='weight'){renderWeightChart();renderBodyLogs();}
  if(s==='exercise'){renderExerciseList();renderGym();}
  if(s==='sugar'){renderSugarTable();document.getElementById('foodSugarToday').textContent=getTodaySugar()+'g';}
  if(s==='bp')renderBPTable();
  if(s==='fat')renderFatTable();
  if(s==='medrecords')renderMedRecords();
}
function openMeals(s){
  switchMealsSub(s);openDrawer('mealsDrawer');
  document.getElementById('mealsDrawer').scrollTop=0;
  document.querySelector('#mealsSubTabs .active').scrollIntoView({block:'nearest',inline:'center'});
}
function switchMealsSub(s){
  document.querySelectorAll('#mealsSubTabs .sub-tab').forEach((b,i)=>b.classList.toggle('active',['combos','custom','recipes','planner'][i]===s));
  ['combos','custom','recipes','planner'].forEach(id=>{const el=document.getElementById('meals-'+id);if(el)el.style.display=id===s?'':'none';});
  if(s==='combos')renderCombos();
  if(s==='custom')renderCustomCombos();
  if(s==='recipes')renderRecipesList();
  if(s==='planner'){plannerDate=plannerDate||today();renderPlanner();}
}
function setComboCat(c){
  comboCat=c;
  ['bf','lu','dn'].forEach(id=>document.getElementById('cmb-'+id).classList.remove('active'));
  document.getElementById('cmb-'+{breakfast:'bf',lunch:'lu',dinner:'dn'}[c]).classList.add('active');
  renderCombos();
}
function switchAddTab(t){
  activeAddTab=t;
  document.getElementById('add-search').style.display=t==='search'?'':'none';
  document.getElementById('add-custom').style.display=t==='custom'?'':'none';
  document.getElementById('add-scan').style.display=t==='scan'?'':'none';
  document.getElementById('tab-search').classList.toggle('active',t==='search');
  document.getElementById('tab-custom').classList.toggle('active',t==='custom');
  document.getElementById('tab-scan').classList.toggle('active',t==='scan');
  if(t==='scan')startScan();else stopScan();
}

// ── Toast ─────────────────────────────────────────────────────────────────────
let toastT;
function toast(msg){const el=document.getElementById('toast');el.textContent=msg;el.classList.add('show');clearTimeout(toastT);toastT=setTimeout(()=>el.classList.remove('show'),2200);}

// ── Save dot ─────────────────────────────────────────────────────────────────
let sdT;
function showSaveDot(){const d=document.getElementById('saveDot');d.classList.add('show');clearTimeout(sdT);sdT=setTimeout(()=>d.classList.remove('show'),1500);}

// ── Day navigation ────────────────────────────────────────────────────────────
function changeDay(n){const d=new Date(currentDate);d.setDate(d.getDate()+n);currentDate=d.toISOString().slice(0,10);renderDay();}
function jumpToDate(v){if(v){currentDate=v;renderDay();}}
function openDatePicker(){const p=document.getElementById('datePicker');p.value=currentDate;p.style.pointerEvents='auto';p.showPicker&&p.showPicker();p.click();setTimeout(()=>p.style.pointerEvents='none',500);}

