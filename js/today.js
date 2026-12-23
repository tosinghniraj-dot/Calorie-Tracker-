// ── Today render ─────────────────────────────────────────────────────────────
function renderDay(){
  const t=today();
  document.getElementById('dateStr').textContent=fmt(currentDate);
  document.getElementById('todayBadge').textContent=currentDate===t?'TODAY · tap to change date':'tap to change date';
  document.getElementById('nextDay').disabled=currentDate>=t;
  renderDateStrip7();
  renderFullDayModeUI();renderMeals();renderTotals();renderWaterGlasses();renderFastingBanner();
  renderSuggestions();renderCalBalance();renderStreaks();renderWeeklyChart();
  renderCopyYesterdayBanner();
}
function fmt(d){const o=new Date(d+'T00:00:00');return o.toLocaleDateString('en-IN',{weekday:'short',day:'numeric',month:'short',year:'numeric'});}
function renderDateStrip7(){
  const el=document.getElementById('dateStrip7');if(!el)return;
  const t=today();const chips=[];
  for(let i=6;i>=0;i--){
    const d=new Date();d.setDate(d.getDate()-i);
    const ds=d.toISOString().slice(0,10);
    const dayName=d.toLocaleDateString('en-IN',{weekday:'short'}).slice(0,3);
    const dayNum=d.getDate();
    const isToday=ds===t,isSel=ds===currentDate;
    chips.push(`<div class="dc${isSel?' dc-sel':''}${isToday&&!isSel?' dc-today':''}" onclick="jumpToDate('${ds}')">${dayName}<br>${dayNum}</div>`);
  }
  el.innerHTML=chips.join('');
}
function renderWaterGlasses(){
  const w=getWater();
  const el=document.getElementById('wgStripNew');
  if(el){
    const show=Math.max(8,w+2);
    el.innerHTML=Array.from({length:show},(_,i)=>{
      const full=i<w;
      return`<div class="wg-s${full?' wg-full':''}" onclick="${full?'addWater(-1)':'addWater(1)'}" title="${full?'Remove a glass':'Add a glass'}"><div class="wg-s-fill" style="height:${full?100:0}%"></div></div>`;
    }).join('');
  }
  const cnEl=document.getElementById('waterCountNew');
  if(cnEl)cnEl.textContent=(w*250)+' ml ('+w+(w===1?' glass':' glasses')+')';
  renderWaterSmall();
}

function renderMeals(){
  ['breakfast','lunch','dinner','extra','fullday'].forEach(meal=>{
    const el=document.getElementById('items-'+meal);
    const kcalEl=document.getElementById('kcal-'+meal);
    if(!el||!kcalEl)return;
    const data=getDayData(currentDate)[meal]||[];
    const kcal=data.reduce((s,i)=>s+i.cal,0);
    kcalEl.textContent=kcal+' kcal';
    if(!data.length){el.innerHTML='<div class="m-empty">Nothing added yet</div>';return;}
    el.innerHTML=data.map((item,i)=>`<div class="m-item"><div><div class="m-iname">${item.name}</div><div class="m-imeta">${item.qty}${item.unit||''} · P${item.p||0}g C${item.c||0}g F${item.f||0}g</div></div><div style="display:flex;align-items:center;"><span class="m-ical">${item.cal} kcal</span><button class="del" onclick="delItem('${meal}',${i})">✕</button></div></div>`).join('');
  });
}

function renderTotals(){
  const data=getDayData(currentDate);
  let cal=0,p=0,c=0,f=0,s=0;
  ['breakfast','lunch','dinner','extra','fullday'].forEach(m=>(data[m]||[]).forEach(i=>{cal+=i.cal;p+=(i.p||0);c+=(i.c||0);f+=(i.f||0);s+=(i.s||0);}));
  const rCal=Math.round(cal);
  document.getElementById('totCal').textContent=rCal;
  document.getElementById('totP').textContent=Math.round(p)+'g';
  document.getElementById('totC').textContent=Math.round(c)+'g';
  document.getElementById('totF').textContent=Math.round(f)+'g';
  document.getElementById('totS').textContent=Math.round(s)+'g';
  const g=getGoals();
  const bars=document.getElementById('goalBars');
  if(bars){
    if(g.cal){
      bars.innerHTML=['cal','pro','crb','fat'].map((cls,i)=>{
        const labels=['Calories','Protein','Carbs','Fat'];
        const vals=[cal,p,c,f];
        const goals=[g.cal,g.p,g.c,g.f];
        if(!goals[i])return'';
        const pct=Math.min(100,vals[i]/goals[i]*100);
        const over=vals[i]>goals[i];
        return`<div class="goal-row"><div class="goal-label-row"><span>${labels[i]}</span><span>${Math.round(vals[i])} / ${goals[i]}</span></div><div class="pbar"><div class="pbar-fill ${cls}${over?' over':''}" style="width:${pct}%"></div></div></div>`;
      }).join('');
    }else{bars.innerHTML='';}
  }
  // Update food sugar in body tab
  const fse=document.getElementById('foodSugarToday');
  if(fse)fse.textContent=Math.round(s)+'g';
  // ── Calorie ring ──
  const goalCal=g.cal||2000;
  const goalLbl=document.getElementById('ringGoalLbl');
  if(goalLbl)goalLbl.textContent='Goal: '+goalCal+' kcal';
  const arc=document.getElementById('ringArc');
  if(arc){
    const circ=2*Math.PI*44;
    const pct=Math.min(1,rCal/goalCal);
    arc.style.strokeDashoffset=(circ*(1-pct)).toFixed(2);
    arc.style.stroke=rCal>goalCal?'var(--danger)':'url(#ringGradCal)';
  }
  const remEl=document.getElementById('ringRem');
  if(remEl){
    const rem=goalCal-rCal;
    if(rem>0){remEl.textContent=rem+' left';remEl.style.color='var(--accent)';}
    else if(rem<0){remEl.textContent=Math.abs(rem)+' over';remEl.style.color='var(--danger)';}
    else{remEl.textContent='On target!';remEl.style.color='var(--accent)';}
  }
  // ── Macro fill bars ──
  [['barProtein',p,g.p],['barCarbs',c,g.c],['barFat',f,g.f],['barSugar',s,g.s||0]].forEach(([id,val,goal])=>{
    const el=document.getElementById(id);
    if(el)el.style.width=(goal?Math.min(100,val/goal*100):0)+'%';
  });
  renderGoalAlerts();
}

function renderWaterSmall(){
  const w=getWater();
  const ml=w*250;
  const el=document.getElementById('waterCountSmall');
  if(el)el.textContent=ml+' ml ('+w+' glass'+(w===1?'':'es')+')';
  const mb=document.getElementById('waterMinusBtn');
  if(mb)mb.disabled=w===0;
}

function renderWater(){
  const w=getWater();
  const ml=w*250;
  const infoEl=document.getElementById('waterInfoBig');
  if(infoEl)infoEl.textContent=ml+' ml';
  const glassEl=document.getElementById('waterGlassesBig');
  if(glassEl)glassEl.textContent=w+' / 20 glasses · Goal: 2–5 L/day';
  const bar=document.getElementById('waterProgressBar');
  if(bar)bar.style.width=Math.min(100,Math.round(ml/5000*100))+'%';
}

// ── Fasting ───────────────────────────────────────────────────────────────────
function renderFastingBanner(){
  const f=getFasting();
  const banner=document.getElementById('fastingBanner');
  const rm=document.getElementById('regularMeals');
  const ff=document.getElementById('fastingFoodsSection');
  banner.classList.toggle('active',f.enabled);
  const qRow=document.getElementById('quickModeBtns');
  if(qRow) qRow.style.display=f.enabled?'none':'flex';
  if(f.enabled){
    const ft=FASTING_TYPES.find(x=>x.id===f.type)||FASTING_TYPES[0];
    document.getElementById('fastingTitle').textContent=ft.label;
    document.getElementById('fastingSub').textContent=ft.desc;
    if(f.type==='if16'){
      document.getElementById('ifTimer').style.display='block';
      updateIFTimer();
    }else{
      document.getElementById('ifTimer').style.display='none';
    }
    const fd=document.getElementById('fullDaySection');
    if(fd)fd.style.display='none';
    if(f.type==='dry'){
      rm.style.display='none';ff.style.display='none';
      document.getElementById('fastingSub').textContent='Nirjala fast — no food or water. Stay strong!';
    }else if(f.type==='water'){
      rm.style.display='none';ff.style.display='block';
      document.getElementById('fastingFoodsList').innerHTML='<div style="font-size:13px;color:var(--muted);padding:8px 0;">Water-only fast. Use the 💧 Water tracker above to log intake. You may also add lemon water or green tea below.</div>';
      const allowedWater=['Lemon Water','Green Tea (plain)'];
      document.getElementById('fastingFoodsList').innerHTML+=allowedWater.map(name=>{
        const fo=FOODS.find(x=>x.name===name);if(!fo)return'';
        return`<div class="ri" style="border-radius:8px;border:1px solid var(--border);margin-bottom:6px;" onclick="openFastingQty('${fo.name}')">${foodTile(fo.name,fo.cat)}<div class="ri-info"><div class="rname">${fo.name}</div><div class="rmeta">${fo.unit}</div></div><div style="display:flex;align-items:center;gap:8px;"><span class="rcal">${fo.cal} kcal</span><span style="color:var(--accent);font-size:18px;">＋</span></div></div>`;
      }).join('');
      renderFastingLog();
    }else if(f.type==='if16'){
      rm.style.display='';ff.style.display='none';
    }else{
      rm.style.display='none';ff.style.display='block';
      renderFastingFoods(ft.allowed||[]);
    }
  }else{
    rm.style.display=getFullDayMode()?'none':'';
    const fd=document.getElementById('fullDaySection');
    if(fd)fd.style.display=getFullDayMode()?'block':'none';
    ff.style.display='none';
  }
}

function updateIFTimer(){
  const now=new Date();
  const start=new Date(now.toDateString()+' 12:00:00');
  const end=new Date(now.toDateString()+' 20:00:00');
  let msg;
  if(now<start){const diff=start-now;msg='Eating window in '+fmtDur(diff);}
  else if(now<end){const diff=end-now;msg='Eating window ends in '+fmtDur(diff);}
  else{msg='Fasting until 12pm tomorrow';}
  const el=document.getElementById('ifTimer');
  if(el)el.textContent='⏱️ '+msg;
}
function fmtDur(ms){const h=Math.floor(ms/3600000),m=Math.floor((ms%3600000)/60000);return h+'h '+m+'m';}

function renderFastingFoods(allowed){
  const el=document.getElementById('fastingFoodsList');
  if(!allowed||!allowed.length){el.innerHTML='<div class="empty">No food allowed — this is a strict fast</div>';return;}
  el.innerHTML=allowed.map(name=>{
    const f=FOODS.find(x=>x.name===name);
    if(!f)return`<div class="ri" style="cursor:default;"><span class="rname">${name}</span></div>`;
    return`<div class="ri" style="border-radius:8px;border:1px solid var(--border);margin-bottom:6px;" onclick="openFastingQty('${f.name}')">${foodTile(f.name,f.cat)}<div class="ri-info"><div class="rname">${f.name}</div><div class="rmeta">${f.unit} · P${f.p}g C${f.c}g F${f.f}g</div></div><div style="display:flex;align-items:center;gap:8px;"><span class="rcal">${f.cal} kcal</span><span style="color:var(--accent);font-size:18px;">＋</span></div></div>`;
  }).join('');
  renderFastingLog();
}

let _fastingSelFood=null;
function openFastingQty(name){
  const f=FOODS.find(x=>x.name===name);if(!f)return;
  _fastingSelFood=f;
  document.getElementById('fqName').textContent=f.name;
  document.getElementById('fqMeta').textContent=f.unit+' · '+f.cal+' kcal · P'+f.p+'g C'+f.c+'g F'+f.f+'g';
  document.getElementById('fqUnit').textContent='× '+f.unit;
  document.getElementById('fqInput').value=1;
  updateFastingQtyPreview();
  document.getElementById('fastingQtyCard').style.display='block';
  document.getElementById('fastingQtyCard').scrollIntoView({behavior:'smooth',block:'center'});
}
function updateFastingQtyPreview(){
  if(!_fastingSelFood)return;
  const qty=parseFloat(document.getElementById('fqInput').value)||1;
  document.getElementById('fqCal').textContent=Math.round(_fastingSelFood.cal*qty)+' kcal';
  document.getElementById('fqMac').textContent='P'+Math.round(_fastingSelFood.p*qty)+'g C'+Math.round(_fastingSelFood.c*qty)+'g F'+Math.round(_fastingSelFood.f*qty)+'g';
}
function confirmFastingFood(){
  if(!_fastingSelFood)return;
  const qty=parseFloat(document.getElementById('fqInput').value)||1;
  const f=_fastingSelFood;
  const d=getDayData(currentDate);
  if(!d.extra)d.extra=[];
  d.extra.push({name:f.name,qty,unit:' × '+f.unit,cal:Math.round(f.cal*qty),p:Math.round(f.p*qty*10)/10,c:Math.round(f.c*qty*10)/10,f:Math.round(f.f*qty*10)/10,s:Math.round((f.s||0)*qty*10)/10});
  saveDayData(currentDate,d);
  renderFastingLog();renderTotals();renderSuggestions();
  document.getElementById('fastingQtyCard').style.display='none';
  _fastingSelFood=null;
  toast(f.name+' added ('+Math.round(f.cal*qty)+' kcal)');
}
function renderFastingLog(){
  const data=getDayData(currentDate);
  const items=data.extra||[];
  const el=document.getElementById('items-extra-fasting');
  const calEl=document.getElementById('fastingCalTotal');
  if(!el)return;
  if(!items.length){el.innerHTML='<div class="m-empty">Nothing logged yet</div>';if(calEl)calEl.textContent='';return;}
  el.innerHTML=items.map((item,i)=>`<div class="m-item"><div><div class="m-iname">${item.name}</div><div class="m-imeta">${item.qty}${item.unit||''}</div></div><div style="display:flex;align-items:center;"><span class="m-ical">${item.cal} kcal</span><button class="del" onclick="delFastingItem(${i})">✕</button></div></div>`).join('');
  const total=items.reduce((s,i)=>s+i.cal,0);
  if(calEl)calEl.textContent='Total: '+total+' kcal today';
}
function delFastingItem(idx){
  const d=getDayData(currentDate);
  d.extra.splice(idx,1);
  saveDayData(currentDate,d);renderFastingLog();renderTotals();renderSuggestions();
}

function openFastingDrawer(){
  const f=getFasting();
  document.getElementById('fastingActiveInfo').style.display=f.enabled?'block':'none';
  document.getElementById('fastingOptions').style.display=f.enabled?'none':'block';
  if(f.enabled)document.getElementById('fastingActiveLabel').textContent='Active: '+FASTING_TYPES.find(x=>x.id===f.type)?.label;
  document.getElementById('fastingTypeList').innerHTML=FASTING_TYPES.map((t,i)=>`
    <div style="display:flex;align-items:flex-start;gap:10px;padding:10px 0;border-bottom:1px solid var(--border);cursor:pointer;" onclick="selectFastingType('${t.id}')">
      <input type="radio" name="ftype" value="${t.id}" id="ft${i}" style="margin-top:3px;accent-color:var(--accent);">
      <label for="ft${i}" style="margin:0;cursor:pointer;"><div style="font-weight:600;font-size:14px;">${t.label}</div><div style="font-size:12px;color:var(--muted);margin-top:2px;">${t.desc}</div></label>
    </div>`).join('');
  openDrawer('fastingDrawer');
}
function selectFastingType(id){document.querySelector(`input[value="${id}"]`).checked=true;}
function startFasting(){
  const checked=document.querySelector('input[name="ftype"]:checked');
  if(!checked){toast('Select a fasting type');return;}
  saveFasting({enabled:true,type:checked.value});
  renderFastingBanner();closeDrawer();toast('Fasting mode started');
}
function toggleFasting(en){
  const f=getFasting();f.enabled=en;saveFasting(f);renderFastingBanner();
  if(!en)toast('Fasting ended');
}

