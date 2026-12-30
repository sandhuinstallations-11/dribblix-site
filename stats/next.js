// Upcoming tournaments: name, dates and city only. Fills every [data-next-tournaments] list on a page.
(()=>{
 // Read from the live app data on 30 Dec 2026. Finished ones drop off by themselves.
 const saved=[
  {name:'3X3 Basketball Tournament 2027',starts:'2027-01-02',ends:'2027-01-03',city:'Jind'},
  {name:'Aibl Season-2',starts:'2027-01-10',ends:'2027-01-10',city:'Noida'},
  {name:'2nd Gmada 3x3 Basketball CUP 2026',starts:'2027-04-10',ends:'2027-04-12',city:'Mohali'}
 ];
 const LIVE=false; // turn on once website_tournaments() is on the live database (WEBSITE-TOURNAMENTS-NOT-RUN.sql); needs live.js
 const dates=new Intl.DateTimeFormat('en-IN',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'});
 function show(list){
  const today=new Date().toLocaleDateString('en-CA',{timeZone:'Asia/Kolkata'});
  const next=list.filter(t=>t.ends>=today).sort((a,b)=>a.starts<b.starts?-1:1);
  for(const box of document.querySelectorAll('[data-next-tournaments]')){
   box.replaceChildren(...next.map(t=>{
    const li=document.createElement('li'),time=document.createElement('time'),what=document.createElement('div'),name=document.createElement('b'),city=document.createElement('small');
    time.dateTime=t.starts;time.textContent=dates.formatRange(new Date(t.starts),new Date(t.ends));
    name.textContent=t.name;city.textContent=t.city||'';what.append(name,city);li.append(time,what);return li;
   }));
   if(!next.length)box.innerHTML='<li>New tournaments are added in the app.</li>';
  }
 }
 show(saved);
 if(LIVE&&window.stats)stats.call('website_tournaments').then(show).catch(console.error);
})();
