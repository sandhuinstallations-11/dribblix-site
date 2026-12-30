// The poster links to the reel. The live embed replaces it only after Instagram answers,
// so a blocked or offline embed leaves the poster and link in place.
const reels=new IntersectionObserver(entries=>{
  for(const {isIntersecting,target:box} of entries){
    if(!isIntersecting)continue;
    reels.unobserve(box);
    const poster=box.querySelector('a');
    const frame=document.createElement('iframe');
    frame.src=box.dataset.reel;
    frame.title=poster.querySelector('img').alt;
    frame.allow='autoplay; encrypted-media; fullscreen; picture-in-picture';
    frame.allowFullscreen=true;
    frame.style.cssText='position:absolute;inset:0;visibility:hidden';
    addEventListener('message',function ready(e){
      if(e.origin!=='https://www.instagram.com'||e.source!==frame.contentWindow)return;
      removeEventListener('message',ready);
      frame.style.cssText='';
      poster.remove();
    });
    poster.after(frame);
  }
},{rootMargin:'600px'});
document.querySelectorAll('[data-reel]').forEach(box=>reels.observe(box));
