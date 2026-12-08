// The way home: the road-atlas page of her whole walk, with her paw prints as far as she has come.
// It opens over the street (which holds still behind a veil of snow) and closes back onto it.
import { DashMap, Route } from '../game/engine.js';
const $ = (id) => document.getElementById(id);
export class Atlas {
  /* session: the walk. on: { open(), close(), again() } */
  constructor(session, on) {
    this.session = session; this.on = on; this.isOpen = false;
    $('mapb').onclick = () => this.open(); $('keep').onclick = () => this.close();
    $('again').onclick = () => { this.close(true); on.again(); };
    addEventListener('resize', () => { if (this.isOpen) this.draw(); });
  }
  draw() { DashMap.draw($('mapc'), this.session.progress()); }
  open() {
    if (this.isOpen) return; this.isOpen = true; this.session.save(); const p = this.session.progress(), lg = Route.TRIP[p.trip];
    $('mapp').textContent = p.done && p.last ? 'Mitzy made it to ' + lg.end.name + '. The next streets are on their way.' : p.done ? 'Mitzy made it to ' + lg.end.name + '. Next: ' + lg.end.next + '.' : p.started ? 'Mitzy is waiting right where you left her.' : 'Help Mitzy walk home from Pomps Pond, street by street.';
    $('again').style.display = p.started ? '' : 'none';
    $('atlas').classList.add('on'); $('mapb').classList.add('off'); this.on.open(); requestAnimationFrame(() => this.draw());
  }
  close(quiet) { if (!this.isOpen) return; this.isOpen = false; $('atlas').classList.remove('on'); $('mapb').classList.remove('off'); if (!quiet) this.on.close(); }
}
