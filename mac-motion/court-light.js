async function readCourt(url){
  const svg = await fetch(url).then(r => r.text());
  const source = new DOMParser().parseFromString(svg, 'image/svg+xml');
  // Split disconnected markings so the two ends of the court can light independently.
  const lines = [];
  const circles = new Set();
  for(const el of source.querySelectorAll('path,circle')){
    if(el.localName === 'circle'){
      const p = new Path2D();
      p.arc(+el.getAttribute('cx'), +el.getAttribute('cy'), +el.getAttribute('r'), 0, Math.PI*2);
      circles.add(p);
      lines.push(p);
    }else{
      for(const d of el.getAttribute('d').split(/(?=M)/)) lines.push(new Path2D(d));
    }
  }
  const court = new Path2D();
  lines.forEach(p => court.addPath(p));
  return {lines,circles,court};
}
const {lines,circles,court} = await readCourt(new URL('./court-portrait.svg', import.meta.url));

export function mount(doc, getMode = () => 'ember'){
  const hero = doc?.querySelector('#home .court');
  if(!hero) return;
  const light = hero.querySelector('.light');
  // Batch paths with the same motion so phone frames need only two
  // directional passes plus the stationary circles.
  const lanes = [new Path2D(),new Path2D(),new Path2D()];
  lines.forEach((p,i) => lanes[circles.has(p) ? 2 : i%2].addPath(p));
  const canvas = doc.createElement('canvas');
  canvas.setAttribute('aria-hidden','true');
  canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:1';
  light.style.isolation = 'isolate';
  const bloom = canvas.cloneNode();
  bloom.style.cssText += ';filter:blur(7px);opacity:.83';
  light.append(bloom,canvas);
  const halo = bloom.getContext('2d');
  const ctx = canvas.getContext('2d');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const portrait = doc.defaultView.matchMedia('(max-width:600px) and (orientation:portrait)');
  let scale, last, previousMode, time = 0, id;

  function resize(){
    const ratio = Math.min(1.6, devicePixelRatio);
    canvas.width = Math.round(light.clientWidth*ratio);
    canvas.height = Math.round(light.clientHeight*ratio);
    bloom.hidden = portrait.matches;
    bloom.width = Math.ceil(canvas.width/4);
    bloom.height = Math.ceil(canvas.height/4);
    scale = portrait.matches
      ? Math.min(canvas.width/900, canvas.height/1920)
      : Math.min(canvas.width*1.18/1920, canvas.height*.96/900);
    previousMode = null;
    schedule();
  }
  function stroke(path, color, width, alpha = 1){
    ctx.strokeStyle = color;
    ctx.lineWidth = portrait.matches ? width*1.8 : width;
    ctx.globalAlpha = alpha;
    ctx.stroke(path);
  }
  function phoneEmber(t){
    // Paint a soft edge directly, avoiding a second full-frame copy and blur.
    for(let i=0;i<2;i++){
      const phase = (i ? -1 : 1)*t*145 + i*217;
      for(const [len,width,color,alpha] of [
        [180,15,'#ff5010',.035],[155,7,'#ff5512',.12],
        [140,2.5,'#ff5412',.78],[75,1.7,'#ff9c2a',1],[28,1.4,'#fff3c5',1]
      ]){
        ctx.setLineDash([len,550-len]);
        ctx.lineDashOffset = -phase + (i ? -len*.08 : len*1.08);
        stroke(lanes[i],color,width,alpha);
      }
    }
    ctx.setLineDash([]);
    stroke(lanes[2],'#ff7836',1.6,.24+.16*Math.sin(t*1.7));
  }
  function ember(t){
    if(portrait.matches) return phoneEmber(t);
    // A long low red wake narrows to a short gold filament. Keep circles
    // breathing in place so there is never a bead circling the logo.
    lines.forEach((line,i) => {
      if(circles.has(line)){
        stroke(line,'#ff7836',1.6,.24+.16*Math.sin(t*1.7+i));
        return;
      }
      const phase = (i%2 ? -1 : 1)*t*145 + i*217;
      for(const [len,width,color,alpha] of [
        [240,3,'#ff4610',.09],[200,3,'#ff4512',.15],[160,3,'#ff5817',.31],
        [130,2.3,'#ff6b18',.7],[74,1.7,'#ffb640',1],[28,1.4,'#fff3c5',1]
      ]){
        ctx.setLineDash([len,550-len]);
        ctx.lineDashOffset = -phase + (i%2 ? -len*.08 : len*1.08);
        stroke(line,color,width,alpha);
      }
      ctx.setLineDash([]);
    });
  }
  function wash(t, pulse){
    // Only the painted court strokes receive light, including the soft edges.
    const gradient = pulse
      ? ctx.createRadialGradient(720,450,0,720,450,1050)
      : ctx.createLinearGradient(-300,800,1740,100);
    const cycles = pulse ? 3 : 2;
    // Sample the periodic envelope at both boundaries to avoid a jump at
    // midcourt when the leading edge crosses the start of the gradient.
    for(let i=0;i<=128;i++){
      const phase = i/128*cycles - t/(pulse?3.4:6.8);
      const wave = .5 + .5*Math.cos(2*Math.PI*(phase+(pulse ? .45 : 0)));
      const peak = wave**(pulse?11:3);
      const intensity = .04 + .96*wave**(pulse?4:1.6);
      const green = Math.round(pulse ? 68+148*peak : 154+88*peak);
      const blue = Math.round(pulse ? 16+122*peak : 75+143*peak);
      gradient.addColorStop(i/128, 'rgba(255,'+green+','+blue+','+intensity+')');
    }
    stroke(court,gradient,4,.15);
    stroke(court,gradient,1.65,.95);
  }
  function schedule(){
    if(!id) id = requestAnimationFrame(render);
  }
  function render(now){
    id = 0;
    if(!canvas.isConnected || !scale) return;
    const mode = getMode();
    const moving = mode !== 'off' && !reduce.matches && !document.hidden &&
      !hero.matches('.paused,.offscreen') && !menu?.open;
    if(moving) schedule();
    if(!moving && previousMode === mode){ last = null; return; }
    if(moving && last) time += Math.min(50, now-last)/1000;
    last = moving ? now : null;
    previousMode = mode;
    ctx.clearRect(0,0,canvas.width,canvas.height);
    if(!portrait.matches) halo.clearRect(0,0,bloom.width,bloom.height);
    if(mode === 'off') return;
    ctx.save();
    ctx.translate(canvas.width/2,canvas.height*(portrait.matches ? .5 : .48));
    ctx.scale(scale,scale);
    if(!portrait.matches) ctx.rotate(Math.PI/2);
    ctx.translate(-720,-450);
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = ctx.lineJoin = 'round';
    if(mode === 'ember') ember(time);
    else wash(time,mode === 'pulse');
    ctx.restore();
    if(!portrait.matches) halo.drawImage(canvas,0,0,bloom.width,bloom.height);
  }
  const observer = new MutationObserver(schedule);
  observer.observe(hero,{attributes:true,attributeFilter:['class']});
  const menu = doc.querySelector('#menu');
  if(menu) observer.observe(menu,{attributes:true,attributeFilter:['open']});
  portrait.addEventListener('change',resize);
  new ResizeObserver(resize).observe(light);
  if(doc !== document) addEventListener('hashchange',schedule);
  document.addEventListener('visibilitychange',schedule);
  reduce.addEventListener('change',schedule);
  resize();
}
