import { asset } from '../core/assets';
/**
 * Painted art. Files live in public/art/*.webp (made from the AI art kit).
 * SIZE holds each image's pixel size so the scene can lay pieces out before they load.
 */
export const SIZE: Record<string, [number, number]> = {
  apple: [168, 200], balloon: [149, 156], 'barn-door': [195, 300], barn: [495, 376], 'bg-ground': [1648, 342], 'bg-hills': [1648, 928],
  bush: [292, 168], 'cloud-1': [260, 155], 'cloud-2': [224, 142], fence: [414, 153], 'flower-1': [121, 159], 'flower-2': [126, 161],
  'flower-3': [126, 162], hay: [250, 184], 'loft-shutter': [124, 142], moon: [184, 193], pond: [422, 141],
  sun: [168, 160], tree: [318, 356], 'learn-thumb': [300, 200], 'farm-thumb': [480, 260], 'music-thumb': [300, 200],
  'm/stage': [1672, 941],
  'kid/head': [359, 383], 'kid/body': [380, 398], 'kid/armL': [225, 358], 'kid/armR': [221, 355], 'kid/legL': [197, 448], 'kid/legR': [195, 448], 'kid/jump': [884, 1376], 'kid/bed': [1384, 1011], 'm/drum': [446, 393], 'm/xylophone': [534, 274], 'm/tambourine': [455, 368], 'm/maracas': [445, 432], 'm/disco': [352, 471], 'm/piano': [503, 411],
  'cow-idle': [556, 520], 'cow-happy': [525, 489], 'cow-sleep': [613, 383],
  'duck-idle': [374, 520], 'duck-happy': [447, 475], 'duck-sleep': [459, 368],
  'frog-idle': [454, 505], 'frog-happy': [573, 520], 'frog-sleep': [534, 386],
  'hen-idle': [404, 520], 'hen-happy': [475, 498], 'hen-sleep': [479, 375],
  'kitten-idle': [463, 520], 'kitten-happy': [447, 515], 'kitten-sleep': [548, 386],
  'parrot-idle': [387, 520], 'parrot-happy': [555, 519], 'parrot-sleep': [501, 386],
  'pig-idle': [536, 520], 'pig-happy': [506, 506], 'pig-sleep': [550, 362],
  'puppy-idle': [472, 520], 'puppy-happy': [458, 518], 'puppy-sleep': [583, 353],
  'sheep-idle': [472, 520], 'sheep-happy': [473, 507], 'sheep-sleep': [583, 376],
  /* kitchen (art/k/) */
  'k/stove': [636, 700], 'k/fridge': [410, 700], 'k/pot': [700, 463], 'k/fridge-open': [614, 700], 'k/banana': [341, 316], 'k/carrot': [279, 358], 'k/milk': [196, 348], 'k/cheese': [292, 286], 'k/watermelon': [362, 251], 'k/grapes': [301, 325], 'k/broccoli': [338, 339], 'k/tomato': [326, 330], 'k/orange': [322, 343], 'k/toaster': [310, 255], 'k/bread': [257, 247], 'k/toast': [261, 248], 'k/spoon': [284, 294], 'k/table': [336, 231], 'k/plate': [341, 232], 'k/bowl': [306, 225], 'k/cookies': [352, 208], 'k/cookie': [258, 259], 'k/clock': [298, 348], 'k/cuckoo': [245, 222], 'k/kettle': [317, 319]
};

export const url = (name: string) => asset(`art/${name}.webp`);

/**
 * Animated clips (sprite sheets made from AI video, see Art Kit step 4).
 * cw/ch = frame size in px; ax/ay = point between the feet inside a frame; stand = standing height in px.
 */
export interface Clip { src: string; cols: number; n: number; cw: number; ch: number; fps: number; ax: number; ay: number; stand: number }
export const ANIM: Record<string, Partial<Record<'walk' | 'happy' | 'idle' | 'eat' | 'sleep' | 'shake' | 'pet', Clip>>> = {
  cow: {
    walk: { src: 'anim/cow-walk.webp', cols: 8, n: 16, cw: 417, ch: 396, fps: 15, ax: 208.5, ay: 346.6, stand: 300 },
    happy: { src: 'anim/cow-happy.webp', cols: 8, n: 22, cw: 380, ch: 432, fps: 15, ax: 188.6, ay: 428.9, stand: 300 },
    idle: { src: 'anim/cow-idle.webp', cols: 8, n: 36, cw: 417, ch: 396, fps: 15, ax: 208.5, ay: 346.6, stand: 300 },
    eat: { src: 'anim/cow-eat.webp', cols: 8, n: 91, cw: 413, ch: 338, fps: 15, ax: 206.7, ay: 328.7, stand: 300 },
    shake: { src: 'anim/cow-shake.webp', cols: 8, n: 91, cw: 438, ch: 336, fps: 15, ax: 218.8, ay: 327.2, stand: 300 },
    pet: { src: 'anim/cow-pet.webp', cols: 8, n: 91, cw: 413, ch: 338, fps: 15, ax: 206.7, ay: 328.7, stand: 300 }
  },
  pig: {
    walk: { src: 'anim/pig-walk.webp', cols: 8, n: 16, cw: 402, ch: 393, fps: 15, ax: 201.0, ay: 346.2, stand: 300 },
    happy: { src: 'anim/pig-happy.webp', cols: 8, n: 22, cw: 402, ch: 393, fps: 15, ax: 201.0, ay: 346.2, stand: 300 },
    idle: { src: 'anim/pig-idle.webp', cols: 8, n: 36, cw: 402, ch: 393, fps: 15, ax: 201.0, ay: 346.2, stand: 300 }
  },
  puppy: {
    walk: { src: 'anim/puppy-walk.webp', cols: 8, n: 16, cw: 365, ch: 393, fps: 15, ax: 182.5, ay: 346.2, stand: 300 },
    happy: { src: 'anim/puppy-happy.webp', cols: 8, n: 22, cw: 365, ch: 393, fps: 15, ax: 182.5, ay: 346.2, stand: 300 },
    idle: { src: 'anim/puppy-idle.webp', cols: 8, n: 36, cw: 365, ch: 393, fps: 15, ax: 182.5, ay: 346.2, stand: 300 }
  },
  kitten: {
    walk: { src: 'anim/kitten-walk.webp', cols: 8, n: 16, cw: 361, ch: 394, fps: 15, ax: 180.5, ay: 346.3, stand: 300 },
    happy: { src: 'anim/kitten-happy.webp', cols: 8, n: 22, cw: 361, ch: 394, fps: 15, ax: 180.5, ay: 346.3, stand: 300 },
    idle: { src: 'anim/kitten-idle.webp', cols: 8, n: 36, cw: 361, ch: 394, fps: 15, ax: 180.5, ay: 346.3, stand: 300 }
  },
  duck: {
    walk: { src: 'anim/duck-walk.webp', cols: 8, n: 16, cw: 309, ch: 393, fps: 15, ax: 154.5, ay: 346.2, stand: 300 },
    happy: { src: 'anim/duck-happy.webp', cols: 8, n: 22, cw: 309, ch: 393, fps: 15, ax: 154.5, ay: 346.2, stand: 300 },
    idle: { src: 'anim/duck-idle.webp', cols: 8, n: 36, cw: 309, ch: 393, fps: 15, ax: 154.5, ay: 346.2, stand: 300 }
  }
};

/** Size of a piece drawn at a given width or height (scene units), keeping its proportions. */
export function fit(name: string, w?: number, h?: number): [number, number] {
  const [pw, ph] = SIZE[name];
  if (w) return [w, w * ph / pw];
  return [h! * pw / ph, h!];
}

/** An SVG <image> tag. Anchor 'bottom' puts (x, y) at the bottom centre, 'center' at the middle. */
export function img(name: string, x: number, y: number, w: number, h: number, anchor: 'bottom' | 'center' | 'topleft' = 'bottom', extra = '') {
  const X = anchor === 'topleft' ? x : x - w / 2, Y = anchor === 'bottom' ? y - h : anchor === 'center' ? y - h / 2 : y;
  return `<image href="${url(name)}" x="${X.toFixed(1)}" y="${Y.toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" preserveAspectRatio="none" ${extra}/>`;
}

/** Preload every image so the first tap on anything is instant. */
/** Animation sheets that have finished downloading. A clip only plays once its sheet is here,
 *  otherwise the animal would vanish for a moment while the (large) sheet loads. */
const readySheets = new Set<string>();
const keep: HTMLImageElement[] = [];
export const sheetReady = (src: string) => readySheets.has(src);
export function loadSheet(src: string) {
  if (readySheets.has(src) || keep.some(i => i.dataset.src === src)) return;
  const i = new Image(); i.dataset.src = src; keep.push(i);
  i.onload = () => { (i.decode ? i.decode() : Promise.resolve()).catch(() => { }).then(() => readySheets.add(src)); };
  i.src = asset(src);
}
export function preloadArt() {
  for (const n of Object.keys(SIZE)) { const i = new Image(); i.decoding = 'async'; i.src = url(n); keep.push(i); }
  for (const k in ANIM) for (const c of Object.values(ANIM[k])) loadSheet(c!.src);
}
