'use strict';
// The journey. `s` is the visitor's place (0 home, 1-3 story, 4 our app, 5-8 demo stats, 9 get the app).
// One number drives camera, film, phone and text, so every change is one continuous move.
const $=q=>document.querySelector(q),all=q=>[...document.querySelectorAll(q)],clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),mix=(a,b,t)=>a+(b-a)*t,S=(a,b,x)=>{const u=clamp((x-a)/(b-a));return u*u*(3-2*u)};
const calm=matchMedia('(prefers-reduced-motion: reduce)').matches,APP=4,LAST=9;
const cameraStops=[-3,-2,-1,0,1,4,5,6,7,8],camera=s=>{const i=Math.min(8,Math.floor(s));return mix(cameraStops[i],cameraStops[i+1],s-i)};
const chapters=[['Our App',4,4],['Player stats',5,5]];
const draw=courtScene($('#court')),phone=$('#phone'),stage=$('#stage'),guide=$('#guide'),cue=$('#cue');
let s=0,goal=0,speed=0,at=-1,side=0,W,H,tall,mx=0,my=0,tx=0,ty=0,sound=null,audible=false,prev=0,painted=0,dirty=true,cutting=false,phoneBox={w:0,h:0,x:0},heroAt=0,hero=0;

/* ---------- guide text for the scorer ---------- */
const steps=[
 ['Scorer demo   /   01 of 03','You’re the<br> <em>scorer.</em>','Down two. Two seconds left.<br class="shortLine"> <b>Tap #88 Tushal Singh.</b>'],
 ['Scorer demo   /   02 of 03','Find<br> <em>Sehaj.</em>','<b>Tap #1 Sehaj Sekhon</b> to play the pass.'],
 ['Scorer demo   /   03 of 03','Log the<br> <em>three.</em>','<b>Tap 3PT made</b> to record the winner.'],
 ['Final   /   Railways 73 – 72 Punjab','At the<br> <em>buzzer.</em>','Sehaj hit the three. You put it on the board.']];
let shownStep='';
function tellStep(){
 const inPass=scorer.beat===2&&scorer.frame<film.catch;
 const flying=scorer.beat===3&&!scorer.party,key=flying?'fly':inPass?'pass':scorer.beat;
 guide.classList.toggle('quiet',flying);guide.classList.toggle('final',scorer.party);
 if(key===shownStep||flying){shownStep=key;return}
 shownStep=key;const [a,b,c]=inPass?['Scorer demo   /   02 of 03','The<br> <em>pass.</em>','Watch Sehaj move into space.']:steps[scorer.beat];
 guide.querySelector('.label').textContent=a;guide.querySelector('h2').innerHTML=b;guide.querySelector('p').innerHTML=c;
 if(!calm)guide.animate([{opacity:0,transform:'translateY(14px)'},{opacity:1,transform:'none'}],{duration:420,easing:'cubic-bezier(.2,.8,.2,1)'})
}
let lastFrame=0,beatAt=0,heldAt=0;
let statsTimer;
function scheduleStats(){
 clearTimeout(statsTimer);
 // The winning basket comes before the replay ends. Keep the full celebration.
 if(at!==APP||!scorer.finished)return;
 statsTimer=setTimeout(()=>{
  if(at===APP&&goal===APP&&scorer.finished&&!modalOpen()&&!$('#nav').classList.contains('open'))go(APP+1);
 },3000);
}
const scorer=createScorer({
 onChange(kind){
  if(kind==='state'){heldAt=performance.now();beatAt=heldAt-620;scheduleStats()}
  tellStep();if(kind==='layout')measure();dock();mixSound(kind==='tap');if(kind==='tap'&&audible)sound.confirm(scorer.beat-1);dirty=true}, // the hit comes after the mood change, or the change would cut it off
 onFrame(n,st){
  const past=f=>st.playing&&lastFrame<f&&n>=f&&n-lastFrame<6;
  if(audible){if(past(925))sound.whoosh();if(past(film.catch))sound.grab();if(past(film.buzzer))sound.zero()}
  if(past(film.net)){if(audible)sound.swish();if(!calm)scorer.fx.score()}
  if(!calm&&st.playing&&n-lastFrame>40&&n-lastFrame<230)scorer.fx.cut();
  lastFrame=n
 }
});

// Only the recorded game and its verified scoring leaders are part of this tour.
const screens=[document.createElement('div')];
screens[0].innerHTML='<article class="leaders"><h3>Game leaders</h3><small>BHAVNAGAR · 8 JAN 2025</small>'+leaders()+'</article>';
$('#screens').append(screens[0]);
function openView(i){
 if(i!==5)return;
 cue.querySelector('h2').innerHTML='Game<br> <em>leaders.</em>';
 cue.querySelector('p').textContent='Final · Railways 73–72 Punjab';
 cue.querySelector('.pill').textContent='App stats ↗';
}
// Use the same internal-link transition as the rest of the site.
function leaveDemo(path){
 const link=document.createElement('a');
 link.href=path;
 document.body.append(link);
 link.click();
 link.remove();
}
cue.querySelector('.pill').onclick=()=>leaveDemo('/stats/');
const locked=()=>!scorer.done;
function go(n){
 menu(false);
 if(n<4){leaveDemo('/');return}
 if(n>5){leaveDemo('/stats/');return}
 goal=n;if(calm)s=n;
}
function next(){if(at===APP&&!scorer.done){if(scorer.beat<3)scorer.tap();return}go(at+1)}
function back(){if(at===APP&&scorer.beat>0)scorer.rewind(scorer.beat-1);else go(at-1)}
let base=0,idle=0,nudged=0;
function push(d){
 if(modalOpen()||cutting||$('#nav').classList.contains('open'))return;
 clearTimeout(idle);let to=clamp(goal+d,4,5);
 if(to>APP&&base<=APP&&locked()){to=APP;if(base===APP&&performance.now()-nudged>900){nudged=performance.now();scorer.nudge()}}
 goal=to;idle=setTimeout(()=>{const m=goal-base;goal=base+(Math.abs(m)>.2?Math.sign(m):0);base=goal},150)
}
addEventListener('wheel',e=>push(e.deltaY*(e.deltaMode?18:1)*.0013),{passive:true});
let touch=null;
addEventListener('touchstart',e=>{touch=e.target.closest('input,dialog,nav')?null:e.touches[0].clientY},{passive:true});
addEventListener('touchmove',e=>{if(touch===null)return;const y=e.touches[0].clientY;push((touch-y)/H*2.1);touch=y},{passive:true});
addEventListener('keydown',e=>{
 if(modalOpen()||e.target.matches('input'))return;
 if(['ArrowRight','ArrowDown','PageDown'].includes(e.key)){e.preventDefault();next()}
 else if(['ArrowLeft','ArrowUp','PageUp'].includes(e.key)){e.preventDefault();back()}
 else if(e.key==='Home')go(0);else if(e.key==='End')go(LAST);else if(e.key==='Escape')menu(false)
});
const modal=$('#modal'),modalOpen=()=>modal.open;
$('#credits').onclick=()=>modal.showModal();$('#close').onclick=()=>modal.close();modal.onclick=e=>{if(e.target===modal)modal.close()};
function menu(open){$('#nav').classList.toggle('open',open);$('#menu').setAttribute('aria-expanded',open)}
$('#menu').onclick=()=>menu(!$('#nav').classList.contains('open'));
all('[data-go]').forEach(b=>b.onclick=()=>go(+b.dataset.go));all('[data-next]').forEach(b=>b.onclick=next);
all('[data-side]').forEach(b=>b.onclick=()=>{side=+b.dataset.side;next()});
$('#back').onclick=back;$('#skip').onclick=()=>go(at+1);$('#again').onclick=()=>scorer.restart();

chapters.forEach(([name,a])=>{const b=document.createElement('button');b.innerHTML=`<i></i><span>${name}</span>`;b.onclick=()=>go(a);$('#map').append(b)});
function dock(){
 const label=$('#map button:nth-child(3) span');if(label)label.textContent='Stats';
 all('#map button').forEach((b,i)=>{const [,a,z]=chapters[i],on=at>=a&&at<=z,part=on?(at===APP?(scorer.beat+1)/4:(at-a+1)/(z-a+1)):at>z?1:0;b.classList.toggle('on',on);b.setAttribute('aria-current',on?'step':'false');b.style.setProperty('--done',part*100+'%')});
 $('#back').classList.toggle('off',at===0);
 $('#skip').textContent=at===APP?(tall?'Stats':'Player stats'):'App stats'
}
function arrive(i){
 const was=at;at=i;base=i;
 document.body.dataset.at=i;document.body.classList.toggle('app',i===APP);document.body.classList.toggle('stats',i>4&&i<9);
 all('.scene').forEach(e=>e.inert=+e.dataset.s!==i);guide.inert=i!==APP;cue.inert=$('#rail').inert=!(i>4&&i<9);$('footer').inert=i!==LAST;phone.inert=i<APP||i===LAST;$('#film').inert=i!==APP;$('#live').inert=i!==APP;
 if(i===APP)scorer.resume();else if(was===APP)scorer.sleep();
 if(i!==APP)clearTimeout(statsTimer);

 openView(i);all('#rail button').forEach(b=>b.classList.toggle('on',+b.dataset.go===i));
 all('nav button').forEach(b=>{const g=+b.dataset.go;b.classList.toggle('on',g===1?i<4:g===5?i>4&&i<9:g===i)});
 const word=['','','','','','Stats','Rank','Team','Table'][i]||'';
 for(const e of [$('#ghost'),$('#ghostline')]){e.textContent=word;if(word&&!calm)e.animate([{translate:(i>=was?16:-16)+'vw 0'},{translate:'0 0'}],{duration:900,easing:'cubic-bezier(.2,.8,.2,1)'})}
 if(word&&!calm)$('#ghostline').animate([{opacity:1},{opacity:1,offset:.6},{opacity:0}],{duration:1900,fill:'forwards'}); // the outline crosses the phone, then leaves it clear to use
 netClip(i===3);
 dock();mixSound()
}

/* ---------- the story's hall ---------- */
const hallShots=all('#hall>picture'),clip=$('#hall video');
function netClip(on){
 if(!on||calm){clip.pause();if(!on)clip.style.opacity=0;return}
 const src=tall?'hall-net-tall.mp4':'hall-net-wide.mp4';if(!clip.src.endsWith(src))clip.src='/our-app/'+src;
 clip.currentTime=0;clip.play().then(()=>clip.style.opacity=1).catch(()=>{}) // if it cannot play, the still picture stays
}
function drawHall(){
 const show=s>.3&&s<3.95;$('#hall').style.visibility=show?'visible':'hidden';if(!show)return;
 $('#hall').style.opacity=S(.3,.75,s);
 for(const e of [...hallShots,clip]){
  const n=+e.dataset.n,off=e.dataset.from&&+e.dataset.from!==side,o=off?0:n===1?1:S(n-.55,n-.2,s);if(e!==clip)e.style.opacity=o;
  const push=calm?1:1.05+.05*(s-n)+(n===2?.9*S(.05,.8,s-2):n===1?.16*S(0,.8,s-1):0);
  e.style.transform=`translate3d(${mx*-26}px,${my*-16}px,0) scale(${push})`
 }
}

/* ---------- sound ---------- */
const beat=()=>{if(!calm&&at===APP&&scorer.held&&scorer.beat>0)scorer.thump()}; // with sound on, the drum calls this; without, a timer does
function mixSound(tapped){
 if(!sound||!audible)return;const b=scorer.beat,h=scorer.held;
 if(!tapped&&at===APP&&!h&&!scorer.playing&&!scorer.finished){sound.mood('pause');return}
 sound.mood(at!==APP?'calm':scorer.done?(scorer.finished?'after':'win'):b===3?'flight':b===2?(h?'ready':'rise'):b===1?'hunt':'tense',scorer.left)
}
$('#sound').onclick=e=>{
 audible=!audible;sound??=initSound(beat);sound.enable(audible);if(audible)sound.pop();mixSound();
 const b=e.currentTarget;b.setAttribute('aria-pressed',audible);b.setAttribute('aria-label',audible?'Turn sound off':'Turn sound on');b.lastElementChild.textContent=audible?'Sound on':'Sound off'
};
document.addEventListener('click',e=>{if(audible&&e.target.closest('button,a')&&!e.target.closest('#sound'))sound.pop()},true);
document.addEventListener('visibilitychange',()=>{if(document.hidden){scorer.sleep();sound?.enable(false)}else{if(at===APP)scorer.resume();if(audible){sound.enable(true);mixSound()}}});

/* ---------- layout and frame loop ---------- */
let handled=0;
function aim(e){
 handled=performance.now();const local=e.target.closest('#phone')&&at===APP&&!tall;
 tx=clamp(local?(e.clientX-phoneBox.x)/phoneBox.w:e.clientX/W-.5,-.5,.5);
 ty=clamp(e.clientY/H-.5,-.5,.5)
}
addEventListener('pointermove',aim,{passive:true});
addEventListener('pointerdown',aim,{passive:true});

document.documentElement.addEventListener('pointerleave',()=>tx=ty=0);
for(const n of ['pointerup','pointercancel'])addEventListener(n,e=>{if(e.pointerType!=='mouse')tx=ty=0},{passive:true});
// Phones, demo stats: a close-up of the app instead of a tiny whole phone, so every bar and row fits a thumb.
let railEnd=0;
function closeUp(){
 const p=cue.querySelector('p'),line=parseFloat(getComputedStyle(p).lineHeight),rail=$('#rail');railEnd=rail.offsetTop+rail.offsetHeight+10;
 const high=cue.offsetTop-Math.max(0,2*line-p.offsetHeight)-14-railEnd,wide=Math.min(W*.892,high/.8),part=high/((wide-6)*1560/720);
 for(const [k,v] of [['--lw',wide+'px'],['--lh',high+'px'],['--from',clamp({5:.5,6:.7,7:.47,8:.45}[at]-part/2||0,0,Math.max(0,1-part))*-100+'%']])phone.style.setProperty(k,v)
}
function measure(){
 W=innerWidth;H=innerHeight;tall=W<=H;const low=H<560,live=(tall||low)&&at<=APP;
 phone.classList.toggle('panel',live);const was=phoneBox.h,close=tall&&W<600&&at>APP;phone.classList.toggle('lens',close);if(close)closeUp();phoneBox={w:phone.offsetWidth,h:phone.offsetHeight,x:tall?W/2:W*.055+phone.offsetWidth/2};
 document.documentElement.style.setProperty('--phone-w',phoneBox.w+'px');
 // The celebration: the phone takes the middle, as large as the space between the header and the controls allows.
 const roof=$('header').getBoundingClientRect().bottom+8,deck=$('#dock').getBoundingClientRect().top;
 phoneBox.low=deck-(H>900?16:7)-phoneBox.h/2;
 if(tall){
  const mobile=W<=600&&scorer.party&&at===APP,floor=guide.offsetTop-12;
  // Keep the starting centre stable as the scoring controls collapse into the result.
  if(mobile){
   const start=parseFloat(getComputedStyle(phone).getPropertyValue('--scoring-height'));
   phoneBox.low+=(phoneBox.h-start)/2;
   if(was===start&&hero===0&&!calm)phone.animate([{height:start+'px'},{height:phoneBox.h+'px'}],{duration:650,easing:'ease-in-out'});
  }
  phoneBox.fit=Math.min(1,(floor-roof)/phoneBox.h);
  phoneBox.mid=Math.min(H*(mobile?.5:.49),floor-phoneBox.h*phoneBox.fit/2)
 }
 else{phoneBox.fit=Math.min(1.12,(deck-14-roof)/phoneBox.h);phoneBox.mid=(roof+deck-14)/2}
 if(live&&W>600&&was&&was!==phoneBox.h&&at===APP&&!calm)phone.animate([{height:was+'px'},{height:phoneBox.h+'px'}],{duration:900,easing:'cubic-bezier(.3,.75,.2,1)'});
 document.documentElement.style.setProperty('--after-phone',(phoneBox.x+phoneBox.w/2)+'px');
 const f=$('#view').getBoundingClientRect();scorer.resize({left:tall?0:phoneBox.x+phoneBox.w/2,w:f.width,h:f.height});dirty=true
}
addEventListener('resize',measure);
function render(t){
 const film=S(3.3,3.9,s)*(1-S(4.12,4.7,s)),p=camera(s),i=Math.round(s);
 drawHall();stage.style.setProperty('--mx',mx.toFixed(4));stage.style.setProperty('--my',my.toFixed(4));$('#court').style.visibility=s<.8?'visible':'hidden';
 if(s<.8&&(dirty||t-painted>32)){draw(t,p,mx,my,side,calm,0);painted=t}
 $('#film').style.opacity=film;$('#veil').style.setProperty('--right',S(4.3,5,s)*(tall?1:1-S(8,8.7,s)));$('#film').style.visibility=film?'visible':'hidden';
 all('.scene').forEach(e=>{const o=1-S(.12,.42,Math.abs(s-e.dataset.s));e.style.opacity=o;e.style.visibility=o?'visible':'hidden';e.style.transform=`translate3d(0,${(e.dataset.s-s)*70}px,0)`});
 $('footer').style.opacity=S(8.6,9,s);$('footer').style.visibility=s>8.6?'visible':'hidden';
 const inApp=S(3.65,4,s)*(1-S(4,4.3,s)),inStats=S(4.7,5,s)*(1-S(8.05,8.4,s));
 const told=scorer.party?clamp((hero-.94)/.06):1;guide.style.opacity=inApp*told;guide.style.visibility=inApp&&told?'visible':'hidden'; // the last words wait until the phone has moved out of their way

 for(const e of [cue,$('#rail'),$('#ghost')]){e.style.opacity=inStats;e.style.visibility=inStats?'visible':'hidden'}
 const seen=S(3.35,3.9,s)*(1-S(8.1,8.6,s))*(tall?1-S(4.15,4.4,s)*(1-S(4.6,4.9,s)):1);
 $('#ghostline').style.visibility=inStats>.5?'visible':'hidden';
 phone.style.opacity=seen;phone.style.visibility=seen?'visible':'hidden';
 if(seen){
  const low=H<560&&!tall,c=S(4.1,4.9,s),x=mix(phoneBox.x,W/2,tall?1:Math.max(c,hero)),panelY=mix(phoneBox.low,phoneBox.mid,hero),y=tall?(s<4.5?panelY:phone.classList.contains('lens')?railEnd+phoneBox.h/2:H*.445):low?mix(panelY,(H-8)/2,c):mix(mix(H*.5,phoneBox.mid,hero),H*.505,c),grow=mix(1,phoneBox.fit,hero*(1-c)),bob=calm||tall?0:Math.sin(t*.0009)*3;
  const turn=(tall?0:mix(mix(8,0,hero),Math.sin(s*Math.PI)*10,c)-(1-S(3.35,3.95,s))*40)-Math.sin(hero*Math.PI)*(tall?9:20)*(1-c);
  const steady=calm||(tall&&W<=600&&s===APP); // Keep scoring targets still under a finger.
  phone.style.transform=`translate3d(${x+mx*(tall?0:18)}px,${y+bob+my*(tall?0:12)}px,0) translate(-50%,-50%) scale(${grow}) perspective(1300px) rotateY(${steady?0:turn+mx*(tall?8:22)}deg) rotateX(${steady?0:-my*(tall?10:14)}deg)`;
  phone.style.setProperty('--gx',(mx*-99+(calm?0:5*Math.sin(t*.00086)))+'%');phone.style.setProperty('--gy',my*-60+'%')
 }
 $('#live').style.opacity=1-S(4.3,4.6,s);$('#live').style.visibility=s<4.6?'visible':'hidden';
 screens.forEach((d,k)=>{const v=k===0?1:k<4?S(5.15,5.85,s):S(k+2.15,k+2.85,s);d.style.transform=`translate3d(${(1-v)*100}%,0,0)`});
 dirty=false
}
function loop(t){
 const dt=Math.min(.05,(t-prev)/1000||.016);prev=t;
 if(!calm&&matchMedia('(hover:none)').matches&&t-handled>1400){tx=Math.sin(t*.00062)*.22;ty=Math.cos(t*.00047)*.16} // touch screens: a slow sway until a finger leads
 mx+=((calm?0:tx)-mx)*(1-Math.exp(-dt*7));my+=((calm?0:ty)-my)*(1-Math.exp(-dt*7));
 const gap=goal-s,top=s>1.98&&s<3&&gap>0?.42:s>=3&&s<4?.75:1.15; // the story shot gets time to breathe
 speed+=(clamp(gap*5,-top,top)-speed)*(1-Math.exp(-dt*11));
 if(Math.abs(gap)<.001&&Math.abs(speed)<.02){if(s!==goal){s=goal;dirty=true}speed=0}else{const b=s;s+=speed*dt;if((goal-b)*(goal-s)<0)s=goal;dirty=true;if(audible&&b<2.79&&s>=2.79)sound.swish()}
 const i=Math.round(s);if(i!==at){arrive(i);measure()}
 // Two beats of the music: it leaves on the cut and lands with the next bar.
 const heroGoal=scorer.party?1:0;if(heroAt!==heroGoal){heroAt=calm?heroGoal:clamp(heroAt+Math.sign(heroGoal-heroAt)*dt/1.38);const v=1-heroAt;hero=heroAt<.5?8*heroAt**4:1-8*v**4;dirty=true}
 if(!document.hidden&&!modalOpen()&&at===APP&&scorer.held&&scorer.beat>0&&!audible&&t-heldAt<5600&&t-beatAt>(scorer.beat===2?717:1433)){beatAt=t;beat()}
 if(s>3.3&&s<4.7)scorer.draw(t,dt,mx,my,calm,hero);
 if(dirty||Math.abs(tx-mx)>.002||Math.abs(ty-my)>.002||s>3.3&&s<4.7||t-painted>32)render(t);
 requestAnimationFrame(loop)
}
// Match the home-page roll on text controls without replacing their icons.
for(const el of all('header nav>a,header nav>button,.logo span,.get>span,#guide .row button,.scene .row button,#rail button')){
 const text=[...el.childNodes].find(n=>n.nodeType===3&&n.textContent.trim());
 if(!text)continue;
 const reel=document.createElement('span');reel.className='reel';
 [...text.textContent.trim()].forEach((ch,i)=>{const b=document.createElement('b');b.textContent=ch;b.style.setProperty('--delay',i*10+'ms');reel.append(b)});
 text.replaceWith(reel);
}
all('#nav>a,#nav>button').forEach((el,i)=>el.onmouseenter=el.onfocus=()=>all('.mosaic img').forEach((img,j)=>img.classList.toggle('active',j===[0,1,1,2,3][i])));
const link=new URLSearchParams(location.search);s=goal=APP;
measure();arrive(Math.round(s));measure();tellStep();requestAnimationFrame(loop);
(window.requestIdleCallback||setTimeout)(()=>scorer.load());
