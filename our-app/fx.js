'use strict';
// The video supplies the ball. Draw just one path, in the camera coordinates of the shown frame.
function createFx(canvas){
 const c=canvas.getContext('2d');
 function size(w,h){
   const d=Math.min(devicePixelRatio||1,2);
   canvas.width=w*d;canvas.height=h*d;c.setTransform(d,0,0,d,0,0);
 }
 function along(keys,n){
  const last=keys.length-1;let i=keys.findIndex(k=>k[0]>n)-1;if(i===-2)return keys[last].slice(1);if(i<0)return keys[0].slice(1);
  const a=keys[Math.max(0,i-1)],b=keys[i],d=keys[i+1],e=keys[Math.min(last,i+2)],u=(n-b[0])/(d[0]-b[0]);
  return [1,2].map(j=>.5*(2*b[j]+(d[j]-a[j])*u+(2*a[j]-5*b[j]+4*d[j]-e[j])*u*u+(3*b[j]-a[j]-3*d[j]+e[j])*u**3))
 }

 function draw({src,pt,k}){
   c.clearRect(0,0,canvas.width,canvas.height);
   const pass=src>=924&&src<film.catch+4;
   if(!pass&&(src<960.4||src>=film.net+5))return;
   const begin=pass?924:960.4,end=pass?film.catch:film.net;
   const rim=along(film.rim,Math.min(src,film.net))[0];
   const pos=n=>{
     if(pass)return pt(...along(film.pass,n));
     const [x,y]=film.shot(n);return pt(rim+x,y);
   };
   const last=Math.min(src,end),first=Math.max(begin,last-(pass?14:27));
   if(last<=first)return;
   const a=pos(first),b=pos(last);
   const paint=c.createLinearGradient(...a,...b);
   paint.addColorStop(0,'rgba(255,127,50,0)');
   paint.addColorStop(.46,'#ff852d');paint.addColorStop(1,'#fff4ca');
   c.save();c.globalAlpha=1-Math.max(0,src-end)/(pass?4:5);
   c.lineWidth=Math.min(3.3,Math.max(1.9,k*3.2));c.lineCap='round';c.lineJoin='round';
   c.strokeStyle=paint;c.shadowBlur=6;c.shadowColor='#ff731f';
   c.beginPath();c.moveTo(...a);
   for(let t=first+.2;t<last;t+=.2)c.lineTo(...pos(t));
   c.lineTo(...b);c.stroke();
   // The broadcast crops out the apex. Mark the leading end of the
   // tracked arc only while the ball leaves the picture on phones.
   if(!pass && innerWidth<=600 && innerHeight>innerWidth){
     const fade=Math.min(1,Math.max(0,(18-film.shot(last)[1])/24));
     if(fade){
       c.globalAlpha*=fade;
       c.beginPath();c.arc(...b,Math.max(4,8*k),0,Math.PI*2);
       c.fillStyle='#ff7024';c.fill();
       c.strokeStyle='#ffe7bb';c.lineWidth=1.4;c.stroke();
     }
   }
   c.restore();
 }
 return {size,draw,jolt:()=>0,reset(){c.clearRect(0,0,canvas.width,canvas.height)},score(){},cut(){}};
}
