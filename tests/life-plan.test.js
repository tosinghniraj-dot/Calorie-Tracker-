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
${src('life-more.js')}
${src('period-review.js')}
return{lifeRings,nextAdvice,stepTarget,goodWeeks,moveGoalsOn,GOAL_CHECKS,nextDue,periodOf,periodToReview,reviewsDue};`)(store,()=>'2026-12-31',()=>{});
const none=Array(7).fill({}),fill=e=>Array(7).fill(e);

// Nothing recorded is a dash, never a zero
assert.deepEqual(Object.values(env.lifeRings(none,['faceAm'],[])),[null,null,null,null,null,null]);
const r=env.lifeRings([{bed:'23:00',wake:'06:00',move:'gym',family:true,faceAm:true},{bed:'01:00',wake:'06:00',move:'rest',officeIn:'10:00',officeOut:'19:00'},{},{},{},{},{}],['faceAm'],[{area:'Growth',steps:'a\nb',step:1}]);
assert.deepEqual(r,{Health:60,Work:100,Family:50,Growth:50,Look:50,Money:null});

// Two rest days in a full week of a 5 day target are not a miss
assert.equal(env.lifeRings([...Array(5).fill({move:'gym'}),{move:'rest'},{move:'rest'}],[],[],5).Health,100);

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
// Repeating plans
assert.deepEqual([env.nextDue('2026-12-31','Every month','2026-12-31'),env.nextDue('2027-01-31','Every month','2027-01-31'),env.nextDue('2026-02-12','Every year','2026-12-31'),env.nextDue('2026-12-01','Every week','2026-12-31'),env.nextDue('2028-02-29','Every year','2028-03-01')],
  ['2027-01-31','2027-02-28','2027-02-12','2027-01-05','2029-02-28']);
assert.equal(env.nextDue('2027-06-10','Every month','2027-05-01'),'2027-07-10'); // done early: still the next one
// Review periods
const q=env.periodOf('quarter','2027-02-10');
assert.deepEqual([q.key,q.dates[0],q.dates[89],q.dates.length],['review_quarter:2027-Q1','2027-01-01','2027-03-31',90]);
assert.deepEqual([env.periodOf('month','2026-12-31').key,env.periodOf('month','2028-02-03').dates.length,env.periodOf('quarter','2026-12-31').dates.length],['review_month:2026-12',29,92]);
put('2026-12-24',{move:'gym'});
assert.deepEqual([env.reviewsDue('2026-12-30'),env.reviewsDue('2026-12-31'),env.reviewsDue('2027-01-07'),env.reviewsDue('2027-01-08')],[[],['month'],['month'],[]]); // 7 days logged: not enough for a quarter
store['review_month:2026-12']='{"keep":"x"}';
assert.deepEqual(env.reviewsDue('2027-01-02'),[]);
console.log('ok');
