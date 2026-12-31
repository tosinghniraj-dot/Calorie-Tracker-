// Run: node tests/life-plan.test.js
process.env.TZ='Asia/Kolkata';
const fs=require('fs'),assert=require('assert');
const src=f=>fs.readFileSync(__dirname+'/../js/'+f,'utf8');
const store={};
const env=new Function('store','today','setInterval',`
const pk=k=>k,localStorage={getItem:k=>store[k]??null,setItem:(k,v)=>{store[k]=v}},toast=()=>{},showSaveDot=()=>{};
const getList=k=>JSON.parse(store[k]||'[]'),saveList=(k,l)=>{store[k]=JSON.stringify(l)};
${src('core.js').match(/const isoDate=.*/)[0]}
${src('gym.js').match(/const weekdayIndex=.*|function weekdayIndex.*/)[0]}
${src('reports.js').match(/function weekDates[\s\S]*?\n}/)[0]}
${src('reports.js').match(/const plural=.*/)[0]}
${src('reports.js').match(/const avgOf=.*/)[0]}
${src('my-day.js')}
const LIFE_LISTS={};
${src('life-plan.js')}
return{lifeRings,nextAdvice,stepTarget,goodWeeks,moveGoalsOn,GOAL_CHECKS};`)(store,()=>'2026-12-31',()=>{});
const none=Array(7).fill({}),fill=e=>Array(7).fill(e);

// Nothing recorded is a dash, never a zero
assert.deepEqual(Object.values(env.lifeRings(none,['faceAm'],[])),[null,null,null,null,null,null]);
const r=env.lifeRings([{bed:'23:00',wake:'06:00',move:'gym',family:true,faceAm:true},{bed:'01:00',wake:'06:00',move:'rest',officeIn:'10:00',officeOut:'19:00'},{},{},{},{},{}],['faceAm'],[{area:'Growth',steps:'a\nb',step:1}]);
assert.deepEqual(r,{Health:50,Work:100,Family:50,Growth:50,Look:50,Money:null});

const say=days=>env.nextAdvice(days,'23:00').act;
assert.match(say(none),/Fill in My Day/);
const lateDay={officeIn:'10:00',officeOut:'20:45',bed:'00:30',wake:'06:00',move:'gym',family:true};
assert.match(say(fill(lateDay)),/closing work by 7:30/);
assert.match(say(fill({bed:'00:30',wake:'06:00',move:'gym',family:true})),/in bed by 11:00/);
assert.match(say(fill({bed:'22:30',wake:'06:00',move:'rest',family:true})),/short session/);
assert.match(say(fill({bed:'22:30',wake:'06:00',move:'gym'})),/family/);
assert.match(say(fill({bed:'22:30',wake:'06:00',move:'gym',family:true})),/same plan/);

const t=(check,s)=>env.stepTarget({check},s);
assert.deepEqual([t('Leave office by','Leave by 7:30 pm'),t('Leave office by','by 7'),t('Reach office by','10.30'),t('Reach office by','12 am'),t('Reach office by','early'),t('Gym days a week','4 days'),t('Average sleep hours','6.5 hours')],[1170,1140,630,0,null,4,6.5]);

// 2026-12-31 is a Thursday: the last two finished weeks start on the 14th and 21st
const put=(d,e)=>{store['myday:'+d]=JSON.stringify(e);};
['14','15','16','21','22','23'].forEach(d=>put('2026-12-'+d,{move:'gym'}));
const goal={status:'Active',name:'Gym',steps:'3 days\n4 days',check:'Gym days a week',since:'2026-12-14'};
assert.equal(env.goodWeeks(goal),2);
store.life_goals=JSON.stringify([goal,{...goal,status:'Paused'}]);
env.moveGoalsOn();env.moveGoalsOn();
const after=JSON.parse(store.life_goals);
assert.deepEqual([after[0].step,after[0].since,after[1].step],[1,'2026-12-28',undefined]); // one step only, and a paused goal stays
assert.equal(env.goodWeeks({...goal,since:'2026-12-28'}),0); // this week is not finished
assert.equal(env.GOAL_CHECKS['Reach office by'](fill({}),600),null); // no entries: neither good nor bad
console.log('ok');
