// Today's good news: reads the morning paper from GitHub, keeps the last good copy on this device.
(function (G) {
  const SRC = 'https://raw.githubusercontent.com/fuqyu2/mahhh-news/main/news.json';
  const KEY = 'mahhhNews';
  const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const ink = '#2b2622';
  const D = { // little crayon-style doodles, 64x64
    dog: `<ellipse cx="34" cy="40" rx="20" ry="13" fill="#d9a35a"/><circle cx="16" cy="26" r="11" fill="#d9a35a"/><path d="M8 20 q-6 10 2 16 M22 18 q8 4 4 14" fill="#8a6238"/><circle cx="13" cy="25" r="1.8" fill="${ink}"/><circle cx="7" cy="29" r="2" fill="${ink}"/><path d="M20 50 v8 M44 50 v8 M52 36 q8 -10 6 -16"/>`,
    cat: `<ellipse cx="32" cy="44" rx="16" ry="14" fill="#9aa0a8"/><circle cx="32" cy="24" r="12" fill="#9aa0a8"/><path d="M22 16 l2 -10 l7 7 M42 16 l-2 -10 l-7 7" fill="#9aa0a8"/><circle cx="27" cy="23" r="1.8" fill="${ink}"/><circle cx="37" cy="23" r="1.8" fill="${ink}"/><path d="M30 29 q2 2 4 0 M48 50 q12 -4 8 -16"/>`,
    bird: `<ellipse cx="30" cy="36" rx="18" ry="13" fill="#3f78b5"/><circle cx="44" cy="24" r="9" fill="#3f78b5"/><path d="M52 24 l8 2 l-8 3" fill="#f0a02c"/><circle cx="46" cy="22" r="1.6" fill="${ink}"/><path d="M20 34 q10 -8 16 2" fill="#7fb2d6"/><path d="M26 49 v8 M34 49 v8"/>`,
    horse: `<ellipse cx="30" cy="34" rx="20" ry="11" fill="#8a5a32"/><path d="M44 30 l8 -16 l8 4 l-6 14 z" fill="#8a5a32"/><path d="M14 44 v14 M22 44 v14 M38 44 v14 M46 44 v14 M50 14 q-8 4 -6 14"/><circle cx="55" cy="20" r="1.5" fill="${ink}"/>`,
    sea: `<path d="M6 34 q14 -18 34 -8 q10 5 18 -4 q-2 14 -10 16 q6 8 4 14 q-8 -6 -14 -4 q-20 6 -32 -14z" fill="#5d8fb0"/><circle cx="16" cy="30" r="1.8" fill="${ink}"/><path d="M4 56 q8 -6 16 0 q8 6 16 0 q8 -6 16 0 q6 4 10 0" stroke="#2a7f86"/>`,
    farm: `<ellipse cx="32" cy="38" rx="18" ry="12" fill="#f4efe2"/><circle cx="16" cy="28" r="9" fill="#f4efe2"/><path d="M10 20 l-4 -6 M20 20 l4 -6"/><circle cx="14" cy="27" r="1.6" fill="${ink}"/><circle cx="34" cy="36" r="4" fill="#3a3a3a"/><path d="M20 50 v8 M28 50 v8 M38 50 v8 M46 50 v8"/>`,
    wild: `<circle cx="32" cy="34" r="18" fill="#8a6238"/><circle cx="18" cy="18" r="7" fill="#8a6238"/><circle cx="46" cy="18" r="7" fill="#8a6238"/><ellipse cx="32" cy="40" rx="8" ry="6" fill="#d9a35a"/><circle cx="26" cy="30" r="2" fill="${ink}"/><circle cx="38" cy="30" r="2" fill="${ink}"/><circle cx="32" cy="38" r="2.4" fill="${ink}"/>`,
    music: `<path d="M22 46 v-32 l26 -6 v32" fill="none"/><ellipse cx="17" cy="47" rx="7" ry="5" fill="${ink}"/><ellipse cx="43" cy="41" rx="7" ry="5" fill="${ink}"/><path d="M22 20 l26 -6"/>`,
    book: `<path d="M8 16 q12 -6 24 2 v38 q-12 -8 -24 -2z" fill="#d8453a"/><path d="M56 16 q-12 -6 -24 2 v38 q12 -8 24 -2z" fill="#d8453a"/><path d="M14 24 q8 -2 14 2 M14 32 q8 -2 14 2 M36 26 q6 -4 14 -2"/>`,
    star: `<path d="M32 6 l7 16 l17 2 l-13 11 l4 17 l-15 -9 l-15 9 l4 -17 l-13 -11 l17 -2z" fill="#f6c95a"/>`,
    food: `<path d="M8 36 h48 q-4 18 -24 18 q-20 0 -24 -18z" fill="#e3a23f"/><path d="M8 36 q24 -24 48 0" fill="#f6c95a"/><path d="M20 30 l4 -4 M32 26 l2 -5 M42 30 l3 -4"/>`,
    tree: `<rect x="28" y="38" width="8" height="20" fill="#6a4a32"/><circle cx="32" cy="26" r="18" fill="#e08a2e"/><circle cx="20" cy="32" r="10" fill="#f2b33d"/><circle cx="44" cy="32" r="10" fill="#d1572f"/>`,
    school: `<path d="M8 28 l24 -16 l24 16" fill="#d8453a"/><rect x="12" y="28" width="40" height="28" fill="#f6c95a"/><rect x="27" y="40" width="10" height="16" fill="#8a5a32"/><path d="M32 12 v-8 l8 3 l-8 3"/>`,
    heart: `<path d="M32 54 q-26 -16 -22 -32 q4 -12 16 -8 q6 2 6 8 q0 -6 6 -8 q12 -4 16 8 q4 16 -22 32z" fill="#e9836f"/>`,
    house: `<path d="M8 30 l24 -20 l24 20" fill="#3f78b5"/><rect x="14" y="30" width="36" height="26" fill="#f4efe2"/><rect x="28" y="40" width="9" height="16" fill="#d8453a"/><rect x="18" y="35" width="7" height="7" fill="#9fb9c9"/><rect x="40" y="35" width="7" height="7" fill="#9fb9c9"/>`,
  };
  const doodle = (k) => `<svg viewBox="0 0 64 64" width="64" height="64" aria-hidden="true"><g stroke="${ink}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" fill="none">${D[k] || D.heart}</g></svg>`;
  const esc = (s) => String(s || '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const longDate = (d) => `${DAYS[d.getDay()]}, ${MONTHS[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`;
  const stamp = (d) => `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
  const isoToday = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

  async function load() {
    try {
      const r = await fetch(SRC + '?d=' + stamp(new Date()), { cache: 'no-store' });
      if (!r.ok) throw new Error('status ' + r.status);
      const j = await r.json();
      if (!j || !Array.isArray(j.stories) || !j.stories.length) throw new Error('empty');
      try { localStorage.setItem(KEY, JSON.stringify(j)); } catch (e) { }
      return j;
    } catch (e) {
      try { const j = JSON.parse(localStorage.getItem(KEY) || 'null'); if (j && j.stories && j.stories.length) return j; } catch (e2) { }
      try { const r = await fetch('news.json', { cache: 'no-store' }); const j = await r.json(); if (j && j.stories && j.stories.length) return j; } catch (e3) { }
      return null;
    }
  }
  function render(root, j) {
    const today = new Date();
    let when = '';
    if (j) { if (j.updated === isoToday()) when = 'Updated this morning'; else { const [y, m, d] = j.updated.split('-').map(Number); when = `From ${DAYS[new Date(y, m - 1, d).getDay()]}’s paper`; } }
    const say = (s) => ('speechSynthesis' in window) ? `<button class="say" data-say="${esc(s.title + '. ' + (s.blurb || ''))}">&#128264; Read it to me</button>` : '';
    const kick = (s) => s.region ? `<div class="kick">${s.region === 'national' ? 'Around the Country' : 'Close to Home'}</div>` : '';
    const art = (s) => `<article class="story"><div class="doo">${doodle(s.doodle)}</div><div class="txt">${kick(s)}<h3>${esc(s.title)}</h3>${s.blurb ? `<p>${esc(s.blurb)}</p>` : ''}<div class="src">from ${esc(s.source)}</div><a class="read" href="${esc(s.url)}" rel="noopener">Read the whole story</a>${say(s)}</div></article>`;
    const L = j && j.stories[0], items = j ? j.stories.slice(1).map(art).join('') : `<p class="late">The paper is on its way. Check back in a little while.</p>`;
    const lead = root.querySelector('#lead'); if (lead) lead.innerHTML = L ? `<div>${kick(L)}<h3>${esc(L.title)}</h3>${L.blurb ? `<p>${esc(L.blurb)}</p>` : ''}<div class="src">from ${esc(L.source)}</div><a class="read" href="${esc(L.url)}" rel="noopener">Read the whole story</a>${say(L)}</div>` : '';
    const vol = root.querySelector('#nvol'); if (vol) vol.textContent = 'Vol. LXX · No. ' + Math.max(1, Math.round((new Date(today.getFullYear(), today.getMonth(), today.getDate()) - new Date(2026, 10, 26)) / 864e5) + 1);
    root.querySelector('#ndate').textContent = longDate(today);
    root.querySelector('#nwhen').textContent = when;
    root.querySelector('#stories').innerHTML = items;
    const cnt = root.querySelector('#ncount'); if (cnt) cnt.textContent = j && j.counts ? `${j.counts.read} stories read this morning, ${j.counts.kept} good ones kept for you` : '';
    const note = root.querySelector('#nnote'); if (note) note.innerHTML = j && j.note && j.updated === isoToday() ? `<div class="lbl">A note from Matt</div><p>${esc(j.note)}</p>` : '';
    band(root, j); feats(root, j);
  }

  // ---------- the boxes: weather, tides, sports, then the almanac, word, library and yesterday's answers
  const t12 = (hm) => { let [H, M] = hm.split(':').map(Number); const ap = H >= 12 ? 'pm' : 'am'; H = H % 12 || 12; return `${H}:${String(M).padStart(2, '0')} ${ap}`; };
  const wob = `<defs><filter id="crayon"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="3"/><feDisplacementMap in="SourceGraphic" scale="2.2"/></filter></defs>`;
  const SKY = {
    sun: `<circle cx="32" cy="32" r="12" fill="#f6c95a"/><path d="M32 6v8M32 50v8M6 32h8M50 32h8M13 13l6 6M45 45l6 6M13 51l6-6M45 19l6-6"/>`,
    part: `<circle cx="24" cy="24" r="10" fill="#f6c95a"/><path d="M24 4v6M4 24h6M10 10l4 4M38 10l-4 4"/><path d="M20 50h30q10 0 10-9t-11-9q-3-10-14-8q-9 2-10 11q-9 1-9 8t4 7z" fill="#fffdf6"/>`,
    cloud: `<path d="M12 46h36q12 0 12-10t-12-10q-3-12-16-10q-10 2-12 12q-10 1-10 9t2 9z" fill="#dfe3e8"/>`,
    rain: `<path d="M12 36h36q12 0 12-10t-12-10q-3-12-16-10q-10 2-12 12q-10 1-10 9t2 9z" fill="#c9d2dc"/><path d="M20 44l-4 10M32 44l-4 10M44 44l-4 10" stroke="#3f78b5"/>`,
    snow: `<path d="M12 34h36q12 0 12-10t-12-10q-3-12-16-10q-10 2-12 12q-10 1-10 9t2 9z" fill="#e7ecf2"/><path d="M20 44v10M15 49h10M36 44v10M31 49h10M28 56v6M25 59h6" stroke="#5d8fb0"/>`,
    storm: `<path d="M12 34h36q12 0 12-10t-12-10q-3-12-16-10q-10 2-12 12q-10 1-10 9t2 9z" fill="#9aa3ad"/><path d="M30 38l-6 12h8l-5 12l14-16h-8l5-8z" fill="#f6c95a"/>`,
  };
  const skyFor = (c) => c <= 1 ? 'sun' : c === 2 ? 'part' : c <= 48 ? 'cloud' : (c >= 71 && c <= 77) || c === 85 || c === 86 ? 'snow' : c >= 95 ? 'storm' : 'rain';
  const WORDS = { sun: 'Sunny', part: 'Partly cloudy', cloud: 'Cloudy', rain: 'Rain', snow: 'Snow', storm: 'Thunderstorms' };
  const skyPic = (k) => `<svg viewBox="0 0 64 64" width="64" height="64" aria-hidden="true">${wob}<g filter="url(#crayon)" stroke="${ink}" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" fill="none">${SKY[k]}</g></svg>`;
  let WX = null;
  async function weather() {
    if (WX && WX.day === isoToday()) return WX;
    const r = await fetch('https://api.open-meteo.com/v1/forecast?latitude=42.6987&longitude=-71.1351&daily=weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset&temperature_unit=fahrenheit&timezone=America%2FNew_York&forecast_days=1');
    const d = (await r.json()).daily;
    WX = { day: isoToday(), code: d.weather_code[0], hi: Math.round(d.temperature_2m_max[0]), lo: Math.round(d.temperature_2m_min[0]), rise: d.sunrise[0].slice(11, 16), set: d.sunset[0].slice(11, 16) };
    return WX;
  }
  function band(root, j) {
    const el = root.querySelector('#nband'); if (!el) return;
    const boxes = [];
    boxes.push(`<div class="box" id="wxbox"><div class="lbl">North Andover weather</div><div class="wxbig">…</div></div>`);
    if (j && j.tides && j.tides.length) boxes.push(`<div class="box"><div class="lbl">Hampton Beach tides</div><ul>${j.tides.map((t) => `<li><b>${t.high ? 'High' : 'Low'}</b> ${t12(t.time)}</li>`).join('')}</ul></div>`);
    if (j && j.sports && j.sports.length) boxes.push(`<div class="box"><div class="lbl">Scores</div><ul>${j.sports.map((g) => `<li><b>${esc(g.team)}</b> ${g.won ? `beat the ${esc(g.opp)} ${g.us}&ndash;${g.them}` : `lost to the ${esc(g.opp)} ${g.them}&ndash;${g.us}`}</li>`).join('')}</ul></div>`);
    el.innerHTML = boxes.join('');
    weather().then((w) => { const b = root.querySelector('#wxbox'); if (b) b.innerHTML = `<div class="lbl">North Andover weather</div><div class="wxbig">${skyPic(skyFor(w.code))}<span>${w.hi}&deg; / ${w.lo}&deg;</span></div><div>${WORDS[skyFor(w.code)]}</div><div>Sunrise ${t12(w.rise)} &middot; Sunset ${t12(w.set)}</div>`; })
      .catch(() => { const b = root.querySelector('#wxbox'); if (b) b.remove(); });
  }
  const DSHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  async function yesterdaysAnswers() {
    const d = new Date(); d.setDate(d.getDate() - 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    try { if (!localStorage.getItem('xw-' + key)) return null; } catch (e) { return null; }
    const p = (await (await fetch(`puzzles/${key.slice(0, 7)}.json`)).json())[key]; if (!p) return null;
    const w = p.words.slice().sort((a, b) => (a.dir === b.dir ? a.num - b.num : a.dir === 'across' ? -1 : 1));
    return { title: p.title, words: w };
  }
  function feats(root, j) {
    const el = root.querySelector('#nfeat'); if (!el) return;
    const boxes = [];
    if (j && j.onthisday && j.onthisday.length) boxes.push(`<div class="box"><div class="lbl">On this day</div><ul>${j.onthisday.map((e) => `<li><b>${e.year}</b> ${esc(e.text)}</li>`).join('')}</ul></div>`);
    if (j && j.born && j.born.length) boxes.push(`<div class="box"><div class="lbl">Born today</div><ul>${j.born.map((b) => `<li><b>${esc(b.name)}</b> (${b.year}), ${esc(b.what.replace(/\s*\(born \d{4}\)/, ''))}</li>`).join('')}</ul></div>`);
    if (j && j.word && j.word.word) boxes.push(`<div class="box"><div class="lbl">Word of the day</div><div class="word">${esc(j.word.word)}</div><div>${esc(j.word.means)}</div></div>`);
    if (j && j.library && j.library.length) boxes.push(`<div class="box"><div class="lbl">This week at Memorial Hall Library</div><ul>${j.library.map((e) => { const [y, m, d] = e.date.split('-').map(Number); return `<li><b>${DSHORT[new Date(y, m - 1, d).getDay()]} ${e.start ? t12(e.start) : ''}</b> <a href="${esc(e.url)}" rel="noopener">${esc(e.title)}</a></li>`; }).join('')}</ul></div>`);
    boxes.push('<div class="box" id="yxbox" style="display:none"></div>');
    el.innerHTML = boxes.join('');
    yesterdaysAnswers().then((y) => { const b = root.querySelector('#yxbox'); if (!b || !y) return; b.innerHTML = `<div class="lbl">Yesterday&rsquo;s crossword answers</div><ul>${y.words.map((w) => `<li><b>${w.num} ${w.dir === 'across' ? 'Across' : 'Down'}</b> ${esc(w.answer)}</li>`).join('')}</ul>`; b.style.display = ''; }).catch(() => { });
  }

  // ---------- read it to me, and the text size
  document.addEventListener('click', (e) => {
    const b = e.target.closest && e.target.closest('#news .say'); if (!b) return;
    const was = b.classList.contains('on'); speechSynthesis.cancel(); document.querySelectorAll('#news .say.on').forEach((x) => x.classList.remove('on'));
    if (was) return;
    const u = new SpeechSynthesisUtterance(b.dataset.say); u.rate = 0.92; u.onend = () => b.classList.remove('on');
    b.classList.add('on'); speechSynthesis.speak(u);
  });
  const ZOOMS = [1, 1.15, 1.3, 1.5];
  function zoom(step) {
    let z = 0; try { z = Number(localStorage.getItem('newsZoom') || 0); } catch (e) { }
    z = Math.max(0, Math.min(ZOOMS.length - 1, z + step)); try { localStorage.setItem('newsZoom', String(z)); } catch (e) { }
    const b = document.querySelector('#news #nbody'); if (b) b.style.zoom = ZOOMS[z];
  }
  document.addEventListener('click', (e) => { if (e.target.closest && e.target.closest('#nbig')) zoom(1); else if (e.target.closest && e.target.closest('#nsmall')) zoom(-1); });
  document.addEventListener('DOMContentLoaded', () => zoom(0));
  G.openNews = async function (root) {
    zoom(0);
    const cached = (() => { try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { return null; } })();
    if (cached) render(root, cached); else { root.querySelector('#stories').innerHTML = '<p class="late">Getting today’s paper…</p>'; root.querySelector('#ndate').textContent = longDate(new Date()); }
    const j = await load();
    render(root, j);
    // yesterday's paper? keep checking every 3 minutes while the Gazette is open, and swap in today's the moment it's out
    clearInterval(G._paperWait);
    if (j && j.updated !== isoToday()) G._paperWait = setInterval(async () => {
      if (!root.isConnected || !root.classList.contains('on')) return clearInterval(G._paperWait);
      const k = await load(); if (k && k.updated === isoToday()) { clearInterval(G._paperWait); render(root, k); }
    }, 180000);
  };
  G.NEWS = { load, render, doodle, SRC, zoom };
})(window);
