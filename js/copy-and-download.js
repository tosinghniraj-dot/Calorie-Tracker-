// ── Copy Meal from Previous Day ───────────────────────────────────────────────
function renderCopyYesterdayBanner(){
  const banner=document.getElementById('copyYesterdayBanner');if(!banner)return;
  if(currentDate!==today()){banner.style.display='none';return;}
  const tData=getDayData(currentDate);
  const hasToday=['breakfast','lunch','dinner','extra','fullday'].some(m=>(tData[m]||[]).length>0);
  if(hasToday){banner.style.display='none';return;}
  const yest=new Date();yest.setDate(yest.getDate()-1);
  const yd=isoDate(yest);
  const yData=getDayData(yd);
  const hasYest=['breakfast','lunch','dinner','extra'].some(m=>(yData[m]||[]).length>0);
  banner.style.display=hasYest?'':'none';
}

function copyMealFromPrev(meal){
  if(currentDate!==today()){showCopyToast("Can only copy to today's log");return;}
  let found=null;
  for(let i=1;i<=7;i++){
    const d=new Date();d.setDate(d.getDate()-i);
    const ds=isoDate(d);
    const items=getDayData(ds)[meal]||[];
    if(items.length>0){found={ds,items};break;}
  }
  if(!found){showCopyToast('No recent '+meal+' found (last 7 days)');return;}
  const data=getDayData(currentDate);
  found.items.forEach(item=>data[meal].push(Object.assign({},item)));
  saveDayData(currentDate,data);
  renderMeals();renderTotals();
  const ago=new Date(found.ds+'T00:00:00').toLocaleDateString('en-IN',{weekday:'short',day:'numeric',month:'short'});
  showCopyToast('📋 Copied '+found.items.length+' item'+(found.items.length>1?'s':'')+' from '+ago);
  renderCopyYesterdayBanner();
}

function copyAllFromYesterday(){
  if(currentDate!==today())return;
  const yest=new Date();yest.setDate(yest.getDate()-1);
  const yd=isoDate(yest);
  const yData=getDayData(yd);
  const tData=getDayData(currentDate);
  let count=0;
  ['breakfast','lunch','dinner','extra'].forEach(m=>{
    (yData[m]||[]).forEach(item=>{tData[m].push(Object.assign({},item));count++;});
  });
  if(!count){showCopyToast('Nothing logged yesterday');return;}
  saveDayData(currentDate,tData);
  renderDay();
  showCopyToast('📋 Copied '+count+' item'+(count>1?'s':'')+' from yesterday');
}

let _copyToastTimer=null;
function showCopyToast(msg){
  let el=document.getElementById('copyToast');
  if(!el){
    el=document.createElement('div');el.id='copyToast';
    el.style.cssText='position:fixed;bottom:76px;left:50%;transform:translateX(-50%) translateY(16px);background:var(--card);border:1px solid var(--border);border-radius:10px;padding:10px 18px;font-size:13px;font-weight:600;color:var(--text);z-index:500;opacity:0;transition:opacity .22s,transform .22s;white-space:nowrap;box-shadow:0 4px 20px rgba(0,0,0,.45);max-width:88vw;text-align:center;pointer-events:none;';
    document.body.appendChild(el);
  }
  el.textContent=msg;
  el.style.opacity='1';el.style.transform='translateX(-50%) translateY(0)';
  if(_copyToastTimer)clearTimeout(_copyToastTimer);
  _copyToastTimer=setTimeout(()=>{el.style.opacity='0';el.style.transform='translateX(-50%) translateY(16px)';},2600);
}

// ── Download Report ───────────────────────────────────────────────────────────
// The built-in PDF fonts only cover Latin text, so emoji and other scripts print as garbage
function pdfText(s){return String(s).replace(/[^\x20-\x7E\xA0-\xFF]/g,'').trim();}
function getReportData(){
  const data=getDayData(currentDate);
  const goals=getGoals();
  const info=getProfileInfo();
  const name=pdfText(info.displayName||(activeProfile==='default'?'Me':activeProfile))||'Not shown';
  const water=getWater(currentDate);
  const meals=['breakfast','lunch','dinner','extra','fullday'];
  const mealNames={'breakfast':'Breakfast','lunch':'Lunch','dinner':'Dinner','extra':'Snacks / Extra','fullday':'Full Day Log'};
  let totCal=0,totP=0,totC=0,totF=0,totS=0;
  const mealSections=[];
  meals.forEach(m=>{
    const items=data[m]||[];
    if(!items.length)return;
    let mCal=0,rows=[];
    items.forEach(it=>{
      // Logged items already store totals for their quantity
      const kcal=Math.round(it.cal);
      totCal+=kcal;totP+=(it.p||0);totC+=(it.c||0);totF+=(it.f||0);totS+=(it.s||0);
      mCal+=kcal;
      rows.push({name:pdfText(it.name)||'Unnamed item',qty:it.qty,unit:it.unit,cal:kcal,p:Math.round(it.p||0),c:Math.round(it.c||0),f:Math.round(it.f||0)});
    });
    mealSections.push({label:mealNames[m],cal:mCal,rows});
  });
  const dateLabel=new Date(currentDate+'T12:00:00').toLocaleDateString('en-IN',{weekday:'long',day:'numeric',month:'long',year:'numeric'});
  return{name,dateLabel,goals,water,totCal:Math.round(totCal),totP:Math.round(totP),totC:Math.round(totC),totF:Math.round(totF),totS:Math.round(totS),mealSections};
}

async function downloadReportJPG(){
  toast('Preparing JPG…');
  const captureEl=document.getElementById('tab-today');
  try{
    const canvas=await html2canvas(captureEl,{backgroundColor:'#0b0e17',scale:2,useCORS:true,logging:false,scrollY:-window.scrollY});
    const link=document.createElement('a');
    link.download='calorie-report-'+currentDate+'.jpg';
    link.href=canvas.toDataURL('image/jpeg',0.92);
    link.click();
    toast('JPG saved!');
  }catch(e){toast('JPG failed: '+e.message);}
}

function downloadReportPDF(){
  if(typeof window.jspdf==='undefined'&&typeof jspdf==='undefined'){toast('PDF library loading…');setTimeout(downloadReportPDF,800);return;}
  const {jsPDF}=window.jspdf||jspdf;
  const d=getReportData();
  const doc=new jsPDF({unit:'mm',format:'a4',orientation:'portrait'});
  const W=210,M=16,CW=W-M*2;
  let y=18;
  const ln=(t,sz,bold,color,cx)=>{
    doc.setFontSize(sz||11);
    doc.setFont('helvetica',bold?'bold':'normal');
    if(color)doc.setTextColor(...color);else doc.setTextColor(30,30,30);
    if(cx)doc.text(t,W/2,y,{align:'center'});
    else doc.text(t,M,y);
    y+=sz?sz*0.45+1.5:6;
  };
  const rule=(c)=>{doc.setDrawColor(...(c||[200,200,200]));doc.line(M,y,W-M,y);y+=4;};

  // Header
  doc.setFillColor(255,99,72);doc.rect(0,0,W,14,'F');
  doc.setFont('helvetica','bold');doc.setFontSize(14);doc.setTextColor(255,255,255);
  doc.text('Calorie Tracker: Daily Report',M,9.5);
  y=22;

  // Date + Profile
  ln(d.dateLabel,12,true,[40,40,40],true);
  ln('Profile: '+d.name,10,false,[90,90,90],true);
  y+=3;rule([220,220,220]);

  // Summary box
  doc.setFillColor(248,248,248);doc.roundedRect(M,y,CW,42,3,3,'F');
  const col=M+6,col2=M+CW/2;
  y+=8;
  doc.setFontSize(9);doc.setFont('helvetica','bold');doc.setTextColor(150,150,150);
  doc.text('DAILY SUMMARY',col,y);y+=5.5;
  y+=1;
  doc.setFontSize(11);doc.setFont('helvetica','bold');
  const pct=(v,g)=>g?Math.round(v/g*100)+'%':'—';
  const macroRow=(label,val,goal,unit,color)=>{
    doc.setTextColor(...color);doc.setFont('helvetica','bold');doc.setFontSize(10);
    doc.text(label,col,y);
    doc.setTextColor(30,30,30);doc.text(val+(unit||''),col+30,y);
    doc.setTextColor(100,100,100);doc.setFont('helvetica','normal');doc.setFontSize(9);
    doc.text('/ '+(goal||'—')+(unit||'')+'  ('+pct(parseFloat(val),goal)+')',col+30+doc.getTextWidth(val+(unit||''))+2,y);
    y+=5.5;
  };
  macroRow('Calories',d.totCal,d.goals.cal,' kcal',[220,80,50]);
  macroRow('Protein',d.totP,d.goals.p,'g',[50,180,80]);
  macroRow('Carbs',d.totC,d.goals.c,'g',[220,170,30]);
  macroRow('Fat',d.totF,d.goals.f,'g',[80,150,230]);
  doc.setTextColor(100,100,100);doc.setFont('helvetica','normal');doc.setFontSize(9);
  doc.text('Sugar: '+d.totS+'g',col,y);
  doc.text('Water: '+Math.round(d.water*250)+' ml ('+Math.round(d.water*10)/10+' glasses)',col2,y);
  y+=10;rule([200,200,200]);y+=2;

  // Meals
  ln('MEAL LOG',10,true,[80,80,80]);
  y+=1;
  d.mealSections.forEach(ms=>{
    if(y>265){doc.addPage();y=18;}
    doc.setFillColor(240,240,240);doc.rect(M,y-4,CW,7,'F');
    doc.setFont('helvetica','bold');doc.setFontSize(10);doc.setTextColor(40,40,40);
    doc.text(ms.label,M+2,y);
    doc.text(ms.cal+' kcal',W-M-2,y,{align:'right'});
    y+=6;
    ms.rows.forEach(r=>{
      if(y>272){doc.addPage();y=18;}
      doc.setFont('helvetica','normal');doc.setFontSize(9);doc.setTextColor(50,50,50);
      const qtyStr=r.qty!==1?r.qty+'×  ':'';
      doc.text(qtyStr+r.name,M+4,y);
      doc.setTextColor(180,100,40);doc.setFont('helvetica','bold');
      doc.text(r.cal+' kcal',W-M-2,y,{align:'right'});
      doc.setFont('helvetica','normal');doc.setTextColor(130,130,130);doc.setFontSize(8);
      doc.text('P'+r.p+'g  C'+r.c+'g  F'+r.f+'g',M+4,y+3.5);
      y+=8;
    });
    y+=2;
  });

  // Footer
  if(y<270){
    rule([220,220,220]);
    doc.setFontSize(8);doc.setTextColor(170,170,170);doc.setFont('helvetica','normal');
    doc.text('Generated by Calorie Tracker PWA · '+new Date().toLocaleString('en-IN'),W/2,y+4,{align:'center'});
  }

  doc.save('calorie-report-'+currentDate+'.pdf');
  toast('PDF saved!');
}
