// One fixed stage (giant word + phone) behind a normally scrolling page. Scroll position p, counted in
// screens (0 = hero, 1..5 = chapters, 6 = end), drives everything, so nothing hijacks the scroll.
// Screens are captures of the app with demo data (screens/ holds links, not copies).
const PAGES = [
  // key, name, headline, orange part, line, screen file, alt
  ['matches', 'Matches', 'Every game,', 'on record.', 'Live games will be displayed here.', 'matches.webp', 'games list'],
  ['stats', 'Stats', 'Your form,', 'in numbers.', 'Player stats are moving to the web.', 'stats.webp', 'player stats'],
  ['players', 'Players', 'Every player,', 'a profile.', 'Your games already build yours in the app.', 'players.webp', 'player profile'],
  ['teams', 'Teams', 'Five names,', 'one team.', 'Team pages and rosters are on the way.', 'teams.webp', 'team roster'],
  ['rankings', 'Rankings', 'Climb the', 'table.', 'Leaderboards and standings will live here.', 'rankings.webp', 'leaderboard']
];
const NOTES = { loading: 'Loading…', empty: 'Nothing to show yet.', error: 'Could not load right now. Please try again later.' };

const $ = s => document.querySelector(s);
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const stage = $('.cs-stage'), phone = $('.cs-phone'), nav = $('.cs-nav'), hint = $('.cs-hint');
const still = matchMedia('(prefers-reduced-motion: reduce)');
const touch = matchMedia('(hover: none)').matches;
hint.textContent = touch ? 'Tap or drag to peek' : 'Move over the screen to peek';

document.querySelectorAll('.badges').forEach(b => b.append($('#cs-badges').content.cloneNode(true)));
for (const [key, name, a, b, line, file, alt] of PAGES) {
  nav.append(el('a', { href: '#' + key, textContent: name }));
  $('.cs-words').append(el('b', { textContent: name }));
  for (const strip of document.querySelectorAll('.cs-strip')) {
    strip.append(el('img', { src: '/coming-soon/screens/' + file, alt: strip.classList.contains('blur') ? `Dribblix app ${alt} screen (preview, demo data)` : '', draggable: false }));
  }
  $('#get').before(el('section', { className: 'cs-chapter', id: key },
    el('h2', {}, el('span', { textContent: a }), ' ', el('em', { textContent: b })),
    el('div', { className: 'cs-foot' },
      el('p', { textContent: line }),
      el('div', { className: 'cs-state', ariaLive: 'polite' }),
      el('a', { className: 'pill', href: '#get', textContent: 'Get the app' }))));
}

function render(section, result) {
  section.dataset.state = result.state;
  const box = section.querySelector('.cs-state');
  if (result.state !== 'ready') box.textContent = NOTES[result.state] || '';
  else box.replaceChildren(el('ul', {}, ...result.items.map(item => el('li', {},
    ...[['b', 'title'], ['span', 'detail'], ['strong', 'value']].map(([t, f]) => el(t, { textContent: item[f] ?? '' }))))));
  queue();
}

// scroll + pointer
const sections = [...document.querySelectorAll('#cs > section')];
let queued = false, active = -1;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const queue = () => { if (!queued) { queued = true; requestAnimationFrame(frame); } };

function position() {
  const y = scrollY;
  let i = sections.findIndex((s, n) => n === sections.length - 1 || y < sections[n + 1].offsetTop);
  const next = sections[i + 1];
  return next ? i + clamp((y - sections[i].offsetTop) / (next.offsetTop - sections[i].offsetTop)) : i;
}

function frame() {
  queued = false;
  const calm = still.matches;
  let p = position();
  if (calm) p = Math.round(p);
  // Each chapter rests for a moment, then slides to the next.
  const whole = Math.floor(p), part = clamp((p - whole - .2) / .6), eased = whole + part * part * (3 - 2 * part);
  const style = stage.style;
  style.setProperty('--p', eased);
  style.setProperty('--shot', clamp(eased - 1, 0, PAGES.length - 1)); // which screen is in the phone
  style.setProperty('--hero', 1 - clamp(eased));                      // 1 on the hero
  style.setProperty('--end', clamp(eased - PAGES.length));            // 1 on the last screen
  const now = Math.round(p);
  if (now !== active) {
    active = now;
    [...nav.children].forEach((a, n) => {
      a.toggleAttribute('aria-current', n === now - 1);
      if (n === now - 1) nav.scrollTo({ left: a.offsetLeft - (nav.clientWidth - a.offsetWidth) / 2, behavior: calm ? 'auto' : 'smooth' });
    });
    phone.classList.remove('peek');
    nav.classList.toggle('gone', now === sections.length - 1); // the last screen has its own buttons
  }
  stage.classList.toggle('live', sections[now].dataset.state === 'ready');
}

addEventListener('scroll', queue, { passive: true });
addEventListener('resize', queue);
// Peek: a circle of the sharp screen follows the cursor or finger.
function peek(e) {
  if (!e.isPrimary) return;
  const box = phone.getBoundingClientRect();
  const x = clamp((e.clientX - box.left) / box.width) * phone.offsetWidth;
  const y = clamp((e.clientY - box.top) / box.height) * phone.offsetHeight;
  phone.style.setProperty('--lx', x + 'px');
  phone.style.setProperty('--ly', y + 'px');
  phone.classList.add('peek');
  document.body.classList.add('peeked');
}
// Touch releases also fire pointerleave. Keep the last peek until another
// tap or chapter change. Start a scroll outside the phone.
phone.addEventListener('pointerdown', e => {
  if (!e.isPrimary) return;
  if (e.pointerType === 'touch') phone.setPointerCapture(e.pointerId);
  peek(e);
});
phone.addEventListener('pointermove', peek);
phone.addEventListener('pointerleave', e => {
  if (e.pointerType !== 'touch') phone.classList.remove('peek');
});
document.addEventListener('pointerdown', e => {
  if (!phone.contains(e.target)) phone.classList.remove('peek');
}, {passive:true});

sections.slice(1, -1).forEach(s => soonData.load(s.id, r => render(s, r)));
// The chapters are built above, so a link straight to one has to be honoured here.
if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: 'instant' });
frame();
