// ── Body (Gym tab): monthly photos and sizes, compared between two dates ──────
// Weight and waist are the same readings as Profile → My health. Photos stay in this phone's own photo store (IndexedDB).
const PHOTO_TYPES={front:'Full body, front',side:'Full body, side',biceps:'Biceps',waist:'Waist'};
const SIZES={kg:['Weight','kg',20,300],waist:['Waist at the navel','cm',40,200],neck:['Neck','cm',20,70],hip:['Hips','cm',50,200],chest:['Chest','cm',50,200],biceps:['Biceps','cm',15,70],thigh:['Thigh','cm',25,110]};
let bodyDate=today(),photoType='front',compareDates={},photosHidden=true,bodyPhotos=[],photoUrls=[];
let bodyTyped={}; // sizes typed but not saved, kept while a photo is added
let bodyBusy=false; // a photo or typed sizes not saved yet: applyUpdate() waits

// ── Sizes ──
const sizeLog=k=>k==='kg'?getWeightLog().map(e=>({date:e.date,v:e.kg})):k==='waist'?getList('waist_log').map(e=>({date:e.date,v:e.cm})):getList('body_sizes').filter(e=>e[k]).map(e=>({date:e.date,v:e[k]}));
const daysApart=(a,b)=>Math.abs(new Date(a+'T12:00:00')-new Date(b+'T12:00:00'))/864e5;
// The reading closest to a date, if there is one within a week of it
function readingNear(log,date){
  const best=log.reduce((a,b)=>!a||daysApart(b.date,date)<=daysApart(a.date,date)?b:a,null);
  return best&&daysApart(best.date,date)<=7?best.v:null;
}
// US Navy tape method, in cm. An estimate, so the direction matters more than the number.
function bodyFat({gender,height,waist,neck,hip}){
  const log=Math.log10,male=gender==='Male';
  if(!height||!waist||!neck||waist<=neck||!(male||(gender==='Female'&&hip)))return null;
  const pct=495/(male?1.0324-.19077*log(waist-neck)+.15456*log(height):1.29579-.35004*log(waist+hip-neck)+.221*log(height))-450;
  return pct>=3&&pct<=60?Math.round(pct*10)/10:null;
}
const fatOn=date=>bodyFat({gender:getProfileInfo().gender,height:getHeight(),...Object.fromEntries(['waist','neck','hip'].map(k=>[k,readingNear(sizeLog(k),date)]))});
const onDate=(k,date)=>sizeLog(k).filter(e=>e.date===date).pop()?.v;

function setBodyDate(d){
  if(!/^\d{4}-\d\d-\d\d$/.test(d)||d>today()){toast('Choose today or an earlier date');d=bodyDate;}
  bodyDate=d;bodyTyped={};bodyBusy=false;renderBody();
}
function saveBodySizes(){
  const vals={};
  for(const[k,[name,unit,lo,hi]]of Object.entries(SIZES)){
    const el=document.getElementById('bs-'+k);if(!el)continue;
    const v=el.value===''?null:+el.value;
    if(v!==null&&!(v>=lo&&v<=hi)){toast(`Check ${name.toLowerCase()}: ${lo} to ${hi} ${unit}`);el.focus();return;}
    vals[k]=v;
  }
  if(Object.keys(vals).every(k=>vals[k]===null&&onDate(k,bodyDate)===undefined)){toast('Enter at least one size');return;}
  // An emptied box removes that day's reading; an unchanged one leaves the log alone
  const put=(log,key,v)=>[...log.filter(e=>e.date!==bodyDate),...(v===null?[]:[{date:bodyDate,[key]:v}])].sort((a,b)=>a.date.localeCompare(b.date));
  if(vals.kg!==(onDate('kg',bodyDate)??null))saveWeightLog(put(getWeightLog(),'kg',vals.kg));
  if(vals.waist!==(onDate('waist',bodyDate)??null))saveList('waist_log',put(getList('waist_log'),'cm',vals.waist));
  const old=getList('body_sizes').find(e=>e.date===bodyDate)||{},rest={...old,date:bodyDate};
  Object.keys(vals).filter(k=>k!=='kg'&&k!=='waist').forEach(k=>{if(vals[k]===null)delete rest[k];else rest[k]=vals[k];});
  saveList('body_sizes',[...getList('body_sizes').filter(e=>e.date!==bodyDate),...(Object.keys(rest).length>1?[rest]:[])].sort((a,b)=>a.date.localeCompare(b.date)));
  bodyTyped={};bodyBusy=false;showSaveDot();renderBody();toast('Sizes saved for '+shortDate(bodyDate));
}

// ── Photo store: one photo per profile, kind and date ──
function photoDb(mode,run){
  return new Promise((ok,fail)=>{
    const open=indexedDB.open('ct-photos',1);
    open.onupgradeneeded=()=>open.result.createObjectStore('photos',{keyPath:['profile','type','date']});
    open.onerror=()=>fail(open.error);
    open.onsuccess=()=>{
      const db=open.result,tx=db.transaction('photos',mode),req=run(tx.objectStore('photos'));
      tx.oncomplete=()=>{db.close();ok(req&&req.result);};
      tx.onerror=tx.onabort=()=>{db.close();fail(tx.error);};
    };
  });
}
const loadPhotos=profile=>photoDb('readonly',s=>s.getAll(IDBKeyRange.bound([profile],[profile,[]])));
// Redrawn smaller as a new JPEG, which also drops the place and camera details hidden in the original
async function shrinkPhoto(file){
  const url=URL.createObjectURL(file);
  try{
    const img=new Image();img.src=url;await img.decode();
    const r=Math.min(1,1280/Math.max(img.naturalWidth,img.naturalHeight)),c=document.createElement('canvas');
    c.width=Math.round(img.naturalWidth*r);c.height=Math.round(img.naturalHeight*r);
    c.getContext('2d').drawImage(img,0,0,c.width,c.height);
    return await new Promise((ok,no)=>c.toBlob(b=>b?ok(b):no(new Error('empty')),'image/jpeg',.85));
  }finally{URL.revokeObjectURL(url);}
}
const photoDone=()=>{bodyBusy=Object.keys(bodyTyped).length>0;};
function pickBodyPhoto(){bodyBusy=true;document.getElementById('bodyPhotoInput').click();}
async function addBodyPhoto(input){
  const file=input.files[0],key={profile:activeProfile,type:photoType,date:bodyDate};
  input.value='';
  if(!file){photoDone();return;}
  try{
    if(bodyPhotos.some(x=>x.type===key.type&&x.date===key.date)&&!confirm('Replace the '+PHOTO_TYPES[key.type]+' photo of '+shortDate(key.date)+'?'))return;
    let blob;
    try{blob=await shrinkPhoto(file);}catch(e){toast('This photo could not be opened. Try a JPG or PNG');return;}
    await photoDb('readwrite',s=>s.put({...key,blob}));
    navigator.storage?.persist?.().catch(()=>{}); // ask the phone not to clear photos when space is low
    compareDates={};photosHidden=false;toast('Photo saved on this phone');
  }catch(e){toast('Photo not saved. The phone may be out of space');}
  finally{photoDone();await renderBody();applyUpdate();}
}
async function delBodyPhoto(type,date){
  if(!confirm('Delete the '+PHOTO_TYPES[type]+' photo of '+shortDateY(date)+'? This cannot be undone.'))return;
  const profile=activeProfile;
  try{await photoDb('readwrite',s=>s.delete([profile,type,date]));toast('Photo deleted');}catch(e){toast('Photo not deleted. Try again');}
  renderBody();
}

// ── Photo backup, apart from the normal one because photos are large ──
const blobToData=b=>new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(r.result);r.onerror=()=>no(r.error);r.readAsDataURL(b);});
const validPhoto=x=>!!x&&Object.hasOwn(PHOTO_TYPES,x.type)&&/^\d{4}-\d\d-\d\d$/.test(x.date)&&/^data:image\/(jpeg|png|webp);base64,/.test(x.data);
async function backupBodyPhotos(){
  try{
    const list=await loadPhotos(activeProfile);
    if(!list.length){toast('No photos to back up yet');return;}
    const photos=[];for(const x of list)photos.push({type:x.type,date:x.date,data:await blobToData(x.blob)});
    const a=document.createElement('a');
    a.href=URL.createObjectURL(new Blob([JSON.stringify({bodyPhotos:1,date:today(),photos})],{type:'application/json'}));
    a.download='body-photos-'+today()+'.json';a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href),10000);
  }catch(e){toast('Could not back up the photos');}
}
async function restoreBodyPhotos(input){
  const file=input.files[0],profile=activeProfile;input.value='';
  if(!file)return;
  let photos;
  try{const d=JSON.parse(await file.text());photos=d.bodyPhotos&&Array.isArray(d.photos)?d.photos.filter(validPhoto):[];}catch(e){photos=[];}
  if(!photos.length){toast('This is not a body photo backup');return;}
  if(!confirm(`Add ${plural(photos.length,'photo')} to this profile? Photos of the same kind and date are replaced. Others stay.`))return;
  try{
    const rows=[];for(const x of photos)rows.push({profile,type:x.type,date:x.date,blob:await(await fetch(x.data)).blob()});
    await photoDb('readwrite',s=>{rows.forEach(r=>s.put(r));}); // all or none
    compareDates={};toast(plural(rows.length,'photo')+' restored');
  }catch(e){toast('Photos not restored. Nothing was changed');}
  renderBody();
}

// ── Screen ──
function switchGymSub(s){
  document.querySelectorAll('#gymTabs .sub-tab').forEach(b=>{const on=b.dataset.gym===s;b.classList.toggle('active',on);b.setAttribute('aria-pressed',on);});
  document.getElementById('gymWorkoutPane').hidden=s!=='workout';document.getElementById('gymBodyPane').hidden=s!=='body';
  if(s==='body'){bodyDate=today();compareDates={};photosHidden=true;bodyTyped={};bodyBusy=false;renderBody();}
}
async function renderBody(){
  const profile=activeProfile,info=getProfileInfo(),box=id=>document.getElementById(id);
  box('bodyDate').value=bodyDate;box('bodyDate').max=today();
  box('bodySizes').innerHTML=Object.entries(SIZES).filter(([k])=>k!=='hip'||info.gender!=='Male').map(([k,[name,unit]])=>{
    const last=sizeLog(k).filter(e=>e.date<bodyDate).sort((a,b)=>a.date.localeCompare(b.date)).pop();
    return`<label>${name}, ${unit}<input type="number" id="bs-${k}" step="0.1" min="0" inputmode="decimal" value="${esc(bodyTyped[k]??onDate(k,bodyDate)??'')}" placeholder="${last?'last '+last.v:''}" oninput="bodyTyped['${k}']=this.value;bodyBusy=true"></label>`;}).join('');
  let list=[],failed=false;
  try{list=await loadPhotos(profile);}catch(e){failed=true;}
  if(profile!==activeProfile)return; // switched while loading
  bodyPhotos=list;photoUrls.forEach(u=>URL.revokeObjectURL(u));photoUrls=[];
  const checks=[...new Set([...bodyPhotos.map(x=>x.date),...getList('body_sizes').map(e=>e.date)])].sort(),last=checks[checks.length-1];
  const next=last&&(()=>{const d=new Date(last+'T12:00:00');d.setDate(d.getDate()+30);return isoDate(d);})();
  box('bodyNext').textContent=!last?'Once a month is enough: same place, same light, same time of day.':next<=today()?'📅 Time for this month\'s photos and sizes. Last ones: '+shortDateY(last)+'.':'✅ Last: '+shortDateY(last)+'. Next: about '+shortDateY(next)+'.';
  box('photoTypes').innerHTML=Object.entries(PHOTO_TYPES).map(([k,l])=>`<button class="chip${k===photoType?' active':''}" aria-pressed="${k===photoType}" onclick="photoType='${k}';compareDates={};renderBody()">${l}</button>`).join('');
  const mine=bodyPhotos.filter(x=>x.type===photoType),dates=[...new Set([...mine.map(x=>x.date),...checks,...sizeLog('kg').map(e=>e.date),...sizeLog('waist').map(e=>e.date)])].sort();
  const pool=mine.length>1?mine.map(x=>x.date):checks.length>1?checks:dates; // start with the dates that have most to show
  const a=dates.includes(compareDates.a)?compareDates.a:pool[0],b=dates.includes(compareDates.b)?compareDates.b:pool[pool.length-1];
  const side=(d,key,label)=>{
    const ph=mine.find(x=>x.date===d);let img='<div class="body-none">No photo<br>on this date</div>';
    if(ph){const u=URL.createObjectURL(ph.blob);photoUrls.push(u);img=`<img src="${u}" alt="${PHOTO_TYPES[photoType]}, ${shortDateY(d)}" class="${photosHidden?'veiled':''}">`;}
    return`<div><select aria-label="${label} date" onchange="compareDates={a:'${a}',b:'${b}',${key}:this.value};renderBody()">${dates.map(x=>`<option value="${x}"${x===d?' selected':''}>${mine.some(m=>m.date===x)?'📷 ':''}${shortDateY(x)}</option>`).join('')}</select>${img}${ph?`<button class="btn-sm" onclick="delBodyPhoto('${photoType}','${d}')">Delete photo</button>`:''}</div>`;
  };
  box('photoCompare').innerHTML=failed?'<div class="empty">Photos can\'t be opened in this browser. A private window does not keep photos.</div>':!dates.length?'<div class="empty">Add your first photo or sizes to start comparing</div>':
    (mine.length?`<button class="btn-s" onclick="photosHidden=!photosHidden;renderBody()">${photosHidden?'👁️ Show photos':'🙈 Hide photos'}</button>`:'')+`<div class="body-pair">${side(a,'a','First')}${side(b,'b','Second')}</div>`;
  const rows=[...Object.entries(SIZES).map(([k,[name,unit]])=>[name,unit,readingNear(sizeLog(k),a),readingNear(sizeLog(k),b)]),['Body fat (estimate)','%',a&&fatOn(a),b&&fatOn(b)]].filter(r=>r[2]!=null||r[3]!=null);
  const diff=(x,y)=>{const d=Math.round((y-x)*10)/10;return d>0?'+'+d:d<0?'−'+-d:'same';};
  box('bodyTable').innerHTML=rows.length&&a!==b?`<div style="overflow-x:auto;"><table class="body-table"><tr><th></th><th>${shortDate(a)}</th><th>${shortDate(b)}</th><th>Change</th></tr>${rows.map(([n,u,x,y])=>`<tr><td>${n}<small>${u}</small></td><td>${x??'–'}</td><td>${y??'–'}</td><td>${x!=null&&y!=null?diff(x,y):'–'}</td></tr>`).join('')}</table></div><div class="md-note">Uses the reading closest to each date, within a week.</div>`:'<div class="empty">Sizes on two dates will show the change here</div>';
  const need=[!['Male','Female'].includes(info.gender)&&'gender (Male or Female)',!getHeight()&&'height'].filter(Boolean);
  box('bodyFatNote').textContent=need.length?'For the body fat estimate, add your '+need.join(' and ')+' in Profile → Edit.':'Body fat is worked out from '+(info.gender==='Female'?'waist, hips, neck':'waist, neck')+' and height. It can be a few points off, so watch the direction, not the exact number.';
}
document.addEventListener('DOMContentLoaded',()=>document.getElementById('bodyPhotoInput').addEventListener('cancel',photoDone));
