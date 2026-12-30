// [number, title, roles, length, YouTube id or '' = coming soon, extra search words]
// IDs come only from the existing tutorials page. Add an id here when a video goes live.
const CHAPTERS = [
  [0, 'Welcome to Dribblix', '', '0:26', 'AFKYDv1F8CA', 'intro start'],
  [1, 'Claim your profile and stats', 'Player', '3:36', 'np__UROsnZw', 'account'],
  [2, 'Create and register your team', 'Player', '3:16', 'EJCA2fupIZ8', 'captain roster'],
  [3, 'Create a basketball tournament', 'Organizer', '3:08', 'VVSr93jyvnY', 'event'],
  [4, 'Add categories, teams and players', 'Organizer', '3:17', '-BGCK3GSR68', 'age group'],
  [5, 'Make fixtures and match timings', 'Organizer', '3:26', 'ap8OYfmlMo4', 'schedule'],
  [6, 'Run match day and see results', 'Organizer', '3:29', 'C5_NV9n4zac', 'referees live scores standings leaderboard'],
  [7, 'Make and share player posters', 'Organizer', '3:21', 'vxCqmfW0kJY', ''],
  [8, 'Join a team and enter tournaments', 'Player', '3:24', 'YslBg8YcSWw', 'captain'],
  [9, 'Play a casual pickup game', 'Player', '3:57', 'x_IYvDfTCNE', ''],
  [10, 'Score a basketball game officially', 'Scorer', '3:51', 'IOELoOdAoNo', 'referee clock fouls'],
  [11, 'Follow live games and tournaments', 'Fan', '3:39', 'Re1EsQDhG9w', 'guest'],
  [12, 'See your stats and rankings', 'Player', '3:19', 'R5iwVsEpuis', 'recognition badges'],
  [13, 'Start a basketball academy', 'Coach', '3:29', 'ibHDbwa_pn0', ''],
  [14, 'Build teams and use the coach whiteboard', 'Coach', '3:19', 'dnMuzD5qu3Y', 'academy plays'],
  [15, 'Find players, referees and courts', 'Fan', '3:27', 'gHGaNxsWWRM', 'community'],
];
const ROLES = ['All', 'Organizer', 'Player', 'Coach', 'Scorer', 'Fan'];
const $ = s => document.querySelector(s);
const grid = $('.grid'), chips = $('.chips'), input = $('.search input'), dlg = $('.player'), frame = $('.frame');
const pad = n => String(n).padStart(2, '0');

const cards = CHAPTERS.map(([n, title, role, length, id, words]) => {
  const li = document.createElement('li');
  const tag = id ? 'button' : 'div';
  li.innerHTML = `<${tag} class="card${id ? '' : ' soon'}"${id ? ' type="button"' : ''}>
    <span class="shot">${n ? `<img src="/tutorials/${n}.jpg" alt="" width="360" height="260" loading="lazy">` : '<img class="mark" src="/our-app/logo.png" alt="">'}
      <b class="num">${pad(n)}</b>${id ? '<i class="play" aria-hidden="true"></i>' : '<i class="flag">Coming soon</i>'}</span>
    <span class="info"><span class="title">${title}</span>
      <span class="meta"><em>${role || 'Everyone'}</em><span>${length}</span></span></span></${tag}>`;
  if (id) li.firstElementChild.onclick = () => open(n, title, id);
  grid.append(li);
  // chapter 00 belongs to every role
  return { li, role, text: `${pad(n)} ${n} chapter ${title} ${role || 'everyone'} ${words}`.toLowerCase() };
});

// cards rise in as they scroll into view
const seen = new IntersectionObserver(es => es.forEach(e => e.isIntersecting && (e.target.classList.add('in'), seen.unobserve(e.target))));
cards.forEach((c, i) => { c.li.style.transitionDelay = `${(i % 4) * 70}ms`; c.li.classList.add('rise'); seen.observe(c.li); });

let role = 'All';
function apply() {
  const terms = input.value.toLowerCase().split(/\s+/).filter(Boolean);
  let shown = 0;
  for (const c of cards) {
    const ok = (role === 'All' || !c.role || c.role === role)
      && terms.every(t => /^\d+$/.test(t) ? c.text.split(' ').includes(t) : c.text.includes(t));
    c.li.hidden = !ok;
    shown += ok;
  }
  for (const b of chips.children) b.setAttribute('aria-pressed', b.textContent === role);
  $('.count').textContent = `${shown} ${shown === 1 ? 'chapter' : 'chapters'}`;
  $('.empty').hidden = shown > 0;
}
for (const r of ROLES) {
  const b = document.createElement('button');
  b.type = 'button';
  b.textContent = r;
  b.onclick = () => { role = r; history.replaceState(null, '', r === 'All' ? location.pathname : '#' + r.toLowerCase()); apply(); };
  chips.append(b);
}
input.oninput = apply;
$('.empty button').onclick = () => { input.value = ''; chips.firstElementChild.click(); };

function open(n, title, id) {
  $('#vt').textContent = `${pad(n)} · ${title}`;
  $('.yt').href = 'https://youtu.be/' + id;
  frame.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&playsinline=1" title="${title}" allow="autoplay; encrypted-media; fullscreen; picture-in-picture" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>`;
  dlg.showModal();
}
$('.close').onclick = () => dlg.close();
dlg.onclick = e => { if (e.target === dlg) dlg.close(); };
dlg.onclose = () => frame.innerHTML = '';

role = ROLES.find(r => r.toLowerCase() === location.hash.slice(1).replace('organiser', 'organizer')) || 'All';
apply();
