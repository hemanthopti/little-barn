import { el, rnd, clamp, easeOut, inPond } from '../core/util';
import { tween, tickers } from '../core/engine';
import { objs, input } from '../core/input';
import { state } from '../core/state';
import { sfx } from '../audio/clips';
import { speak } from '../audio/speech';
import { url } from '../art/sprites';
import { hearts, sparkleAt, confetti, zzz } from './fx';

/**
 * The child, as a cut-out puppet made from painted parts (art/kid/): head, body, two arms, two legs.
 * Parts rotate around their joints every frame, so the arms really wave and clap and the legs walk.
 * All positions below are in "body units": the shirt's top-left corner is (0, 0), feet at (190, 768).
 */
type Mode = 'idle' | 'walk' | 'wave' | 'clap' | 'dance' | 'jump' | 'sleep' | 'reach';
const PARTS = {
  legL: { w: 197, h: 448, x: 25, y: 320, px: 125, py: 360 },
  legR: { w: 195, h: 448, x: 160, y: 320, px: 255, py: 360 },
  armL: { w: 225, h: 358, x: -130, y: 65, px: 35, py: 105 },
  armR: { w: 221, h: 355, x: 285, y: 65, px: 345, py: 105 },
  body: { w: 380, h: 398, x: 0, y: 0, px: 190, py: 398 },
  head: { w: 359, h: 383, x: 10.5, y: -313, px: 190, py: 60 }
};
type Part = keyof typeof PARTS;
const FEET = { x: 190, y: 768 }, TALL = 1081;
/** Arm and leg puppetry looked stiff on a child; until video clips arrive, only gentle breathing and the jump. */
const CALM = true;

export const kids: Kid[] = [];

export class Kid {
  g: SVGGElement;
  private root: SVGGElement;
  private puppet: SVGGElement;
  private jumpImg: SVGGElement;
  private p = {} as Record<Part, SVGGElement>;
  private s: number;
  mode: Mode = 'idle';
  private t = 0;
  private modeT = 0;
  private armsFront = false;
  private walk: { x0: number; y0: number; x1: number; y1: number; ms: number; done?: () => void } | null = null;
  busy = false;
  bed: SVGGElement | null = null;

  constructor(public id: string, public scene: typeof state.scene, public x: number, public y: number, public h: number, layer: Element, opts: { tap?: () => void } = {}) {
    this.s = h / TALL;
    this.g = el('g', { 'data-id': id, 'data-y': y }, layer) as SVGGElement;
    this.g.innerHTML = `<ellipse cx="0" cy="-2" rx="${h * .2}" ry="${h * .035}" fill="rgba(70,40,20,.22)"/>`;
    this.root = el('g', {}, this.g) as SVGGElement;
    this.puppet = el('g', {}, this.root) as SVGGElement;
    // hit area: the whole child
    el('rect', { x: -150, y: -330, width: 680, height: 1110, fill: 'transparent' }, this.puppet);
    for (const n of ['legL', 'legR', 'armL', 'armR', 'body', 'head'] as Part[]) {
      const q = PARTS[n];
      this.p[n] = el('g', {}, this.puppet) as SVGGElement;
      this.p[n].innerHTML = `<image href="${url('kid/' + n)}" x="${q.x}" y="${q.y}" width="${q.w}" height="${q.h}" preserveAspectRatio="none"/>`;
    }
    this.jumpImg = el('g', { style: 'display:none' }, this.root) as SVGGElement;
    const jh = TALL * 1.02, jw = jh * 884 / 1376;
    this.jumpImg.innerHTML = `<image href="${url('kid/jump')}" x="${FEET.x - jw / 2}" y="${FEET.y - jh}" width="${jw}" height="${jh}" preserveAspectRatio="none"/>`;
    this.place();
    objs[id] = {
      tap: () => { if (opts.tap) opts.tap(); else this.hello(); },
      hold: { start: () => this.clap(2200, true), end: () => { } }
    };
    kids.push(this);
  }

  place() {
    this.g.setAttribute('transform', `translate(${this.x.toFixed(1)},${this.y.toFixed(1)})`);
    this.g.dataset.y = String(Math.round(this.y));
  }

  private set(n: Part, deg: number, dx = 0, dy = 0) {
    const q = PARTS[n];
    this.p[n].setAttribute('transform', `translate(${dx.toFixed(1)},${dy.toFixed(1)}) rotate(${deg.toFixed(2)} ${q.px} ${q.py})`);
  }
  private front(on: boolean) {
    if (on === this.armsFront) return;
    this.armsFront = on;
    const order: Part[] = on ? ['legL', 'legR', 'body', 'head', 'armL', 'armR'] : ['legL', 'legR', 'armL', 'armR', 'body', 'head'];
    order.forEach(n => this.puppet.appendChild(this.p[n]));
  }
  private setMode(m: Mode) { this.mode = m; this.modeT = 0; }

  /** Called every frame. */
  tick(dt: number) {
    if (this.g.style.display === 'none' || this.mode === 'sleep') return;
    this.t += dt; this.modeT += dt;
    const t = this.t / 1000, m = this.modeT / 1000;
    let lean = 0, bob = 0, sy = 1;
    let aL = 0, aR = 0, lL = 0, lR = 0, hd = 0;
    // breathing and a little sway, always
    sy = 1 + Math.sin(t * 2.4) * .012;
    if (!CALM) { hd = Math.sin(t * .9) * 3; aL = Math.sin(t * 1.3) * 3; aR = -Math.sin(t * 1.3 + .6) * 3; }
    switch (this.mode) {
      case 'walk': {
        const w = this.walk!, k = Math.min(1, this.modeT / w.ms);
        this.x = w.x0 + (w.x1 - w.x0) * k; this.y = w.y0 + (w.y1 - w.y0) * k; this.place();
        const ph = m * Math.PI * 4.2;
        lL = Math.sin(ph) * 14; lR = -lL; aL = -Math.sin(ph) * 14; aR = aL;
        bob = -Math.abs(Math.cos(ph)) * 14; lean = Math.sign(w.x1 - w.x0) * 3; hd = Math.sin(ph) * 2;
        if (k >= 1) { this.walk = null; this.setMode('idle'); w.done?.(); }
        break;
      }
      case 'wave': {
        const up = Math.min(1, m / .35) * (m > 1.9 ? Math.max(0, 1 - (m - 1.9) / .35) : 1);
        aR = -128 * up + Math.sin(m * 14) * 16 * up; hd = 6 * up; lean = -2 * up;
        if (m > 2.3) this.setMode('idle');
        break;
      }
      case 'reach': {                      // reach out to pat an animal
        const up = Math.min(1, m / .3) * (m > 1.4 ? Math.max(0, 1 - (m - 1.4) / .3) : 1);
        aR = -55 * up + Math.sin(m * 12) * 8 * up; hd = 8 * up; lean = 4 * up;
        if (m > 1.75) this.setMode('idle');
        break;
      }
      case 'clap': {
        this.front(true);
        const c = Math.abs(Math.sin(m * Math.PI * 3.2));
        aL = -58 + c * 14; aR = 58 - c * 14; bob = -c * 6; hd = Math.sin(m * 6) * 4;
        if (m > this.clapFor) { this.front(false); this.setMode('idle'); }
        break;
      }
      case 'dance': {
        const b = m * Math.PI * 2 * 1.93;   // about 116 beats a minute, like the dance party
        lean = Math.sin(b / 2) * 7; bob = -Math.abs(Math.sin(b)) * 22;
        aL = 60 + Math.sin(b / 2) * 70; aR = -60 + Math.sin(b / 2) * 70; hd = Math.sin(b / 2) * 8;
        lL = Math.max(0, Math.sin(b / 2)) * 10; lR = -Math.max(0, -Math.sin(b / 2)) * 10;
        break;
      }
    }
    this.set('legL', lL); this.set('legR', lR);
    this.set('armL', aL); this.set('armR', aR);
    this.set('body', 0); this.set('head', hd);
    const s = this.s;
    this.root.setAttribute('transform',
      `translate(0,${bob * s}) rotate(${lean} 0 0) scale(${s},${s * sy}) translate(${-FEET.x},${-FEET.y})`);
  }
  private clapFor = 2;

  // ---------- actions ----------
  hello() {
    if (this.busy || this.mode === 'sleep') return;
    if (CALM) { speak('kid-hi'); this.jump(); return; }
    this.setMode('wave'); sfx('pop');
    speak('kid-hi');
    sparkleAt(this.x, this.y - this.h * .9, 5, true);
  }
  clap(ms = 1800, giggle = false) {
    if (this.mode === 'sleep' || this.mode === 'jump') return;
    if (CALM) { if (giggle) this.jump(); return; }
    this.clapFor = ms / 1000; this.setMode('clap');
    if (giggle) sfx('yay');
    for (let i = 0; i < Math.round(ms / 330); i++) setTimeout(() => sfx('pop'), 160 + i * 330);
  }
  /** Big happy jump with arms up (the painted jumping picture). */
  jump() {
    if (this.mode === 'sleep' || this.mode === 'jump') return;
    this.setMode('jump'); this.front(false);
    this.puppet.style.display = 'none'; this.jumpImg.style.display = '';
    sfx('boing'); confetti(this.x, this.y - this.h * .8, 18);
    tween(900, t => {
      const hop = Math.sin(Math.PI * Math.min(1, t * 1.15)) * this.h * .28;
      this.root.setAttribute('transform', `translate(0,${-hop}) scale(${this.s}) translate(${-FEET.x},${-FEET.y})`);
    }, () => { this.jumpImg.style.display = 'none'; this.puppet.style.display = ''; this.setMode('idle'); });
  }
  dance(on: boolean) { if (this.mode === 'sleep' || (CALM && on)) { if (CALM && on) this.jump(); return; } this.front(false); this.setMode(on ? 'dance' : 'idle'); }
  reach() { if (this.mode === 'idle') this.setMode('reach'); }
  walkTo(x: number, y: number, done?: () => void) {
    if (this.mode === 'sleep') return;
    const d = Math.hypot(x - this.x, y - this.y);
    this.walk = { x0: this.x, y0: this.y, x1: x, y1: y, ms: Math.max(400, d / 70 * 1000), done };
    this.front(false); this.setMode('walk');
  }
  /** Bedtime: the child is shown tucked up in bed (the bed picture), breathing softly with Zzz. */
  sleep(on: boolean) {
    if (!this.bed) return;
    if (on) { this.walk = null; this.mode = 'sleep'; this.root.style.display = 'none'; this.bed.style.display = ''; }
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

/** On the farm: says hello, wanders over to pat the animals, cheers when a game is won. */
export function farmKid(layer: Element, animals: { x: number; y: number; h: number; bounce: (spin?: boolean) => void; free: () => boolean }[]) {
  const k = new Kid('kid', 'farm', 600, 770, 205, layer);
  addBed(k, layer, 250, -10, 20);
  let next = Date.now() + 8000;
  setInterval(() => {
    if (CALM || !state.started || state.asleep || state.scene !== 'farm' || k.mode !== 'idle' || Date.now() < next) return;
    next = Date.now() + rnd(9000, 16000);
    if (Date.now() - input.lastTouch > 40000) return;     // nobody playing: stay put
    const a = animals.filter(a => a.free())[Math.floor(Math.random() * animals.length)] || animals[0];
    if (!a) return;
    const side = a.x > k.x ? -1 : 1;
    let tx = clamp(a.x + side * a.h * .55, 120, 1380), ty = clamp(a.y + 4, 720, 880);
    if (inPond(tx, ty)) { tx = k.x; ty = k.y; }
    k.walkTo(tx, ty, () => {
      k.reach();
      setTimeout(() => { a.bounce(); hearts(a.x, a.y - a.h * .8, 3); }, 500);
    });
  }, 1000);
  return k;
}

const here = () => kids.filter(k => k.scene === state.scene);
export function cheer() { for (const k of here()) if (k.mode !== 'sleep') k.jump(); }
export function clapAll(ms = 1500) { for (const k of here()) if (k.mode === 'idle') k.clap(ms); }
export function danceAll(on: boolean) { for (const k of here()) k.dance(on); }
void easeOut;
