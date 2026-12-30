const $ = selector => document.querySelector(selector);
const all = selector => [...document.querySelectorAll(selector)];
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const menu = $('#menu');
const phone=matchMedia('(max-width: 600px)');
const ease = 'cubic-bezier(.18,.82,.16,1)';
function enter(el, from, duration, delay=0) {
  if (el && !reduced.matches) el.animate([from,{}],{duration,delay,easing:ease,fill:'backwards'});
}

// The second copy of each letter is its shadow, one line below the mask.
for(const el of all('.get span,.test span,.roll,#menu nav>a,.stores b,.tiles span,.small a,.foot a,.follow a,.legal a,.return,.next span')) {
  const label = el.textContent;
  const reel = document.createElement('span');
  reel.className = 'reel';
  reel.setAttribute('aria-hidden','true');
  for(const [i,c] of [...label].entries()){
    const letter = document.createElement('b');
    letter.textContent=c;
    letter.style.setProperty('--delay',i*10+'ms');
    reel.append(letter);
  }
  el.setAttribute('aria-label',label);
  if(el.parentElement.matches('a:not([aria-label])')) el.parentElement.setAttribute('aria-label',label);
  el.replaceChildren(reel);
}

function selectImage(i){
  all('#menu nav>a').forEach((a,j)=>a.classList.toggle('active',i===j));
  all('.mosaic img').forEach((img,j)=>img.classList.toggle('active',[0,1,1,2,3][i]===j));
}
$('.open').onclick=()=>{
  const here = all('#menu nav>a').findIndex(a=>{
    if(!a.hash || a.pathname!==location.pathname)return false;
    const target=$(a.hash);
    if(!target)return false;
    const box=target.getBoundingClientRect();
    return box.top<=innerHeight/2 && box.bottom>=innerHeight/2;
  });
  selectImage(Math.max(0,here));
  menu.showModal();
  if(phone.matches){
    selectImage(0);
    enter(menu,{transform:'translateY(-100%)'},510);
    all('#menu nav>a').forEach((a,i)=>enter(a,{opacity:0,transform:'translateY(-12px)'},340,120+i*38));
    return;
  }
  enter(menu,{clipPath:'ellipse(120% 0% at 50% 0%)'},560);
  all('.mosaic img').forEach((img,i)=>enter(img,{clipPath:'inset(0 0 100%)',transform:'translateY(-20%)'},650,140+i*75));
  all('#menu nav>a .reel').forEach((line,i)=>enter(line,{clipPath:'inset(0 0 100%)',transform:'translateY(80%)'},490,260+i*55));
  enter($('.small'),{opacity:0},500,540);
};
all('#menu nav>a').forEach((a,i)=>{
  a.onmouseenter=a.onfocus=()=>{if(!phone.matches)selectImage(i)};
});
async function closeMenu(){
  if(reduced.matches) return menu.close();
  if(phone.matches){
    await menu.animate([{transform:'translateY(0)'},{transform:'translateY(-100%)'}],
      {duration:430,easing:'cubic-bezier(.65,0,.35,1)'}).finished;
    return menu.close();
  }
  await menu.animate([{clipPath:'ellipse(120% 145% at 50% 0%)'},{clipPath:'ellipse(120% 0% at 50% 0%)'}],
    {duration:400,easing:'cubic-bezier(.68,0,.32,1)'}).finished;
  menu.close();
}
$('.controls button').onclick=closeMenu;
menu.oncancel=e=>{e.preventDefault();closeMenu()};

const hero=$('.court'), stage=$('.stage'), home=$('#home');
const rail=$('.rail'), highlights=$('#highlights'), pin=$('.pin');
const clamp=x=>Math.max(0,Math.min(1,x));
const smooth=x=>{const n=clamp(x);return n*n*(3-2*n)};
const lines=all('#play h2 span'), sides=all('.side'), tiles=all('.tiles a');
const controls=all('.court .content,.down,.since,.next,.ticker');
// On a phone a short swipe should reveal the entire item, even when
// scrolling stops. Observe the photos themselves because they are offset.
const phoneReveals=new IntersectionObserver(entries=>{
  for(const {target,isIntersecting} of entries){
    if(!isIntersecting || !phone.matches)continue;
    phoneReveals.unobserve(target);
    const side=target.closest('.side');
    if(side){
      const x=side.classList.contains('on')?-48:48;
      enter(side,{transform:'translate3d('+x+'px,0,0)',opacity:.3},360);
    }else{
      enter(target,{transform:'translate3d(0,24px,0)',opacity:.2},320);
    }
  }
},{threshold:0});
const toneSections=all('#play,.calendar,#highlights,.split,.feature,.gallery,.tutorials,.follow,footer');
if(!location.hash && !scrollY){
  if(!phone.matches) enter($('.court .player-inner'),{opacity:0,transform:'scale(1.045)'},980);
  all('header .brand,header .get,.open,.word,.since,.next,.test,.stores a,.down').forEach((el,i)=>
    enter(el,{opacity:0,transform:'translateY(16px)'},570,90+i*55));
}
// The entire cutout moves as a unit. Neither layer is independently transformed.
function shift(x=0,y=0){
  hero.style.setProperty('--dx',x+'px');
  hero.style.setProperty('--dy',y+'px');
}
hero.onpointermove=e=>{
  if(!phone.matches && !scrollY && e.pointerType==='mouse' && !reduced.matches)
    shift((e.clientX/innerWidth-.5)*14,(e.clientY/innerHeight-.5)*8);
};
hero.onpointerleave=()=>shift();
new IntersectionObserver(([entry])=>{
  hero.classList.toggle('offscreen',!entry.isIntersecting);
}).observe(hero);
let pending=false;
function draw(){
  pending=false;
  const h=stage.offsetHeight;
  const p=clamp(-home.getBoundingClientRect().top/Math.max(1,home.offsetHeight-h));
  const q=compactHighlights||phone.matches?0:clamp(-highlights.getBoundingClientRect().top/Math.max(1,highlights.offsetHeight-pin.offsetHeight));
  // Collect geometry before writing styles, including the mobile parallax.
  const statement=phone.matches?0:$('#play h2').getBoundingClientRect().top/h;
  const split=phone.matches?0:smooth(1-$('.split').getBoundingClientRect().top/h);
  const t=phone.matches?0:$('.tiles').getBoundingClientRect().top/h;
  const distance=compactHighlights||phone.matches?0:rail.scrollWidth-pin.clientWidth;
  const offset=!compactHighlights&&phone.matches?clamp((h-rail.getBoundingClientRect().top)/(h+rail.offsetHeight))-.5:0;
  const section=toneSections.filter(el=>el.getBoundingClientRect().top<=52).pop();
  document.body.classList.toggle('dark',section?!section.matches('.calendar,.split,#off,.follow'):p>.15);
  stage.dispatchEvent(new CustomEvent("hero-progress",{detail:p}));
  if(phone.matches) drawPhone(reduced.matches?0:p,offset);
  if(reduced.matches){
    [hero,$('.ink'),rail,...controls,...lines,...sides,...tiles].forEach(el=>el.removeAttribute('style'));
    hero.inert=false;
    return;
  }
  if(!phone.matches){
    const zoom=smooth(p*1.32);
    hero.style.transform='scale('+(1-.56*zoom)+')';
    hero.style.filter=zoom?'grayscale('+zoom+')':'none';
    hero.inert=p>.22;
    controls.forEach(el=>el.style.opacity=1-clamp(p*5));
    const signature=smooth((p-.51)*2.4);
    $('.ink').style.clipPath='inset(0 '+(1-signature)*100+'% 0 0)';
    $('.from').style.opacity=clamp((p-.25)*5);
  }
  if(phone.matches)return;
  lines.forEach((el,i)=>{
    const v=smooth((1-statement-i*.08)*3.5);
    el.style.opacity=v;
    el.style.transform='translateY('+(1-v)*90+'%)';
    el.style.clipPath='inset(-10% 0 '+(90-100*v)+'%)';
  });
  if(!compactHighlights){
    const step=clamp((q-.035)/.93)*3;
    const travel=(Math.floor(step)+smooth(step%1))/3;
    rail.style.transform='translate3d('+(-travel*distance)+'px,0,0)';
    const count=$('.count'), label='0'+(1+Math.round(travel*3))+' / 04';
    if(count.textContent!==label)count.textContent=label;
    $('.progress i').style.transform='scaleX('+(.1+.9*travel)+')';
  }
  sides.forEach((el,i)=>el.style.transform='translateX('+(i?1:-1)*(1-split)*36+'vw)');
  tiles.forEach((el,i)=>{
    const v=1-smooth((1-t-i*.035)*2.2);
    el.style.transform='translateY('+v*20+'svh) rotate('+(i-2)*v*6+'deg)';
  });
}
function schedule(){if(!pending){pending=true;requestAnimationFrame(draw)}}
addEventListener('scroll',schedule,{passive:true});
addEventListener('resize',schedule);
addEventListener('load',schedule);
reduced.addEventListener('change',schedule);


for(const a of all('a[href^="#"]'))a.onclick=async e=>{
  if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
  e.preventDefault();
  if(menu.open)await closeMenu();
  const dest=$(a.hash);
  dest.tabIndex=-1;
  dest.focus({preventScroll:true});
  dest.scrollIntoView({behavior:reduced.matches?'instant':'smooth'});
};

// Only mount the phone controls and deck at phone widths. Restore the same
// desktop elements and their handlers if the viewport crosses the breakpoint.
const phoneLayout=$('#phone-layout').content;
const additions=[...phoneLayout.children];
const lock=phoneLayout.querySelector('.lock');
const news=phoneLayout.querySelector('.news');
const deck=phoneLayout.querySelector('.social-deck');
const hand=deck.querySelector('.hand');
const cards=[...hand.children];
const frames=all('.rail article');
// Keep both reels in reading order without pinning or translating the players.
const compactHighlights=frames.length===3 || frames.length===4;
if(compactHighlights){
  highlights.classList.add('highlights-grid');
  highlights.classList.toggle('four-highlights',frames.length===4);
  const reveal=new IntersectionObserver(entries=>{
    for(const entry of entries){
      if(!entry.isIntersecting)continue;
      reveal.unobserve(entry.target);
      if(!reduced.matches)entry.target.animate(
        [{opacity:0,transform:'translateY(18px)'},{opacity:1,transform:'translateY(0)'}],
        {duration:phone.matches?320:520,delay:phone.matches?0:frames.indexOf(entry.target)*75,easing:ease,fill:'backwards'});
    }
  },{threshold:.06});
  frames.forEach(el=>reveal.observe(el));
}
const ink=$('.ink'), from=$('.from'), word=$('.word');
const compactLinks=new Map();
function compact(link,label){
  const old=[...link.childNodes],aria=link.getAttribute('aria-label');
  compactLinks.set(link,()=>{
    link.replaceChildren(...old);
    if(aria===null)link.removeAttribute('aria-label');else link.setAttribute('aria-label',aria);
  });
  link.textContent=label;
  link.setAttribute('aria-label',label);
}
let phoneMounted=false;
function setPhone(){
  phoneReveals.disconnect();
  if(phone.matches){
    for(const el of [...sides,...lines,...tiles]){
      el.style.removeProperty('transform');
      el.style.removeProperty('opacity');
      el.style.removeProperty('clip-path');
      phoneReveals.observe(el.matches('.side') ? el.querySelector('img')||el : el);
    }
    shift();
    rail.style.removeProperty("transform");
    hero.append(lock);
    stage.append(news);
    $('.tiles').append(phoneLayout.querySelector('.more'));
    $('.follow').prepend(deck);
    $('.end').append(phoneLayout.querySelector('.closing'),phoneLayout.querySelector('.contact-pill'));
    all('header .get,.controls .get').forEach(a=>compact(a,'Get App ↗'));
    compact($('#menu nav>a:last-of-type'),'Coming Soon');
    compact($('#menu .small a[href*="contact"]'),'Contact');
    compact($('.end nav:nth-of-type(2) .label'),'Follow');
    compact($('.end nav:first-of-type a:last-of-type'),'Coming Soon');
    selectImage(0);
  }else{
    additions.forEach(el=>phoneLayout.append(el));
    compactLinks.forEach(restore=>restore());
    compactLinks.clear();
    if(phoneMounted){
      [...frames,word,from,ink,hero].forEach(el=>el.removeAttribute('style'));
      hero.classList.remove('paused');
      lock.setAttribute('aria-pressed','false');
      lock.querySelector('span').textContent='Tap to pause';
    }
  }
  phoneMounted=phone.matches;
  draw();
}
for(const text of ['Local games. Live scores.', 'Real stats.']){
  const line=document.createElement('div');
  for(let i=0;i<2;i++){
    const part=document.createElement('span');
    part.textContent=(text+'  ').repeat(5);
    line.append(part);
  }
  news.append(line);
}
lock.onclick=()=>{
  const paused=hero.classList.toggle('paused');
  lock.setAttribute('aria-pressed',String(paused));
  lock.querySelector('span').textContent=paused?'Tap to play':'Tap to pause';
};
function drawPhone(p,offset){
  const z=smooth(p*1.37);
  hero.style.transform='translateY('+(-1.5*z)+'%) scale('+(1-.37*z)+')';
  // Fade the composited layer instead of
  // re-filtering the whole hero and redrawing a rounded clip every frame.
  hero.style.opacity=1-.36*z;
  hero.inert=p>.2;
  for(const el of [...controls,word,lock])el.style.opacity=1-clamp(p*5);
  ink.style.clipPath='inset(0 '+(1-smooth((p-.42)*2.55))*100+'% 0 0)';
  from.style.opacity=news.style.opacity=smooth((p-.38)*3);

  if(!compactHighlights)frames.forEach((el,i)=>el.style.translate='0 '+(reduced.matches?0:offset*[56,-62,-38,64][i])+'px');
}

// Keep the five originals in DOM order. Cards wrap only after fading out.
const spread=$('.posts .fan');
const posts=[...spread.querySelectorAll('a')];
const counter=deck.querySelector('output');
counter.setAttribute('aria-live','off');
const pause=document.createElement('button');
pause.type='button';
pause.className='post-pause';
const cycle=deck.querySelector('.cycle');
let paused=false, hover=false, visible=false, drag=null;
let position=0, target=null, last=0, raf=0, current=-1;
const wrap=(n,size)=>((n%size)+size)%size;
function paintPosts(){
  const mobile=phone.matches;
  const items=mobile?cards:posts;
  const size=items.length;
  const index=wrap(Math.round(position),size);
  if(mobile && current!==index){
    current=index;
    cards.forEach((card,i)=>card.setAttribute('aria-hidden',String(i!==index)));
    counter.textContent='0'+(index+1)+' / 0'+size;
  }
  items.forEach((el,i)=>{
    const slot=mobile?i:i-Math.floor(size/2);
    const x=wrap(slot-position+size/2,size)-size/2;
    const opacity=smooth((size/2-Math.abs(x))*2);
    const scale=1-.035*x*x;
    el.style.transform='translate3d('+x*(mobile?102:104)+'%,'+x*x*2.4+'%,0) rotate('+x*4+'deg) scale('+scale+')';
    el.style.opacity=opacity;
    el.style.pointerEvents=mobile||opacity<.1?'none':'';
  });
}
function queuePosts(){
  if(!raf && visible && !document.hidden)raf=requestAnimationFrame(movePosts);
}
function movePosts(now){
  raf=0;
  const dt=last?Math.min(40,now-last):0;
  last=now;
  if(target!==null){
    position+=(target-position)*(1-Math.exp(-dt/90));
    if(reduced.matches||Math.abs(target-position)<.001){
      position=target;
      target=null;
    }
  }else if(!paused&&!hover&&!drag&&!reduced.matches){
    position+=dt/4700;
  }else{
    last=0;
    return;
  }
  paintPosts();
  queuePosts();
}
function turn(step){
  target=Math.round(target??position)+step;
  paused=true;
  syncPause();
}
function syncPause(){
  pause.hidden=reduced.matches;
  pause.textContent=paused?'▶':'Ⅱ';
  pause.setAttribute('aria-label',(paused?'Play':'Pause')+' highlights');
  counter.setAttribute('aria-live',paused||reduced.matches?'polite':'off');
  queuePosts();
}
pause.onclick=()=>{paused=!paused;syncPause()};
cycle.querySelectorAll('button').forEach((button,i)=>button.onclick=()=>turn(i?1:-1));
hand.onpointerdown=e=>{
  if(!e.isPrimary||e.button!==0)return;
  target=null;
  drag={id:e.pointerId,x:e.clientX,start:position,width:cards[0].offsetWidth*1.02};
  hand.setPointerCapture(e.pointerId);
};
hand.onpointermove=e=>{
  if(drag?.id!==e.pointerId||reduced.matches)return;
  position=drag.start+Math.max(-1,Math.min(1,(drag.x-e.clientX)/drag.width));
  paintPosts();
};
hand.onpointerup=e=>{
  if(drag?.id!==e.pointerId)return;
  const dx=e.clientX-drag.x;
  const start=drag.start;
  drag=null;
  if(Math.abs(dx)>32){
    position=reduced.matches?start:position;
    target=Math.round(start)-Math.sign(dx);
    turn(0);
  }else if(Math.abs(dx)>5)turn(0);
  else queuePosts();
};
hand.onlostpointercapture=hand.onpointercancel=()=>{
  if(drag){position=drag.start;drag=null;paintPosts();queuePosts()}
};
hand.ondragstart=()=>false;
spread.onpointerenter=e=>{if(e.pointerType==='mouse')hover=true};
spread.onpointerleave=()=>{hover=false;queuePosts()};
spread.onfocusin=e=>{
  if(!e.target.matches(':focus-visible'))return;
  paused=true;
  position=0;
  paintPosts();
  syncPause();
};
const postObserver=new IntersectionObserver(([entry])=>{
  visible=entry.isIntersecting;
  last=0;
  queuePosts();
});
function layoutPosts(){
  postObserver.disconnect();
  (phone.matches?cycle:spread.parentElement).append(pause);
  hover=false;
  drag=null;
  target=null;
  position=0;
  last=0;
  paintPosts();
  syncPause();
  postObserver.observe(phone.matches?deck:spread);
}
document.addEventListener('visibilitychange',()=>{last=0;queuePosts()});
reduced.addEventListener('change',layoutPosts);
phone.addEventListener('change',setPhone);
phone.addEventListener('change',layoutPosts);
setPhone();
layoutPosts();
