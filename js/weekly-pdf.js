// ── Weekly Report PDF ─────────────────────────────────────────────────────────
function getWeeklyPdfRows(dates){
  return getWeeklyReportStats(dates).dayScores.map(({ds,hasLog})=>{
    const data=getDayData(ds);
    const r={ds,hasLog,cal:0,p:0,c:0,f:0,s:0,water:getWater(ds)*0.25};
    ['breakfast','lunch','dinner','extra','fullday'].forEach(m=>(data[m]||[]).forEach(i=>{r.cal+=i.cal;r.p+=(i.p||0);r.c+=(i.c||0);r.f+=(i.f||0);r.s+=(i.s||0);}));
    return r;
  });
}

function downloadWeeklyPDF(){
  if(!window.jspdf){toast('PDF library not loaded. Check your internet and reopen the app.');return;}
  const dates=weekDates(reviewDate),stats=getWeeklyReportStats(dates);
  const rows=getWeeklyPdfRows(dates);
  const logged=rows.filter(r=>r.hasLog);
  if(!logged.length){toast('No food logged in this week. Tap ‹ for the week before');return;}
  const trends=getTrends28();
  const goals=getGoals();
  const info=getProfileInfo();
  const name=pdfText(info.displayName||(activeProfile==='default'?'Me':activeProfile))||'Not shown';
  const fmtD=(ds,o)=>new Date(ds+'T00:00:00').toLocaleDateString('en-IN',o);
  const long={day:'numeric',month:'short',year:'numeric'};

  const doc=new window.jspdf.jsPDF({unit:'mm',format:'a4'});
  const W=210,M=16,CW=W-M*2;
  let y=0;
  const text=(t,x,o={})=>{
    doc.setFont('helvetica',o.bold?'bold':'normal');doc.setFontSize(o.size||10);doc.setTextColor(...(o.color||[40,40,40]));
    doc.text(String(t),x,y,{align:o.align||'left'});
  };
  const heading=t=>{y+=6;text(t,M,{bold:true,size:12});y+=2;doc.setDrawColor(210,210,210);doc.line(M,y,W-M,y);y+=6;};
  const row=(label,val)=>{text(label,M,{color:[95,95,95]});text(val,W-M,{align:'right',bold:true});y+=6;};

  doc.setFillColor(214,72,44);doc.rect(0,0,W,16,'F');
  y=10.5;text('Calorie Tracker: Weekly Report',M,{bold:true,size:14,color:[255,255,255]});
  y=25;text(name,M,{bold:true,size:12});
  text(fmtD(rows[0].ds,long)+' to '+fmtD(rows[6].ds,long),W-M,{align:'right'});
  y+=3;

  heading('Report card');
  row('Overall',stats.score===null?'Not enough full days yet':stats.grade+' ('+stats.score+'/100)');
  if(stats.score!==null)row('Calorie accuracy',Math.round(stats.avgAdh)+'%');
  row('Days logged',stats.loggedDays+' of '+stats.doneDays+' finished');
  row('Days on the water goal of '+waterGoal()/4+' L',stats.goodWaterDays+' of '+stats.doneDays+' finished');

  heading('Daily log');
  const cols=[['Calories','cal',72,''],['Protein','p',94,'g'],['Carbs','c',115,'g'],['Fat','f',135,'g'],['Sugar','s',156,'g'],['Water','water',W-M-2,' L']];
  text('Day',M+2,{bold:true,size:9});
  cols.forEach(([h,,x])=>text(h,x,{bold:true,size:9,align:'right'}));
  y+=6;
  const cell=(r,k,u)=>k==='water'?r.water.toFixed(2)+u:r.hasLog?Math.round(r[k])+u:'-';
  rows.forEach((r,i)=>{
    if(i%2===0){doc.setFillColor(245,245,245);doc.rect(M,y-4.2,CW,6,'F');}
    text(fmtD(r.ds,{weekday:'short',day:'numeric',month:'short'}),M+2,{size:9});
    cols.forEach(([,k,x,u])=>text(cell(r,k,u),x,{size:9,align:'right',color:k==='cal'&&r.cal>stats.goalCal*1.1?[190,50,40]:[40,40,40]}));
    y+=6;
  });
  const avg=k=>logged.reduce((s,r)=>s+r[k],0)/logged.length;
  text('Average (logged days)',M+2,{size:9,bold:true});
  cols.forEach(([,k,x,u])=>text(k==='water'?avg(k).toFixed(2)+u:Math.round(avg(k))+u,x,{size:9,bold:true,align:'right'}));
  y+=6;
  text('Daily goal',M+2,{size:9,color:[95,95,95]});
  [['cal',''],['p','g'],['c','g'],['f','g']].forEach(([k,u],i)=>text(goals[k]?goals[k]+u:'-',cols[i][2],{size:9,align:'right',color:[95,95,95]}));
  y+=5;

  heading('Last 4 weeks up to today (average calories on logged days)');
  const max=Math.max(trends.goalCal*1.3,...trends.weeks.map(w=>w.avg||0));
  const bx=M+48,bw=88;
  const top=y-4;
  trends.weeks.forEach(w=>{
    text(w.label+' ('+w.n+'/7)',M,{size:9});
    doc.setFillColor(235,235,235);doc.rect(bx,y-3.2,bw,4,'F');
    if(w.avg!==null){doc.setFillColor(...(w.avg>trends.goalCal*1.1?[214,72,44]:[60,160,95]));doc.rect(bx,y-3.2,bw*w.avg/max,4,'F');}
    text(w.avg===null?'no data':w.avg+' kcal',W-M,{size:9,align:'right',bold:true});
    y+=7;
  });
  const gx=bx+bw*trends.goalCal/max;
  doc.setDrawColor(40,40,40);doc.line(gx,top,gx,y-5);
  text('Goal '+trends.goalCal,gx,{size:8,align:'center',color:[95,95,95]});
  y+=7;
  row('Days logged',trends.logged.length+' of 28');
  if(trends.pHit!==null)row('Protein goal hit',trends.pHit+'% of logged days');
  row('Weight change',trends.wChange===null?'Needs 2 or more weigh-ins':(trends.wChange>0?'+':'')+trends.wChange+' kg over the last 28 days');

  y=285;
  text('Self-logged estimates, for discussion with your doctor or dietitian. Generated '+new Date().toLocaleDateString('en-IN',long)+'.',W/2,{size:8,align:'center',color:[130,130,130]});
  doc.save('weekly-report-'+rows[6].ds+'.pdf');
  toast('Weekly PDF saved');
}
