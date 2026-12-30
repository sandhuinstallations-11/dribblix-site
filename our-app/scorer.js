'use strict';
// Match report in Credits. Only documented scoring figures, plus the owner's rebound figure.
const results=[
 ['RAIL','Sehaj Sekhon',22,6],['PUN','Gurbaz Sandhu',20],['RAIL','Palpreet Singh',18],
 ['PUN','Nawaz Panaich',16],['PUN','Gurwinder Singh',13],['PUN','Amjyot Gill',10]
];
function leaders(){
 return results.map(([team,name,pts,reb])=>'<p><b>'+team+'</b><span>'+name+'</span><em>'+pts+' PTS'+(reb?' · '+reb+' REB':'')+'</em></p>').join('');
}

// The scorer demo. One rule keeps it in sync: everything on screen is worked out from the video frame being shown.
function createScorer({onChange,onFrame}){
 const $=q=>document.querySelector(q),all=q=>[...document.querySelectorAll(q)],clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));
 const video=$('#film video'),frame=$('#frame'),fx=createFx($('#fx')),tags=all('.tag'),spot=$('#spot'),scrub=$('#beats input'),pp=$('#pp'),three=$('#three'),log=$('.log');
 const holds=film.holds,frames=film.frames,END=frames.length-1,b0=film.cuts[1].from;
 const toSource=c=>frames[c],toClip=n=>frames.findIndex(v=>v>=n);
 let shownAt=0,tapQueued=false,clip=0,beat=0,playing=false,wanted=false,tall=null,area={left:0,w:innerWidth,h:innerHeight},ticket=0,score=null,wake=0;

 // Cards on the phone, straight from the two real line-ups.
 for(const side of ['home','away']){
  const t=play[side];$('.side.'+side+' small').textContent=t.name;$('.team.'+side+' small').textContent=t.name;
  for(const [n,name] of t.five){
   const el=document.createElement(side==='home'?'button':'i'),at=name.indexOf(' ');el.className='card';
   el.innerHTML=`<b>${n}</b><span><strong>${name.slice(0,at)}</strong>${name.slice(at+1)}</span>`;
   if(side==='home'){el.dataset.n=n;el.setAttribute('aria-label',`Number ${n}, ${name}`)}
   $('.team.'+side+' div').append(el)
  }
 }
 const targets=()=>beat===0?all(`[data-n="${play.passer}"]`):beat===1?all(`[data-n="${play.shooter}"]`):beat===2?[three]:[];
 const n=()=>toSource(clip),limit=()=>beat<3?toClip(holds[beat]):END,held=()=>!playing&&clip>=limit()&&beat<3,done=()=>clip>=toClip(film.net);

 // Local servers can ignore byte ranges and restart the clip on a seek.
 // On compact phones the single short MP4 is seekable in memory.
 let loading=null,objectURL='';
 function load(){
  const t=innerWidth<=innerHeight;if(t===tall)return;
  const resumeAt=playing;tall=t;
  const c=film[t?'tall':'wide'];video.poster="/our-app/"+c.file.replace('mp4','jpg');
  if(objectURL){URL.revokeObjectURL(objectURL);objectURL=''}
  loading=null;
  if(!t||innerWidth>600){use(c.file,resumeAt);return}
  const request=fetch('/our-app/'+c.file).then(r=>{
    if(!r.ok)throw Error('Replay unavailable');
    return r.blob()
  }).then(blob=>{
    if(loading!==request)return;
    objectURL=URL.createObjectURL(blob);
    loading=null;use(objectURL,playing&&wanted)
  }).catch(()=>{
    if(loading!==request)return;
    loading=null;use(c.file,playing&&wanted)
  });
  loading=request;
 }
 function use(src,resumeAt){
  video.src=src.startsWith("blob:")?src:"/our-app/"+src;video.load();
  video.onloadedmetadata=()=>{if(clip)seek(clip);if(resumeAt&&playing)start()}
 }
 // iPhones refuse film from servers that cannot send it in pieces. Then fetch the whole file once and play that.
 let rescuing='';
 function rescue(){
  const file=film[tall?'tall':'wide'].file;if(video.readyState||rescuing===file)return;rescuing=file;
  fetch("/our-app/"+file).then(r=>{if(!r.ok)throw r.status;return r.blob()}).then(b=>{if(film[tall?'tall':'wide'].file===file&&!video.readyState)use(URL.createObjectURL(new Blob([b],{type:'video/mp4'})),playing||wanted)}).catch(()=>{rescuing=''})
 }
 video.addEventListener('error',rescue);
 const seek=c=>{if(video.readyState>=1)video.currentTime=(c+.5)/film.fps};
 function tick(_,meta){
  if(video.requestVideoFrameCallback)video.requestVideoFrameCallback(tick);
  if(loading||video.readyState<2||video.seeking)return;
  show(Math.min(END,Math.floor((meta?meta.mediaTime:video.currentTime)*film.fps+.01)))
 }
 if(video.requestVideoFrameCallback)video.requestVideoFrameCallback(tick);
 else(function loop(){tick();requestAnimationFrame(loop)})();

 function show(c){
  clip=c;shownAt=performance.now();
  if(tapQueued&&beat===2&&n()>=film.catch){tapQueued=false;three.classList.remove('queued');beat=3;onChange('tap',beat)}

  if(playing&&clip>=limit()){if(clip>limit()){clip=limit();seek(clip)}pause();wanted=false}
  paint()
 }
 function start(){
  wanted=true;const id=++ticket;playing=true;load();if(loading)return;if(!video.readyState)setTimeout(rescue,6000);
  video.play().then(()=>{if(id!==ticket)return;playing=true;paint()}).catch(e=>{
   // Low-power phones refuse autoplay: go to the next freeze so the visitor's tap starts it.
   if(id!==ticket||e.name!=='NotAllowedError')return;playing=wanted=false;clip=limit();seek(clip);paint()});
  paint()
 }
 function pause(){tapQueued=false;three.classList.remove('queued');ticket++;playing=false;video.pause();paint()}
 function tap(el){
  const ok=targets().includes(el);
  if(!ok){if(beat<3){targets().forEach(t=>{t.classList.remove('nudge');void t.offsetWidth;t.classList.add('nudge')})}return false}
  if(beat===2&&n()<film.catch){tapQueued=true;three.classList.add('queued');if(!playing)start();else paint();return true}
  beat++;onChange('tap',beat);start();return true
 }
 function rewind(b){ // back to the freeze before beat b
  fx.reset();pause();beat=b;seek(toClip(holds[b]));clip=toClip(holds[b]);wanted=false;paint()
 }
 function restart(){fx.reset();pause();beat=0;clip=0;seek(0);start()}

 // The virtual camera: follows the play, pushes in on the key moments, drifts against the mouse.
 let base=1,eased=1,view={k:1,sx:0,sy:0};
 const lens=()=>tall?film.tall:film.wide,pt=(x,y)=>[(x-lens().x)*view.k-view.sx,y*view.k-view.sy];
 function layout(){
  const c=lens(),[w,h]=c.crop;base=Math.max(area.w/c.show[0],area.h/c.show[1]);
  Object.assign(frame.style,{width:w*base+'px',height:h*base+'px'});fx.size(area.w,area.h)
 }
 function draw(t,dt,mx,my,calm,hero){
  // The film shows 30 pictures a second; glide between them so the ball and camera move at the screen's own rate.
  const glide=Math.min(clip+(playing?clamp((t-shownAt)*film.fps/1000,0,.95):0),beat>2?END:knots[beat+1]),i=Math.floor(glide),gap=(frames[i+1]??frames[i])-frames[i];
  const src=frames[i]+(gap<4?gap*(glide-i):0),jolt=calm?0:fx.jolt(src);
  const c=lens(),[w,h]=c.crop,hold=held(),[x,y,push]=between(film.focus,src);
  eased+=((hold&&!calm?1.042:1)-eased)*(calm?1:1-Math.exp(-dt*(hold?1.1:3.2)));
  const normal=base*(calm?1:1.03)*(1+(push-1)*(tall?.55:1))*eased*(1+jolt*.022);
  const compact=tall&&area.w<=600;
  // Keep the shooter in frame at the prompt. Pull back as the shot leaves
  // his hands so the tracked apex clears the fixed controls.
  const tilt=compact?between([[957,0],[970,1],[1006,1],[1034,0]],src)[0]:between(film.lift,src)[0];
  const above=compact?area.clearance:tall?Math.min(103,Math.max(56,area.h*.223)):area.h<560?76:Math.max(106,area.h*.136);
  const fullShot=Math.max(area.w/w,(area.h-46-above)/438);
  const k=tall?mix(compact&&src>=b0?base:normal,Math.min(normal,fullShot),tilt):Math.max(normal,area.w/film.wide.clean),maxX=(tall?w:film.wide.clean)*k-area.w,maxY=h*k-area.h,m=Math.min(14,maxX/2),n0=Math.min(9,maxY/2),mid=(area.w+area.left*(1-hero))/2;
  const up=tilt,padding=tall?Math.min(40,area.h*.10):0;
  // Short or wide upright screens crop the bottom of the film: lift it to show the players, but keep the passer's face below his tag.
  const walk=tall?src<b0?Math.max(-padding,Math.min(620*k-area.h,170*k-75)):12:clamp(y*k-area.h*.46,n0,maxY-n0);
  // Reserve headroom for the top of the shot.
  const arcHeight=above+67*k;
  const sy=mix(walk,-arcHeight,up)+(compact?0:my*(tall?7:15)+jolt*6*Math.sin(t*.09));
  view={k,sx:clamp((x-c.x)*k-mid+(compact?0:mx*(tall?17:33)),0,Math.max(0,maxX)),sy};
  const phase=clamp((src-957)/13)*(1-clamp((src-1003)/17));
  $('#film').style.setProperty('--air',phase);
  frame.style.transform=`translate3d(${-view.sx}px,${-view.sy}px,0) scale(${k/base})`;
  const at=id=>pt(...between(film.tags[id],src)),p=at(beat===0?88:1);
  spot.style.transform=`translate3d(${p[0]}px,${p[1]+105*k}px,0) scale(${k})`;spot.style.opacity=hold?.78:0;
  tags.forEach(e=>{
   const id=+e.dataset.n,[tx,ty]=at(id),on=src<b0&&(id===88?beat===0||beat===1&&src<930:beat>=1&&src<950);
   if(on){
    const minimum=tall?114:area.h<560?111:Math.max(170,area.h*.18);
    const half=(e.offsetWidth>>1)+12,safeX=clamp(tx,half+(tall?0:area.left),area.w-half);
    e.style.transform=`translate3d(${safeX}px,${Math.max(minimum,ty)}px,0) translate(-50%,-100%)`;
   }e.classList.toggle('on',on)
  });
  fx.draw({src:n(),pt,k});
  if(hold){
    const el=beat===2?three:$('.team.home .card.guide');
    if(el){
      const a=el.getBoundingClientRect();
      const left=clamp(a.left+a.width/2-prompt.offsetWidth/2,8,innerWidth-prompt.offsetWidth-8);
      prompt.style.left=left+'px';
      prompt.style.setProperty('--tip',a.left+a.width/2-left+'px');
      prompt.style.top=(a.top-prompt.offsetHeight-19)+'px';
    }
  }
 }
 // The first seven seconds hold every decision, so the timeline gives each beat equal room.
 const knots=[0,...holds.map(toClip),toClip(film.net),END],stops=[0,.1,.37,.63,.9,1],bar=c=>{const i=Math.min(4,Math.max(0,knots.findLastIndex(k=>k<=c)));return stops[i]+(c-knots[i])/(knots[i+1]-knots[i])*(stops[i+1]-stops[i])},unbar=v=>{const i=Math.min(4,Math.max(0,stops.findLastIndex(s=>s<=v)));return Math.round(knots[i]+(v-stops[i])/(stops[i+1]-stops[i])*(knots[i+1]-knots[i]))};

 const prompt=$('#prompt');
 prompt.onclick=()=>tap(targets()[0]);
 const book=$('#climb div');
 book.innerHTML=leaders();
 let sig='',party=false;
 function paint(){
  const src=n(),live=src>=film.catch,secs=live?clamp((film.buzzer-src)/film.fps,0,play.seconds):play.seconds,made=done();
  const text=(Math.ceil(secs*10-1e-6)/10).toFixed(1),points=play.home.score+(made?play.points:0);
  all('.clk').forEach(e=>{if(e.textContent!==text)e.textContent=text});
  if(points!==score){all('.hs').forEach(e=>{e.textContent=points;if(score!==null&&made&&!calm)e.animate([{transform:'perspective(300px) rotateX(0)'},{transform:'perspective(300px) rotateX(-90deg) scale(1.2)',offset:.01},{transform:'perspective(300px) rotateX(0) scale(1.17)',offset:.45},{transform:'none'}],{duration:620,easing:'cubic-bezier(.2,.8,.2,1)'})});score=points}
  three.style.setProperty('--fill',beat<3?0:clamp((src-holds[2])/(film.net-holds[2])));
  scrub.value=bar(clip)*1000;$('#reel').style.setProperty('--at',bar(clip)*100+'%');$('#reel').style.setProperty('--n',bar(clip));
  if(party!==(src>=b0)){party=src>=b0;document.body.classList.toggle('party',party);onChange('layout');}
  const now=[beat,tapQueued,held(),made,playing,live,secs===0,clip>=END].join();
  if(now!==sig){
   sig=now;
   prompt.hidden=!held();
   if(!prompt.hidden){
     const label=['88','1','3PT'][beat];
     prompt.textContent='Click here · '+label;
     prompt.setAttribute('aria-label','Click here '+label);
   }
   all('[data-n],#three').forEach(e=>e.classList.toggle('guide',targets().includes(e)));
   all('.team .card').forEach(e=>e.classList.toggle('picked',+e.dataset.n===(beat===1?88:beat>1?1:0)));
   three.classList.toggle('done',made);
   $('#reel').classList.toggle('waiting',held());pp.classList.toggle('playing',playing);
   all('#beats i').forEach((m,i)=>{m.classList.toggle('done',made||i<beat);m.classList.toggle('next',!made&&i===beat)});
   document.body.classList.toggle('made',made);
   $('.state').textContent=made?'FINAL':live&&secs===0?'BUZZER':live&&playing?'RUNNING':'GAME CLOCK';
   $('#flightNote b').textContent=made?'+3 PTS':'3PT';
   log.textContent=beat===0?'Select player':beat===1?'#88 Tushal Singh • Passing to':made?'#1 Sehaj Sekhon • 3PT made':'#1 Sehaj Sekhon • Record action';
   document.body.classList.toggle('passing',beat===2&&!live);
   document.body.classList.toggle('flying',beat===3&&!made);
   document.body.classList.toggle('buzzer',live&&secs===0);
   if(beat===2&&!live)log.textContent=tapQueued?'3PT ready · Waiting for the catch':'#88 → #1  ·  Pass in motion';
   const paused=!playing;
   pp.setAttribute('aria-label',held()?['Select number 88','Pass to Sehaj','Record three points'][beat]:clip>=END?'Replay scorer demo':paused?'Play':'Pause');
   for(const b of all('.team.home button,#three'))b.setAttribute('aria-disabled',String(!targets().includes(b)));
   scrub.setAttribute('aria-valuetext',made?'Final, Railways 73 to Punjab 72':['Select Tushal','Find Sehaj','Record the three','Shot in flight'][beat]);
   onChange('state',beat)
  }
  onFrame(src,{playing,held:held(),beat,made})
 }
  function scrubTo(value){
  const target=unbar(value);
  if(playing||tapQueued)pause();
  wanted=false;clip=target;beat=clip<=knots[1]?0:clip<=knots[2]?1:clip<=knots[3]?2:3;
  fx.reset();seek(clip);paint()
 }
 scrub.oninput=()=>scrubTo(scrub.valueAsNumber/1000);
 // A tap on a chapter name seeks to that exact frame. A drag is continuous.
 let origin=null;
 scrub.onpointerdown=e=>{origin=e.clientX};
 scrub.onpointercancel=()=>{origin=null};
 scrub.onpointerup=e=>{
  if(origin===null||Math.abs(e.clientX-origin)>5){origin=null;return}
  origin=null;
  const r=$('#beats').getBoundingClientRect(),fraction=(e.clientX-r.x)/r.width,marker=stops.reduce((a,b)=>Math.abs(b-fraction)<Math.abs(a-fraction)?b:a);
  if(Math.abs(marker-fraction)*r.width<=Math.min(26,r.width*.12))scrubTo(marker)
 };

 pp.onclick=()=>{if(playing){pause();wanted=false}else if(held())tap(targets()[0]);else if(clip>=END)restart();else start()};
 all('#phone [data-n],#three,.tag').forEach(b=>b.onclick=()=>tap(b));
 [1,2,3,4].forEach((c,i)=>{const m=document.createElement('i');m.style.left=stops[c]*100+'%';m.innerHTML=`<b data-no="0${c}"><svg viewBox="0 0 24 24"><path d="m5 12.5 4.6 4.6L19 7.5"/></svg></b><span>${['Pass','Sehaj','Three','Score'][i]}</span>`;$('#beats').append(m)});

 return {
  load,restart,rewind,tap:()=>tap(targets()[0]),
  nudge:()=>tap(null),
  resize(a){area=a;area.clearance=$("header").getBoundingClientRect().bottom+24;load();layout();paint()},draw,fx,
  thump(){for(const t of targets())(t.querySelector('b')||t).animate([{scale:1},{scale:1.13,offset:.16},{scale:1.02,offset:.34},{scale:1.09,offset:.46},{scale:1}],{duration:640,easing:'ease-out'})},
  sleep(){wake=playing;if(playing)pause()},
  resume(){if(clip===0&&beat===0||wake){wake=0;start()}else paint()},
  get beat(){return beat},get done(){return done()},get party(){return party},get finished(){return clip>=END},get held(){return held()},get frame(){return n()},get playing(){return playing},get clip(){return clip},
  get left(){return Math.max(0,(beat<3?knots[beat+1]:knots[4])-clip)/film.fps} // seconds to the next freeze, or to the net
 }
}
