// MARYELLEN magazine: the cover is the front page; each tappable headline opens that part of the site.
// Coming back from the crossword or the paper returns to the cover if that's where she came from.
const COVER_TAKE = 1;
(() => {
  const C = document.getElementById('cover'), BTN = document.getElementById('toCover');
  const MON = new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  document.querySelectorAll('.cmon,.fmon').forEach((e) => { e.textContent = MON; });
  // the cover photo: take 1, 2 or 3 (?take=2 previews another)
  const TAKES = { 1: { bd: 'radial-gradient(ellipse at 60% 35%,#a9c0dc 0%,#8ba5bc 60%,#7b93a8 100%)', sc: '120,146,172' }, 2: { bd: 'radial-gradient(ellipse at 60% 35%,#e07a7c 0%,#c86166 60%,#b0525a 100%)', lc: '#fff8f0', sc: '200,97,102' }, 3: { bd: 'radial-gradient(ellipse at 60% 40%,#f2eef0 0%,#d4ced2 60%,#a9a3a8 100%)' } };
  const TAKE = TAKES[+(new URLSearchParams(location.search).get('take'))] ? +(new URLSearchParams(location.search).get('take')) : COVER_TAKE;
  { const m = C.querySelector('.mag'), t = TAKES[TAKE]; m.style.setProperty('--bd', t.bd); if (t.lc) m.style.setProperty('--lc', t.lc); if (t.sc) m.style.setProperty('--sc', t.sc); C.querySelector(".her").dataset.src = `cover${TAKE}-her.webp`; }   // loaded only when she opens the magazine, so the pond loads faster
  let fromCover = false, hidSign = false;
  const label = (t) => document.querySelectorAll('#xback .lg,#nback .lg').forEach((e) => { e.textContent = t; });
  const when = (ok, fn, n = 0) => { if (ok()) fn(); else if (n < 150) setTimeout(() => when(ok, fn, n + 1), 200); };
  function hide() { C.classList.add('off'); setTimeout(() => { if (C.classList.contains('off')) C.classList.add('gone'); }, 520); }
  function show() { const hi = C.querySelector('.her'); if (!hi.src && hi.dataset.src) hi.src = hi.dataset.src; fromCover = false; label(' to the pond'); C.classList.remove('gone'); requestAnimationFrame(() => C.classList.remove('off')); try { speechSynthesis.cancel(); } catch (e) { } }
  window.showCover = show;
  try { if (store('magRead') && typeof scene !== 'undefined') scene.magRead = true; } catch (e) { }
  C.addEventListener('click', (e) => {
    const b = e.target.closest('[data-go]'); if (!b) return;
    try { SFX.unlock(); } catch (er) { }
    const g = b.dataset.go;
    if (g === 'film') { location.href = FILMPAGE; return; }
    if (g === 'snail') { document.getElementById('snailCard').classList.add('on'); return; }
    if (g === 'pond') {
      hide();
      const sign = document.getElementById('startIntro');
      if (hidSign) { hidSign = false; document.getElementById('introDim').style.display = 'block'; sign.style.display = 'flex'; }
      if (sign && getComputedStyle(sign).display !== 'none') sign.click();   // her first visit: Matt's welcome starts with this same tap
      return;
    }
    fromCover = true; label(' to the cover');
    { const sign = document.getElementById('startIntro'); if (getComputedStyle(sign).display !== 'none') { hidSign = true; sign.style.display = 'none'; document.getElementById('introDim').style.display = 'none'; } }   // the welcome waits until she goes to the pond
    if (g === 'xw') when(() => typeof XW !== 'undefined' && XW, () => { hide(); document.getElementById('bXw').click(); });
    if (g === 'news') { hide(); store('newsRead', TODAY); scene.newsRead = true; go('news'); }
  });
  const back = () => { if (fromCover) setTimeout(show, 30); };
  document.getElementById('xback').addEventListener('click', back);
  document.getElementById('nback').addEventListener('click', back);
  BTN.addEventListener('click', show);
  document.getElementById('coverBack').addEventListener('click', () => { hide(); if (hidSign) { const sign = document.getElementById('startIntro'); hidSign = false; document.getElementById('introDim').style.display = 'block'; sign.style.display = 'flex'; } });
  document.querySelector('#snailCard .close').addEventListener('click', () => document.getElementById('snailCard').classList.remove('on'));
  document.getElementById('snailCard').addEventListener('click', (e) => { if (e.target.id === 'snailCard') e.currentTarget.classList.remove('on'); });
  setInterval(() => {   // the "Cover" button shows on the pond only
    const sign = document.getElementById('startIntro'); if ((!C.classList.contains('gone') && !C.classList.contains('off') || screen !== 'home') && getComputedStyle(sign).display !== 'none') { hidSign = true; sign.style.display = 'none'; document.getElementById('introDim').style.display = 'none'; }   // the welcome waits for the pond
    const on = C.classList.contains('gone') && screen === 'home' && !document.body.classList.contains('showing') && !document.getElementById('film').classList.contains('on');
    BTN.classList.toggle('on', on);
  }, 300);
  // the number of stories in today's paper goes in the big headline
  const st = document.getElementById('stories');
  new MutationObserver(() => { const n = st.querySelectorAll('.story').length; if (n > 1) { st.style.setProperty('--sth', `"${n} Wicked Good Things That Happened Today"`); st.classList.add('n'); } }).observe(st, { childList: true });
})();
