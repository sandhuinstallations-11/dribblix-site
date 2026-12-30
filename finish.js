// Only the first top-level page in a tab plays the player intro.
(() => {
  if(window !== window.top)return;
  const key='dribblix:intro-seen';
  try{
    if(sessionStorage.getItem(key))return;
    sessionStorage.setItem(key,'1');
  }catch{
    // If the browser blocks storage, avoid replaying the intro on every link.
    return;
  }
  const root=document.documentElement;
  root.classList.add('db-loading');
  const clearIntro=()=>root.classList.remove('db-loading','db-ready');
  const finish=()=>{
    if(!root.classList.contains('db-loading'))return;
    root.classList.add('db-ready');
    setTimeout(clearIntro,170);
  };
  const delay=matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 550;
  const loaded=new Promise(resolve=>{
    if(document.readyState==='complete')resolve();
    else addEventListener('load',resolve,{once:true});
  });
  Promise.all([loaded,new Promise(resolve=>setTimeout(resolve,delay))]).then(finish);
  addEventListener('pagehide',clearIntro,{once:true});
})();

function styleDownloadLinks(){
  for(const a of document.querySelectorAll('a.get,a.pill,a.roll')){
    const label=a.textContent.trim();
    if(!label.includes('Dribblix')) continue;
    const target=a.querySelector('.reel')||a;
    const line=document.createElement('span');
    line.className='reel branded';
    line.setAttribute('aria-hidden','true');
    for(const [i,part] of label.split(/(Dribblix)/).entries()){
      if(part==='Dribblix'){
        const logo=document.createElement('span');
        logo.className='mini-mark';
        line.append(logo);
      }else for(const c of part){
        const b=document.createElement('b');
        b.style.setProperty('--delay',line.childElementCount*10+'ms');
        b.textContent=c;
        line.append(b);
      }
    }
    a.setAttribute('aria-label',label);
    if(target===a) a.replaceChildren(line,...a.querySelectorAll('svg'));
    else target.replaceWith(line);
  }
}
document.addEventListener('DOMContentLoaded',styleDownloadLinks);
// The phone header uses a shorter label. Reapply the wordmark when the
// desktop controls are restored after opening the site at phone width.
if(document.querySelector('#phone-layout')){
  matchMedia('(max-width:600px)').addEventListener('change',e=>{
    if(!e.matches)queueMicrotask(styleDownloadLinks);
  });
}

// The secondary pages use two different navigation shells. Keep their own
// open/close buttons, focus handling and desktop navigation.
document.addEventListener('DOMContentLoaded',()=>{
  const shell=document.querySelector('nav.menu,header nav#nav');
  if(!shell)return;
  const phone=matchMedia('(max-width:600px)');
  const primary=[
    ['Home',''],['Our App','our-app/'],['Stats','stats/'],
    ['Tutorials','tutorials/'],['Coming Soon','coming-soon/#matches']
  ];
  const list=document.createElement('div');
  list.className='phone-links';
  for(const [label,path] of primary){
    const a=document.createElement('a');
    a.href='/'+path;
    a.textContent=label;
    if(location.pathname===a.pathname)a.setAttribute('aria-current','page');
    if(a.pathname===location.pathname){
      a.addEventListener('click',()=>{
        document.querySelector('.top .burger,header #menu')?.click();
      });
    }
    list.append(a);
  }
  const row=document.createElement('div');
  row.className='phone-social';
  for(const [label,selector] of [['Contact','a[href="/contact/"]'],['Instagram','a[href*="instagram.com/"]'],['YouTube','a[href*="youtube.com/@"]']]){
    const source=document.querySelector(selector);
    const a=source?source.cloneNode(false):document.createElement('a');
    if(!source&&label!=='Contact')continue;
    if(!source)a.href='/contact/';
    a.removeAttribute('class');
    a.textContent=label;
    row.append(a);
  }
  const since=document.createElement('span');
  since.textContent='Since 2026';
  list.append(since,row);
  const sync=()=>phone.matches?shell.append(list):list.remove();
  phone.addEventListener('change',sync);
  sync();
});

// Use one exit and one entry for each same-tab page change.
(() => {
  const calm=matchMedia('(prefers-reduced-motion: reduce)');
  const key='dribblix:swipe-to';
  let wipe=document.querySelector('body > .wipe');
  if(!wipe){
    wipe=document.createElement('div');
    wipe.className='wipe';
    wipe.setAttribute('aria-hidden','true');
    const logo=new Image();
    logo.alt='';
    logo.src='/our-app/logo.png';
    wipe.append(logo);
    document.body.append(wipe);
  }
  function sweep(from,to,duration){
    return wipe.animate([from,to].map(x=>({transform:'translateX('+x+'%) skewX(-14deg)'})),
      {duration,easing:'cubic-bezier(.7,0,.25,1)',fill:'both'});
  }
  let leaving=false;
  try{
    const destination=sessionStorage.getItem(key);
    sessionStorage.removeItem(key);
    if(!calm.matches && destination===location.pathname){
      const entry=sweep(0,130,620);
      entry.onfinish=()=>entry.cancel();
    }
  }catch{ /* Navigation also works with storage disabled. */ }
  document.addEventListener('click',e=>{
    const link=e.target.closest('a[href]');
    if(!link || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.altKey || e.shiftKey ||
       (link.target && link.target!=='_self') || link.hasAttribute('download') ||
       link.origin!==location.origin || !link.pathname.startsWith('/') ||
       link.pathname===location.pathname || calm.matches || !wipe.animate)return;
    e.preventDefault();
    if(leaving)return;
    leaving=true;
    const url=new URL(link.href);
    document.querySelector('dialog[open]')?.close();
    document.documentElement.classList.remove('db-loading','db-ready');
    wipe.getAnimations().forEach(a=>a.cancel());
    const exit=sweep(-130,0,440);
    exit.onfinish=()=>{
      try{sessionStorage.setItem(key,url.pathname)}catch{}
      location.assign(url.href);
    };
  });
  addEventListener('pageshow',e=>{
    if(!e.persisted)return;
    leaving=false;
    wipe.getAnimations().forEach(a=>a.cancel());
  });
})();

import('./mac-motion/music.js').catch(error => console.warn('Background music unavailable', error));
