// ── Theme System ──────────────────────────────────────────────────────────────
const THEME_VARS=['--bg','--card','--border','--muted','--input-bg','--accent','--accent2'];
const THEMES={
  'default':{
    label:'Default',bg:'#0b0e17',accent:'#4ade80',
    emoji:['✨','⭐'],
    vars:{},wm:null
  },
  'fresh-plate':{
    label:'Fresh Plate',bg:'#060f09',accent:'#22c55e',
    emoji:['🥦','🍎'],
    vars:{'--bg':'#060f09','--card':'#0d1d13','--border':'#172e1f','--muted':'#5a7a68','--input-bg':'#040906','--accent':'#22c55e','--accent2':'#86efac'},
    wm:[
      {e:'🥦',x:15,y:48,s:36,o:.07},{e:'🍎',x:120,y:28,s:28,o:.06},
      {e:'🥕',x:208,y:58,s:32,o:.07},{e:'🌽',x:48,y:158,s:34,o:.06},
      {e:'🥝',x:162,y:142,s:26,o:.07},{e:'🫐',x:238,y:168,s:28,o:.06},
      {e:'🍋',x:88,y:232,s:30,o:.07},{e:'🥑',x:198,y:222,s:30,o:.06}
    ]
  },
  'active-life':{
    label:'Active Life',bg:'#0f0804',accent:'#f97316',
    emoji:['🏃','💪'],
    vars:{'--bg':'#0f0804','--card':'#1c1208','--border':'#2e1a08','--muted':'#7a5a3a','--input-bg':'#0a0602','--accent':'#f97316','--accent2':'#fdba74'},
    wm:[
      {e:'🏃',x:10,y:48,s:38,o:.07},{e:'💪',x:138,y:22,s:30,o:.07},
      {e:'🏋️',x:218,y:58,s:32,o:.06},{e:'🧘',x:38,y:160,s:36,o:.07},
      {e:'🚴',x:155,y:148,s:34,o:.06},{e:'⚡',x:242,y:178,s:28,o:.08},
      {e:'🎯',x:98,y:238,s:28,o:.07},{e:'🤸',x:200,y:230,s:30,o:.06}
    ]
  },
  'sunrise-walk':{
    label:'Sunrise',bg:'#0a0901',accent:'#d4a017',
    emoji:['☀️','🌳'],
    vars:{'--bg':'#0a0901','--card':'#171200','--border':'#2a2200','--muted':'#7a6a30','--input-bg':'#070500','--accent':'#d4a017','--accent2':'#fde047'},
    wm:[
      {e:'🌳',x:8,y:46,s:40,o:.07},{e:'☀️',x:198,y:18,s:34,o:.07},
      {e:'🍃',x:108,y:72,s:26,o:.06},{e:'🌿',x:238,y:82,s:28,o:.07},
      {e:'🚶',x:28,y:168,s:36,o:.07},{e:'🌸',x:142,y:158,s:28,o:.06},
      {e:'🦋',x:218,y:172,s:28,o:.07},{e:'🌾',x:78,y:238,s:32,o:.06}
    ]
  },
  'ocean-calm':{
    label:'Ocean',bg:'#010810',accent:'#38bdf8',
    emoji:['🌊','💧'],
    vars:{'--bg':'#010810','--card':'#061525','--border':'#0a2340','--muted':'#3a6a8a','--input-bg':'#010610','--accent':'#38bdf8','--accent2':'#7dd3fc'},
    wm:[
      {e:'🌊',x:5,y:42,s:38,o:.08},{e:'💧',x:158,y:22,s:28,o:.07},
      {e:'🐟',x:208,y:66,s:30,o:.06},{e:'🌿',x:58,y:102,s:28,o:.07},
      {e:'🌊',x:8,y:188,s:36,o:.07},{e:'🫧',x:138,y:162,s:28,o:.06},
      {e:'🐚',x:218,y:188,s:30,o:.07},{e:'🌊',x:68,y:242,s:34,o:.07}
    ]
  },
  'photo-sunrise':{
    label:'Sunrise',bg:'#0a0300',accent:'#ff9f43',photo:'sunrise',
    emoji:['🌅','☀️'],
    vars:{'--bg':'#0a0300','--card':'#1a0800','--border':'rgba(255,100,30,0.15)','--muted':'#8a6050','--input-bg':'#070200','--accent':'#ff9f43','--accent2':'#ffd080','--cal-a':'#ff6348','--cal-b':'#ff9f43'},
    wm:null
  },
  'photo-forest':{
    label:'Forest',bg:'#010801',accent:'#26de81',photo:'forest',
    emoji:['🌲','🌿'],
    vars:{'--bg':'#010801','--card':'#011405','--border':'rgba(40,180,80,0.14)','--muted':'#507860','--input-bg':'#010601','--accent':'#26de81','--accent2':'#9ef5c0','--cal-a':'#20bf6b','--cal-b':'#26de81'},
    wm:null
  },
  'photo-ocean':{
    label:'Ocean',bg:'#000b1a',accent:'#00b4d8',photo:'ocean',
    emoji:['🌊','🐟'],
    vars:{'--bg':'#000b1a','--card':'#001630','--border':'rgba(0,160,220,0.15)','--muted':'#3a6a8a','--input-bg':'#000810','--accent':'#00b4d8','--accent2':'#80d8ff','--cal-a':'#0288d1','--cal-b':'#00b4d8'},
    wm:null
  },
  'photo-midnight':{
    label:'Midnight',bg:'#01000c',accent:'#a29bfe',photo:'midnight',
    emoji:['🌙','✨'],
    vars:{'--bg':'#01000c','--card':'#0a0520','--border':'rgba(140,80,255,0.14)','--muted':'#6050a0','--input-bg':'#010008','--accent':'#a29bfe','--accent2':'#d0b8ff','--cal-a':'#6c5ce7','--cal-b':'#a29bfe'},
    wm:null
  }
};

function _buildWmSVG(items){
  if(!items||!items.length)return null;
  const inner=items.map(it=>`<text x="${it.x}" y="${it.y}" font-size="${it.s}" opacity="${it.o}" font-family="system-ui,sans-serif">${it.e}</text>`).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="260" height="260">${inner}</svg>`;
}

function _drawPhotoTheme(type){
  const cv=document.getElementById('themeBg');
  if(!cv)return;
  cv.width=window.innerWidth;cv.height=window.innerHeight;
  cv.style.display='block';
  const ctx=cv.getContext('2d'),W=cv.width,H=cv.height;
  if(type==='sunrise'){
    const sky=ctx.createLinearGradient(0,0,0,H);
    sky.addColorStop(0,'#040010');sky.addColorStop(0.22,'#200535');sky.addColorStop(0.46,'#780a1c');sky.addColorStop(0.65,'#cc3d00');sky.addColorStop(0.80,'#f07500');sky.addColorStop(1,'#ffc800');
    ctx.fillStyle=sky;ctx.fillRect(0,0,W,H);
    const sy=H*0.68,sx=W*0.5;
    const sun=ctx.createRadialGradient(sx,sy,0,sx,sy,W*0.7);
    sun.addColorStop(0,'rgba(255,235,140,1)');sun.addColorStop(0.04,'rgba(255,195,60,0.95)');sun.addColorStop(0.1,'rgba(255,120,20,0.75)');sun.addColorStop(0.25,'rgba(220,50,0,0.4)');sun.addColorStop(0.55,'rgba(140,15,0,0.15)');sun.addColorStop(1,'rgba(60,0,10,0)');
    ctx.fillStyle=sun;ctx.fillRect(0,0,W,H);
    ctx.save();ctx.globalAlpha=0.18;ctx.fillStyle='#ffe8b0';
    [[0.45,0.22,100,10],[0.72,0.30,80,8],[0.25,0.38,120,9],[0.6,0.44,70,7]].forEach(([cx,cy,rx,ry])=>{ctx.beginPath();ctx.ellipse(W*cx,H*cy,rx,ry,0.08,0,Math.PI*2);ctx.fill();});
    ctx.restore();
    ctx.fillStyle='#080005';ctx.beginPath();ctx.moveTo(0,H*0.84);
    for(let x=0;x<=W;x+=8)ctx.lineTo(x,H*0.84+Math.sin(x*0.04)*6+Math.sin(x*0.09)*3);
    ctx.lineTo(W,H);ctx.lineTo(0,H);ctx.closePath();ctx.fill();
  }else if(type==='forest'){
    const sky=ctx.createLinearGradient(0,0,0,H);
    sky.addColorStop(0,'#d8f2d8');sky.addColorStop(0.12,'#a8d8a8');sky.addColorStop(0.28,'#4fb84f');sky.addColorStop(0.52,'#267a26');sky.addColorStop(0.75,'#0d460d');sky.addColorStop(1,'#020802');
    ctx.fillStyle=sky;ctx.fillRect(0,0,W,H);
    ctx.save();ctx.globalAlpha=0.13;
    for(let i=0;i<9;i++){const rx=W*(0.06+i*0.11),spread=50+i*6;const g=ctx.createLinearGradient(rx,0,rx+spread,H*0.65);g.addColorStop(0,'rgba(230,255,210,0.9)');g.addColorStop(0.5,'rgba(180,235,160,0.35)');g.addColorStop(1,'rgba(100,180,100,0)');ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(rx-4,0);ctx.lineTo(rx+10,0);ctx.lineTo(rx+spread+15,H*0.68);ctx.lineTo(rx+spread-5,H*0.68);ctx.closePath();ctx.fill();}
    ctx.restore();
    ctx.save();ctx.fillStyle='rgba(4,16,4,0.65)';
    for(let i=0;i<12;i++){const tx=W*(0.02+i*0.09),th=H*(0.38+(i%3)*0.1),tw=W*0.07;ctx.beginPath();ctx.moveTo(tx,H);ctx.lineTo(tx-tw*0.45,H-th*0.38);ctx.lineTo(tx-tw*0.3,H-th*0.38);ctx.lineTo(tx-tw*0.55,H-th*0.62);ctx.lineTo(tx-tw*0.38,H-th*0.62);ctx.lineTo(tx,H-th);ctx.lineTo(tx+tw*0.38,H-th*0.62);ctx.lineTo(tx+tw*0.55,H-th*0.62);ctx.lineTo(tx+tw*0.3,H-th*0.38);ctx.lineTo(tx+tw*0.45,H-th*0.38);ctx.closePath();ctx.fill();}
    ctx.restore();
    const mist=ctx.createLinearGradient(0,H*0.72,0,H);mist.addColorStop(0,'rgba(190,240,190,0)');mist.addColorStop(0.5,'rgba(215,245,215,0.28)');mist.addColorStop(1,'rgba(235,255,235,0.55)');ctx.fillStyle=mist;ctx.fillRect(0,H*0.72,W,H*0.28);
  }else if(type==='ocean'){
    const sky=ctx.createLinearGradient(0,0,0,H);sky.addColorStop(0,'#dff2ff');sky.addColorStop(0.18,'#9fd4f0');sky.addColorStop(0.4,'#0096c7');sky.addColorStop(0.58,'#0056a3');sky.addColorStop(0.78,'#00266b');sky.addColorStop(1,'#000b22');ctx.fillStyle=sky;ctx.fillRect(0,0,W,H);
    const hy=H*0.42,sx=W*0.52;const sg=ctx.createRadialGradient(sx,hy-20,0,sx,hy,W*0.6);sg.addColorStop(0,'rgba(255,250,220,1)');sg.addColorStop(0.05,'rgba(255,220,140,0.85)');sg.addColorStop(0.15,'rgba(140,210,255,0.5)');sg.addColorStop(0.4,'rgba(0,140,220,0.2)');sg.addColorStop(1,'rgba(0,60,160,0)');ctx.fillStyle=sg;ctx.fillRect(0,0,W,H);
    ctx.save();ctx.globalAlpha=0.35;ctx.fillStyle='#c8ecff';ctx.fillRect(0,hy-1,W,3);ctx.restore();
    ctx.save();ctx.globalAlpha=0.22;ctx.fillStyle='#b0e8ff';for(let i=0;i<14;i++){const wy=hy+H*(0.04+i*0.065),wx=W*(0.08+(i*0.11)%0.84);ctx.beginPath();ctx.ellipse(wx,wy,18+i*4,2,0.08,0,Math.PI*2);ctx.fill();}ctx.restore();
  }else if(type==='midnight'){
    ctx.fillStyle='#01000c';ctx.fillRect(0,0,W,H);
    [[0.6,0.22,W*0.6,'rgba(80,30,190,0.5)'],[0.28,0.52,W*0.5,'rgba(110,20,150,0.4)'],[0.78,0.68,W*0.45,'rgba(20,10,110,0.38)'],[0.42,0.82,W*0.42,'rgba(50,0,100,0.3)']].forEach(([nx,ny,nr,c])=>{const g=ctx.createRadialGradient(W*nx,H*ny,0,W*nx,H*ny,nr);g.addColorStop(0,c);g.addColorStop(1,'rgba(0,0,20,0)');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);});
    const rng=s=>{let x=Math.sin(s)*10000;return x-Math.floor(x);};
    for(let i=0;i<180;i++){const sx2=rng(i*7.3)*W,sy2=rng(i*11.7)*H,sr=rng(i*3.1)*1.6+0.3,sa=rng(i*5.9)*0.65+0.35;const sg=ctx.createRadialGradient(sx2,sy2,0,sx2,sy2,sr*2.5);sg.addColorStop(0,`rgba(230,220,255,${sa})`);sg.addColorStop(0.4,`rgba(180,160,255,${sa*0.4})`);sg.addColorStop(1,'rgba(80,60,180,0)');ctx.fillStyle=sg;ctx.beginPath();ctx.arc(sx2,sy2,sr*2.5,0,Math.PI*2);ctx.fill();}
    const mx=W*0.74,my=H*0.17;const mg=ctx.createRadialGradient(mx,my,0,mx,my,W*0.44);mg.addColorStop(0,'rgba(210,200,255,0.95)');mg.addColorStop(0.07,'rgba(170,150,255,0.65)');mg.addColorStop(0.18,'rgba(100,75,210,0.3)');mg.addColorStop(0.45,'rgba(50,20,150,0.1)');mg.addColorStop(1,'rgba(10,0,60,0)');ctx.fillStyle=mg;ctx.fillRect(0,0,W,H);
  }
}

function applyTheme(id){
  const theme=THEMES[id]||THEMES['default'];
  const root=document.documentElement;
  const cv=document.getElementById('themeBg');
  THEME_VARS.forEach(v=>root.style.removeProperty(v));
  Object.entries(theme.vars||{}).forEach(([k,v])=>root.style.setProperty(k,v));
  if(theme.photo){
    document.body.classList.add('glass-mode');
    document.body.style.backgroundImage='';
    document.body.style.backgroundSize='';
    document.body.style.backgroundRepeat='';
    _drawPhotoTheme(theme.photo);
  }else{
    document.body.classList.remove('glass-mode');
    if(cv){cv.style.display='none';}
    const svg=_buildWmSVG(theme.wm);
    if(svg){
      document.body.style.backgroundImage=`url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
      document.body.style.backgroundSize='260px 260px';
      document.body.style.backgroundRepeat='repeat';
    }else{
      document.body.style.backgroundImage='';
      document.body.style.backgroundSize='';
      document.body.style.backgroundRepeat='';
    }
  }
  localStorage.setItem(pk('theme'),id);
  renderThemeRow();
}

const GLASS_LEVELS={less:{label:'Less glass',a:.58},medium:{label:'Medium',a:.38},more:{label:'More glass',a:.18}};
function applyGlassLevel(){
  const cur=localStorage.getItem(pk('glass'))||'less';
  const lvl=GLASS_LEVELS[cur]||GLASS_LEVELS.less;
  document.documentElement.style.setProperty('--glass-a',lvl.a);
  renderGlassPicker();
}
function setGlassLevel(id){
  localStorage.setItem(pk('glass'),id);
  applyGlassLevel();
}
function renderGlassPicker(){
  const el=document.getElementById('glassPicker');if(!el)return;
  const cur=localStorage.getItem(pk('glass'))||'less';
  el.innerHTML=Object.entries(GLASS_LEVELS).map(([id,l])=>`<div class="period-btn${id===cur?' active':''}" onclick="setGlassLevel('${id}')">${l.label}</div>`).join('');
}

// Device-wide rather than per profile
const TEXT_SIZES={normal:{label:'Normal',z:1},large:{label:'Large',z:1.15},xlarge:{label:'Extra large',z:1.3}};
function applyTextSize(){
  const cur=localStorage.getItem('text_size')||'normal';
  document.documentElement.style.setProperty('--ui-zoom',TEXT_SIZES[cur].z);
  document.body.classList.toggle('text-big',cur!=='normal');
  document.getElementById('textSizePicker').innerHTML=Object.entries(TEXT_SIZES).map(([id,l])=>`<div class="period-btn${id===cur?' active':''}" onclick="setTextSize('${id}')">${l.label}</div>`).join('');
}
function setTextSize(id){
  localStorage.setItem('text_size',id);
  applyTextSize();
}

function renderThemeRow(){
  const el=document.getElementById('themeRow');if(!el)return;
  const cur=localStorage.getItem(pk('theme'))||'default';
  el.innerHTML=Object.entries(THEMES).map(([id,th])=>{
    const sel=id===cur?'sel':'';
    return `<div class="tt ${sel}" onclick="applyTheme('${id}')">
      <div class="tt-prev" style="background:${th.bg};">
        <span style="filter:drop-shadow(0 1px 2px rgba(0,0,0,.5));line-height:1;">${th.emoji.join(' ')}</span>
        <div class="tt-bar" style="background:${th.accent};"></div>
      </div>
      <div class="tt-tick">✓</div>
      <div class="tt-label" style="background:${th.bg}22;color:${id===cur?th.accent:'var(--muted)'};">${th.label}</div>
    </div>`;
  }).join('');
}

