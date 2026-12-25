// ── Backup & Restore ──────────────────────────────────────────────────────────
// The main profile's keys have no prefix; every other profile's start with "p:<name>:"
function saveBackupFile(label,profile,include){
  const data={};
  for(let i=0;i<localStorage.length;i++){
    const key=localStorage.key(i);
    if(include(key))data[key]=localStorage.getItem(key);
  }
  const payload=JSON.stringify({version:'4.6',profile,date:today(),data},null,2);
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([payload],{type:'application/json'}));
  a.download='calorie-backup-'+label+'-'+today()+'.json';
  a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),2000);
}
function backupAllProfiles(){
  saveBackupFile('all-profiles','default',()=>true);
}
function backupThisProfile(){
  const prefix='p:'+activeProfile+':';
  saveBackupFile(activeProfile,activeProfile,key=>activeProfile==='default'?!key.startsWith('p:'):key.startsWith(prefix));
}

// One line per profile that has data in the file, e.g. "Wife: 12 days of meals"
function describeBackup(bk){
  const names=[...new Set([bk.profile,...JSON.parse(bk.data.profiles||'[]')])];
  return names.map(name=>{
    const prefix=name==='default'?'':'p:'+name+':';
    const keys=Object.keys(bk.data).filter(k=>prefix?k.startsWith(prefix):!k.startsWith('p:'));
    if(!keys.length)return null;
    const days=keys.filter(k=>k.startsWith(prefix+'day:')&&bk.data[k].includes('"name"')).length;
    return (name==='default'?'Me':name)+': '+days+' day'+(days===1?'':'s')+' of meals';
  }).filter(Boolean).join('\n');
}

// Writes every record or, if the phone runs out of space part-way, none of them
function writeBackupRecords(records){
  const before=Object.keys(records).map(k=>[k,localStorage.getItem(k)]);
  try{
    Object.entries(records).forEach(([k,v])=>localStorage.setItem(k,v));
  }catch(err){
    before.forEach(([k])=>localStorage.removeItem(k));
    before.forEach(([k,v])=>{if(v!==null)localStorage.setItem(k,v);});
    throw new Error('not enough storage space. Nothing was changed.');
  }
}

function handleRestore(input){
  const file=input.files[0];if(!file)return;
  const reader=new FileReader();
  reader.onload=function(e){
    try{
      const bk=JSON.parse(e.target.result);
      if(!bk.data||!bk.profile)throw new Error('this is not a Calorie Tracker backup.');
      const summary=describeBackup(bk);
      if(!confirm('Restore backup from '+bk.date+'?\n\n'+summary+'\n\nFor these profiles, the file replaces the weight and health logs, recipes, goals, products, settings, and the meals and My Day entries on the same days. Other days stay.'))return;
      // The file may hold a different profile list, so keep the profiles already on this device
      const profiles=[...new Set([...getProfiles(),...JSON.parse(bk.data.profiles||'[]'),bk.profile])];
      writeBackupRecords({...bk.data,profiles:JSON.stringify(profiles)});
      activeProfile=bk.profile;
      applyTheme(localStorage.getItem(pk('theme'))||'default');applyGlassLevel();applyTextSize();
      loadGoals();loadReminders();renderProfiles();renderDay();renderRecent();updateProfilePill();
      alert('✅ Restore complete!\n\n'+summary);
    }catch(err){alert('❌ Could not restore: '+(err instanceof SyntaxError?'this file is damaged or not a backup.':err.message));}
  };
  reader.readAsText(file);
  input.value='';
}
