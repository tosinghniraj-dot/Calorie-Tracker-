// ── Feature 4: Recipe Builder ─────────────────────────────────────────────────
let recipeIngredients=[];
function getRecipes(){return JSON.parse(localStorage.getItem(pk('recipes'))||'[]');}
function saveRecipes(arr){localStorage.setItem(pk('recipes'),JSON.stringify(arr));}

function searchRecipeFoods(){
  const q=document.getElementById('recipeFoodSearch').value.toLowerCase().trim();
  const el=document.getElementById('recipeFoodResults');
  if(!q){el.innerHTML='';return;}
  const hits=FOODS.filter(f=>f.name.toLowerCase().includes(q)||f.cat.toLowerCase().includes(q)).slice(0,10);
  if(!hits.length){el.innerHTML='<div class="es">No results</div>';return;}
  el.innerHTML=hits.map(f=>`<div class="ri" onclick="addRecipeIngredient('${f.name}')">${foodTile(f.name,f.cat)}<div class="ri-info"><div class="rname">${f.name}<span class="tag">${f.cat}</span></div><div class="rmeta">${f.unit}</div></div><span class="rcal">${f.cal} kcal</span></div>`).join('');
}

function addRecipeIngredient(name){
  const f=FOODS.find(x=>x.name===name);if(!f)return;
  recipeIngredients.push({name:f.name,qty:1,unit:f.unit,cal:Math.round(f.cal),p:f.p,c:f.c,f:f.f,s:f.s||0,_base:f});
  document.getElementById('recipeFoodSearch').value='';
  document.getElementById('recipeFoodResults').innerHTML='';
  renderRecipeIngredients();
}

function renderRecipeIngredients(){
  const el=document.getElementById('recipeIngredientsList');
  if(!recipeIngredients.length){el.innerHTML='';document.getElementById('recipeNutritionPreview').style.display='none';return;}
  el.innerHTML=recipeIngredients.map((ing,i)=>`
    <div style="display:flex;align-items:center;gap:8px;padding:7px 0;border-bottom:1px solid var(--border);">
      <div style="flex:1;min-width:0;">
        <div style="font-size:13px;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${ing.name}</div>
        <div style="font-size:11px;color:var(--muted);">${ing.unit}</div>
      </div>
      <input type="number" value="${ing.qty}" min="0.1" step="0.5" style="width:56px;background:var(--border);border:1px solid var(--border);border-radius:6px;color:var(--text);padding:4px 6px;font-size:13px;outline:none;" oninput="updateRecipeIngQty(${i},this.value)">
      <span style="font-size:12px;color:var(--accent2);white-space:nowrap;">${Math.round(ing.cal)} kcal</span>
      <button onclick="removeRecipeIngredient(${i})" style="background:none;border:none;color:var(--muted);font-size:18px;cursor:pointer;padding:0 4px;">×</button>
    </div>
  `).join('');
  updateRecipeNutritionPreview();
}

function updateRecipeIngQty(i,val){
  const qty=parseFloat(val)||1;
  const f=recipeIngredients[i]._base;
  recipeIngredients[i].qty=qty;
  recipeIngredients[i].cal=Math.round(f.cal*qty);
  recipeIngredients[i].p=Math.round(f.p*qty*10)/10;
  recipeIngredients[i].c=Math.round(f.c*qty*10)/10;
  recipeIngredients[i].f=Math.round(f.f*qty*10)/10;
  recipeIngredients[i].s=Math.round((f.s||0)*qty*10)/10;
  updateRecipeNutritionPreview();
}

function removeRecipeIngredient(i){
  recipeIngredients.splice(i,1);
  renderRecipeIngredients();
}

function updateRecipeNutritionPreview(){
  const prev=document.getElementById('recipeNutritionPreview');
  if(!recipeIngredients.length){prev.style.display='none';return;}
  const servings=parseFloat(document.getElementById('newRecipeServings').value)||1;
  const total={cal:0,p:0,c:0,f:0,s:0};
  recipeIngredients.forEach(ing=>{total.cal+=ing.cal;total.p+=ing.p;total.c+=ing.c;total.f+=ing.f;total.s+=ing.s;});
  const per={cal:Math.round(total.cal/servings),p:Math.round(total.p/servings*10)/10,c:Math.round(total.c/servings*10)/10,f:Math.round(total.f/servings*10)/10};
  prev.style.display='block';
  prev.innerHTML=`<div style="font-size:11px;color:var(--muted);margin-bottom:4px;">Per serving (of ${servings}):</div><div style="display:flex;justify-content:space-between;"><span style="font-weight:700;color:var(--accent2);">${per.cal} kcal</span><span style="color:var(--muted);">P${per.p}g · C${per.c}g · F${per.f}g</span></div>`;
}

function saveRecipe(){
  const name=document.getElementById('newRecipeName').value.trim();
  const servings=parseFloat(document.getElementById('newRecipeServings').value)||1;
  const err=document.getElementById('recipeErr');
  if(!name){err.textContent='Please enter a recipe name.';return;}
  if(!recipeIngredients.length){err.textContent='Add at least one ingredient.';return;}
  err.textContent='';
  const total={cal:0,p:0,c:0,f:0,s:0};
  recipeIngredients.forEach(ing=>{total.cal+=ing.cal;total.p+=ing.p;total.c+=ing.c;total.f+=ing.f;total.s+=ing.s;});
  const per={cal:Math.round(total.cal/servings),p:Math.round(total.p/servings*10)/10,c:Math.round(total.c/servings*10)/10,f:Math.round(total.f/servings*10)/10,s:Math.round(total.s/servings*10)/10};
  const recipes=getRecipes();
  recipes.unshift({id:'rec_'+Date.now(),name,servings,ingredients:recipeIngredients.map(i=>({name:i.name,qty:i.qty,unit:i.unit})),per});
  saveRecipes(recipes);
  document.getElementById('newRecipeName').value='';
  document.getElementById('newRecipeServings').value='1';
  recipeIngredients=[];
  renderRecipeIngredients();
  renderRecipesList();
  toast('Recipe saved!');
}

function renderRecipesList(){
  const el=document.getElementById('recipesList');if(!el)return;
  const recipes=getRecipes();
  if(!recipes.length){el.innerHTML='<div class="es" style="padding:20px 0;">No recipes yet. Create one above!</div>';return;}
  el.innerHTML=recipes.map(r=>`
    <div class="combo-card">
      <div style="display:flex;justify-content:space-between;align-items:flex-start;">
        <div class="combo-name">🍳 ${r.name}</div>
        <button onclick="deleteRecipe('${r.id}')" style="background:none;border:none;color:var(--muted);font-size:16px;cursor:pointer;padding:0 2px;">🗑</button>
      </div>
      <div class="combo-items">${r.ingredients.map(i=>i.name+(i.qty!==1?' ×'+i.qty:'')).join(' · ')}</div>
      <div class="combo-footer">
        <span class="combo-kcal">${r.per.cal} kcal/serving · P${r.per.p}g C${r.per.c}g F${r.per.f}g</span>
        <button class="btn-sm" style="font-size:11px;padding:5px 10px;" onclick="addRecipeToLog('${r.id}')">+ Log</button>
      </div>
    </div>
  `).join('');
}

function addRecipeToLog(id){
  const r=getRecipes().find(x=>x.id===id);if(!r)return;
  const data=getDayData(currentDate);
  if(!data.extra)data.extra=[];
  data.extra.push({name:'🍳 '+r.name,qty:1,unit:'serving',cal:r.per.cal,p:r.per.p,c:r.per.c,f:r.per.f,s:r.per.s||0});
  saveDayData(currentDate,data);renderMeals();renderTotals();
  toast(r.name+' logged to Snacks');
  closeDrawer();
  switchMainTab('today');
}

function deleteRecipe(id){
  if(!confirm('Delete this recipe?'))return;
  saveRecipes(getRecipes().filter(r=>r.id!==id));
  renderRecipesList();
  toast('Recipe deleted');
}

// ── Feature 6: Streaks & Badges ───────────────────────────────────────────────
function computeStreak(checkFn){
  let streak=0;
  for(let i=1;i<=365;i++){
    const d=new Date();d.setDate(d.getDate()-i);
    const ds=isoDate(d);
    if(checkFn(ds))streak++;else break;
  }
  return streak;
}
function computeLoggingStreak(){
  return computeStreak(ds=>{
    const data=getDayData(ds);
    return['breakfast','lunch','dinner','extra','fullday'].some(m=>(data[m]||[]).length>0);
  });
}
function computeWaterStreak(){
  return computeStreak(ds=>getWater(ds)>=waterGoal());
}
function computeCalorieStreak(){
  const goals=JSON.parse(localStorage.getItem(pk('goals'))||'{}');
  const goal=goals.cal||2000;
  return computeStreak(ds=>{
    const data=getDayData(ds);
    let cal=0;
    ['breakfast','lunch','dinner','extra','fullday'].forEach(m=>(data[m]||[]).forEach(it=>cal+=it.cal));
    return cal>0&&cal>=goal*0.7&&cal<=goal*1.2;
  });
}
function getBadge(streak){
  if(streak>=100)return{icon:'💎',label:'Centurion',color:'#5b9cf6'};
  if(streak>=60)return{icon:'👑',label:'2-Month Streak',color:'#e8a33d'};
  if(streak>=30)return{icon:'🏆',label:'1-Month Streak',color:'var(--accent2)'};
  if(streak>=14)return{icon:'⚡',label:'2-Week Streak',color:'var(--accent)'};
  if(streak>=7)return{icon:'🔥',label:'1-Week Streak',color:'#ff7c5c'};
  if(streak>=3)return{icon:'✨',label:'On a Roll',color:'#b0c4ff'};
  if(streak>=1)return{icon:'🌱',label:'Getting Started',color:'var(--muted)'};
  return null;
}
function renderStreaks(){
  const el=document.getElementById('streaksBody');if(!el)return;
  const logStreak=computeLoggingStreak();
  const waterStreak=computeWaterStreak();
  const calStreak=computeCalorieStreak();
  const maxStreak=Math.max(logStreak,waterStreak,calStreak);
  if(logStreak===0&&waterStreak===0&&calStreak===0){
    el.innerHTML='<div class="empty">Start logging meals &amp; water to build streaks!</div>';return;
  }
  const topBadge=getBadge(maxStreak);
  let html='';
  if(topBadge&&maxStreak>=7){
    html+=`<div style="text-align:center;padding:6px 0 10px;border-bottom:1px solid var(--border);margin-bottom:4px;">
      <div style="font-size:28px;">${topBadge.icon}</div>
      <div style="font-size:12px;font-weight:700;color:${topBadge.color};">${topBadge.label}</div>
      <div style="font-size:11px;color:var(--muted);">Best streak: ${maxStreak} days</div>
    </div>`;
  }
  const rows=[
    {label:'Meal Logging',streak:logStreak,icon:'🍽️',desc:'consecutive days logged'},
    {label:`Water goal (${waterGoal()/4} L)`,streak:waterStreak,icon:'💧',desc:'consecutive days hydrated'},
    {label:'Calorie Goal',streak:calStreak,icon:'🎯',desc:'days within calorie goal'},
  ].map(s=>{
    const badge=getBadge(s.streak);
    return `<div style="display:flex;align-items:center;gap:10px;padding:8px 0;border-bottom:1px solid var(--border);">
      <span style="font-size:20px;width:28px;text-align:center;">${s.icon}</span>
      <div style="flex:1;">
        <div style="font-size:13px;font-weight:600;">${s.label}</div>
        <div style="font-size:11px;color:var(--muted);">${s.streak} ${s.desc}</div>
      </div>
      ${badge?`<div style="text-align:right;"><div style="font-size:16px;">${badge.icon}</div><div style="font-size:10px;color:${badge.color};white-space:nowrap;">${badge.label}</div></div>`:'<div style="font-size:11px;color:var(--muted);">—</div>'}
    </div>`;
  }).join('');
  el.innerHTML=html+rows;
}

