import { el, rnd, clamp, easeOut, POND } from '../core/util';
import { tween, tickers } from '../core/engine';
import { objs, input } from '../core/input';
import { state } from '../core/state';
import { sfx } from '../audio/clips';
import { speak } from '../audio/speech';
import { url, loadSheet, sheetReady } from '../art/sprites';
import { asset } from '../core/assets';
import { hearts, sparkleAt, confetti, zzz } from './fx';

/**
 * The child, animated from real videos (anim/kid-*.webp sprite sheets made by scripts/rig/video.py).
 * Standing still she is the first video frame (art/kid/stand), breathing gently; tap = wave, hold = clap,
 * and on the farm she turns, walks over to an animal and turns back. Wins = the jumping picture.
 */
type Mode = 'idle' | 'walk' | 'wave' | 'clap' | 'jump' | 'sleep';
type KClip = { src: string; cols: number; n: number; cw: number; ch: number; fps: number; ax: number; ay: number; stand: number };
const CLIPS: Record<'wave' | 'clap' | 'turn' | 'turnback' | 'walk', KClip> = {"wave": {"src": "anim/kid-wave.webp", "cols": 8, "n": 84, "cw": 207, "ch": 309, "fps": 15, "ax": 103.3, "ay": 304.6, "stand": 300}, "clap": {"src": "anim/kid-clap.webp", "cols": 8, "n": 108, "cw": 192, "ch": 311, "fps": 15, "ax": 96.0, "ay": 305.7, "stand": 300}, "turn": {"src": "anim/kid-turn.webp", "cols": 8, "n": 26, "cw": 156, "ch": 309, "fps": 15, "ax": 77.8, "ay": 304.0, "stand": 300}, "turnback": {"src": "anim/kid-turnback.webp", "cols": 8, "n": 26, "cw": 156, "ch": 309, "fps": 15, "ax": 77.8, "ay": 304.0, "stand": 300}, "walk": {"src": "anim/kid-walk.webp", "cols": 8, "n": 16, "cw": 173, "ch": 315, "fps": 15, "ax": 86.3, "ay": 304.0, "stand": 300}};
const STAND = { w: 440, h: 1059 };          // the standing picture; the child fills its full height
for (const c of Object.values(CLIPS)) loadSheet(c.src);

export const kids: Kid[] = [];

export class Kid {
  g: SVGGElement;
  private root: SVGGElement;
  private flip: SVGGElement;
  private still: SVGImageElement;
  private svg: SVGSVGElement;
  private jumpImg: SVGGElement;
  mode: Mode = 'idle';
  private t = Math.random() * 3000;
  private clipTick: ((dt: number) => void) | null = null;
  private walk: { x0: number; y0: number; x1: number; y1: number; ms: number; t: number; done?: () => void } | null = null;
  busy = false;
  bed: SVGGElement | null = null;

  constructor(public id: string, public scene: typeof state.scene, public x: number, public y: number, public h: number, layer: Element, opts: { tap?: () => void } = {}) {
    this.g = el('g', { 'data-id': id, 'data-y': y }, layer) as SVGGElement;
    this.g.innerHTML = `<ellipse cx="0" cy="-2" rx="${h * .2}" ry="${h * .035}" fill="rgba(70,40,20,.22)"/>` +
      `<rect x="${-h * .3}" y="${-h * 1.02}" width="${h * .6}" height="${h * 1.04}" fill="transparent"/>`;
    this.root = el('g', {}, this.g) as SVGGElement;
    this.flip = el('g', {}, this.root) as SVGGElement;
    const w = h * STAND.w / STAND.h;
    this.still = el('image', { href: url('kid/stand'), x: (-w / 2).toFixed(1), y: (-h).toFixed(1), width: w.toFixed(1), height: h.toFixed(1), preserveAspectRatio: 'none' }, this.flip) as SVGImageElement;
    this.svg = el('svg', { style: 'display:none', preserveAspectRatio: 'none', overflow: 'hidden' }, this.flip) as SVGSVGElement;
    el('image', { preserveAspectRatio: 'none' }, this.svg);
    this.jumpImg = el('g', { style: 'display:none' }, this.root) as SVGGElement;
    const jh = h * 1.02, jw = jh * 884 / 1376;
    this.jumpImg.innerHTML = `<image href="${url('kid/jump')}" x="${-jw / 2}" y="${-jh}" width="${jw}" height="${jh}" preserveAspectRatio="none"/>`;
    this.place();
    objs[id] = {
      tap: () => { if (opts.tap) opts.tap(); else this.hello(); },
      hold: { start: () => this.clap(0, true), end: () => { } }
    };
    kids.push(this);
  }

  place() {
    this.g.setAttribute('transform', `translate(${this.x.toFixed(1)},${this.y.toFixed(1)})`);
    this.g.dataset.y = String(Math.round(this.y));
  }

  /** Show a video clip in place of the standing picture. Loops, or plays once then calls done. */
  private play(name: keyof typeof CLIPS, loop: boolean, done?: () => void) {
    const c = CLIPS[name];
    if (!sheetReady(c.src)) { loadSheet(c.src); this.stopClip(); done?.(); return false; }
    this.stopClip();
    const k = this.h / c.stand, im = this.svg.firstElementChild as SVGImageElement;
    im.setAttribute('href', asset(c.src));
    im.setAttribute('width', String(c.cw * c.cols)); im.setAttribute('height', String(c.ch * Math.ceil(c.n / c.cols)));
    const svg = this.svg;
    svg.setAttribute('x', (-c.ax * k).toFixed(1)); svg.setAttribute('y', (-c.ay * k).toFixed(1));
    svg.setAttribute('width', (c.cw * k).toFixed(1)); svg.setAttribute('height', (c.ch * k).toFixed(1));
    const show = (f: number) => svg.setAttribute('viewBox', `${(f % c.cols) * c.cw} ${Math.floor(f / c.cols) * c.ch} ${c.cw} ${c.ch}`);
    show(0); svg.style.display = ''; this.still.style.display = 'none';
    let t = 0;
    const tick = (dt: number) => {
      t += dt;
      let f = Math.floor(t * c.fps / 1000);
      if (f >= c.n) { if (loop) f %= c.n; else { this.stopClip(); done?.(); return; } }
      show(f);
    };
    this.clipTick = tick; tickers.add(tick);
    return true;
  }
  private stopClip() {
    if (this.clipTick) tickers.delete(this.clipTick);
    this.clipTick = null; this.svg.style.display = 'none'; this.still.style.display = '';
  }
  private faceLeft(on: boolean) { this.flip.setAttribute('transform', on ? 'scale(-1,1)' : ''); }

  /** Called every frame: gentle breathing while standing, and moving along while walking. */
  tick(dt: number) {
    if (this.g.style.display === 'none' || this.mode === 'sleep' || this.mode === 'jump') return;
    this.t += dt;
    const w = this.walk;
    if (w && w.ms > 0) {
      w.t += dt;
      const k = Math.min(1, w.t / w.ms);
      this.x = w.x0 + (w.x1 - w.x0) * k; this.y = w.y0 + (w.y1 - w.y0) * k; this.place();
      if (k >= 1) { w.ms = 0; this.arrive(); }
    }
    const breathe = this.mode === 'idle' && !this.clipTick ? 1 + Math.sin(this.t / 1000 * 2.4) * .01 : 1;
    this.root.setAttribute('transform', `scale(1,${breathe.toFixed(4)})`);
  }

  // ---------- actions ----------
  hello() {
    if (this.busy || this.mode !== 'idle') return;
    speak('kid-hi'); sfx('pop');
    sparkleAt(this.x, this.y - this.h * .9, 5, true);
    this.mode = 'wave';
    if (!this.play('wave', false, () => this.mode = 'idle')) { this.mode = 'idle'; this.jump(); }
  }
  /** A wave of her own, without the hello voice. */
  wave() {
    if (this.mode !== 'idle') return;
    this.mode = 'wave';
    if (!this.play('wave', false, () => this.mode = 'idle')) this.mode = 'idle';
  }
  /** Clap along (the clapping video). ms is ignored: the clip plays through once. */
  clap(_ms = 0, giggle = false) {
    if (this.mode !== 'idle') return;
    if (giggle) sfx('yay');
    this.mode = 'clap';
    if (!this.play('clap', false, () => this.mode = 'idle')) { this.mode = 'idle'; if (giggle) this.jump(); }
  }
  /** Big happy jump with arms up (the painted jumping picture). */
  jump() {
    if (this.mode === 'sleep' || this.mode === 'jump' || this.mode === 'walk') return;
    this.stopClip(); this.mode = 'jump';
    this.flip.style.display = 'none'; this.jumpImg.style.display = '';
    sfx('boing'); confetti(this.x, this.y - this.h * .8, 18);
    tween(900, t => {
      const hop = Math.sin(Math.PI * Math.min(1, t * 1.15)) * this.h * .28;
      this.root.setAttribute('transform', `translate(0,${-hop})`);
    }, () => { this.jumpImg.style.display = 'none'; this.flip.style.display = ''; this.mode = 'idle'; });
  }
  /** Dance party: a happy jump (until a dancing video arrives). */
  dance(on: boolean) { if (on && this.mode === 'idle') this.jump(); }
  /** Turn sideways, walk over, turn back to face us. */
  walkTo(x: number, y: number, done?: () => void) {
    if (this.mode !== 'idle' || !sheetReady(CLIPS.walk.src) || !sheetReady(CLIPS.turn.src)) return;
    const d = Math.hypot(x - this.x, y - this.y);
    this.mode = 'walk'; this.faceLeft(x < this.x);
    const w = { x0: this.x, y0: this.y, x1: x, y1: y, ms: -1, t: 0, done };
    this.walk = w;
    this.play('turn', false, () => {
      if (this.walk !== w) return;
      w.ms = Math.max(600, d / 85 * 1000);
      this.play('walk', true);
    });
  }
  private arrive() {
    const w = this.walk!;
    this.play('turnback', false, () => { this.faceLeft(false); this.walk = null; this.mode = 'idle'; w.done?.(); });
  }
  /** Bedtime: the child is shown tucked up in bed (the bed picture), with Zzz. */
  sleep(on: boolean) {
    if (!this.bed) return;
    if (on) { this.stopClip(); this.faceLeft(false); this.walk = null; this.mode = 'sleep'; this.root.style.display = 'none'; this.bed.style.display = ''; }
    else if (this.mode === 'sleep') { this.mode = 'idle'; this.root.style.display = ''; this.bed.style.display = 'none'; }
  }
}

/** One frame loop for every child puppet; bedtime puts them to bed, with Zzz. */
export function initKids() {
  if (location.search.includes('debug')) (window as any).kids = kids;
  let z = 0;
  tickers.add(dt => {
    for (const k of kids) {
      if (state.asleep !== (k.mode === 'sleep')) k.sleep(state.asleep);
      k.tick(dt);
      if (k.mode === 'sleep' && k.bed && (z += dt) > 1800) { z = 0; const b = k.bed.getBBox(); zzz(b.x + b.width * .4, b.y + b.height * .2); }
    }
  });
}

/** A tucked-up bed for this child, drawn where they stand (hidden until bedtime). */
export function addBed(k: Kid, layer: Element, w: number, dx = 0, dy = 0) {
  const h = w * 1011 / 1384;
  k.bed = el('g', { style: 'display:none', 'data-y': k.y + 30 }, layer) as SVGGElement;
  k.bed.innerHTML = `<ellipse cx="${k.x + dx}" cy="${k.y + dy - 4}" rx="${w * .45}" ry="${w * .05}" fill="rgba(70,40,20,.2)"/>` +
    `<image href="${url('kid/bed')}" x="${k.x + dx - w / 2}" y="${k.y + dy - h}" width="${w}" height="${h}" preserveAspectRatio="none"/>`;
  return k.bed;
}

/** On the farm: strolls about every few seconds, walks over to pat the animals, cheers when a game is won. */
export function farmKid(layer: Element, animals: { x: number; y: number; h: number; bounce: (spin?: boolean) => void; free: () => boolean }[]) {
  const k = new Kid('kid', 'farm', 470, 790, 205, layer);
  addBed(k, layer, 250, -10, 20);
  const wet = (x: number, y: number) => ((x - POND.cx) / (POND.rx * 1.12)) ** 2 + ((y - POND.cy) / (POND.ry * 1.4)) ** 2 < 1;   // pond plus a dry margin
  const clear = (tx: number, ty: number) => { for (let i = 0; i <= 16; i++) if (wet(k.x + (tx - k.x) * i / 16, k.y + (ty - k.y) * i / 16)) return false; return true; };
  let next = Date.now() + 4000;
  setInterval(() => {
    if (!state.started || state.asleep || state.scene !== 'farm' || k.mode !== 'idle' || Date.now() < next) return;
    next = Date.now() + rnd(4000, 8000);
    if (Date.now() - input.lastTouch > 90000) return;     // nobody playing for a while: stay put
    // Mostly go and pat an animal she can reach; otherwise stroll somewhere on the grass and wave
    const spots = animals.filter(a => a.free()).map(a => {
      const side = a.x > k.x ? -1 : 1;
      return { a, x: clamp(a.x + side * a.h * .55, 120, 1380), y: clamp(a.y + 4, 730, 870) };
    }).filter(s => Math.abs(s.x - k.x) > 60 && clear(s.x, s.y));
    if (spots.length && Math.random() < .75) {
      const s = spots[Math.floor(Math.random() * spots.length)];
      k.walkTo(s.x, s.y, () => { speak('kid-pat'); s.a.bounce(); hearts(s.a.x, s.a.y - s.a.h * .8, 3); k.wave(); });
      return;
    }
    for (let i = 0; i < 8; i++) {
      const x = rnd(160, 1400), y = rnd(740, 860);
      if (Math.abs(x - k.x) > 150 && clear(x, y)) { k.walkTo(x, y, () => { if (Math.random() < .5) k.wave(); }); return; }
    }
  }, 500);
  return k;
}

/** In the other rooms she stays in her place but keeps busy: a wave or a clap every so often. */
export function busyKids() {
  setInterval(() => {
    if (!state.started || state.asleep || Date.now() - input.lastTouch > 90000) return;
    for (const k of here()) if (k.scene !== 'farm' && k.mode === 'idle' && Math.random() < .5) Math.random() < .5 ? k.wave() : k.clap();
  }, 7000);
}

const here = () => kids.filter(k => k.scene === state.scene);
export function cheer() { let said = false; for (const k of here()) if (k.mode !== 'sleep' && k.mode !== 'walk') { if (!said) { speak('kid-yay'); said = true; } k.jump(); } }
export function clapAll(ms = 1500) { for (const k of here()) if (k.mode === 'idle') k.clap(ms); }
export function danceAll(on: boolean) { for (const k of here()) k.dance(on); }
void easeOut; void rnd;
