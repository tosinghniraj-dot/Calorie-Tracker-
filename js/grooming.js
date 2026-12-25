// ── Grooming products (Life tab) ──────────────────────────────────────────────
LIFE_LISTS.products={one:'product',fields:[['name','Product','text'],['start','Started','date'],['expires','Use before','date'],['note','How it feels (dry, oily, itchy…)','text']],statuses:['Using','Stopped'],
  line:x=>[x.start&&'since '+shortDateY(x.start),x.expires&&'use before '+shortDateY(x.expires)],
  // One change at a time: with two new products you can't tell which one caused a reaction
  check:(item,list)=>{
    if(!item.start)return'';
    const other=list.find(x=>x.status==='Using'&&x.start&&Math.abs(new Date(item.start)-new Date(x.start))<14*864e5);
    return other?'Saved. '+other.name+' is also new: try one change at a time':'';
  }};
function expiringProducts(){
  const d=new Date();d.setDate(d.getDate()+30);
  return getList('products').filter(x=>x.status==='Using'&&x.expires&&x.expires<=isoDate(d));
}
