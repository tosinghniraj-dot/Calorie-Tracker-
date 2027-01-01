const CACHE = 'calorie-tracker-v68';
const PICS = 'gym-pics-1'; // drawings never change, so they are kept between releases
const ASSETS = ['./','./index.html','./manifest.json','./icon.svg','./css/app.css','./js/data.js','./js/core.js','./js/today.js','./js/food-log.js','./js/reports.js','./js/body.js','./js/settings.js','./js/insights.js','./js/records.js','./js/theme.js','./js/backup.js','./js/reminders.js','./js/progress.js','./js/planner-share.js','./js/recipes-streaks.js','./js/copy-and-download.js','./js/barcode.js','./js/goal-alerts.js','./js/my-day.js','./js/gym-data.js','./js/gym-guide-data.js','./js/gym-guide.js','./js/gym-sets.js','./js/gym.js','./js/gym-body.js','./js/gym-balance.js','./js/life.js','./js/grooming.js','./js/life-plan.js','./js/life-more.js','./js/period-review.js','./js/profile.js','./js/weekly-pdf.js','./js/init.js','./js/vendor/zxing.min.js'];
const localDate = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); };

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS.map(u => new Request(u, {cache: 'reload'})))));
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE && k !== PICS && k !== 'ct-settings' && k !== 'ct-fired').map(k => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('message', e => {
  if(e.data && e.data.type==='SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(clients.matchAll({type:'window',includeUncontrolled:true}).then(list=>{
    for(const c of list){if(c.url&&'focus' in c)return c.focus();}
    if(clients.openWindow)return clients.openWindow('./');
  }));
});

// ── Periodic Background Sync: fires hourly even when app is closed ────────────
const SW_MORNING_MSGS=[
  'Rise and shine! Drink a glass of water first thing — your body will thank you.',
  'New day, new energy! Set one small intention for today and own it.',
  'Good morning! Take a deep breath, stretch a little — the day is yours.',
  'Start strong! Log your meals today and stay on track with your health goals.',
  'You woke up — that\'s step one! Make today count, one healthy choice at a time.',
  'Morning glow! Eat a good breakfast, move your body, drink your water.',
  'Every morning is a fresh start. What one healthy thing will you do today?',
  'Good morning! A healthy day starts with a healthy morning routine.',
];

async function swGetSettings(){
  try{
    const c=await caches.open('ct-settings');
    const r=await c.match('/sw-settings');
    if(!r)return null;
    return await r.json();
  }catch(e){return null;}
}

async function swFiredToday(key){
  try{
    const c=await caches.open('ct-fired');
    const r=await c.match('/'+key);
    if(!r)return false;
    const d=await r.json();
    return d.date===localDate();
  }catch(e){return false;}
}

async function swMarkFired(key){
  try{
    const c=await caches.open('ct-fired');
    await c.put('/'+key,new Response(JSON.stringify({date:localDate()}),{headers:{'Content-Type':'application/json'}}));
  }catch(e){}
}

async function doPeriodicCheck(){
  const s=await swGetSettings();
  if(!s||!s.notif)return;
  const now=new Date();
  const nowMins=now.getHours()*60+now.getMinutes();
  // Fire if within 25-minute window of scheduled time (handles hourly PBS drift)
  function inWindow(hhmm){
    if(!hhmm)return false;
    const[h,m]=hhmm.split(':').map(Number);
    const diff=nowMins-(h*60+m);
    return diff>=0&&diff<=25;
  }
  const idx=Math.floor((now.getDate()+now.getMonth())%SW_MORNING_MSGS.length);
  const tasks=[
    {key:'bf',time:s.bf||'08:00',title:'🌅 Breakfast time!',body:'Log your breakfast to stay on track.',on:true},
    {key:'lu',time:s.lu||'13:00',title:'☀️ Lunch time!',body:'Time to log your lunch.',on:true},
    {key:'dn',time:s.dn||'20:00',title:'🌙 Dinner time!',body:'Log your dinner for the day.',on:true},
    {key:'mo',time:s.mo||'06:30',title:'🌞 Good morning!',body:SW_MORNING_MSGS[idx],on:!!s.morning},
    {key:'ex',time:s.ex,title:'🏃 Exercise time!',body:'Time for your workout! Even 20 min makes a big difference.',on:!!s.exercise},
    {key:'sl',time:s.sl,title:'🌛 Wind down time',body:'Time to put the phone away and prepare for sleep. Aim for 7–8 hours!',on:!!s.sleep},
  ];
  for(const t of tasks){
    if(!t.on||!inWindow(t.time))continue;
    if(await swFiredToday(t.key))continue;
    await swMarkFired(t.key);
    await self.registration.showNotification(t.title,{
      body:t.body,icon:'./icon.svg',badge:'./icon.svg',vibrate:[200,100,200],tag:t.key
    });
  }
}

self.addEventListener('periodicsync',e=>{
  if(e.tag==='check-reminders')e.waitUntil(doPeriodicCheck());
});

self.addEventListener('fetch', e => {
  // Offline, the index.html fallback below would look like a product answer
  if (new URL(e.request.url).hostname.endsWith('openfoodfacts.org')) return;
  if (new URL(e.request.url).pathname.includes('/img/gym/')) {
    e.respondWith(caches.open(PICS).then(async c => {
      const saved = await c.match(e.request);
      if (saved) return saved;
      const res = await fetch(e.request);
      if (res.status === 200 && (res.headers.get('content-type') || '').startsWith('image/')) c.put(e.request, res.clone());
      return res;
    }));
    return;
  }
  // Hosting lets browsers reuse files for minutes; no-cache asks the server first, so a release never mixes old and new files
  const own = e.request.method === 'GET' && new URL(e.request.url).origin === location.origin;
  e.respondWith(
    (own ? fetch(e.request, {cache: 'no-cache'}) : fetch(e.request)).then(res => {
      // Sign-in expired: our own file came back as the login page of another site, so use the saved copy
      if (res.type === 'opaque' && new URL(e.request.url).origin === location.origin) throw new Error('signed out');
      if (res && res.status === 200 && e.request.method === 'GET') {
        const clone = res.clone();
        caches.open(CACHE).then(c => c.put(e.request, clone));
      }
      return res;
    }).catch(() =>
      caches.match(e.request).then(cached => cached || caches.match('./index.html'))
    )
  );
});
