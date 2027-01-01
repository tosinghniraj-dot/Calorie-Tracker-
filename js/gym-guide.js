// ── Gym guide: picture, muscles, steps and injury risks; swap when a machine is busy or a joint hurts ──
const JOINTS={s:'Shoulder',e:'Elbow',w:'Wrist',n:'Neck',b:'Lower back',h:'Hip',k:'Knee'};
const picFile=name=>'./img/gym/'+name.toLowerCase().replace(/[^a-z0-9]+/g,'-')+'.webp';
const gymThumb=ex=>GYM_PICS.has(ex.name)?`<span class="gym-thumb"><img src="${picFile(ex.name)}" alt="" loading="lazy" onerror="this.remove()"></span>`:`<span class="gym-thumb none">${GYM_CHART[ex.day].icon}</span>`;
function gymPicture(ex){
  if(!GYM_PICS.has(ex.name))return'';
  return`<div class="gym-move"><img src="${picFile(ex.name)}" alt="${esc(ex.name)}: the two positions" onerror="this.parentNode.remove()"></div>${GYM_PICS_NEAR.has(ex.name)?'<div class="md-note">The drawing shows a close variation. Follow the steps below.</div>':''}`;
}
// Open the first time an exercise is done, closed after that; a tap changes it
let gymFlipped=new Set();
const flipGuide=id=>gymFlipped[gymFlipped.has(id)?'delete':'add'](id);
function gymHowTo(ex,first){
  const g=GYM_GUIDE[ex.name];
  if(!g)return'';
  const li=a=>a.map(t=>`<li>${t}</li>`).join(''),bar=(a,w)=>a.map(m=>`<div class="gym-bar"><span>${m}</span><i style="width:${w}%"></i></div>`).join('');
  return`<details class="gym-how"${first!==gymFlipped.has(ex.id)?' open':''}><summary onclick="flipGuide('${ex.id}')">📖 How to do it</summary>
    <div class="md-label">Muscles it works</div>${bar(g.main,100)}${bar(g.helps,55)}${bar(g.little,25)}
    <div class="md-label">Steps</div><ol>${li(g.steps)}</ol>
    <div class="md-label">Correct position</div><ul class="good">${li(g.good)}</ul>
    <div class="md-label">Injury risks to avoid</div><ul class="bad">${li(g.risks)}</ul></details>`;
}

// ── Swaps and pain belong to one date, so the usual exercises come back next time ──
const gymSwaps=()=>JSON.parse(localStorage.getItem(pk('gym_swaps:'+gymDate))||'{}');
const gymPain=()=>localStorage.getItem(pk('gym_pain:'+gymDate))||'';
const dayIds=d=>{const s=gymSwaps();return[...new Set(getPicks(d).map(id=>s[id]||id))];};
const hurts=(ex,joint)=>!!joint&&!!GYM_GUIDE[ex.name]&&GYM_GUIDE[ex.name].joints.includes(joint);
// Up to 3 that share the most muscles. Pain: must not load that joint. Busy machine: must use other equipment.
function swapOptions(ex,chart,used,joint){
  const weigh=g=>Object.fromEntries([...g.little.map(m=>[m,1]),...g.helps.map(m=>[m,2]),...g.main.map(m=>[m,3])]);
  const g=GYM_GUIDE[ex.name];
  if(!g)return[];
  const mine=weigh(g),level=Object.fromEntries(standardChart().map(e=>[e.name,e.level])); // of similar ones, the easier first
  return chart.filter(e=>e.id!==ex.id&&!used.includes(e.id)&&GYM_GUIDE[e.name]).map(e=>{
    const o=GYM_GUIDE[e.name],w=weigh(o);
    const score=Object.keys(mine).reduce((n,m)=>n+Math.min(mine[m],w[m]||0),0);
    return{e,ok:score>0&&(joint?!o.joints.includes(joint):o.gear!==g.gear),rank:score-level[e.name]};
  }).filter(x=>x.ok).sort((a,b)=>b.rank-a.rank).slice(0,3).map(x=>x.e);
}
let gymAsk=null; // {id,mode} while the swap or pain choices are open
function askSwap(id,mode){gymAsk=gymAsk&&gymAsk.id===id&&gymAsk.mode===mode?null:{id,mode};renderGym();document.querySelector(`#gx-${id} [data-ask=${mode}]`).focus({preventScroll:true});}
function setGymPain(j){
  const k=pk('gym_pain:'+gymDate);
  if(j&&j!==gymPain())localStorage.setItem(k,j);else localStorage.removeItem(k);
  showSaveDot();renderGym();
}
function swapGym(from,to){
  const s=gymSwaps(),first=Object.keys(s).find(k=>s[k]===from)||from,k=pk('gym_swaps:'+gymDate); // a swap of a swap goes back to the usual one
  if(first===to)delete s[first];else s[first]=to;
  if(Object.keys(s).length)localStorage.setItem(k,JSON.stringify(s));else localStorage.removeItem(k);
  gymAsk=null;gymOpen.delete(from);gymOpen.add(to);showSaveDot();renderGym();
  const row=document.querySelector('#gx-'+to+' > summary');
  if(row){row.focus({preventScroll:true});row.scrollIntoView({block:'center'});}
}
function gymSwapBox(ex,started){
  const s=gymSwaps(),from=Object.keys(s).find(k=>s[k]===ex.id),usual=from&&getChart().find(e=>e.id===from),joint=gymPain(),ask=gymAsk&&gymAsk.id===ex.id?gymAsk.mode:'';
  const list=j=>swapOptions(ex,chartFor(ex.day),dayIds(ex.day),j).map(e=>`<button class="life-row due-row" onclick="swapGym('${ex.id}','${e.id}')">${gymThumb(e)}<span class="life-main"><span class="life-name">${esc(e.name)}</span><span class="life-sub">${GYM_GUIDE[e.name].main.join(', ')}</span></span><span class="tag">Use</span></button>`).join('');
  let box='';
  if(ask==='busy')box=list('')||'<div class="md-note">No similar exercise with other equipment. Do the next one and come back.</div>';
  if(ask==='pain')box=`<div class="md-note">Stop this exercise for today. Where does it hurt?</div><div class="chips">${Object.entries(JOINTS).map(([k,l])=>`<button class="chip${k===joint?' active':''}" aria-pressed="${k===joint}" onclick="setGymPain('${k}')">${l}</button>`).join('')}</div>`+
    (joint?`<div class="md-note">${hurts(ex,joint)||!GYM_GUIDE[ex.name]?'':'This exercise puts little load on that area, so check your position too. '}These put less load on it. Go light, and stop if it still hurts.</div>${list(joint)||`<div class="md-note"><strong>No gentle swap here.</strong> Skip it today, or train another body part.</div>`}<div class="md-note">See a doctor for sharp pain, swelling, numbness, chest pain, or pain that lasts more than a few days.</div>`:'');
  return(usual&&!started?`<div class="md-note">Today instead of ${esc(usual.name)}. <button class="btn-sm" onclick="swapGym('${ex.id}','${from}')">Undo</button></div>`:'')+
    (GYM_GUIDE[ex.name]?`<div class="chips">${[['busy','🔁 Machine busy'],['pain','🤕 Pain']].map(([m,l])=>`<button class="chip" data-ask="${m}" aria-expanded="${ask===m}" onclick="askSwap('${ex.id}','${m}')">${l}</button>`).join('')}</div>${box}`:'');
}
// Gyms often have weak internet: save every drawing once, quietly, the first time the Gym tab opens
let gymPicsAsked=false;
function saveGymPics(){
  if(gymPicsAsked||!navigator.onLine||!navigator.serviceWorker||!navigator.serviceWorker.controller)return;
  gymPicsAsked=true;
  (async()=>{for(const n of GYM_PICS)await fetch(picFile(n));})().catch(()=>{gymPicsAsked=false;});
}
