'use strict';
// Shared behaviour for every page: menu, ball cursor, page wipe, parallax (--mx/--my) and rise-in.
(()=>{
const root=document.documentElement,calm=matchMedia('(prefers-reduced-motion: reduce)').matches,burger=document.querySelector('.burger'),menu=document.querySelector('.menu'),top=document.querySelector('.top'),wipe=document.querySelector('.wipe');
const open=v=>{root.classList.toggle('open',v);burger.setAttribute('aria-expanded',v);burger.setAttribute('aria-label',v?'Close menu':'Open menu');menu.inert=!v;document.body.style.overflow=v?'hidden':'';document.querySelector('main').inert=v};
burger.onclick=()=>open(!root.classList.contains('open'));addEventListener('keydown',e=>{if(e.key==='Escape'&&root.classList.contains('open')){open(false);burger.focus()}});
// the header leaves on the way down and returns on the way up
let last=0;addEventListener('scroll',()=>{const y=scrollY;if(Math.abs(y-last)>6){top.classList.toggle('away',y>last&&y>160&&!root.classList.contains('open'));last=y;root.style.setProperty('--backed',y>120?1:0)}},{passive:true});
const seen=new IntersectionObserver(l=>l.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');seen.unobserve(e.target)}}),{rootMargin:'0px 0px -8% 0px'});document.querySelectorAll('[data-rise]').forEach(e=>seen.observe(e));
// which part of a long text you are in
const marks=[...document.querySelectorAll('.toc a')];if(marks.length){const now=new IntersectionObserver(l=>l.forEach(e=>{if(e.isIntersecting)marks.forEach(a=>a.classList.toggle('on',a.hash==='#'+e.target.id))}),{rootMargin:'-20% 0px -70% 0px'});marks.forEach(a=>{const t=document.getElementById(a.hash.slice(1));if(t)now.observe(t)})}
// an orange sheet sweeps the old page away and the next one in
const sweep=(from,to,o)=>wipe.animate([{transform:`translateX(${from}%) skewX(-14deg)`},{transform:`translateX(${to}%) skewX(-14deg)`}],{duration:440,easing:'cubic-bezier(.7,0,.25,1)',fill:'both',...o});
if(!calm){
 if(sessionStorage.wipe){delete sessionStorage.wipe;sweep(0,130,{duration:620})}root.classList.remove('wiping');
 document.addEventListener('click',e=>{
  const a=e.target.closest('a');if(!a||e.defaultPrevented||e.button||e.metaKey||e.ctrlKey||e.shiftKey||a.target||a.origin!==location.origin||a.pathname===location.pathname||['/','/our-app/'].includes(a.pathname))return;
  e.preventDefault();sessionStorage.wipe=1;sweep(-130,0).finished.then(()=>location.href=a.href)
 });
 addEventListener('pageshow',e=>{if(e.persisted){delete sessionStorage.wipe;wipe.getAnimations().forEach(a=>a.cancel());open(false)}});
 const ball=document.querySelector('.ball'),mouse=matchMedia('(hover:hover) and (pointer:fine)').matches;let tx=0,ty=0,mx=0,my=0,bx=0,by=0,cx=0,cy=0,prev=0,held=0;
 addEventListener('pointermove',e=>{held=performance.now();cx=e.clientX;cy=e.clientY;tx=cx/innerWidth-.5;ty=cy/innerHeight-.5;if(e.pointerType==='mouse'){if(ball.style.opacity!=='1'){bx=cx;by=cy;ball.style.opacity=1}ball.classList.toggle('on',!!e.target.closest('a,button,summary'))}},{passive:true});
 root.addEventListener('pointerleave',()=>{tx=ty=0;ball.style.opacity=0});
 (function loop(t){
  const dt=Math.min(.05,(t-prev)/1000||.016);prev=t;if(!mouse&&t-held>1200){tx=Math.sin(t*.0006)*.24;ty=Math.cos(t*.00045)*.16}
  const k=1-Math.exp(-dt*6),q=1-Math.exp(-dt*16);mx+=(tx-mx)*k;my+=(ty-my)*k;bx+=(cx-bx)*q;by+=(cy-by)*q;
  root.style.setProperty('--mx',mx.toFixed(4));root.style.setProperty('--my',my.toFixed(4));ball.style.transform=`translate(${bx}px,${by}px)`;requestAnimationFrame(loop)
 })(0)
}
// letters roll on hover; the second copy of each letter is its shadow, one line below the mask
for(const el of document.querySelectorAll('.top .get span,.menu .big,.site-foot .col a,.site-foot .get span')){
 const label=el.textContent,reel=document.createElement('span');reel.className='reel';reel.setAttribute('aria-hidden','true');
 [...label].forEach((c,i)=>{const b=document.createElement('b');b.textContent=c;b.style.setProperty('--delay',i*10+'ms');reel.append(b)});
 el.closest('a').setAttribute('aria-label',label);el.replaceChildren(reel)
}
const pics=[...menu.querySelectorAll('.mosaic img')];menu.querySelectorAll('.big').forEach((a,i)=>a.onmouseenter=a.onfocus=()=>pics.forEach((p,j)=>p.classList.toggle('active',i===j)));
// the header turns light over black sections
const nights=[...document.querySelectorAll('section.night,div.night,ul.night,p.night,.site-foot .panel')],tint=()=>root.classList.toggle('on-dark',root.classList.contains('night')||nights.some(e=>{const r=e.getBoundingClientRect();return r.top<46&&r.bottom>46}));
for(const n of ['scroll','resize','load'])addEventListener(n,tint,{passive:true});tint();
menu.addEventListener('click',e=>{const a=e.target.closest('a');if(a&&a.pathname===location.pathname)open(false)});
open(false)
})();
