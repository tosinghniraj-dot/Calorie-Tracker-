// Run: node tests/my-day.test.js
process.env.TZ='Asia/Kolkata';
const fs=require('fs'),assert=require('assert');
const src=f=>fs.readFileSync(__dirname+'/../js/'+f,'utf8');
const load=(code,name)=>new Function(code+';return '+name)();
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
const weekDates=load('const isoDate='+isoDate+';'+src('gym.js')+';'+src('life.js'),'weekDates');
assert.deepEqual([weekDates('2026-12-27')[0],weekDates('2026-12-27')[6]],['2026-12-21','2026-12-27']); // Sunday ends its week
assert.equal(weekDates('2027-01-01')[0],'2026-12-28');
const next=load(src('gym.js'),'nextTarget'),bench={sets:3,lo:6,hi:10,unit:'reps'};
assert.deepEqual(next(bench,{sets:3,reps:8,kg:20},2.5),{sets:3,reps:9,kg:20});
assert.deepEqual(next(bench,{sets:3,reps:10,kg:20},2.5),{sets:3,reps:6,kg:22.5}); // top of the range: add weight
assert.deepEqual(next(bench,{sets:3,reps:10,kg:20},2.5,true),{sets:3,reps:10,kg:20}); // tired: hold
assert.equal(next(bench,{sets:3,reps:10,kg:null},2.5).kg,null); // bodyweight only gains reps
console.log('ok');
