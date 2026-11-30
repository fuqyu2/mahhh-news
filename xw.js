// The Maryellen Gazette crossword: plain logic (tested in node) plus the page that uses it.
(function (G) {
  // ---------- logic
  function makeState(data) {
    const cells = {}, words = [];
    data.words.forEach((w, i) => {
      const id = 'w' + i, ks = [];
      for (let j = 0; j < w.answer.length; j++) {
        const r = w.row + (w.dir === 'down' ? j : 0), c = w.col + (w.dir === 'across' ? j : 0), k = r + ',' + c;
        if (!cells[k]) cells[k] = { k, r, c, sol: w.answer[j], v: '', words: [] };
        cells[k].words.push(id); ks.push(k);
      }
      words.push({ id, num: w.num, dir: w.dir, answer: w.answer, clue: w.clue, tier: w.tier, cells: ks });
    });
    return { rows: data.rows, cols: data.cols, cells, words, byId: Object.fromEntries(words.map((w) => [w.id, w])) };
  }
  const wordSolved = (st, id) => st.byId[id].cells.every((k) => st.cells[k].v === st.cells[k].sol);
  const locked = (st, k) => st.cells[k].words.some((id) => wordSolved(st, id));
  function setLetter(st, k, ch) { if (!locked(st, k)) st.cells[k].v = (ch || '').toUpperCase().slice(0, 1); return st; }
  function clearLetter(st, k) { if (!locked(st, k)) st.cells[k].v = ''; return st; }
  function revealLetter(st, k) { st.cells[k].v = st.cells[k].sol; return st; }
  const allSolved = (st) => Object.values(st.cells).every((c) => c.v === c.sol);
  const fullButWrong = (st) => Object.values(st.cells).every((c) => c.v) && !allSolved(st);
  const order = (st) => st.words.slice().sort((a, b) => (a.dir === b.dir ? a.num - b.num : a.dir === 'across' ? -1 : 1)).map((w) => w.id);
  function nextUnsolved(st, id, dirn = 1) {
    const o = order(st); let i = o.indexOf(id);
    for (let n = 0; n < o.length; n++) { i = (i + dirn + o.length) % o.length; if (!wordSolved(st, o[i])) return o[i]; }
    return o[(o.indexOf(id) + dirn + o.length) % o.length];
  }
  function serialize(st) { const s = {}; for (const k in st.cells) if (st.cells[k].v) s[k] = st.cells[k].v; return JSON.stringify(s); }
  function restore(data, str) {
    const st = makeState(data); let s = {};
    try { s = JSON.parse(str || '{}') || {}; } catch (e) { s = {}; }
    for (const k in s) if (st.cells[k] && typeof s[k] === 'string' && /^[A-Z]$/.test(s[k])) st.cells[k].v = s[k];
    return st;
  }
  const XWL = { makeState, setLetter, clearLetter, revealLetter, wordSolved, allSolved, fullButWrong, nextUnsolved, order, serialize, restore, locked };
  if (typeof module !== 'undefined' && module.exports) { module.exports = XWL; return; }
  G.XWL = XWL;

  // ---------- the page
  G.mountCrossword = function (opt) {
    const $ = (s) => document.querySelector(s), KEY = opt.storageKey || 'xwStones';
    let saved = null; try { saved = localStorage.getItem(KEY); } catch (e) { }
    const st = restore(opt.data, saved);
    const ui = { act: null, idx: 0, solvedSeen: {}, done: false };
    const grid = $('#grid'), els = {};
    grid.innerHTML = '';
    const starts = {}; st.words.forEach((w) => { starts[w.cells[0]] = w.num; });
    for (let r = 0; r < st.rows; r++) for (let c = 0; c < st.cols; c++) {
      const k = r + ',' + c, d = document.createElement('div');
      if (!st.cells[k]) { d.className = 'cell x'; grid.appendChild(d); continue; }
      d.className = 'cell';
      if (starts[k]) { const b = document.createElement('b'); b.textContent = starts[k]; d.appendChild(b); }
      const t = document.createElement('span'); d.appendChild(t); els[k] = { d, t };
      d.addEventListener('click', () => pickCell(k));
      grid.appendChild(d);
    }
    const cl = $('#clues'); cl.innerHTML = '';
    for (const dir of ['across', 'down']) {
      const h = document.createElement('h2'); h.textContent = dir.toUpperCase(); cl.appendChild(h);
      st.words.filter((w) => w.dir === dir).sort((a, b) => a.num - b.num).forEach((w) => { const e = document.createElement('div'); e.textContent = w.num + '. ' + w.clue; e.addEventListener('click', () => { select(w.id); }); w.el = e; cl.appendChild(e); });
    }
    const keys = $('#keys'); keys.innerHTML = '';
    for (const row of ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM']) { const rw = document.createElement('div'); rw.className = 'row'; for (const ch of row) { const b = document.createElement('button'); b.textContent = ch; b.addEventListener('click', () => type(ch)); rw.appendChild(b); } keys.appendChild(rw); }
    { const rw = document.createElement('div'); rw.className = 'row tools';
      const e = document.createElement('button'); e.className = 'erase'; e.textContent = '⌫ Erase'; e.addEventListener('click', () => type('<')); rw.appendChild(e);
      const h = document.createElement('button'); h.className = 'help'; h.textContent = 'Give me a letter'; h.style.flexGrow = 2; h.addEventListener('click', giveLetter); rw.appendChild(h);
      keys.appendChild(rw); }
    $('#xprev').addEventListener('click', () => { if (ui.act) select(nextUnsolved(st, ui.act.id, -1)); });
    $('#xnext').addEventListener('click', () => { if (ui.act) select(nextUnsolved(st, ui.act.id, 1)); });
    addEventListener('keydown', (e) => { if (!$('#xw').classList.contains('on')) return; if (e.key === 'Backspace') type('<'); else if (/^[a-zA-Z]$/.test(e.key)) type(e.key.toUpperCase()); });

    function select(id, idx) { ui.act = st.byId[id]; ui.idx = idx !== undefined ? idx : Math.max(0, ui.act.cells.findIndex((k) => st.cells[k].v !== st.cells[k].sol)); paint(); }
    function pickCell(k) {
      const ids = st.cells[k].words; let id = ids.includes(ui.act && ui.act.id) ? ui.act.id : ids[0];
      if (ids.length > 1 && ui.act && ui.act.cells[ui.idx] === k) id = ids.find((q) => q !== ui.act.id);
      ui.act = st.byId[id]; ui.idx = ui.act.cells.indexOf(k); paint();
    }
    function save() { try { localStorage.setItem(KEY, serialize(st)); } catch (e) { } }
    function after() {
      save();
      let newly = null;
      for (const w of st.words) if (!ui.solvedSeen[w.id] && wordSolved(st, w.id)) { ui.solvedSeen[w.id] = 1; newly = w; opt.onWord && opt.onWord(w); }
      if (allSolved(st)) { ui.done = true; paint(); opt.onSolved && opt.onSolved(); return; }
      if (newly && ui.act && wordSolved(st, ui.act.id)) { const nx = nextUnsolved(st, ui.act.id); setTimeout(() => select(nx), 700); }
      paint();
    }
    function type(ch) {
      const w = ui.act; if (!w || ui.done) return;
      if (ch === '<') { let k = w.cells[ui.idx]; if (!st.cells[k].v && ui.idx > 0) { ui.idx--; k = w.cells[ui.idx]; } clearLetter(st, k); }
      else { const k = w.cells[ui.idx]; setLetter(st, k, ch); let j = ui.idx + 1; while (j < w.cells.length && locked(st, w.cells[j])) j++; if (j < w.cells.length) ui.idx = j; }
      after();
    }
    function giveLetter() {
      const w = ui.act; if (!w || ui.done) return;
      let k = w.cells[ui.idx];
      if (st.cells[k].v === st.cells[k].sol) { const j = w.cells.findIndex((q) => st.cells[q].v !== st.cells[q].sol); if (j < 0) return; ui.idx = j; k = w.cells[j]; }
      revealLetter(st, k); if (ui.idx < w.cells.length - 1) ui.idx++;
      after();
    }
    function paint() {
      const now = $('#now'), note = $('#xnote');
      for (const k in els) { const c = st.cells[k], e = els[k]; e.t.textContent = c.v; e.d.classList.toggle('act', !!ui.act && ui.act.cells.includes(k)); e.d.classList.toggle('cur', !!ui.act && ui.act.cells[ui.idx] === k); e.d.classList.toggle('ok', locked(st, k)); e.d.classList.toggle('gold', !!opt.data.gold && locked(st, k)); }
      st.words.forEach((w) => { w.el.classList.toggle('act', ui.act === w); w.el.classList.toggle('ok', wordSolved(st, w.id)); });
      now.classList.toggle('win', ui.done);
      now.textContent = ui.done ? 'You did it! Here comes the show…' : ui.act ? ui.act.num + (ui.act.dir === 'down' ? ' Down: ' : ' Across: ') + ui.act.clue : '';
      const nd = !ui.done && fullButWrong(st) ? 'block' : 'none';
      if (note.style.display !== nd) { note.style.display = nd; layout(); }
      fitNow();
    }
    const PHONE = '(max-width:599px),(max-height:599px)';
    function fitNow() {   // on a phone, a long clue shrinks until it fits the clue bar
      const n = $('#now'); n.style.fontSize = '';
      if (!$('#xw').classList.contains('on') || !matchMedia(PHONE).matches) return;
      let f = parseFloat(getComputedStyle(n).fontSize);
      while (n.scrollHeight > n.clientHeight + 1 && f > 12) { f -= 1; n.style.fontSize = f + 'px'; }
    }
    function layout() {
      const xw = $('#xw'); if (!xw.classList.contains('on')) return;
      const Wd = innerWidth, Hd = innerHeight, land = Wd > Hd * 1.15 && Wd >= 700, phone = matchMedia(PHONE).matches; xw.classList.toggle('land', land);
      // on a phone held upright, "See all clues" joins Erase and Give me a letter on the bottom row, which saves a whole row
      const cb = $('#cluebtn'), tools = $('#keys .row.tools'), xr = $('#xright');
      if (phone && !land) { if (cb.parentNode !== tools) tools.insertBefore(cb, tools.lastElementChild); }
      else if (cb.parentNode !== xr) xr.insertBefore(cb, $('#keys'));
      const bs = getComputedStyle($('#xbody')), padX = parseFloat(bs.paddingLeft) + parseFloat(bs.paddingRight), padY = parseFloat(bs.paddingTop) + parseFloat(bs.paddingBottom), gap = parseFloat(bs.rowGap) || 0;
      const bar = $('#xbar').offsetHeight || 80, avail = Hd - bar - padY, kg = parseFloat(getComputedStyle($('#keys')).rowGap) || 0;
      let size, kh;
      if (land) {   // the clue bar, the keys and the clue list share the right-hand column: the keys get what fits
        const rg = parseFloat(getComputedStyle(xr).rowGap) || 0, note = $('#xnote'), noteH = note.style.display === 'block' ? note.offsetHeight + rg : 0;
        const fits = (avail - $('#nowrow').offsetHeight - noteH - 2 * rg - 3 * kg) / 4;
        kh = Math.max(26, Math.min(phone ? 44 : 60, (Hd - bar) * (phone ? 0.13 : 0.085), fits)); xw.style.setProperty('--kh', kh + 'px');
        const rw = Math.max(340, Math.min(540, Wd * 0.42)); size = Math.min((Wd - rw - 44) / st.cols, (avail - 8) / st.rows);
      } else {   // upright: the grid gets what the masthead, clue bar and keys leave; on a small phone the keys give up a little height first
        kh = phone ? Math.max(30, Math.min(50, Hd * 0.06)) : Math.max(44, Math.min(64, Hd * 0.06));
        const measure = () => { xw.style.setProperty('--kh', kh + 'px'); return Math.min((Wd - padX - 6) / st.cols, (avail - xr.offsetHeight - gap - 8) / st.rows); };
        size = measure();
        while (phone && size < 15 && kh > 28) { kh = Math.max(28, kh - 2); size = measure(); }
      }
      size = Math.max(phone ? 10 : 18, Math.floor(size));
      grid.style.gridTemplateColumns = `repeat(${st.cols}, ${size}px)`;
      grid.querySelectorAll('.cell').forEach((d) => { d.style.height = size + 'px'; d.style.fontSize = Math.floor(size * 0.66) + 'px'; const b = d.querySelector('b'); if (b) b.style.fontSize = Math.max(phone ? 8 : 9, Math.floor(size * 0.28)) + 'px'; });
      fitNow();
    }
    addEventListener('resize', () => { layout(); setTimeout(layout, 300); });
    st.words.forEach((w) => { if (wordSolved(st, w.id)) ui.solvedSeen[w.id] = 1; });
    ui.done = allSolved(st);
    const first = st.words.find((w) => w.num === 1 && w.dir === 'across') || st.words[0];
    select(ui.done ? first.id : (wordSolved(st, first.id) ? nextUnsolved(st, first.id) : first.id));
    return { layout, paint, solved: () => allSolved(st), complete: () => { if (ui.done) return; for (const k in st.cells) st.cells[k].v = st.cells[k].sol; after(); }, reset: () => { for (const k in st.cells) st.cells[k].v = ''; ui.solvedSeen = {}; ui.done = false; save(); select(first.id); } };
  };
})(typeof window !== 'undefined' ? window : globalThis);
