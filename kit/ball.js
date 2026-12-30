'use strict';
// A real 3D basketball drawn by the graphics chip: no picture files. Drag to spin it; scrolling rolls it.
document.querySelectorAll('canvas.leather').forEach(cv=>{
const gl=cv.getContext('webgl',{alpha:true,premultipliedAlpha:true,antialias:false});if(!gl){cv.remove();return}
const vs='attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}',fs=`precision highp float;uniform vec2 R;uniform mat3 M;uniform vec2 T;
vec3 h3(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);}
// pebbled leather: distance to the nearest grain, and which way it leans
vec4 grain(vec3 p){vec3 i=floor(p),f=fract(p),b=vec3(0.);float d=9.;for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)for(int z=-1;z<=1;z++){vec3 g=vec3(float(x),float(y),float(z)),r=g+h3(i+g)*.8+.1-f;float q=dot(r,r);if(q<d){d=q;b=r;}}return vec4(b,sqrt(d));}
float line(float d,float w){return 1.-smoothstep(w*.62,w,abs(d));}
void main(){vec2 u=(gl_FragCoord.xy*2.-R)/min(R.x,R.y)*1.09;float r=length(u),px=2.2/min(R.x,R.y);if(r>1.+px){gl_FragColor=vec4(0.);return;}
float z=sqrt(max(0.,1.-r*r));vec3 n=vec3(u,z),q=M*n;
float ring=min(min(abs(q.x),abs(q.z)),abs(acos(clamp(abs(q.x),0.,1.))-.94)),s=line(ring,.030),lip=smoothstep(.075,.030,ring);
vec4 g=grain(q*33.);vec3 lean=vec3(dot(g.xyz,M[0]),dot(g.xyz,M[1]),dot(g.xyz,M[2]));float up=1.-smoothstep(.16,.62,g.w);
vec3 N=normalize(n-lean*.34*(1.-s)*smoothstep(.0,.35,z));
vec3 base=mix(vec3(.38,.075,.012),vec3(.62,.150,.022),up);base*=.90+.10*h3(floor(q*33.)).x;base=mix(base,vec3(.018,.013,.012),s);base*=1.-.38*lip*(1.-s);
vec3 V=vec3(0.,0.,1.),K=normalize(vec3(-.48+T.x*.9,.74-T.y*.7,.62)),H=normalize(K+V),K2=normalize(vec3(.95,.10,-.18)),K3=normalize(vec3(-.92,-.30,-.12));
float d=max(0.,dot(N,K)),wrap=max(0.,dot(n,K)*.62+.38),sp=pow(max(0.,dot(N,H)),mix(30.,60.,s))*mix(.22,.16,s),fr=pow(1.-z,3.2);
vec3 c=base*(d*1.30*vec3(1.,.93,.84)+wrap*wrap*.26*vec3(1.,.80,.66)+.045*vec3(.55,.75,1.))+sp*vec3(1.,.90,.78);
c+=fr*(max(0.,dot(n,K2)+.12)*vec3(1.55,.50,.12)+max(0.,dot(n,K3)+.12)*vec3(.24,.42,.72));c+=base*pow(max(0.,dot(N,K2)),2.)*vec3(.9,.42,.16);
c*=1.-.55*smoothstep(.2,1.,-n.y*.8-n.z*.35);c*=.92;c=clamp((c*(2.51*c+.03))/(c*(2.43*c+.59)+.14),0.,1.);c=pow(c,vec3(.4545));float a=1.-smoothstep(1.-px,1.+px,r);gl_FragColor=vec4(c*a,a);}`;
const make=(t,s)=>{const x=gl.createShader(t);gl.shaderSource(x,s);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(x));return x},pr=gl.createProgram();
gl.attachShader(pr,make(gl.VERTEX_SHADER,vs));gl.attachShader(pr,make(gl.FRAGMENT_SHADER,fs));gl.linkProgram(pr);gl.useProgram(pr);
gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);const a=gl.getAttribLocation(pr,'a');gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);
const uR=gl.getUniformLocation(pr,'R'),uM=gl.getUniformLocation(pr,'M'),uT=gl.getUniformLocation(pr,'T'),calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
// orientation as a 3x3 matrix; every push turns it around the screen's own axes
let m=[1,0,0,0,1,0,0,0,1];const mul=(p,q)=>{const o=[];for(let i=0;i<3;i++)for(let j=0;j<3;j++)o[i*3+j]=p[i*3]*q[j]+p[i*3+1]*q[3+j]+p[i*3+2]*q[6+j];return o};
const turn=(ax,ay,az=0)=>{const l=Math.hypot(ax,ay,az);if(l<1e-6)return;const x=ax/l,y=ay/l,z=az/l,c=Math.cos(l),s=Math.sin(l),t=1-c;m=mul([t*x*x+c,t*x*y-s*z,t*x*z+s*y,t*x*y+s*z,t*y*y+c,t*y*z-s*x,t*x*z-s*y,t*y*z+s*x,t*z*z+c],m)};
turn(.5,-.72,.25);let vx=0,vy=0,held=null,on=true,last=scrollY,prev=0;
const paint=()=>{const st=getComputedStyle(document.documentElement);gl.uniform2f(uR,cv.width,cv.height);gl.uniformMatrix3fv(uM,false,m);gl.uniform2f(uT,+st.getPropertyValue('--mx')||0,+st.getPropertyValue('--my')||0);gl.drawArrays(gl.TRIANGLES,0,3)};
const size=()=>{const n=Math.min(1100,Math.round(cv.clientWidth*Math.min(2,devicePixelRatio)));if(cv.width!==n){cv.width=cv.height=n;gl.viewport(0,0,n,n)}paint()};new ResizeObserver(size).observe(cv);
cv.addEventListener('pointerdown',e=>{held=[e.clientX,e.clientY];cv.setPointerCapture(e.pointerId);vx=vy=0});
cv.addEventListener('pointermove',e=>{if(!held)return;const k=2/cv.clientWidth;vx=(e.clientX-held[0])*k;vy=(e.clientY-held[1])*k;held=[e.clientX,e.clientY];turn(vy,vx);if(calm)paint()});
for(const t of ['pointerup','pointercancel'])cv.addEventListener(t,()=>held=null);
if(calm)return;
new IntersectionObserver(l=>{on=l[0].isIntersecting}).observe(cv);
(function loop(t){const k=Math.min(3,(t-prev)/16.7||1);prev=t;const dy=scrollY-last;last=scrollY;
 if(on&&!document.hidden){if(!held){vx=vx*.965**k+.00016*k;vy=vy*.965**k-dy*.00032;turn(vy*k,vx*k)}paint()}
 requestAnimationFrame(loop)})(0)
});
