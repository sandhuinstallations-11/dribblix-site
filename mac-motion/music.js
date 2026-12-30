// One shuffle bag per tab. Only request audio after the visitor opts in.
const tracks = ['lil-sky-beats-299','g-eazy-nba-type-403','find-me-446','nav-type-451'];
const key = 'dribblix:playlist:1';
const demo = document.querySelector('header #sound');
const video = document.querySelector('dialog.player');
const button = document.createElement('button');
button.type = 'button';
button.className = 'db-music';
button.setAttribute('aria-label',demo ? 'Music and game sound' : 'Background music');
button.innerHTML = '<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M9 17V6l11-3v11M9 10l11-3"/><ellipse cx="6" cy="17" rx="3" ry="2.5"/><ellipse cx="17" cy="14" rx="3" ry="2.5"/><path class="slash" d="M3 3l18 18"/></svg>';
(demo || document.querySelector('header .get')).before(button);

const audio = new Audio();
audio.preload = 'none';
let state, blocked = false, failures = 0, away = false;
function restore(){
  let saved;
  try { saved = JSON.parse(sessionStorage.getItem(key)); } catch {}
  state = saved && tracks.includes(saved.song) && Array.isArray(saved.queue) &&
    saved.queue.every(id => tracks.includes(id)) && Number.isFinite(saved.time)
    ? saved : {song:tracks[0], queue:tracks.slice(1), time:0, enabled:false};
  audio.removeAttribute('src');
  audio.load();
  sync();
}
function save(){
  if (audio.readyState) state.time = audio.currentTime;
  try { sessionStorage.setItem(key, JSON.stringify(state)); } catch {}
}
function render(){
  const on = state.enabled && !blocked;
  button.setAttribute('aria-pressed',String(on));
  button.title = on ? 'Turn sound off' : 'Turn sound on';
  // The scorer still owns its effects. Mirror this switch without a second visible control.
  if (demo && (demo.getAttribute('aria-pressed') === 'true') !== on) demo.click();
}
function sync(){
  render();
  if (!state.enabled || away || document.hidden || video?.open){
    audio.pause();
    return;
  }
  if (!audio.hasAttribute('src')){
    audio.src = new URL('./music/mixkit-'+state.song+'.mp3', import.meta.url).href;
    if (state.time > 0) audio.currentTime = state.time;
  }
  audio.play().then(()=>{blocked=false;render()}).catch(error=>{
    if(error.name === 'NotAllowedError'){blocked=true;render()}
  });
}
function advance(){
  if (!state.queue.length) state.queue = tracks.slice();
  const options = state.queue.filter(id=>id!==state.song);
  state.song = options[Math.floor(Math.random()*options.length)];
  state.queue = state.queue.filter(id=>id!==state.song);
  state.time = 0;
  audio.removeAttribute('src');
  audio.load();
  sync();
}
audio.onended = advance;
audio.onplaying = ()=>{failures=0};
audio.onerror = ()=>{
  if(!audio.hasAttribute('src')) return;
  if(++failures < tracks.length) return advance();
  state.enabled=false;
  render();
  button.title='Music unavailable. Tap to retry';
  audio.removeAttribute('src');
  audio.load();
};
button.onclick = ()=>{
  state.enabled = blocked || !state.enabled;
  blocked = false;
  failures = 0;
  sync();
  save();
};
if(video) new MutationObserver(sync).observe(video,{attributes:true,attributeFilter:['open']});
document.addEventListener('visibilitychange',()=>{if(document.hidden)save();sync()});
window.addEventListener('pagehide',()=>{away=true;save();audio.pause()});
window.addEventListener('pageshow',event=>{if(event.persisted){away=false;restore()}});
restore();
