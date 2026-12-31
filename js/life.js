// ── Life tab: top 3 for tomorrow, follow-ups, and the shared list editor ──────
// Each list below gets the same add/edit form; life-plan.js adds goals and apps, grooming.js the habit and product lists in Settings.
// fields: [key, label, input type, choices]; the first status is the default and the last means finished
const LIFE_LISTS={
  followups:{one:'follow-up',tick:true,fields:[['name','What','text'],['due','Due','date'],['note','Note','text']],statuses:['To do','Done'],
    line:x=>[x.due&&(x.status==='To do'&&x.due<today()?'overdue since ':'due ')+shortDateY(x.due)]},
};
const shortDateY=ds=>new Date(ds+'T12:00:00').toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'});

// A list with defaults shows them until the user first changes something
function getLifeList(k){return localStorage.getItem(pk(k))===null?LIFE_LISTS[k].defaults||[]:getList(k);}
function renderLifeList(k,edit=-1){
  const cfg=LIFE_LISTS[k],list=getLifeList(k),cur=list[edit]||{};
  const finished=x=>x.status===cfg.statuses[cfg.statuses.length-1];
  const rows=list.map((x,i)=>({x,i})).sort((a,b)=>finished(a.x)-finished(b.x)||(a.x.due||'9').localeCompare(b.x.due||'9'));
  document.getElementById('list-'+k).innerHTML=
    (rows.map(({x,i})=>`<div class="life-row${finished(x)?' finished':''}">${cfg.tick?`<button class="tick${finished(x)?' on':''}" aria-pressed="${finished(x)}" aria-label="Done: ${esc(x.name)}" onclick="cycleLifeStatus('${k}',${i})"></button>`:(cfg.icon?.(x)||x.icon)?`<span class="life-pic">${esc(cfg.icon?.(x)||x.icon)}</span>`:''}<div class="life-main"><div class="life-name">${esc(x.name)}</div><div class="life-sub">${[...cfg.line(x),x.note].filter(Boolean).map(esc).join(' · ')}</div>${cfg.extra?.(x,i)||''}</div>
      ${cfg.statuses.length===2&&cfg.statuses[0]==='On'?`<label class="toggle"><input type="checkbox" aria-label="${esc(x.name)}"${x.status==='On'?' checked':''} onchange="cycleLifeStatus('${k}',${i})"><span class="tslider"></span></label>`:cfg.tick?'':`<button class="btn-sm" onclick="cycleLifeStatus('${k}',${i})" title="Tap to change">${esc(x.status)}</button>`}<button class="life-icon" aria-label="Edit" onclick="renderLifeList('${k}',${i})">✏️</button><button class="life-icon" aria-label="Delete" onclick="delLifeItem('${k}',${i})">✕</button></div>`).join('')||`<div class="empty">No ${cfg.one}s yet</div>`)+
    `<details class="life-form"${edit>=0?' open':''}><summary>${edit>=0?'Edit':'+ Add'} ${cfg.one}</summary>
      ${cfg.fields.map(([f,label,type,choices])=>`<label>${label}${type==='select'?`<select data-f="${f}">${choices.map(c=>`<option value="${c}"${c===(cur[f]||'')?' selected':''}>${c||'Not set'}</option>`).join('')}</select>`:type==='textarea'?`<textarea rows="4" data-f="${f}" maxlength="600">${esc(cur[f]||'')}</textarea>`:`<input type="${type}" data-f="${f}" maxlength="200" value="${esc(cur[f]||'')}">`}</label>`).join('')}
      <button class="btn-p" onclick="saveLifeItem('${k}',${edit})">Save</button></details>`;
  if(cfg.after)cfg.after();
}
function saveLifeItem(k,edit){
  const cfg=LIFE_LISTS[k],list=getLifeList(k),item={...(list[edit]||{id:'x'+Date.now(),status:cfg.statuses[0]})};
  document.querySelectorAll(`#list-${k} [data-f]`).forEach(el=>{item[el.dataset.f]=el.value.trim();});
  const wrong=item.name?cfg.invalid?.(item):'Enter a name';
  if(wrong){toast(wrong);return;}
  cfg.prepare?.(item,list[edit]);
  const msg=cfg.check&&edit<0?cfg.check(item,list):'';
  if(edit>=0)list[edit]=item;else list.push(item);
  saveList(k,list);renderLifeList(k);renderGoalAlerts();toast(msg||'Saved');
}
function cycleLifeStatus(k,i){
  const cfg=LIFE_LISTS[k],s=cfg.statuses,list=getLifeList(k);
  const next=s[(s.indexOf(list[i].status)+1)%s.length];
  if(cfg.max?.[0]===next&&list.filter(x=>x.status===next).length>=cfg.max[1]){toast(`${cfg.max[1]} are already in ${next}. Finish one first`);return;}
  list[i].status=next;
  saveList(k,list);renderLifeList(k);renderGoalAlerts();
}
function delLifeItem(k,i){
  const list=getLifeList(k);
  if(!confirm('Delete "'+list[i].name+'"?'))return;
  list.splice(i,1);saveList(k,list);renderLifeList(k);renderGoalAlerts();
}

// Reminders for the Today tab. Private ones stay out of Save as JPG, as they can name health appointments
function getLifeAlerts(){
  const t=today();
  if(currentDate!==t)return[];
  const alerts=[];
  const due=getList('followups').filter(x=>x.status==='To do'&&x.due&&x.due<=t).map(x=>x.name);
  if(due.length)alerts.push({id:'followup',icon:'📌',title:due.length===1?'Follow-up due':due.length+' follow-ups due',text:due.map(esc).join(', '),private:true});
  const old=expiringProducts();
  if(old.length)alerts.push({id:'expiry',icon:'🧴',title:'Check product expiry',text:old.map(x=>esc(x.name)+' ('+shortDateY(x.expires)+')').join(', '),private:true});
  const groom=overdueGrooming();
  if(groom.length)alerts.push({id:'groom',icon:'✂️',title:'Grooming due',text:groom.map(x=>esc(x.name)).join(', '),private:true});
  if(weekdayIndex(t)===6&&!localStorage.getItem(pk('review:'+weekDates(t)[0])))alerts.push({id:'review',icon:'🗓️',title:'Weekly review',text:'Your numbers are ready in Reports, under Weekly. Add one win, one problem and one next step.',private:true});
  return alerts.filter(a=>localStorage.getItem(pk('alert_off_'+a.id))!==t);
}

// ── Top 3: written on the Life tab for tomorrow, ticked on the Today tab ───────
const getTop3=ds=>getList('top3:'+ds);
function renderTop3Edit(){
  const d=new Date();d.setDate(d.getDate()+1);
  const ds=isoDate(d),list=getTop3(ds);
  // The date is fixed when drawn, so a plan typed just after midnight still goes to the day it was meant for
  document.getElementById('top3Edit').innerHTML=`<div class="md-note">For ${fmt(ds)}</div>`+[0,1,2].map(i=>`<label>${i+1}<input type="text" maxlength="120" value="${esc(list[i]?.t||'')}" onchange="saveTop3('${ds}',${i},this.value)"></label>`).join('');
}
function saveTop3(ds,i,val){
  const saved=getTop3(ds),list=[0,1,2].map(n=>saved[n]||{t:'',done:false});
  list[i]={t:val.trim(),done:false};
  if(list.some(x=>x.t))saveList('top3:'+ds,list);else localStorage.removeItem(pk('top3:'+ds));
  showSaveDot();renderTop3();
}
function toggleTop3(i){
  const list=getTop3(currentDate);list[i].done=!list[i].done;
  saveList('top3:'+currentDate,list);renderTop3();
  document.querySelector(`[data-top="${i}"]`).focus({preventScroll:true});
}
function renderTop3(){
  const rows=getTop3(currentDate).map((x,i)=>({...x,i})).filter(x=>x.t);
  document.getElementById('top3Card').hidden=!rows.length;
  document.getElementById('top3Today').innerHTML=rows.map(x=>`<div class="life-row${x.done?' finished':''}"><button class="tick${x.done?' on':''}" data-top="${x.i}" aria-pressed="${x.done}" aria-label="Done: ${esc(x.t)}" onclick="toggleTop3(${x.i})"></button><div class="life-main"><div class="life-name">${esc(x.t)}</div></div></div>`).join('');
}
