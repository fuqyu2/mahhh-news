// MARYELLEN magazine: the cover is the front page; each tappable headline opens that part of the site.
// Coming back from the crossword or the paper returns to the cover if that's where she came from.
(() => {
  const C = document.getElementById('cover'), BTN = document.getElementById('toCover');
  const MON = new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  document.querySelectorAll('.cmon,.fmon').forEach((e) => { e.textContent = MON; });
  let fromCover = false, hidSign = false;
  const label = (t) => document.querySelectorAll('#xback .lg,#nback .lg').forEach((e) => { e.textContent = t; });
  const when = (ok, fn, n = 0) => { if (ok()) fn(); else if (n < 150) setTimeout(() => when(ok, fn, n + 1), 200); };
  function hide() { C.classList.add('off'); setTimeout(() => { if (C.classList.contains('off')) C.classList.add('gone'); }, 520); }
  function show() { fromCover = false; label(' to the pond'); C.classList.remove('gone'); requestAnimationFrame(() => C.classList.remove('off')); try { speechSynthesis.cancel(); } catch (e) { } }
  window.showCover = show;
  C.addEventListener('click', (e) => {
    const b = e.target.closest('[data-go]'); if (!b) return;
    try { SFX.unlock(); } catch (er) { }
    const g = b.dataset.go;
    if (g === 'film') { location.href = FILMPAGE; return; }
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
  setInterval(() => {   // the "Cover" button shows on the pond only
    const sign = document.getElementById('startIntro'); if ((!C.classList.contains('gone') && !C.classList.contains('off') || screen !== 'home') && getComputedStyle(sign).display !== 'none') { hidSign = true; sign.style.display = 'none'; document.getElementById('introDim').style.display = 'none'; }   // the welcome waits for the pond
    const on = C.classList.contains('gone') && screen === 'home' && !document.body.classList.contains('showing') && !document.getElementById('film').classList.contains('on');
    BTN.classList.toggle('on', on);
  }, 300);
  // the number of stories in today's paper goes in the big headline
  const st = document.getElementById('stories');
  new MutationObserver(() => { const n = st.querySelectorAll('.story').length; if (n > 1) { st.style.setProperty('--sth', `"${n} Wicked Good Things That Happened Today"`); st.classList.add('n'); } }).observe(st, { childList: true });
})();
