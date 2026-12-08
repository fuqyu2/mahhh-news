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
}
