// ── Add food drawer ───────────────────────────────────────────────────────────
const mealColors={'breakfast':'#e8a33d','lunch':'#5fb878','dinner':'#7b8ef7','extra':'#e06cb8','fullday':'#e8a33d'};
const mealLabels={'breakfast':'Breakfast','lunch':'Lunch','dinner':'Dinner','extra':'Snacks/Extra','fullday':'Full Day Log'};

function openAdd(meal){
  currentMeal=meal;
  document.getElementById('addDrawerDot').style.background=mealColors[meal];
  document.getElementById('addDrawerTitle').textContent='Add to '+mealLabels[meal];
  document.getElementById('foodSearch').value='';
  searchFoods();
  document.getElementById('selectedFoodDiv').style.display='none';
  selFood=null;
  document.getElementById('scanCode').value='';
  switchAddTab('search');
  openDrawer('addDrawer');
  setTimeout(()=>document.getElementById('foodSearch').focus(),200);
}

function openDrawer(id){
  document.getElementById('overlay').classList.add('open');
  document.getElementById(id).classList.add('open');
}
function closeDrawer(){
  stopScan();
  document.getElementById('overlay').classList.remove('open');
  document.querySelectorAll('.drawer').forEach(d=>d.classList.remove('open'));
  if(document.getElementById('tab-profile').classList.contains('active'))renderProfile(); // show the reading just added
}

function searchFoods(){
  const q=document.getElementById('foodSearch').value.toLowerCase().trim();
  const el=document.getElementById('foodResults');
  if(!q){
    const myF=getMyFoods();
    const head=t=>`<div style="font-size:11px;color:var(--muted);font-weight:700;text-transform:uppercase;letter-spacing:.04em;padding:4px 0 2px;">${t}</div>`;
    let html='';
    if(myF.length)html+=head('⭐ My Foods')+myF.map(f=>`<div class="ri" onclick="selectMyFood('${encodeURIComponent(f.name)}')"><div><div class="rname">⭐ ${f.name}</div><div class="rmeta">${f.unit} · P${f.p}g C${f.c}g F${f.f}g</div></div><div style="display:flex;flex-direction:column;align-items:flex-end;gap:4px;"><span class="rcal">${f.cal} kcal</span><span onclick="event.stopPropagation();deleteMyFood('${f.name}')" style="font-size:10px;color:var(--muted);cursor:pointer;">✕ remove</span></div></div>`).join('');
    const recent=JSON.parse(localStorage.getItem(pk('recent'))||'[]').map(n=>FOODS.find(f=>f.name===n)).filter(Boolean).slice(0,6);
    if(recent.length)html+=head('🕘 Recent')+recent.map(f=>`<div class="ri" onclick="selectFood('${f.name}')">${foodTile(f.name,f.cat)}<div class="ri-info"><div class="rname">${f.name}</div><div class="rmeta">${f.unit}</div></div><span class="rcal">${f.cal} kcal</span></div>`).join('');
    el.innerHTML=html;
    return;
  }
  const myHits=getMyFoods().filter(f=>f.name.toLowerCase().includes(q));
  const hits=FOODS.filter(f=>f.name.toLowerCase().includes(q)||f.cat.toLowerCase().includes(q)).slice(0,12);
  const rHits=getRecipes().filter(r=>r.name.toLowerCase().includes(q)).slice(0,3);
  const myItems=myHits.map(f=>`<div class="ri" onclick="selectMyFood('${encodeURIComponent(f.name)}')">${foodTile(f.name,'My Foods')}<div class="ri-info"><div class="rname">⭐ ${f.name}<span class="tag">My Foods</span></div><div class="rmeta">${f.unit}</div></div><span class="rcal">${f.cal} kcal</span></div>`);
  const recipeItems=rHits.map(r=>`<div class="ri" onclick="selectFoodRecipe('${r.id}')">${foodTile(r.name,'Recipes')}<div class="ri-info"><div class="rname">🍳 ${r.name}<span class="tag">Recipe</span></div><div class="rmeta">per serving · P${r.per.p}g C${r.per.c}g F${r.per.f}g</div></div><span class="rcal">${r.per.cal} kcal</span></div>`);
  const foodItems=hits.map(f=>`<div class="ri" onclick="selectFood('${f.name}')">${foodTile(f.name,f.cat)}<div class="ri-info"><div class="rname">${f.name}<span class="tag">${f.cat}</span></div><div class="rmeta">${f.unit}</div></div><span class="rcal">${f.cal} kcal</span></div>`);
  const all=[...myItems,...recipeItems,...foodItems];
  if(!all.length){el.innerHTML='<div class="es">No results</div>';return;}
  el.innerHTML=all.join('');
}
function selectMyFood(encodedName){
  const name=decodeURIComponent(encodedName);
  const f=getMyFoods().find(x=>x.name===name);if(!f)return;
  selFood={...f};
  document.getElementById('selFoodName').textContent='⭐ '+f.name;
  document.getElementById('selFoodMeta').textContent=(f.unit||'custom')+' · '+f.cal+' kcal · P'+f.p+'g C'+f.c+'g F'+f.f+'g';
  document.getElementById('qtyInput').value=1;
  document.getElementById('qtyUnitLabel').textContent='× '+(f.unit||'serving');
  document.getElementById('selectedFoodDiv').style.display='block';
  updateSelTotal();
}
function selectFoodRecipe(id){
  const r=getRecipes().find(x=>x.id===id);if(!r)return;
  selFood={name:'🍳 '+r.name,unit:'per serving',cal:r.per.cal,p:r.per.p,c:r.per.c,f:r.per.f,s:r.per.s||0};
  document.getElementById('selFoodName').textContent=selFood.name;
  document.getElementById('selFoodMeta').textContent=selFood.unit+' · '+selFood.cal+' kcal · P'+selFood.p+'g C'+selFood.c+'g F'+selFood.f+'g';
  document.getElementById('qtyInput').value=1;
  document.getElementById('qtyUnitLabel').textContent='× '+selFood.unit;
  document.getElementById('selectedFoodDiv').style.display='block';
  updateSelTotal();
}

function selectFood(name){
  selFood=FOODS.find(f=>f.name===name);if(!selFood)return;
  document.getElementById('selFoodName').textContent=selFood.name;
  document.getElementById('selFoodMeta').textContent=selFood.unit+' · '+selFood.cal+' kcal · P'+selFood.p+'g C'+selFood.c+'g F'+selFood.f+'g';
  document.getElementById('qtyInput').value=1;
  document.getElementById('qtyUnitLabel').textContent='× '+selFood.unit;
  document.getElementById('selectedFoodDiv').style.display='block';
  updateSelTotal();
}

function setQty(v){
  document.getElementById('qtyInput').value=v;
  updateSelTotal();
}

function updateSelTotal(){
  if(!selFood)return;
  const qty=parseFloat(document.getElementById('qtyInput').value)||1;
  document.getElementById('selCal').textContent=Math.round(selFood.cal*qty)+' kcal';
  document.getElementById('selMac').textContent='P'+Math.round(selFood.p*qty)+'g C'+Math.round(selFood.c*qty)+'g F'+Math.round(selFood.f*qty)+'g';
}

function addFoodToMeal(){
  if(!selFood)return;
  const qty=parseFloat(document.getElementById('qtyInput').value)||1;
  const data=getDayData(currentDate);
  if(!data[currentMeal])data[currentMeal]=[];
  data[currentMeal].push({name:selFood.name,qty,unit:' × '+selFood.unit,cal:Math.round(selFood.cal*qty),p:Math.round(selFood.p*qty*10)/10,c:Math.round(selFood.c*qty*10)/10,f:Math.round(selFood.f*qty*10)/10,s:Math.round((selFood.s||0)*qty*10)/10});
  saveDayData(currentDate,data);
  renderMeals();renderTotals();saveRecent(selFood.name);
  toast(selFood.name+' added to '+mealLabels[currentMeal]);
  closeDrawer();
}

function getMyFoods(){return JSON.parse(localStorage.getItem(pk('my_foods'))||'[]');}
function saveMyFoodItem(item){
  let arr=getMyFoods();
  if(!arr.find(x=>x.name===item.name))arr.unshift(item);
  localStorage.setItem(pk('my_foods'),JSON.stringify(arr.slice(0,50)));
}
function deleteMyFood(name){
  let arr=getMyFoods().filter(x=>x.name!==name);
  localStorage.setItem(pk('my_foods'),JSON.stringify(arr));
  searchFoods();
}

function addCustomFood(){
  const name=document.getElementById('cName').value.trim();
  const cal=parseFloat(document.getElementById('cCal').value)||0;
  if(!name||!cal){document.getElementById('customErr').textContent='Name and calories are required.';return;}
  const p=parseFloat(document.getElementById('cP').value)||0;
  const c=parseFloat(document.getElementById('cC').value)||0;
  const f=parseFloat(document.getElementById('cF').value)||0;
  const s=parseFloat(document.getElementById('cS').value)||0;
  const saveIt=document.getElementById('cSaveToMyFoods').checked;
  if(saveIt) saveMyFoodItem({name,cat:'My Foods',unit:'custom',cal,p,c,f,s});
  const data=getDayData(currentDate);
  if(!data[currentMeal])data[currentMeal]=[];
  data[currentMeal].push({name,qty:1,unit:'',cal,p,c,f,s});
  saveDayData(currentDate,data);renderMeals();renderTotals();
  toast(name+' added'+(saveIt?' & saved':''));closeDrawer();
  document.getElementById('cName').value='';document.getElementById('cCal').value='';
  document.getElementById('cP').value='';document.getElementById('cC').value='';
  document.getElementById('cF').value='';document.getElementById('cS').value='';
  document.getElementById('cSaveToMyFoods').checked=false;
  document.getElementById('customErr').textContent='';
}

function delItem(meal,idx){
  const data=getDayData(currentDate);
  data[meal].splice(idx,1);
  saveDayData(currentDate,data);renderMeals();renderTotals();
}

// ── Recent items ──────────────────────────────────────────────────────────────
function saveRecent(name){
  let r=JSON.parse(localStorage.getItem(pk('recent'))||'[]');
  r=r.filter(x=>x!==name);r.unshift(name);r=r.slice(0,8);
  localStorage.setItem(pk('recent'),JSON.stringify(r));
  renderRecent();
}
function renderRecent(){
  const r=JSON.parse(localStorage.getItem(pk('recent'))||'[]');
  const el=document.getElementById('commonList');
  if(!r.length){el.innerHTML='<span class="empty" style="padding:4px 0;font-size:12px;">Items you log will appear here</span>';return;}
  el.innerHTML=r.map(n=>`<div class="chip" onclick="quickAdd('${n}')">${n}</div>`).join('');
}
function quickAdd(name){
  const f=FOODS.find(x=>x.name===name);
  if(f){selectFood(name);openAdd('extra');}
}

// ── Combos ────────────────────────────────────────────────────────────────────
function renderCombos(){
  const el=document.getElementById('comboList');
  const all=[...PRESET_COMBOS,...getCustomCombos()].filter(c=>c.meal===comboCat);
  if(!all.length){el.innerHTML='<div class="empty">No combos yet</div>';return;}
  el.innerHTML=all.map(c=>{
    const kcal=c.items.reduce((s,i)=>s+i.cal,0);
    return`<div class="combo-card">
      <div class="combo-name">${c.name}</div>
      <div class="combo-items">${c.items.map(i=>i.name+' ('+i.cal+'kcal)').join(' + ')}</div>
      <div class="combo-footer"><span class="combo-kcal">${kcal} kcal total</span>
      <button class="add-btn" onclick="addCombo('${c.id||c.name}')">+ Add to ${mealLabels[comboCat]}</button></div>
    </div>`;
  }).join('');
}

function addCombo(id){
  const combo=[...PRESET_COMBOS,...getCustomCombos()].find(c=>(c.id||c.name)===id);
  if(!combo)return;
  const data=getDayData(currentDate);
  if(!data[combo.meal])data[combo.meal]=[];
  combo.items.forEach(i=>data[combo.meal].push({name:i.name,qty:1,unit:'',cal:i.cal,p:i.p||0,c:i.c||0,f:i.f||0,s:i.s||0}));
  saveDayData(currentDate,data);renderMeals();renderTotals();
  toast(combo.name+' added to '+mealLabels[combo.meal]);
  closeDrawer();
  switchMainTab('today');
}

function searchComboFoods(){
  const q=document.getElementById('comboFoodSearch').value.toLowerCase().trim();
  const el=document.getElementById('comboFoodResults');
  if(!q){el.innerHTML='';return;}
  const hits=FOODS.filter(f=>f.name.toLowerCase().includes(q)).slice(0,10);
  el.innerHTML=hits.map(f=>`<div class="ri" onclick="addToNewCombo('${f.name}')">${foodTile(f.name,f.cat)}<div class="ri-info"><div class="rname">${f.name}</div><div class="rmeta">${f.unit}</div></div><span class="rcal">${f.cal} kcal</span></div>`).join('');
}

function addToNewCombo(name){
  const f=FOODS.find(x=>x.name===name);if(!f)return;
  newComboItems.push({name:f.name,cal:f.cal,p:f.p,c:f.c,f:f.f,s:f.s||0});
  renderNewComboItems();
  document.getElementById('comboFoodSearch').value='';
  document.getElementById('comboFoodResults').innerHTML='';
}

function renderNewComboItems(){
  const el=document.getElementById('comboSelectedFoods');
  if(!newComboItems.length){el.innerHTML='';return;}
  el.innerHTML='<div style="font-size:12px;color:var(--muted);margin-bottom:6px;">Selected items:</div>'+
    newComboItems.map((i,idx)=>`<div style="display:flex;justify-content:space-between;padding:4px 0;font-size:13px;"><span>${i.name} (${i.cal} kcal)</span><button onclick="removeComboItem(${idx})" style="background:none;border:none;color:var(--danger);cursor:pointer;font-size:11px;">✕</button></div>`).join('');
}

function removeComboItem(i){newComboItems.splice(i,1);renderNewComboItems();}

function saveCustomCombo(){
  const name=document.getElementById('newComboName').value.trim();
  const meal=document.getElementById('newComboMeal').value;
  if(!name||!newComboItems.length){toast('Enter a name and add at least one food');return;}
  const combos=getCustomCombos();
  combos.push({id:'c'+Date.now(),name,meal,items:[...newComboItems]});
  saveCustomCombos(combos);
  newComboItems=[];
  document.getElementById('newComboName').value='';
  renderNewComboItems();renderCustomCombos();toast('Combo saved!');
}

function saveMealAsCombo(meal){
  const items=getDayData(currentDate)[meal]||[];
  if(!items.length){toast('Nothing in this meal yet');return;}
  newComboItems=items.map(i=>({name:i.name,cal:i.cal,p:i.p||0,c:i.c||0,f:i.f||0,s:i.s||0}));
  document.getElementById('newComboMeal').value=meal;
  renderNewComboItems();
  openMeals('custom');
  document.getElementById('newComboName').focus();
  toast('Name your combo and tap Save');
}

function renderCustomCombos(){
  const el=document.getElementById('customComboList');
  const combos=getCustomCombos();
  if(!combos.length){el.innerHTML='<div class="empty" style="padding:16px 0;">No custom combos yet</div>';return;}
  el.innerHTML=combos.map(c=>{
    const kcal=c.items.reduce((s,i)=>s+i.cal,0);
    return`<div class="combo-card"><div style="display:flex;justify-content:space-between;align-items:flex-start;"><div><div class="combo-name">${c.name}</div><div class="combo-items">${c.items.map(i=>i.name).join(', ')}</div></div><button onclick="deleteCustomCombo('${c.id}')" style="background:none;border:none;color:var(--danger);font-size:18px;cursor:pointer;padding:0;">✕</button></div><div class="combo-footer"><span class="combo-kcal">${kcal} kcal · ${mealLabels[c.meal]}</span></div></div>`;
  }).join('');
}

function deleteCustomCombo(id){
  saveCustomCombos(getCustomCombos().filter(c=>c.id!==id));renderCustomCombos();toast('Combo deleted');
}

