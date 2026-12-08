// The words on screen: place names set like the title cards of a film, one quiet line of guidance, and the way on.
const $ = (id) => document.getElementById(id);
export class Words {
  constructor() { this.placeT = 0; this.tipText = ''; this.place = $('place'); this.tip = $('tip'); this.next = $('next'); }
  showPlace(big, small, secs) { this.place.firstElementChild.textContent = big || ''; this.place.lastElementChild.textContent = small || ''; this.place.classList.toggle('on', !!big); this.placeT = big ? (secs || 4) : 0; }
  showTip(text) { if (text === this.tipText) return; this.tipText = text; if (text) this.tip.textContent = text; this.tip.classList.toggle('on', !!text); }
  offer(label, fn) { this.next.textContent = label; this.next.classList.add('on'); this.next.onclick = () => { this.next.classList.remove('on'); fn(); }; }
  withdraw() { this.next.classList.remove('on'); }
  frame(dt) { if (this.placeT > 0 && this.placeT < 900) { this.placeT -= dt; if (this.placeT <= 0) this.showPlace(''); } }
  version(text) { $('ver').textContent = text; }
  /* who is talking: up to three speech bubbles that follow their speakers. project: world point -> screen fractions */
  bubbles(G, project) {
    for (let i = 0; i < 3; i++) {
      const bb = G.bubbles && G.bubbles[i], el = $('bub' + i); if (!bb) { el.classList.remove('on'); continue; } const q = project(G.bubbleAt(bb)); if (!q) { el.classList.remove('on'); continue; }
      if (el.textContent !== bb.text) { el.textContent = bb.text; el.className = 'bub' + (bb.who && bb.who !== 'mitzy' ? ' ' + bb.who : '') + (el.classList.contains('on') ? ' on' : ''); el.__w = el.offsetWidth; }
      const bw = (el.__w || 120) / 2 + 10; el.style.left = Math.max(bw, Math.min(innerWidth - bw, q[0] * innerWidth)) + 'px'; el.style.top = Math.max(70, q[1] * innerHeight) + 'px'; el.classList.toggle('on', bb.t < bb.T - 0.25);
    }
  }
  /* the ghost finger that shows a new move, placed over Mitzy */
  ghost(g, q) { const el = $('ghost'); if (!g || !q) { if (el.className) { el.className = ''; } return; } if (el.className !== g.kind) el.className = g.kind; el.style.left = (q[0] * innerWidth) + 'px'; el.style.top = (q[1] * innerHeight + (g.kind === 'tap' || g.kind === 'side' ? 0 : 40)) + 'px'; }
  hush() { for (let i = 0; i < 3; i++) $('bub' + i).classList.remove('on'); $('ghost').className = ''; }
}
