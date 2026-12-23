// ── Barcode Scanner ───────────────────────────────────────────────────────────
const BARCODE_FORMATS=['ean_13','ean_8','upc_a'];
let scanStream=null,scanSession=0;

function setScanStatus(msg){document.getElementById('scanStatus').textContent=msg;}

function loadZXing(){
  if(window.ZXing)return Promise.resolve();
  return new Promise((resolve,reject)=>{
    const s=document.createElement('script');
    s.src='./js/vendor/zxing.min.js';
    s.onload=resolve;
    s.onerror=()=>{s.remove();reject(new Error('Scanner could not load'));};
    document.head.appendChild(s);
  });
}

// Returns async video => barcode string or null
async function makeBarcodeReader(){
  if('BarcodeDetector' in window){
    const have=await BarcodeDetector.getSupportedFormats();
    if(have.includes('ean_13')){
      const det=new BarcodeDetector({formats:BARCODE_FORMATS.filter(f=>have.includes(f))});
      return async video=>{const hits=await det.detect(video);return hits.length?hits[0].rawValue:null;};
    }
  }
  await loadZXing();
  const F=ZXing.BarcodeFormat;
  const reader=new ZXing.MultiFormatReader();
  reader.setHints(new Map([[ZXing.DecodeHintType.POSSIBLE_FORMATS,[F.EAN_13,F.EAN_8,F.UPC_A]],[ZXing.DecodeHintType.TRY_HARDER,true]]));
  const cv=document.createElement('canvas');
  const ctx=cv.getContext('2d',{willReadFrequently:true});
  return async video=>{
    cv.width=video.videoWidth;cv.height=video.videoHeight;
    ctx.drawImage(video,0,0);
    try{
      const src=new ZXing.HTMLCanvasElementLuminanceSource(cv);
      return reader.decodeWithState(new ZXing.BinaryBitmap(new ZXing.HybridBinarizer(src))).getText();
    }catch(e){return null;}
  };
}

async function startScan(){
  stopScan();
  const session=scanSession;
  const video=document.getElementById('scanVideo');
  if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia){
    setScanStatus('Camera is not available here. Type the number under the barcode instead.');return;
  }
  setScanStatus('Starting camera…');
  let stream;
  try{
    stream=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:'environment'},width:{ideal:1280},height:{ideal:720}}});
  }catch(e){
    if(session!==scanSession)return;
    setScanStatus(e.name==='NotAllowedError'?'Camera permission is blocked. Allow it in the browser settings, or type the number below.':'No camera found. Type the number under the barcode instead.');
    return;
  }
  // The tab or drawer may have been closed while the permission prompt was open
  if(session!==scanSession){stream.getTracks().forEach(t=>t.stop());return;}
  scanStream=stream;
  try{
    video.srcObject=stream;
    video.style.display='block';
    await video.play();
    const read=await makeBarcodeReader();
    if(session!==scanSession)return;
    setScanStatus('Hold the barcode steady inside the frame');
    while(session===scanSession){
      const code=video.videoWidth?await read(video):null;
      if(session!==scanSession)return;
      if(code){
        if(navigator.vibrate)navigator.vibrate(80);
        lookupBarcode(code);return;
      }
      await new Promise(r=>setTimeout(r,200));
    }
  }catch(e){
    if(session!==scanSession)return;
    stopScan();
    setScanStatus('Scanner could not start. Type the number under the barcode instead.');
  }
}

function stopScan(){
  scanSession++;
  if(scanStream){scanStream.getTracks().forEach(t=>t.stop());scanStream=null;}
  const video=document.getElementById('scanVideo');
  video.srcObject=null;video.style.display='none';
}

function lookupTypedBarcode(){
  const code=document.getElementById('scanCode').value.replace(/\D/g,'');
  if(code.length<8||code.length>14){setScanStatus('Enter the 8 to 14 digits printed under the barcode.');return;}
  lookupBarcode(code);
}

function getBarcodeCache(){return JSON.parse(localStorage.getItem('barcode_foods')||'{}');}
function saveBarcodeFood(code,food){
  const cache=getBarcodeCache();
  delete cache[code];
  cache[code]=food;
  localStorage.setItem('barcode_foods',JSON.stringify(Object.fromEntries(Object.entries(cache).slice(-200))));
}

// Product text is written by the public and rendered as HTML elsewhere in the app
function cleanProductText(s){return String(s||'').replace(/['`]/g,'’').replace(/[<>&"\\]/g,' ').replace(/\s+/g,' ').trim();}

function productToFood(product){
  const n=product.nutriments||{};
  const num=v=>{const x=parseFloat(v);return Number.isFinite(x)&&x>=0?x:null;};
  const kcal100=num(n['energy-kcal_100g'])??(num(n['energy_100g'])!==null?num(n['energy_100g'])/4.184:null);
  const base=cleanProductText(product.product_name_en||product.product_name);
  const brand=cleanProductText(String(product.brands||'').split(',')[0]);
  const name=(brand&&!base.toLowerCase().includes(brand.toLowerCase())?(brand+' '+base).trim():base).slice(0,70);
  if(!name||kcal100===null)return{name,food:null};
  const qty=num(product.serving_quantity);
  const factor=qty?qty/100:1;
  const per=k=>Math.round((num(n[k+'_100g'])||0)*factor*10)/10;
  const unit=qty?'serving ('+(cleanProductText(product.serving_size).slice(0,30)||qty+'g')+')':'100 g/ml';
  return{name,food:{name,cat:'Packaged',unit,cal:Math.round(kcal100*factor),p:per('proteins'),c:per('carbohydrates'),f:per('fat'),s:per('sugars')}};
}

async function lookupBarcode(code){
  stopScan();
  const session=scanSession;
  document.getElementById('scanCode').value=code;
  const cached=getBarcodeCache()[code];
  if(cached){showScannedFood(cached);return;}
  setScanStatus('Looking up '+code+'…');
  let product=null;
  try{
    const res=await fetch('https://world.openfoodfacts.org/api/v2/product/'+code+'.json?fields=product_name,product_name_en,brands,serving_size,serving_quantity,nutriments',{signal:AbortSignal.timeout(12000)});
    if(!res.ok&&res.status!==404)throw new Error('HTTP '+res.status);
    if(res.ok)product=(await res.json()).product||null;
  }catch(e){
    if(session===scanSession)setScanStatus('Could not reach the food database. Check your internet and tap Look up to retry.');
    return;
  }
  if(session!==scanSession)return;
  const{name,food}=product?productToFood(product):{name:'',food:null};
  if(food){saveBarcodeFood(code,food);showScannedFood(food);return;}
  switchAddTab('custom');
  document.getElementById('cName').value=name;
  document.getElementById('customErr').textContent=name?'This product has no nutrition data yet. Enter it from the pack.':'Barcode '+code+' is not in the database. Enter the details from the pack.';
}

function showScannedFood(food){
  switchAddTab('search');
  document.getElementById('foodSearch').value='';
  document.getElementById('foodResults').innerHTML='';
  selFood={...food};
  document.getElementById('selFoodName').textContent=food.name;
  document.getElementById('selFoodMeta').textContent=food.unit+' · '+food.cal+' kcal · P'+food.p+'g C'+food.c+'g F'+food.f+'g · Open Food Facts, check against the pack';
  document.getElementById('qtyInput').value=1;
  document.getElementById('qtyUnitLabel').textContent='× '+food.unit;
  document.getElementById('selectedFoodDiv').style.display='block';
  updateSelTotal();
}

document.addEventListener('visibilitychange',()=>{
  if(document.visibilityState==='hidden'&&scanStream){stopScan();setScanStatus('Camera paused. Tap Start camera to scan again.');}
});
