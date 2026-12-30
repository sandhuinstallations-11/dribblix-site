// Load deferred after the existing page scripts. Court lighting uses the existing local court SVG.
(() => {
  const one = s => document.querySelector(s);
  const home = one('#home .stage'), stats = one('.stats-page'), soon = one('.cs-stage');
  if (!home && !stats && !soon) return;
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = x => Math.max(0, Math.min(1,x));
  if(home){
    const ticker = home.querySelector('.ticker span');
    if(ticker){
      const phrases = ticker.textContent.split('\u00a0').map(text => text.trim()).filter(Boolean);
      ticker.replaceChildren(...phrases.map(text => {
        const phrase = document.createElement('b');
        phrase.textContent = text.replace(/\.$/, '');
        return phrase;
      }));
    }
    // The comparison page controls its own lighting in its named frame.
    if (window === window.top || window.name !== 'court-preview') {
      import('./court-light.js').then(({mount}) => mount(document))
        .catch(error => console.warn('Court lighting unavailable', error));
    }
    // Original continuous pen strokes, in writing order. The scroll reverses cleanly.
    const strokes=[
      'M34 63C9 83 4 46 72 25C151 1 125 53 74 66C164 47 91 125 39 105Q27 100 49 88 M90 22Q57 57 43 111',
      'M103 90Q118 72 125 70C114 87 102 116 139 84L152 66Q126 117 169 81L181 65Q157 109 197 78 M186 51l3 -4',
      'M190 84C237 39 246 -3 219 29C185 72 176 123 229 73Q260 26 250 43C213 110 224 113 272 70 M213 65Q252 54 276 57',
      'M288 87C366 22 351 -8 326 31C298 74 263 168 291 132Q305 117 301 83Q322 88 340 68',
      'M359 65C346 55 319 100 341 98C358 96 370 63 358 66Q351 78 378 70L386 62L369 96Q387 67 401 65Q390 88 419 74',
      'M59 180Q82 158 102 119C67 179 68 201 112 157 M73 145L126 139',
      'M104 175C165 110 154 86 130 122L99 187C139 133 145 148 127 177Q124 192 162 161C184 144 161 141 151 169C142 193 177 177 195 157',
      'M204 171C257 120 264 87 238 117C209 154 192 213 244 158C225 179 241 196 260 164C275 140 248 145 252 158Q261 169 282 149C265 203 285 178 300 148Q301 165 321 154C345 134 331 172 311 167Q301 195 351 155',
      'M395 150C374 144 352 192 378 179C400 165 400 139 389 152Q385 166 409 155C469 97 455 84 431 122C402 168 372 252 401 209Q413 192 409 167L444 159',
      'M458 173L495 119Q445 204 494 159 M463 144L512 138 M488 176C546 111 538 90 515 123L482 184C513 145 535 133 514 172Q509 190 548 163C571 145 552 138 539 166Q526 198 585 156',
      'M353 235C335 212 292 290 331 266L358 229C321 312 252 328 275 300C293 277 347 274 383 238',
      'M394 237C365 220 339 303 398 231Q370 292 425 232L405 268Q458 198 431 265Q482 203 457 257C453 270 473 256 488 244C518 215 471 237 480 259Q490 274 560 230',
      'M181 305C275 277 460 276 607 269Q642 268 546 286'
    ];
    const signature=document.createElementNS('http://www.w3.org/2000/svg','svg');
    signature.setAttribute('class','db-sign');
    signature.setAttribute('viewBox','0 0 650 340');
    signature.setAttribute('aria-label','Built for the love of the game');
    signature.setAttribute('role','img');
    const paths=strokes.map((d,i)=>{
      const path=document.createElementNS(signature.namespaceURI,'path');
      path.setAttribute('d',d);
      path.setAttribute('pathLength','1');
      path.setAttribute('stroke-width',i===11?3:4.6);
      signature.append(path);
      return path;
    });
    home.append(signature);
    // A short swipe starts the whole inscription. No continued scrolling needed.
    let frame=0, position=0, target=0;
    function paint(progress){
      signature.style.opacity=progress ? '1' : '0';
      paths.forEach((path,i)=>{
        const value=String(1-clamp(progress*paths.length-i));
        if(path.style.strokeDashoffset!==value)path.style.strokeDashoffset=value;
      });
    }
    function draw(p){
      if(calm.matches){
        cancelAnimationFrame(frame);
        position=target=1;
        paint(1);
        return;
      }
      const next=p>=.18 ? 1 : p<.04 ? 0 : target;
      if(next===target)return;
      target=next;
      cancelAnimationFrame(frame);
      const start=performance.now(), from=position;
      const duration=440/.85; // 15% slower in either direction
      function write(now){
        const delta=Math.max(0,now-start)/duration;
        position=target ? Math.min(1,from+delta) : Math.max(0,from-delta);
        paint(position);
        if(position!==target)frame=requestAnimationFrame(write);
      }
      frame=requestAnimationFrame(write);
    }
    paint(0);
    home.addEventListener('hero-progress',e=>draw(e.detail));
    draw(clamp(-home.parentElement.getBoundingClientRect().top/Math.max(1,home.parentElement.offsetHeight-home.offsetHeight)));
  }

  if(stats){
    const draft=new URLSearchParams(location.search).get('motion');
    if(['orbit','ticker'].includes(draft)) stats.dataset.draft=draft;
    const grid=one('#totals');
    if(grid && stats.dataset.draft){
      for(const [i,tile] of [...grid.children].entries()){
        tile.style.setProperty('--i',i);
        if(draft==='orbit'){
          const ring=document.createElementNS('http://www.w3.org/2000/svg','svg');
          ring.setAttribute('aria-hidden','true');
          ring.setAttribute('viewBox','0 0 100 100');
          ring.innerHTML='<circle cx="50" cy="50" r="47" pathLength="1"/><circle cx="50" cy="3" r="3"/>';
          tile.append(ring);
        }
      }
    }
  }

  // Coordinates refer only to the five bundled demo captures, scaled to 285px.
  // Restore their original pixels at rest. Never overlay a live provider result.
  const data={
    matches:{scores:['1 – 3','5 – 8','8 – 12','11 – 13']},
    players:{name:[21,167,95,16],numbers:[2.6,2.0,2.6,5],y:330,bars:[3,0,1,6,3],base:485,unit:10},
    stats:{name:[64,47,74,16],numbers:[16.4,5.7,4.3,12],y:201,bars:[13,24,15,19,11,16,21,12,18,14],base:360,unit:2.55},
    teams:{rows:[5.7,5.2,4.6,4.9,4.2]},
    rankings:{podium:[58,63,55]}
  };
  const demos=[];
  for(const img of document.querySelectorAll('.gallery .tiles img,.cs-strip img')){
    const key=img.src.split('/').pop().split('.')[0], item=data[key];
    if(!item)continue;
    const wrap=document.createElement('div');
    wrap.className='db-preview';
    wrap.dataset.screen=key;
    img.before(wrap);
    wrap.append(img);
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
    svg.setAttribute('viewBox','0 0 285 620');
    svg.setAttribute('preserveAspectRatio','none');
    svg.setAttribute('aria-hidden','true');
    wrap.append(svg);
    const nodes=[];
    function add(type,attrs){
      const node=document.createElementNS(svg.namespaceURI,type);
      for(const [k,v] of Object.entries(attrs))node.setAttribute(k,v);
      svg.append(node);return node;
    }
    function mask(x,y,w,h,color,delay,vertical=false){
      const rect=add('rect',{x,y,width:w,height:h,fill:color});
      nodes.push(t=>{
        const v=1-clamp((t-delay)/680);
        if(vertical)rect.setAttribute('height',h*v);
        else{rect.setAttribute('x',x+w*(1-v));rect.setAttribute('width',w*v)}
      });
    }
    function number(x,y,w,value,color,delay,decimal=false){
      add('rect',{x:x-w/2,y:y-10,width:w,height:19,rx:3,fill:color});
      const text=add('text',{x,y:y+5,'text-anchor':'middle',fill:'#ff8739','font-size':14,'font-weight':800});
      nodes.push(t=>{
        const f=1-(1-clamp((t-delay)/1050))**3;
        text.textContent=String(value).replace(/[0-9.]+/g,n=>(Number(n)*f).toFixed(decimal?1:0));
      });
    }
    if(item.name)mask(...item.name,'#101821',0);
    item.numbers?.forEach((value,i)=>number(42+i*67,item.y,43,value,'#29384d',140+i*75,i<3));
    item.bars?.forEach((v,i)=>{
      const w=246/item.bars.length;
      mask(19+i*w,item.base-v*item.unit-12,w,v*item.unit+13,'#314259',420+i*49,true);
    });
    item.rows?.forEach((v,i)=>{
      mask(45,195+i*43.3,111,15,'#15202c',i*110);
      number(265,204+i*43.3,29,v,'#192432',i*110,true);
    });
    item.podium?.forEach((v,i)=>{
      mask(17+i*87,234,77,14,'#141f2a',i*145);
      number(56+i*87,i===1?261:257,34,v,'#141f2a',150+i*145);
    });
    item.scores?.forEach((v,i)=>number(142,312+i*68.2,59,v,'#243143',i*120));
    demos.push({wrap,svg,nodes});
  }
  let raf=0;
  const active=new Map();
  function tick(t){
    raf=0;
    for(const [demo,start] of active){
      const elapsed=t-start;
      if(elapsed>=1820||calm.matches||document.hidden){
        demo.svg.style.opacity=0;active.delete(demo);continue;
      }
      demo.svg.style.opacity=clamp((1820-elapsed)/170);
      demo.nodes.forEach(update=>update(elapsed));
    }
    if(active.size)raf=requestAnimationFrame(tick);
  }
  function play(demo){
    if(calm.matches||document.hidden)return;
    active.set(demo,performance.now());
    if(!raf)raf=requestAnimationFrame(tick);
  }
  const observer=new IntersectionObserver(entries=>{
    for(const entry of entries){
      const demo=demos.find(d=>d.wrap===entry.target);
      if(entry.intersectionRatio>=.45)play(demo);
      else{active.delete(demo);demo.svg.style.opacity=0}
    }
  },{threshold:[0,.45]});
  for(const demo of demos){
    observer.observe(demo.wrap);
    demo.wrap.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')play(demo)});
  }
  if(soon){
    const phoneEl=one('.cs-phone');
    phoneEl.addEventListener('pointerdown',()=>{
      const current=Math.round(Number(soon.style.getPropertyValue('--shot')));
      demos.filter(d=>d.wrap.parentElement.children[current]===d.wrap).forEach(play);
    });
  }
})();
