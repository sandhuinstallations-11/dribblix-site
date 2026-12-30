'use strict';
// The score: a produced trap instrumental ("Need for Speed", Mixkit Stock Music Free License: web and online ads allowed), cut live to the play.
// The page adds sound effects only: horn hits on the taps, risers, impacts, and the real crowd of this game (hall.mp3, roar.mp3, no commentary).
// The recording drops at bar 8. The shot, from tap to net, lasts two bars, so its drum fill always ends exactly as the ball goes in.
function initSound(onHeart){
 const RATE=.972,BAR=60/140*4/RATE,STEP=BAR/16,KEY=2+12*Math.log2(RATE); // at this speed the first celebration cut lands on the snare. KEY tunes the horns to the track (E minor)
 const A=new (window.AudioContext||window.webkitAudioContext)(),R=A.sampleRate,TAU=Math.PI*2,rnd=()=>Math.random()*2-1,clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));
 const gain=(v,to)=>{const g=A.createGain();g.gain.value=v;if(to)g.connect(to);return g},pass=(type,hz,to,q=.7)=>{const f=A.createBiquadFilter();f.type=type;f.frequency.value=hz;f.Q.value=q;f.connect(to);return f};
 const limit=A.createDynamicsCompressor();limit.threshold.value=-6;limit.knee.value=3;limit.ratio.value=20;limit.attack.value=.002;limit.release.value=.12;
 const out=gain(1,A.destination),ceiling=A.createWaveShaper();ceiling.curve=Float32Array.from({length:1025},(_,i)=>Math.tanh(i/512-1));limit.connect(ceiling);ceiling.connect(out); // round off peaks, never clip
 // small speakers cannot play deep bass: trade some of it for knock, horns and snare
 const punch=A.createWaveShaper(),half=gain(.62,limit);punch.curve=Float32Array.from({length:2049},(_,i)=>Math.tanh((i/1024-1)*1.5));punch.connect(half); // shaves the sharpest peaks, so the drop can be louder
 const shelf=(type,hz,db,to)=>{const f=A.createBiquadFilter();f.type=type;f.frequency.value=hz;f.gain.value=db;f.Q.value=.7;f.connect(to);return f};
 const bus=gain(0,shelf('lowshelf',120,-8,shelf('peaking',1900,4.5,shelf('highshelf',5500,4,punch)))),room=A.createConvolver();room.connect(gain(.6,bus));
 const ir=A.createBuffer(2,R*1.9,R);for(let ch=0;ch<2;ch++){const d=ir.getChannelData(ch);let y=0;for(let i=0;i<d.length;i++){const u=i/d.length;y+=(rnd()-y)*(.75-.6*u);d[i]=y*(1-u)**3.2*Math.min(1,i/500)}}room.buffer=ir;
 const glide=(p,v,s)=>{p.cancelScheduledValues(A.currentTime);p.setTargetAtTime(v,A.currentTime,s)};

 /* ---- sound effects, each drawn once ---- */
 const make=(seconds,f)=>{const b=A.createBuffer(1,seconds*R,R),d=b.getChannelData(0),n=d.length;let top=.001;for(let i=0;i<n;i++){d[i]=f(i/R,i)*Math.min(1,(n-i)/400);top=Math.max(top,Math.abs(d[i]))}for(let i=0;i<n;i++)d[i]/=top;return b};
 const sweep=(lo,hi,fall)=>{let p=0;return t=>{p+=TAU*(lo+hi*Math.exp(-t*fall))/R;return Math.sin(p)}},high=()=>{let x=0,y=0;return (v,k=.86)=>{y=k*(y+v-x);x=v;return y}},low=k=>{let y=0;return (v,a=k)=>y+=(v-y)*a};
 // brass: a power chord of band-limited saws whose brightness snaps open and closes again
 const saw=f=>{let p=Math.random(),d=f/R;return ()=>{p+=d;if(p>=1)p-=1;let v=2*p-1;if(p<d){const x=p/d;v-=x+x-x*x-1}else if(p>1-d){const x=(p-1)/d;v-=x*x+x+x+1}return v}};
 const stack=(root,list,spread)=>list.flatMap(([semi,level])=>[-spread,0,spread*.8].map(c=>[saw(root*2**((semi+c)/12)),level]));
 const brass=seconds=>{const v=stack(146.83,[[-12,1],[0,1],[7,.75],[12,.7],[19,.3]],.11),a=low(.1),b=low(.1);return make(seconds,t=>{let x=0;for(const [f,l] of v)x+=f()*l;const open=.05+.42*Math.min(1,t/.018)*Math.exp(-t*5.5)+.07*Math.exp(-t*1.2);return Math.tanh(1.25*b(a(x,open),open))*Math.min(1,t/.006)*Math.exp(-t*(1.4/seconds))*clamp((seconds-t)/.09)})};
 const kit=(()=>{
  const k=sweep(47,190,34),kn=low(.5),b=sweep(43,110,8),bn=low(.02),ch=high(),cl=low(.4),sh=high(),sb=sweep(178,90,30),cr=high(),hb=sweep(58,60,22),hl=low(.05);
  return {
   kick:make(.42,t=>Math.tanh(2.6*k(t)*Math.exp(-t*7.5))+.8*kn(rnd())*Math.exp(-t*220)+.4*Math.sin(TAU*1900*t)*Math.exp(-t*170)),
   boom:make(2.6,t=>Math.tanh(3.4*b(t)*Math.exp(-t*2.6))+.9*bn(rnd())*4*Math.exp(-t*9)),
   clap:make(.5,t=>{const n=cl(ch(rnd(),.8)),hit=[0,.011,.023].reduce((a,o)=>a+(t>=o?Math.exp(-(t-o)*170):0),0);return n*(hit*.8+(t>.023?Math.exp(-(t-.023)*15)*.9:0))+.55*sb(t)*Math.exp(-t*26)}),
   snare:make(.2,t=>sh(rnd(),.78)*Math.exp(-t*27)+.6*Math.sin(TAU*196*t)*Math.exp(-t*38)),
   crash:make(2.4,t=>cr(rnd()+.35*Math.sin(TAU*3170*t+3*Math.sin(TAU*1210*t)),.8)*Math.exp(-t*2)),
   tick:make(.06,t=>(Math.sin(TAU*2350*t)+.6*Math.sin(TAU*3710*t))*Math.exp(-t*110)),
   heart:make(.34,t=>Math.tanh(4*hb(t)*Math.exp(-t*14))+.5*hl(rnd())*Math.exp(-t*45)),
   stab:brass(.42),braam:brass(1.9),noise:make(1,rnd)
  }})();
 let live=[];
 function hit(name,t,vol,{semi=0,wet=0}={}){
  const n=A.createBufferSource(),g=gain(vol,bus);n.buffer=kit[name];n.playbackRate.value=2**(semi/12);n.connect(g);if(wet)g.connect(gain(wet,room));
  t=Math.max(t,A.currentTime);n.start(t);live.push([n,g,t]);n.onended=()=>{g.disconnect();live=live.filter(e=>e[0]!==n)}
 }
 const horn=(t,vol,semi,long)=>hit(long?'braam':'stab',t,vol,{semi:semi+KEY,wet:.4});
 function sweepUp(t,seconds,vol){ // a riser that stops dead a breath before the hit
  const n=A.createBufferSource(),f=pass('bandpass',300,bus,1.1),g=gain(0,f),o=A.createOscillator(),of=pass('lowpass',500,bus),og=gain(0,of),end=t+seconds;
  n.buffer=kit.noise;n.loop=true;n.connect(g);f.frequency.setValueAtTime(300,t);f.frequency.exponentialRampToValueAtTime(7200,end);g.gain.setValueAtTime(.0008,t);g.gain.exponentialRampToValueAtTime(vol,end-.04);g.gain.linearRampToValueAtTime(0,end);
  o.type='sawtooth';o.frequency.setValueAtTime(82.4*RATE,t);o.frequency.exponentialRampToValueAtTime(329.6*RATE,end);of.frequency.setValueAtTime(250,t);of.frequency.exponentialRampToValueAtTime(4200,end);og.gain.setValueAtTime(.0008,t);og.gain.exponentialRampToValueAtTime(vol*.4,end-.04);og.gain.linearRampToValueAtTime(0,end);o.connect(og);
  for(const x of [n,o]){x.start(t);x.stop(end+.05);live.push([x,x===n?g:og,t])}
 }
 const heart=(t,v)=>{hit('heart',t,v);hit('heart',t+.17,v*.62);setTimeout(()=>onHeart?.(),Math.max(0,(t-A.currentTime)*1000))};

 /* ---- the crowd of this game ---- */
 const crowd=gain(1,bus);
 const hall=gain(0,crowd),hallLow=pass('lowpass',700,hall),roar=gain(0,crowd),roarLow=pass('lowpass',900,roar);
 for(const [file,to,rates] of [['hall.mp3',hallLow,[1,.83]],['roar.mp3',roarLow,[1,.87,1.09]]])fetch("/our-app/"+file).then(r=>r.arrayBuffer()).then(b=>A.decodeAudioData(b)).then(b=>rates.forEach((r,i)=>{const n=A.createBufferSource();n.buffer=b;n.loop=true;n.loopStart=.06;n.loopEnd=b.duration-.06;n.playbackRate.value=r;n.connect(to);n.start(0,i*.7)})).catch(()=>{});

 /* ---- the track ---- */
 // One recording, three parts, counted in its bars: the melody alone (0-4), the drum fill (7), and the drop (8-16).
 // `deck` filters it: with the lows cut the beat is heard but held back, and every tap lets more of it through.
 const deck=gain(0,bus),lows=pass('highpass',30,deck),highs=pass('lowpass',18000,lows);
 let track=null,zero=0,now=null;
 // Avoid layering the original score over the site playlist.
 if (!document.querySelector('.db-music')) fetch('/our-app/track.mp3').then(r=>r.arrayBuffer()).then(b=>A.decodeAudioData(b)).then(b=>{
  const d=b.getChannelData(0);zero=d.findIndex(v=>Math.abs(v)>.3)/b.sampleRate+.2; // players pad an mp3 differently: a click before the music marks the true start
  track=b;if(name){const m=name;name='';mood(m,due-A.currentTime)}
 }).catch(()=>{});
 const spot=bar=>zero+bar*BAR*RATE;
 function spin(from,a,b,when=A.currentTime){ // play from this bar and loop bars a to b
  cutTrack(when);if(!track)return;const n=A.createBufferSource(),g=gain(1,highs);n.buffer=track;n.playbackRate.value=RATE;n.connect(g);
  if(b){n.loop=true;n.loopStart=spot(a);n.loopEnd=spot(b)}n.start(when,spot(from));now=[n,g]
 }
 function cutTrack(when=A.currentTime){if(!now)return;const [n,g]=now;g.gain.setValueAtTime(1,when);g.gain.linearRampToValueAtTime(0,when+.012);n.stop(when+.02);now=null}

 /* ---- the arrangement ---- */
 // play: [from bar, loop]; cut: lows and highs taken away; level: how loud; crowd: hall, its brightness, roar, its brightness
 const DROP=[8,8,16],MELODY=[0,0,4],moods={
  calm:{play:MELODY,cut:[30,18000],level:1.1,crowd:[0,500,0,700]},          // home, story and the demo stats
  tense:{play:DROP,cut:[330,18000],level:.58,crowd:[.35,560,0,500]},           // two seconds left: the beat is there, its weight is not
  hunt:{play:[12,8,16],cut:[190,18000],level:.5,crowd:[.45,800,.07,600]},      // Sehaj is free
  rise:{play:DROP,cut:[30,18000],level:.52,crowd:[.4,1700,.34,1700]},       // the pass: all of it
  ready:{play:MELODY,cut:[120,2600],level:1,crowd:[.2,420,.03,400]},        // he is up: heart and clock
  flight:{play:null,cut:[30,18000],level:1.05,crowd:[0,260,0,300]},           // silence, then the fill
  pause:{play:null,cut:[30,18000],level:0,crowd:[.1,400,0,400]},
  win:{play:DROP,cut:[25,18000],level:2.1,crowd:[.15,900,.75,5200]},        // it drops
  after:{cut:[25,18000],level:1.15,crowd:[.14,900,.13,1600]}
 };
 let name='',due=0,t0=0,step=0,last=-1;
 function tick(){ // heartbeat and clock, on the beat
  if(A.state!=='running'||name!=='hunt'&&name!=='ready')return;const at=A.currentTime;
  if(at-(t0+step*STEP)>.25)step=Math.ceil((at-t0)/STEP);
  for(;t0+step*STEP<at+.07;step++){const t=Math.max(at,t0+step*STEP),s=step%16;if(name==='ready'){if(s%4===0){heart(t,.7);hit('tick',t,.5)}else if(s%2===0)hit('tick',t,.2)}else if(s%8===0&&step>=8)heart(t,.6)}
 }
 setInterval(tick,20);
 function mood(m,left=0){
  if(m===name||m==='win'&&name==='after')return;const from=name,at=A.currentTime,to=moods[m];name=m;due=at+left;
  if(m==='flight'||m==='pause'||m==='win'){for(const [n,g,t] of live){if(t>at-.002)try{n.stop()}catch{}else{g.gain.cancelScheduledValues(at);g.gain.setTargetAtTime(0,at,m==='win'?.03:.05)}}live=[]}
  if(to.play)spin(...to.play);else if(to.play===null)cutTrack();else if(!now)spin(...DROP);
  t0=at;step=0;
  glide(deck.gain,to.level,m==='after'?1.2:m==='calm'?.3:.004);glide(lows.frequency,to.cut[0],.03);glide(highs.frequency,to.cut[1],.03);
  if(m==='tense')lows.frequency.setTargetAtTime(210,at+.5,6); // the longer they wait, the more it pushes
  const [h,hf,r,rf]=to.crowd,g=m==='win'?.05:m==='rise'?.8:m==='flight'?.12:.5;glide(hall.gain,h,g);glide(hallLow.frequency,hf,g);glide(roar.gain,r,g);glide(roarLow.frequency,rf,g);
  if(m==='rise')sweepUp(at+.3,2.5,.34);
  if(m==='flight'&&left>.2){const lead=Math.min(left,BAR);spin(8-lead/BAR,0,0,at+left-lead); // the fill ends on the net
   sweepUp(at+Math.max(.05,left-2.2),Math.min(2.2,left-.05)-.03,.6);for(let k=0;k<3;k++){const t=at+left-BAR-(3-k)*STEP*4;if(t>at+.3)heart(t,.8+.1*k)}}
  if(m==='win'){hit('boom',at,.8);hit('crash',at,.8,{wet:.2});horn(at,.5,0,true);horn(at,.5,12);
   for(const [v,s] of [[.4,1.1],[.7,2.6],[.2,5]])roar.gain.setTargetAtTime(v,at+s,.35);hit('crash',at+BAR*2,.4)} // it bursts, swells again as the phone lands, then makes room
 }
 return {
  mood,context:A,out,
  enable(on){if(on){if(navigator.audioSession)navigator.audioSession.type='playback';A.resume()} // iPhones: play even with the silent switch on
   glide(bus.gain,on?1:0,on?.05:.02)},
  pop(){if(A.currentTime-last<.09)return;last=A.currentTime;hit('tick',A.currentTime,.16,{semi:-7})},
  confirm(level=0){const t=A.currentTime;hit('boom',t,.45+.1*level);hit('clap',t,.5,{wet:.5});horn(t,.6+.1*level,[0,3,7][level]??0);horn(t,.3+.08*level,([0,3,7][level]??0)-12,true)}, // each tap is a hit, and each one is higher
  whoosh(){sweepUp(A.currentTime,.34,.25)},
  grab(){const t=A.currentTime;hit('snare',t,.6,{semi:-7,wet:.2});hit('kick',t,.6)}, // leather in the hands
  zero(){const t=A.currentTime,g=gain(0,pass('lowpass',2400,bus));g.gain.setValueAtTime(.12,t);g.gain.setValueAtTime(.12,t+.34);g.gain.linearRampToValueAtTime(0,t+.38);for(const f of [233,277,349]){const o=A.createOscillator();o.type='sawtooth';o.frequency.value=f;o.connect(g);o.start(t);o.stop(t+.4)}}, // the arena horn
  swish(){const t=A.currentTime;for(const [a,z,d,v,s] of [[5600,1300,.36,.5,0],[1700,3400,.26,.26,.06]]){const n=A.createBufferSource(),f=pass('bandpass',a,bus,.8),g=gain(0,f);n.buffer=kit.noise;n.connect(g);f.frequency.setValueAtTime(a,t+s);f.frequency.exponentialRampToValueAtTime(z,t+s+d);g.gain.setValueAtTime(v,t+s);g.gain.exponentialRampToValueAtTime(.0005,t+s+d);n.start(t+s);n.stop(t+s+d)}}
 }
}
