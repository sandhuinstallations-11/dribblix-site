// Anonymous aggregate-only contract. Never request individual rows.
(()=>{
 const fields=['tournaments','games_recorded','profiles_created','teams_played','points_scored','three_pointers_made','two_pointers_made','rebounds','assists','one_point_games'];
 let busy=false;
 const valid=result=>{
  const row=Array.isArray(result)&&result.length===1?result[0]:result;
  return !!row&&fields.every(k=>Number.isSafeInteger(row[k])&&row[k]>=0)&&Object.keys(row).every(k=>fields.includes(k)||k==='updated_at');
 };
 // The page opens on real numbers: the ones in the HTML (read from live, 30 Dec 2026), then the last ones this
 // browser saw. Live numbers replace them, counting on from there: 950ms, or 1250ms from 100 up, ease in-out.
 const calm=matchMedia('(prefers-reduced-motion: reduce)');
 const ease=t=>t<.5?2*t*t:1-2*(1-t)*(1-t);
 function count(p){
  const from=p.now,to=p.goal,ms=to>=100?1250:950,start=performance.now(),run=p.run=(p.run||0)+1;
  const show=n=>p.firstChild.textContent=(p.now=n).toLocaleString();
  if(calm.matches||from===to)return show(to);
  (function step(){
   if(run!==p.run)return;
   const t=Math.min(1,(performance.now()-start)/ms);
   show(Math.round(from+(to-from)*ease(t)));
   if(t<1)requestAnimationFrame(step);
  })();
 }
 for(const tile of document.querySelector('#totals').children)tile.classList.add('on'); // starts the entrance in drafts.css
 function setGoal(p,n){
  if(p.goal===n)return;
  if(p.goal===undefined){
   p.now=Number(p.textContent.replace(/\D/g,''));
   p.dataset.count='';
   p.innerHTML='<span aria-hidden="true"></span><span style="position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)"></span>';
   p.firstChild.textContent=p.now.toLocaleString();
  }
  p.goal=n;
  p.lastChild.textContent=n.toLocaleString(); // screen readers get the real number at once
  count(p);
 }
 function saved(fn,ok){
  try{const old=JSON.parse(localStorage.getItem(fn));return ok(old)?old:null}catch{return null}
 }
 async function call(fn,ok=()=>true){
  const res=await fetch('https://ccqzaifgpesysvhuoagp.supabase.co/rest/v1/rpc/'+fn,{
   headers:{apikey:'sb_publishable_WA9hkN3svYrmrWWR2RCWxw_mTnPV76Q'},credentials:'omit',cache:'no-store',signal:AbortSignal.timeout(10000)
  });
  if(!res.ok)throw Error(fn+' '+res.status);
  const result=await res.json();
  if(!ok(result))throw Error('bad '+fn);
  try{localStorage.setItem(fn,JSON.stringify(result))}catch{} // private mode: no saved copy, live still works
  return result;
 }
 window.stats={call,saved,setGoal}; // map.js uses these
 const show=result=>fields.forEach(k=>setGoal(document.querySelector(`[data-stat=${k}]`),[result].flat()[0][k]));
 async function refresh(){
  if(busy||document.hidden)return;
  busy=true;
  try{
   show(await call('website_stats',valid));
  }catch(e){
   console.error(e); // tiles keep their last number
  }finally{busy=false}
 }
 const old=saved('website_stats',valid);
 if(old)show(old);
 refresh();
 document.addEventListener('visibilitychange',refresh);
 window.addEventListener('online',refresh);
 window.addEventListener('pageshow',e=>{if(e.persisted)refresh()});
})();
