// All positions in metres. The rim is at (0, 3.05, 0). Z points to the near sideline.
function courtScene(canvas){
 const c=canvas.getContext('2d',{alpha:false}),pi=Math.PI,cos=Math.cos,sin=Math.sin,abs=Math.abs;
 const add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),mul=(a,s)=>a.map(v=>v*s);
 const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],unit=a=>mul(a,1/(Math.hypot(...a)||1)),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],lerp=(a,b,u)=>add(a,mul(sub(b,a),u));
 let W,H,M,f,eye,X,Y,Z,ox,oy,small,aspect,now,fx,fy,arcSide,light,drawScale;
 let seed=41;const random=()=> (seed=seed*16807%2147483647)/2147483647;
 const seats=Array.from({length:400},()=>[random(),random(),random(),random()]),dust=seats.slice(0,145);
 const sky=document.createElement('canvas');sky.width=sky.height=128;
 const k=sky.getContext('2d'),noise=k.createImageData(128,128);
 for(let i=0;i<noise.data.length;i+=4){let n=random()*255;noise.data.set([n,n,n,18],i)}k.putImageData(noise,0,0);
 const grain=c.createPattern(sky,'repeat');
 const grad=(x,y,X,Y,...cols)=>{const g=c.createLinearGradient(x,y,X,Y);cols.forEach((col,i)=>g.addColorStop(i/(cols.length-1),col));return g};
 function flare(x,y,r,color){if(r<1||!isFinite(r))return;let g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00');c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)}
 function view(vals){
 eye=vals.slice(0,3);Z=unit(sub(vals.slice(3,6),eye));X=unit(cross(Z,[0,1,0]));Y=cross(X,Z);
 ox=W*vals[6];oy=H*vals[7];f=M*vals[8]
 }
 function pt(a){let v=sub(a,eye),z=dot(v,Z),d=f/Math.max(.05,z);return [ox+d*dot(v,X),oy-d*dot(v,Y),d,z]}
 function circle(x,y,r,color){if(!(r>0))return;c.beginPath();c.arc(x,y,r,0,pi*2);c.fillStyle=color;c.fill()}
 function stroke(ps,color,width=1,fill=false,closed=false){
 if(!ps.length)return;c.beginPath();c.moveTo(ps[0][0],ps[0][1]);for(let j=1;j<ps.length;j++)c.lineTo(ps[j][0],ps[j][1]);
 if(closed)c.closePath();if(fill){c.fillStyle=fill;c.fill()}if(color&&width>0){c.strokeStyle=color;c.lineWidth=width;c.stroke()}
 }
 function edge(ps,color,width=1,fill=false,closed=false){
 let points=ps.map(pt);if(points.some(p=>p[3]<.08)){
 let clip=[],prev=points.at(-1);
 points.forEach((p,j)=>{if((p[3]<.08)!==(prev[3]<.08)){const a=(.08-prev[3])/(p[3]-prev[3]);clip.push(pt(lerp(ps[(j+ps.length-1)%ps.length],ps[j],a)))}if(p[3]>=.08)clip.push(p);prev=p});
 points=clip
 }
 if(points.length>1)stroke(points,color,width,fill,closed)
 }
 function seg(a,b,col,w){edge([a,b],col,w)}
 function panel(points,col,border,w){edge(points,border,w,col,true)}
 function ring(x,y,z,r,a,b,n=60){return Array.from({length:n+1},(_,i)=>[x+r*cos(mix(a,b,i/n)),y,z+r*sin(mix(a,b,i/n))])}
 function textAt(txt,p,size,col,bold='600',align='center'){if(p[3]<0||size<3)return;c.fillStyle=col;c.textAlign=align;c.textBaseline='middle';c.font=bold+' '+size+'px Arial';c.fillText(txt,p[0],p[1])}
 const stand=document.createElement('canvas');stand.width=2304;stand.height=640;
 const g=stand.getContext('2d');
 function crowd(){
 g.fillStyle='#101720';g.fillRect(0,0,2304,640);
 for(let row=0;row<9;row++){
 let y=94+row*55;
 for(let i=-1;i<54;i++){
 let x=i*44+row%2*18;
 if(i%13<1)continue;
 g.fillStyle=(i+row)%8===0?'#875837':row%3?'#274453':'#1b3340';g.beginPath();g.roundRect(x-17,y,35,33,6);g.fill();
 if(random()<(row<4?.68:.32))continue;
 const shade=random(),skin=['#905339','#76402b','#9d6143','#be8767'][Math.floor(random()*4)];
 g.fillStyle=shade<.55?'#10131a':shade<.85?'#566271':shade<.91?'#a2a8a7':'#b44423';g.beginPath();g.roundRect(x-18,y-5,36,38,[15,15,4,4]);g.fill();
 g.fillStyle=skin;g.beginPath();g.arc(x,y-13,8,0,pi*2);g.fill();
 g.fillStyle='#101119';g.beginPath();g.arc(x,y-16,9,pi*.94,pi*2.09);g.fill()
 }}
 g.fillStyle='#0b121c';g.fillRect(0,558,2304,82);g.fillStyle='#92989f';g.font='bold 24px Arial';g.textAlign='center';
 for(let i=0;i<6;i++)g.fillText('D R I B B L I X     /     I N D I A',i*384+192,598);
 }
 crowd();
 function stands(){
 c.fillStyle=grad(0,0,0,H,'#060c14','#293c50','#0c1a25');c.fillRect(0,0,W,H);
 // A projected bank of seats along the opposite sideline.
 for(let j=0;j<32;j++){
 const x=-22+j,tl=pt([x,8,-12]),bl=pt([x,0,-12]),br=pt([x+1,0,-12]);
 if(bl[3]<1||br[3]<1||br[0]<0||bl[0]>W||bl[1]<0)continue;
 c.save();c.globalAlpha=.35+.39*light;c.drawImage(stand,j*72,0,72,640,tl[0],tl[1],br[0]-bl[0]+1,bl[1]-tl[1]);c.restore()
 }
 for(let j=0;j<16;j++){
 const x=-22+j*2;
 seg([x,8,-12],[x,14,-12],'#5063752a',2);
 seg([x,8.2,-12],[x+2,8.2,-12],'#e1f6ff40',2)
 }
 for(let x of [-15,-8,-1,6])for(let z of [-9,7]){
 const p=pt([x,8.7,z]);if(p[3]<1.5)continue;
 flare(p[0],p[1],p[2]*3.4,'#bccde04a');
 for(let i=-4;i<=4;i++)for(let j=0;j<2;j++){let q=pt([x+i*.19,8.7+j*.15,z]);circle(q[0],q[1],q[2]*.054,'#fff6e8')}
 }
 }
 function floor(){
 const w=M/820;
 const quad=(a,b,d,e,col)=>panel([[a,0,b],[d,0,b],[d,0,e],[a,0,e]],col);
 quad(-30,-12,13,20,grad(0,H*.12,0,H,'#26374b','#233346','#0e1825','#070c12'));
 quad(-12.42,-7.5,1.58,7.5,grad(0,H*.1,0,H,light>.4?'#384756':'#2b3a49','#25354a','#172738','#0c141e'));
 quad(-4.22,-2.45,1.58,2.45,grad(0,H*.18,W,H,'#b84b28','#823520','#321d1a'));
 for(let i=-51;i<52;i++){
 const z=i*.15;
 seg([-14,.001,z],[1.58,.001,z],i%6?'#00000032':'#02060d60',Math.max(.4,w*.65));
 let x=(i*53%17)*.23-4;
 seg([x,.001,z],[x,.001,z+.15],'#00000039',w*.7);
 }
 for(let x=-12;x<2;x+=.5){
 seg([x,.001,-7.48],[x,.001,-7.28],'#c8d4e786',1);
 seg([x,.001,7.48],[x,.001,7.28],'#c8d4e786',1)
 }
 let col='#dae9efaf',lw=Math.max(1.1,w*2.2);
 edge([[-12.42,0,-7.5],[1.58,0,-7.5],[1.58,0,7.5],[-12.42,0,7.5]],col,lw,null,true);
 edge([[1.58,0,-2.45],[-4.22,0,-2.45],[-4.22,0,2.45],[1.58,0,2.45]],col,lw);
 for(let j=0;j<4;j++)for(let sign of [-1,1])seg([-.25-j*.91,0,2.45*sign],[-.25-j*.91,0,2.66*sign],col,lw);
 edge(ring(-4.22,0,0,1.8,0,pi*2),col,lw);
 edge(ring(-12.42,0,0,1.8,-pi/2,pi/2),col,lw);
 edge(ring(0,0,0,1.25,pi/2,pi*1.5),col,lw);
 const arc=[[1.58,0,6.6],...ring(0,0,0,6.75,pi/2+.211,pi*1.5-.211,96),[1.58,0,-6.6]];
 edge(arc,'#ff6e291c',lw*6);edge(arc,'#ff8742',lw*1.5);
 for(let j=0;j<72;j+=2){let a=pi/2+.24+j*.037;seg([6.94*cos(a),0,6.94*sin(a)],[7.04*cos(a),0,7.04*sin(a)],'#ffbe8d77',w)}
 }
 function hoop(hit){
 let p=pt([0,3.05,0]),r=p[2],w=Math.max(1,r*.0095);if(p[3]<.35||p[0]<-2*r||p[0]>W+2*r)return;
 const tube=(a,b,d)=>{seg(a,b,'#080e16',r*d);seg(a,b,'#344051',r*d*.73);seg(a,b,'#536477',r*d*.26)};
 tube([2.5,0,0],[2.5,3.7,0],.16);tube([2.5,3.24,0],[.43,3.24,0],.11);
 tube([2.5,2.28,0],[1.5,3.24,0],.09);
 for(let s of [-1,1]){tube([2.5,3.7,0],[.44,3.87,s*.65],.037);tube([1.12,3.24,0],[.43,3.16,s*.62],.035)}
 const rect=(x,b,t,z,u)=>[[x,b,z],[x,b,u],[x,t,u],[x,t,z]];
 panel(rect(.404,2.9,4,-.91,.91),grad(p[0]-r,p[1]-r,p[0]+r,p[1],'#243242ee','#9bb8ca94','#52667988','#c4dceb70'),'#1b2630',w*4);
 panel(rect(.383,2.94,3.97,-.881,.881),'#0c182735','#f2f5ed',w*2.6);
 panel(rect(.38,3.045,3.49,-.30,.30),'#24365344','#f5f9ed',w*2.5);
 seg([.386,2.908,-.91],[.386,2.908,.91],'#d74717',w*5);
 for(let s of [-1,1])for(let a of [3.01,3.89]){let q=pt([.37,a,s*.82]);circle(q[0],q[1],r*.012,'#192132')}
 seg([.37,3.036,0],[.223,3.036,0],'#f86524',w*4);
 const sway=hit>0&&hit<1?sin(pi*hit)*sin(pi*hit*2):0;
 const net=(i,j)=>{
 let a=(i+j*.5)*pi/6,b=j/10;
 let rad=.225-.093*sin(b*pi*.72)+.014*sway;
 return [cos(a)*rad+b*sway*.055,3.04-j*.042-b*sway*.1,sin(a)*rad]
 };
 for(let back of [true,false]){
 for(let i=0;i<12;i++)for(let j=0;j<10;j++){
 let a=net(i,j);if((eye[0]*a[0]+eye[2]*a[2]<0)!==back)continue;
 let b=net(i,j+1),d=net(i-1,j+1);
 edge([b,a,d],back?'#c3ccd67d':'#fffaf1e8',Math.max(.65,r*.0037));
 if(r>260){let q=pt(a);circle(q[0],q[1],r*.003,back?'#a1aebe':'#fff8df')}
 }}
 const rim=ring(0,3.05,0,.232,0,pi*2,96);
 edge(rim,'#5a190a',w*3.4);edge(rim,'#ff531b',w*2.5);edge(ring(0,3.058,0,.232,0,pi*2),'#ffad60',w*.7);
 if(hit>0&&hit<1)flare(p[0],p[1],r*.68,'#ff642943')
 }
 function trace(path,alpha=1,style='#ff782c'){
 c.save();c.globalAlpha*=alpha;edge(path,'#ff743529',M*.009);edge(path,style,Math.max(1.35,M*.0025));c.restore()
 }
 function highlight(p){
 const q=pt(p),r=Math.max(M*.009,.047*q[2]);
 flare(q[0],q[1],r*4,'#ff620775');circle(q[0],q[1],r*1.15,'#fe6326');circle(q[0],q[1],r*.57,'#fff1cf')
 }
 function draw(t,p,dx,dy,side,reduce,back){
 W=innerWidth;H=innerHeight;small=W<=H;M=Math.min(W,H);aspect=W/H;now=t;
 const ratio=Math.min(devicePixelRatio||1,small?1.8:1.3,2000/Math.max(W,H));
 if(canvas.width!==Math.round(W*ratio)||canvas.height!==Math.round(H*ratio)){canvas.width=Math.round(W*ratio);canvas.height=Math.round(H*ratio)}
 c.setTransform(ratio,0,0,ratio,0,0);c.lineCap='round';c.lineJoin='round';
 const replay=p>=1&&p<=3.01;
 light=S(0,1,p)*(1-S(3,4,p));
 const drift=reduce?0:sin(t*.00053),px=dx*1.4+drift*.09,py=dy*.78+cos(t*.00044)*.035;
 const sx=small?.5:.706,sy=small?.295:.46;
 const origin=side?[-.55,0,-6.99]:[-5.53,0,-4.36];
 const home=[-1.38+px*.62,2.38+py*.71,1.47-px*.18,0,3.16,0,sx,sy,small?1.14:1.22];
 const high=[-5.7+px*2,11.1+py*2,5.84,-2.24,.21,-2.47,sx,sy,small?.84:1];
 const court=[-9.43+px,2.04+py,1.34,-2.73,2.25,-2.2,sx,sy,small?.66:.91];
 const close=[-1.53+px*.24,3.42+py*.48,1.07+px*.34,0,3,0,sx,sy,small?1.24:1.42];
 let time=0;
 const pan=S(128,174,time),roof=S(174,204,time)*(1-S(210,242,time));
 const dist=small?1.16:1.58;
 let live=[-5.05+px*.22,3.35+py*.23,10.65,mix(-6.8,-1.8,pan),1.81+roof*1.05,-4,small?.5:.37,small?.32:.461,dist];
 let cam=p<-2?lerp(home,high,S(-3,-2,p)):p<-1?lerp(high,court,S(-2,-1,p)):p<0?lerp(court,close,S(-.994,-.07,p)):p<1?lerp(close,live,S(0,1,p)):p<=3?live:p<4?lerp(live,[-5,10,6,-3,0,0,.5,.5,1],S(3,4,p)):p>=7?lerp(high,home,S(7,8,p)):high;
 if(back)cam=lerp(cam,home,back);
 view(cam);stands();floor();
 
 if(p<-1.08&&p>-2.95){
 c.save();c.globalAlpha=S(-2.95,-2.13,p)*(1-S(-1.54,-1.08,p));
 for(let j=0;j<21;j++){
 let a=pi*.65+.76*pi*j/21,v=[cos(a)*6.99,.035,sin(a)*6.99],q=pt(v);circle(q[0],q[1],3,'#ffe3cc');
 const f=S(-2.87+j*.018,-2.29+j*.012,p);
 let path=Array.from({length:35},(_,i)=>{let u=i/34*f;return add(lerp(v,[0,3.05,0],u),[0,10*u*(1-u),0])});
 trace(path,.23,'#ff8954')
 }
 c.restore()
 }
 const u=clamp((p+1)/.79);
 hoop(p>=2?(time-221)/22:(p+.21)/.2);
 if(p>=-2.35&&p<=-.08){
 const pos=v=>add(lerp(add(origin,[0,2.26,0]),[0,3.05,0],v),[0,8.8*v*(1-v),0]);
 let v=clamp((p+1)/.79,0,1.12);
 
 edge(ring(...origin,.51,0,pi*2),'#ffb66e',2,'#ff722473');
 if(p>-1.32){
 c.save();c.globalAlpha=S(-1.32,-1,p)*(1-S(-.22,-.08,p));
 const path=Array.from({length:70},(_,i)=>pos(mix(Math.max(0,v-.46),v,i/69)));
 trace(path);highlight(pos(v));c.restore()
 }
 }
 const shadow=grad(0,0,0,H,'#020712b5','#05090e00','#070d1600','#01050cf4');
 c.fillStyle=shadow;c.fillRect(0,0,W,H);
 c.fillStyle=grain;c.fillRect(0,0,W,H);
 for(let [a,b,d,e] of dust){let nx=W*((a+t*.000002*d)%1),ny=H*((b+1-t*.000006*e%1)%1);circle(nx,ny,.47+d*.62,d<.24?'#ffbf7844':'#dae7f433')}
 }
 return draw
}
