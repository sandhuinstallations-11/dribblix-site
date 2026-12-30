// India map of players per city. Uses the key and count-up from live.js.
(()=>{
// Where each city sits: name in the app | state | lat | lon. Player numbers come live from the database.
// shortcut: only these cities can be drawn; others still count in the totals. Add a line here to place one.
const PLACES=new Map(`Chandigarh|Chandigarh|30.73|76.78
Mohali|Punjab|30.70|76.69
Solan|Himachal Pradesh|30.91|77.10
Ludhiana|Punjab|30.90|75.86
Patiala|Punjab|30.34|76.39
Shimla|Himachal Pradesh|31.10|77.17
Panchkula|Haryana|30.69|76.86
Amritsar|Punjab|31.63|74.87
Jalandhar|Punjab|31.33|75.58
Hanumangarh|Rajasthan|29.58|74.33
Jammu|Jammu and Kashmir|32.73|74.86
Kharar (Punjab)|Punjab|30.745|76.645
Moga|Punjab|30.82|75.17
Agra|Uttar Pradesh|27.18|78.01
Delhi|Delhi|28.64|77.22
Jaipur|Rajasthan|26.91|75.79
Ambala|Haryana|30.38|76.78
Jind|Haryana|29.32|76.32
Karaikal|Puducherry|10.925|79.838
Noida|Uttar Pradesh|28.54|77.39
Ahmedabad|Gujarat|23.02|72.57
Ajmer|Rajasthan|26.45|74.64
Anand|Gujarat|22.56|72.95
Aurangabad|Maharashtra|19.88|75.34
Banga|Punjab|31.19|75.99
Faridabad|Haryana|28.41|77.31
Firozpur|Punjab|30.93|74.61
Gurugram|Haryana|28.46|77.03
Guwahati|Assam|26.14|91.74
Hamirpur (Himachal Pradesh)|Himachal Pradesh|31.69|76.52
Hyderabad|Telangana|17.39|78.49
Kanpur|Uttar Pradesh|26.45|80.33
Kapurthala Town|Punjab|31.38|75.38
Katra (Jammu and Kashmir)|Jammu and Kashmir|32.99|74.93
Kolkata|West Bengal|22.57|88.36
Kullu|Himachal Pradesh|31.96|77.11
Muktsar|Punjab|30.47|74.52
Mumbai|Maharashtra|19.08|72.88
Padampur (Rajasthan)|Rajasthan|29.71|73.63
Paonta Sahib|Himachal Pradesh|30.44|77.62
Pathankot|Punjab|32.27|75.65
Pune|Maharashtra|18.52|73.86
Salem|Tamil Nadu|11.66|78.15
Shahabad (Haryana)|Haryana|30.17|76.87
Sonipat|Haryana|28.99|77.02
Tarn Taran|Punjab|31.45|74.93
Udhampur|Jammu and Kashmir|32.92|75.14
Una (Himachal Pradesh)|Himachal Pradesh|31.47|76.27
Bengaluru|Karnataka|12.97|77.59
Bhopal|Madhya Pradesh|23.26|77.41
Bhubaneswar|Odisha|20.30|85.82
Chennai|Tamil Nadu|13.08|80.27
Coimbatore|Tamil Nadu|11.02|76.96
Dehradun|Uttarakhand|30.32|78.03
Ghaziabad|Uttar Pradesh|28.67|77.45
Goa|Goa|15.49|73.83
Imphal|Manipur|24.82|93.94
Indore|Madhya Pradesh|22.72|75.86
Jodhpur|Rajasthan|26.24|73.02
Kochi|Kerala|9.93|76.27
Kozhikode|Kerala|11.26|75.78
Lucknow|Uttar Pradesh|26.85|80.95
Madurai|Tamil Nadu|9.93|78.12
Mangaluru|Karnataka|12.91|74.86
Meerut|Uttar Pradesh|28.98|77.71
Mysuru|Karnataka|12.30|76.64
Nagpur|Maharashtra|21.15|79.09
Nashik|Maharashtra|20.00|73.79
Patna|Bihar|25.59|85.14
Raipur|Chhattisgarh|21.25|81.63
Rajkot|Gujarat|22.30|70.80
Ranchi|Jharkhand|23.34|85.31
Shillong|Meghalaya|25.58|91.89
Srinagar|Jammu and Kashmir|34.08|74.80
Surat|Gujarat|21.17|72.83
Thiruvananthapuram|Kerala|8.52|76.94
Vadodara|Gujarat|22.31|73.18
Varanasi|Uttar Pradesh|25.32|82.97
Vijayawada|Andhra Pradesh|16.51|80.65
Visakhapatnam|Andhra Pradesh|17.69|83.22`.split('\n').map(l=>{const[id,state,lat,lon]=l.split('|');return[id,{name:id.replace(/ \(.*| Town$/,''),state,lat:+lat,lon:+lon}]}));
let C=[],byState=new Map,rows=null,redraw=null;
const svg=d3.select('#india-map svg'),tip=document.querySelector('#map-tip'),R=n=>n<2?5:8+Math.sqrt(n)*1.9;
const MS=matchMedia('(prefers-reduced-motion: reduce)').matches?0:600,SPLIT=2.2;
const CODE={Punjab:'PB',Chandigarh:'CH','Himachal Pradesh':'HP'}; // number-plate codes, short enough to sit inside the bubble
const ink=d3.scaleSqrt([0,150],['#f9d9c2','#a83a00']).clamp(true),players=n=>n+(n===1?' player':' players');
const near=new IntersectionObserver(l=>{if(l.some(e=>e.isIntersecting)){near.disconnect();build()}},{rootMargin:'800px'});
const build=()=>d3.json('https://cdn.jsdelivr.net/gh/udit-001/india-maps-data@8cb538cb5652b974904bc37ed329513bd9628162/topojson/india.json').then(t=>{
 const land=topojson.feature(t,t.objects.states);
 for(const f of land.features)if(d3.geoArea(f)>2*Math.PI)(f.geometry.type==='Polygon'?[f.geometry.coordinates]:f.geometry.coordinates).forEach(p=>p.forEach(r=>r.reverse()));
 const {width:W,height:H}=svg.node().getBoundingClientRect();svg.attr('viewBox',[0,0,W,H]);
 const proj=d3.geoMercator().fitExtent([[16,16],[W-16,H-72]],land),g=svg.append('g');
 const shapes=g.append('g').selectAll('path').data(land.features).join('path').attr('class','state').attr('d',d3.geoPath(proj)).attr('fill','#d8d3c5');
 const layer=g.append('g');let k=1,sig='',was=new Map;
 function states(){
  const b=d3.groups(C,c=>c.state).map(([s,m])=>{const n=d3.sum(m,c=>c.n);return{id:'s'+s,name:s,n,m,x:d3.sum(m,c=>c.x*c.n)/n,y:d3.sum(m,c=>c.y*c.n)/n}});
  const sim=d3.forceSimulation(b).stop();
  b.forEach(d=>{d.hx=d.x;d.hy=d.y});
  sim.force('x',d3.forceX(d=>d.hx).strength(.2)).force('y',d3.forceY(d=>d.hy).strength(.2)).force('hit',d3.forceCollide(d=>R(d.n)+2).iterations(4)).tick(120);
  return b;
 }
 let top=[];
 function clusters(){
  if(k<SPLIT)return top;
  const b=[];
  for(const c of C){ // C is sorted biggest first, so small places join their biggest neighbour
   const near=b.find(d=>Math.hypot(d.x-c.x,d.y-c.y)*k<R(d.n)+R(c.n)+1);
   if(near){near.m.push(c);near.n+=c.n}else b.push({id:'c'+c.name,name:c.name,n:c.n,m:[c],x:c.x,y:c.y});
  }
  return b;
 }
 const say=d=>`${d.name}${d.id[0]==='c'&&d.m.length>1?' and '+(d.m.length-1)+' nearby':''}: ${players(d.n)}${d.id[0]==='s'?' in '+d.m.length+(d.m.length===1?' city':' cities'):''}`;
 function draw(){
  const b=clusters(),s=b.map(d=>d.id+d.n).join();
  if(s!==sig){
   sig=s;const now=new Map;b.forEach(d=>d.m.forEach(c=>now.set(c.name,[d.x,d.y])));
   const at=p=>`translate(${p})`,ease=d3.easeCubicOut;
   layer.selectAll('g.bubble').data(b,d=>d.id).join(e=>{
    const q=e.append('g').attr('class','bubble').attr('tabindex',0).attr('role','button').attr('transform',d=>at(was.get(d.m[0].name)||[d.x,d.y]));
    const i=q.append('g').attr('class','in');i.append('circle').attr('r',0);i.append('text').attr('class','n');i.append('text').attr('class','name');i.append('text').attr('class','code');i.append('circle').attr('class','dot');
    q.on('click',(_,d)=>open(d)).on('keydown',(ev,d)=>{if(ev.key==='Enter'||ev.key===' '){ev.preventDefault();open(d)}}).on('mouseenter focus',(_,d)=>tip.textContent=say(d));
    return q;
   },u=>u,x=>x.attr('pointer-events','none').attr('class','gone').transition().duration(MS).ease(ease).attr('transform',d=>at(now.get(d.m[0].name))).style('opacity',0).remove())
   .attr('aria-label',say).call(q=>q.transition().duration(MS).ease(ease).attr('transform',d=>at([d.x,d.y])))
   .each(function(d){const q=d3.select(this),r=R(d.n);q.select('circle').transition().duration(MS).attr('r',r);
    q.select('.n').text(d.n>1?d.n:'').attr('font-size',Math.max(10,r*.72));q.select('.name').attr('y',r+13);
    q.select('.dot').attr('cy',-r).attr('r',d.n>1&&d.m.some(c=>c.n===1)?4.5:0).style('display',d.n>1&&d.m.some(c=>c.n===1)?null:'none'); // one-player cities are in the count; this dot marks them
    const code=d.id[0]==='s'&&d.n>=20?CODE[d.name]||'':'';q.select('.code').text(code).attr('y',r*.68);q.select('.n').attr('y',code?-r*.14:0)});
   was=now;
  }
  layer.selectAll('.in').attr('transform',`scale(${1/k})`);
  layer.selectAll('g.bubble .name').text(d=>k>=SPLIT&&d.n>=(k<5?4:1)?d.name:'');
 }
 const zoom=d3.zoom().filter(e=>e.type==='wheel'?e.ctrlKey||e.metaKey:e.touches?e.touches.length>1:!e.button).scaleExtent([1,60]).translateExtent([[0,0],[W,H]]).on('zoom',e=>{k=e.transform.k;g.attr('transform',e.transform);draw()});
 svg.call(zoom);
 const ease=()=>svg.transition().duration(MS*1.5);
 function open(d){
  tip.textContent=say(d);
  const x=d3.extent(d.m,c=>c.x),y=d3.extent(d.m,c=>c.y);
  const fit=d.m.length>1?.7*Math.min(W/(x[1]-x[0]),H/(y[1]-y[0])):0,z=Math.min(d.m.length>1?50:12,Math.max(k*1.8,SPLIT*1.4,fit));
  ease().call(zoom.transform,d3.zoomIdentity.translate(W/2,H/2).scale(z).translate(-(x[0]+x[1])/2,-(y[0]+y[1])/2));
 }
 d3.select('#map-in').on('click',()=>ease().call(zoom.scaleBy,2));d3.select('#map-out').on('click',()=>ease().call(zoom.scaleBy,.5));
 d3.select('#map-all').on('click',()=>ease().call(zoom.transform,d3.zoomIdentity));
 let first=true;
 redraw=()=>{
  C=rows.filter(r=>PLACES.has(r.city)).map(r=>({...PLACES.get(r.city),n:r.players})).sort((a,b)=>b.n-a.n);
  C.forEach(c=>[c.x,c.y]=proj([c.lon,c.lat]));
  byState=d3.rollup(C,v=>d3.sum(v,c=>c.n),c=>c.state);
  shapes.attr('fill',f=>byState.has(f.properties.st_nm)?ink(byState.get(f.properties.st_nm)):'#d8d3c5');
  top=states();draw();
  if(first)tip.textContent='Tap a bubble to see its cities';
  first=false;
 };
 if(rows)redraw();
}).catch(e=>{console.error(e);tip.textContent='Map could not load. Check the internet connection.'});
const valid=got=>Array.isArray(got)&&got.every(r=>(r.city===null||typeof r.city==='string')&&Number.isSafeInteger(r.players)&&r.players>0);
const show=got=>{rows=got;stats.setGoal(document.querySelector('[data-stat=cities]'),rows.filter(r=>r.city).length);redraw?.()};
async function refresh(){
 if(document.hidden)return;
 try{
  show(await stats.call('website_cities',valid));
 }catch(e){console.error(e);if(!rows)tip.textContent='Live numbers unavailable. Reload to try again.'}
}
const old=stats.saved('website_cities',valid);if(old)show(old);
refresh();near.observe(document.querySelector('#india-map'));
document.addEventListener('visibilitychange',refresh);
})();
