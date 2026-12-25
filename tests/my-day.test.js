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
console.log('ok');
