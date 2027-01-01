// Run: node tests/my-day.test.js
process.env.TZ='Asia/Kolkata';
const fs=require('fs'),assert=require('assert');
const src=f=>fs.readFileSync(__dirname+'/../js/'+f,'utf8');
const load=(code,name)=>new Function("const today=()=>'2026-12-31';"+code+';return '+name)();
const isoDate=load(src('core.js').match(/const isoDate=.*/)[0],'isoDate');
const sleepMinutes=load(src('my-day.js'),'sleepMinutes');

assert.equal(isoDate(new Date('2026-12-24T23:30:00Z')),'2026-12-25'); // 5:00 am in India
assert.equal(isoDate(new Date('2026-12-25T18:00:00Z')),'2026-12-25'); // 11:30 pm in India
assert.equal(sleepMinutes({bed:'23:00',wake:'06:00'}),420);
assert.equal(sleepMinutes({bed:'01:15',wake:'08:30',awake:45}),390);
assert.equal(sleepMinutes({bed:'23:00'}),null);
assert.equal(sleepMinutes({bed:'23:00',wake:'23:30',awake:90}),0);
const office=load(src('my-day.js'),'officeTime');
assert.deepEqual(office({officeIn:'09:30',officeOut:'19:00'}),{gross:570,rest:60,net:510}); // 1 hour lunch by default
assert.deepEqual(office({officeIn:'09:30',officeOut:'19:00',lunch:120,brk:30}),{gross:570,rest:150,net:420});
assert.deepEqual(office({officeIn:'09:30',officeOut:'10:00'}),{gross:30,rest:30,net:0});
assert.equal(office({officeIn:'09:30',officeOut:'13:30',lunch:0}).net,240); // lunch unticked
assert.equal(office({officeIn:'09:30'}),null);
assert.equal(office({officeIn:'09:30',officeOut:'06:30'}),null); // AM and PM mixed up
const weekDates=load('const isoDate='+isoDate+';'+src('gym.js')+';'+src('reports.js'),'weekDates');
assert.deepEqual([weekDates('2026-12-27')[0],weekDates('2026-12-27')[6]],['2026-12-21','2026-12-27']); // Sunday ends its week
assert.equal(weekDates('2027-01-01')[0],'2026-12-28');
const gym=new Function("const today=()=>'2026-12-31',pk=k=>k,store={},localStorage={getItem:k=>store[k]||null},getList=k=>store[k]||[];"+src('gym-data.js')+src('gym-guide-data.js')+src('gym-guide.js')+src('gym-sets.js')+src('gym.js')+';return{swapOptions,GYM_GUIDE,GYM_PICS,picFile,store,planSets,GYM_GOALS,suggestPicks,standardChart,getChart,fmtSet}')();
const chart=gym.standardChart(),item=n=>chart.find(e=>e.name===n),G=gym.GYM_GOALS,bench=item('Barbell bench press');
const plan=(n,last,g='fit',hold)=>gym.planSets(item(n),last,G[g],2.5,hold).map(r=>[r.kg,r.reps].join('x')).join(' ');
const did=(kgs,reps,n=3)=>({sets:n,reps,kg:Math.max(...kgs),rows:kgs.map((kg,i)=>({kg,reps,...(i<n&&{ok:1})}))});
assert.equal(plan('Lat pulldown',did([20,30,40],10)),'20x12 30x12 40x12'); // reps missed: same weight again
assert.equal(plan('Lat pulldown',did([20,30,40],12)),'20x12 30x12 42.5x12'); // every set done: one step more
assert.equal(plan('Lat pulldown',did([20,30,40],12),'fit',true),'20x12 30x12 40x12'); // tired: hold
assert.equal(plan('Lat pulldown',{...did([20,30,40],12,1),kg:20}),'20x12 30x12 40x12'); // only the light set done: the weight doesn't drop
assert.equal(plan('Lat pulldown',{sets:3,reps:8,kg:25}),'12.5x12 17.5x12 25x12'); // an entry from before v5.6
assert.equal(plan('Barbell bench press',did([20,20,22.5],10)),'20x12 20x12 22.5x12'); // never below the bar
assert.equal(plan('Lat pulldown',did([20,30,40],8),'strong'),'20x8 30x8 42.5x8');
assert.equal(plan('Deadlift'),'x6 x6 x6'); // the exercise's own range wins over 12
assert.equal(plan('Push-ups',{sets:3,reps:12,kg:null}),'x13 x13 x13');
assert.equal(plan('Plank',{sets:3,reps:30,kg:null}),'x35 x35 x35');
assert.equal(plan('Treadmill walk',{sets:1,reps:10,kg:null}),'x12');
for(const d of['chest','back','shoulders','arms','legs','core','cardio'])for(const l of[1,2,3])assert.equal(new Set(gym.suggestPicks(chart.filter(e=>e.day===d),l)).size,5);
assert.deepEqual(gym.suggestPicks(chart.filter(e=>e.day==='chest'),1).slice(0,3).map(id=>chart.find(e=>e.id===id).name),['Chest press machine','Push-ups','Dumbbell bench press']);
for(const e of chart)assert(gym.GYM_GUIDE[e.name],e.name+' has no guide');
for(const n of gym.GYM_PICS)assert(chart.some(e=>e.name===n)&&fs.existsSync(__dirname+'/../'+gym.picFile(n)),n);
const swaps=(n,joint,used=[])=>gym.swapOptions(item(n),chart.filter(e=>e.day===item(n).day),used,joint).map(e=>e.name);
assert(swaps('Chest press machine','').length===3&&swaps('Chest press machine','').every(n=>gym.GYM_GUIDE[n].gear!=='m'));
assert(!swaps('Chest press machine','',[item('Push-ups').id]).includes('Push-ups')); // already in today's list
for(const e of chart)for(const j of'sewnbhk')assert(swaps(e.name,j).every(n=>!gym.GYM_GUIDE[n].joints.includes(j))); // pain: never load that joint
assert(swaps('Barbell squat','k').includes('Hip thrust'));
assert.deepEqual(swaps('Barbell bench press','s'),[]); // every chest exercise loads the shoulder
gym.store.gym_chart=[{...bench,hi:10},{...bench,id:'x123',hi:10}];
assert.deepEqual(gym.getChart().map(e=>e.hi),[12,10]); // an old stored chart gets 12 reps; the user's own exercise keeps its range
assert.equal(gym.fmtSet({unit:'reps',...did([20,30,40],12)}),'3×12 @ 20 → 30 → 40 kg');
const move=load(src('gym.js'),'movementFor');
assert.deepEqual([move(['Gym']),move(['Walking']),move(['Walking'],'rest'),move(['Running'],'light')],['gym','light','rest','gym']);
assert.equal(move([],'gym'),undefined); // last set deleted: the tick goes too
assert.equal(move([],'rest'),'rest');
const gymMin=load(src('my-day.js')+src('gym.js'),'gymMinutes');
assert.deepEqual([gymMin({in:'18:30',out:'19:45'}),gymMin({in:'23:30',out:'00:30'}),gymMin({in:'18:30'}),gymMin({in:'06:30',out:'19:45'})],[75,60,null,null]); // the last one mixes up AM and PM
{
const bal=new Function("const isoDate=d=>d.toISOString().slice(0,10),today=()=>'2026-12-31',document={addEventListener(){}};"+src('gym-guide-data.js')+src('gym-balance.js')+';return{MUSCLES,GYM_GUIDE,muscleDays,nextParts,realUsual}')();
const did=(date,name,day,sets=3,id=name)=>({date,name,day,sets,id,unit:'reps'}),at=(log,end='2026-12-31')=>Object.fromEntries(bal.muscleDays(log,end).map((d,i)=>[bal.MUSCLES[i].name,d.length]));
const names=new Set(Object.values(bal.GYM_GUIDE).flatMap(g=>g.main));
bal.MUSCLES.forEach(m=>m.of.forEach(x=>assert(names.has(x),x))); // a muscle renamed in the guide must not drop out silently
let wk=at([did('2026-12-25','Barbell bench press','chest'),did('2026-12-24','Barbell bench press','chest')]);
assert.deepEqual([wk.Chest,wk.Triceps,wk.Back],[1,0,0]); // 24 Dec is outside 7 days; 3 helping sets are not enough
wk=at([did('2026-12-30','Barbell bench press','chest'),did('2026-12-30','Chest press machine','chest')]);
assert.deepEqual([wk.Chest,wk.Triceps],[1,1]);
assert.equal(at([did('2026-12-30','Rear delt fly','shoulders'),did('2026-12-30','Face pull','shoulders')]).Back,0);
assert.equal(at([did('2026-12-30','My own row','back')]).Back,1);
const nx=log=>bal.nextParts(bal.muscleDays(log,'2026-12-31'),'2026-12-31');
assert(!nx([did('2026-12-30','Barbell bench press','chest')]).includes('chest')); // recovers first
assert.equal(nx([did('2026-12-26','Barbell bench press','chest')]).length,2);
const month=['2026-12-01','2026-12-09','2026-12-17','2026-12-25'].flatMap((d,i)=>['a','b','c','d',i<2?'e':'f',...(i?[]:['g'])].map(x=>did(d,x,'chest')));
const ch='abcdefgh'.split('').map(id=>({id}));
assert.deepEqual(bal.realUsual(month,'chest',ch,'2026-12-31'),['a','b','c','d','e','f']);
assert.equal(bal.realUsual(month,'chest',ch,'2026-12-27'),null); // not a month yet
assert.equal(bal.realUsual(month,'back',ch,'2026-12-31'),null);
}
const body=new Function("const today=()=>'2026-12-31',document={addEventListener(){}};"+src('gym-body.js')+';return{bodyFat,readingNear,validPhoto}')();
assert.equal(body.bodyFat({gender:'Male',height:178,waist:96,neck:50}),15.7);
assert.equal(body.bodyFat({gender:'Female',height:165,waist:74,neck:32,hip:98}),28.4);
assert.deepEqual([body.bodyFat({gender:'Female',height:165,waist:74,neck:32}),body.bodyFat({gender:'Other',height:165,waist:74,neck:32,hip:98}),body.bodyFat({gender:'Male',height:178,waist:36,neck:38})],[null,null,null]);
const sizes=[{date:'2026-12-01',v:94},{date:'2026-12-29',v:92}];
assert.deepEqual(['2026-12-05','2026-12-31','2026-12-15'].map(d=>body.readingNear(sizes,d)),[94,92,null]); // none within a week: blank, not a guess
assert.deepEqual([{type:'front',date:'2026-12-01',data:'data:image/jpeg;base64,AA'},{type:'constructor',date:'2026-12-01',data:'data:image/jpeg;base64,AA'},{type:'front',date:'x',data:'data:image/jpeg;base64,AA'},{type:'front',date:'2026-12-01',data:'https://a.b/c.jpg'},null].map(body.validPhoto),[true,false,false,false,false]);
const latest=load(src('profile.js').match(/const latestReading=.*/)[0],'latestReading');
assert.equal(latest([{date:'2026-12-20',v:1},{date:'2026-12-01',v:2}]).v,1); // an old reading typed in later is not the latest
assert.equal(latest([{date:'2026-12-20',v:1},{date:'2026-12-20',v:2}]).v,2);
// Grade: only finished days count, and an empty week has no grade
const day=ds=>({'2026-12-28':{a:[{cal:2000}]},'2026-12-30':{a:[{cal:300}]}})[ds]||{};
const stats=new Function('getDayData','getGoals','getWater','waterGoal','today','avgOf',src('progress.js')+';return getWeeklyReportStats')(day,()=>({cal:2000}),()=>8,()=>8,()=>'2026-12-30',a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:null);
const wk=weekDates('2026-12-30');
assert.deepEqual([stats(wk).doneDays,stats(wk).loggedDays,stats(wk).score],[2,1,85]);
assert.equal(stats(weekDates('2026-12-15')).score,null);
console.log('ok');
