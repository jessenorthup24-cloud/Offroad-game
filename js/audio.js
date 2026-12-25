// DEEPRUT audio — everything is synthesised, no files.
//
//   engine DSP (AudioWorklet from a blob: URL, or pre-rendered loops of the same DSP when worklets are unavailable) ─┐
//   surface / weather / ambience loops (noise and grain textures rendered once, off the audio thread) ───────────────┼─► buses ─► limiter ─► master
//   one-shots (thunks, impacts, creaks, UI) from small pre-rendered buffers ─────────────────────────────────────────┘
//
// createAudio() makes no AudioContext. Call resume() from a user gesture. Texture rendering is sliced over idle timeouts, so nothing blocks a frame.
import { SURFACE } from './config.js';
const sat = v => v < 0 ? 0 : v > 1 ? 1 : v, clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, TAU = Math.PI * 2;

// Overall mix. Edit here (or live through audio.mix).
// `truck` scales the machine (engine, tyres, body, winch) against everything else; the player sets it as Truck volume.
export const TRUCK_BUS = ['engine', 'tyres', 'body', 'winch'], TRUCK_TRIM = .62;
export const MIX = { engine: .62, tyres: .62, body: .85, winch: .5, wind: .5, ambience: .45, rain: .55, ui: .55 };

// ------------------------------------------------------------------------------------------------------------------ engine
// Self-contained: this function is stringified into the worklet, and also run on the main thread to render the fallback loops.
// Four-stroke with `cyl` cylinders: cyl/2 firings per crank turn. p = {rpm, load, boost, on, whine (Hz), whineA}
// voice V: cyl; redline; size (formant scale: 1 = big six, 1.3 = smaller and higher, .8 = huge); clatter (diesel knock 0..1.5, petrol ~.08);
//          turbo (whistle and flutter 0..1.5); uneven (0..1 cylinder-to-cylinder difference; a cross-plane V8 burbles at ~1); bark, intake, bass (gains)
export function EngineDSP(sr, V) {
  V = Object.assign({ cyl: 6, redline: 3700, size: 1, clatter: 1, turbo: 1, uneven: .5, bark: 1, intake: 1, bass: 1 }, V || {}); const nC = V.cyl, uv = V.uneven * 2;
  const TAU = Math.PI * 2, D = new Float32Array(4096), cyl = [1, .84, 1.10, .92, 1.17, .86, 1.06, .90].map(a => 1 + (a - 1) * uv), off = [0, .024, -.02, .012, -.026, .010, .022, -.018].map(a => a * uv); // small cylinder-to-cylinder differences give the half-order rumble
  let ph = 0, c = 0, amp = 1, w = 0, lp = 0, lp2 = 0, dc = 0, hp = 0, seed = 1234567, spool = 0, tph = 0, tfm = 0, flut = 0, fph = 0, env = 0, tick = 0, wph = 0, wob = 0, wobT = 0, sb = 0, loadS = 0, preLoad = 0, nlp = 0, cut = 1, mid = 0;
  const rnd = () => { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return seed / 2147483648; };
  // two-pole resonators: [freq, decay s, gain]
  const R = (f, d) => { const r = Math.exp(-1 / (d * sr)); return { a: 2 * r * Math.cos(TAU * f / sr), b: -r * r, g: 1 - r, y1: 0, y2: 0 }; }, run = (q, x) => { const y = x * q.g + q.a * q.y1 + q.b * q.y2; q.y2 = q.y1; q.y1 = y; return y; };
  const z = V.size, body = R(58 * z, .022), box = R(118 * z, .013), throat = R(265 * z, .006), bark = R(520 * z, .003), k1 = R(960, .0019), k2 = R(1720, .0013), k3 = R(2950, .0009), intake = R(410 * z, .002);
  return function render(out, n, p) {
    const T = 1 / sr, rpm = p.rpm, on = p.on, load = p.load, fire = rpm / 120 * nC, dl = Math.round(sr * .0056), rn = Math.min(1, rpm / V.redline);
    for (let i = 0; i < n; i++) {
      loadS += (load - loadS) * T * 18; spool += (p.boost - spool) * T * (p.boost > spool ? 3.2 : 2.2); if (preLoad - load > .25 && spool > .4 && flut < .05) { flut = Math.min(1, spool * 1.1); fph = 0; } preLoad += (load - preLoad) * T * 30;
      if (--wobT < 0) { wobT = sr * .07; wob = rnd() * .008 * (1 - rn); }
      ph += fire * (1 + wob) * T;
      if (ph >= 1 + off[c]) { ph -= 1 + off[c]; c = c + 1 >= nC ? 0 : c + 1; amp = cyl[c] * (1 + rnd() * .05); env = 1; tick = 1; }
      // blow-down pulse: steep front, long tail; sharper and longer with load
      const f = ph, s = Math.exp(-f * (8.5 - 3.5 * loadS)) * (1 - Math.exp(-f * (28 + 50 * loadS))), P = amp * (on ? .30 + .85 * loadS : .10) * (.75 + .5 * rn); env *= 1 - T * (900 - 420 * loadS); tick *= 1 - T * 2600;
      const n0 = rnd(); let x = s * P * 1.6 + n0 * s * P * (.10 + .32 * loadS + .1 * spool);
      dc += (x - dc) * T * 90; x -= dc;
      // pipe: one reflection path with losses
      w = (w + 1) & 4095; const back = D[(w - dl) & 4095]; lp += (back - lp) * .34; const y = x - lp * .46; D[w] = y;
      let e = y * .30 + run(body, y) * .16 * V.bass + run(box, y) * .26 * V.bass + run(throat, y) * (.36 + .55 * loadS) + run(bark, y) * V.bark * (.55 + 1.5 * loadS); cut += ((.13 + .22 * loadS + .16 * rn) - cut) * T * 20; lp2 += (e - lp2) * cut; sb += (lp2 - sb) * cut * 1.6; e = sb;
      // combustion clatter: hard at idle and when lugging, buried once the turbo is up
      const kn = V.clatter * env * n0 * amp * on * (.32 + .75 * loadS * (1 - .55 * rn)) * (1 - .45 * spool); const cl = run(k1, kn) * 2.6 + run(k2, kn) * 2.9 + run(k3, kn + tick * .22 * on) * 2.4;
      // valve gear and injectors
      nlp += (n0 - nlp) * .35; const mech = (n0 - nlp) * tick * .035 * (.4 + rn) * (rpm > 60 ? 1 : 0), inl = run(intake, n0 * (.3 + .7 * s)) * loadS * (.25 + .75 * rn) * .9 * V.intake;
      // turbo: shaft whistle plus blade hiss; compressor flutter when the throttle snaps shut
      tfm += (rnd() - tfm) * .002; const tf = 1500 + 7600 * Math.pow(spool, .8) + tfm * 900; tph += tf * T; tph -= Math.floor(tph); const wh = Math.sin(TAU * tph) + .3 * Math.sin(TAU * 2 * tph); let tb = V.turbo * wh * spool * spool * .020 + V.turbo * (n0 - nlp) * spool * spool * .020;
      if (flut > .002) { fph += (24 - 11 * (1 - flut)) * T; const g = .5 - .5 * Math.cos(TAU * fph), q = g * g * flut; tb += ((n0 - nlp) * .20 + nlp * .16 + wh * .02) * q * V.turbo; flut *= 1 - T * 3.6; }
      // helical gear whine
      let gw = 0; if (p.whineA > .001) { wph += p.whine * T; if (wph > 1e4) wph -= 1e4; gw = p.whineA * (.055 * Math.sin(TAU * wph) + .03 * Math.sin(TAU * wph * 2.0) + .018 * Math.sin(TAU * wph * 3.17)) * (1 + .25 * nlp); }
      hp += (e - hp) * T * 330; let q = e - hp * .92; q = q * (1.1 + 1.5 * loadS) / (1 + Math.abs(q) * (1.6 + 3.4 * loadS)); mid += (q - mid) * T * 1500; q = q * .85 - mid * .38;   // drive adds the harmonics small speakers need; the shelf then trims the boom
      const v = q + cl * (3.3 - 1.0 * rn - .8 * loadS) + mech * 2 + inl * 1.5; out[i] = (v / (1 + Math.abs(v) * .4) + tb * 1.3 + gw) * .62;
    }
  };
}
const WORKLET = `const EngineDSP=${EngineDSP.toString()};
registerProcessor('deeprut-engine',class extends AudioWorkletProcessor{
static get parameterDescriptors(){return ['rpm','load','boost','on','whine','whineA'].map(name=>({name,defaultValue:0,automationRate:'k-rate'}));}
constructor(){super();this.r=EngineDSP(sampleRate);this.p={};this.port.onmessage=e=>{this.r=EngineDSP(sampleRate,e.data);};}
process(i,o,q){const p=this.p;for(const k in q)p[k]=q[k][0];const c=o[0][0];this.r(c,c.length,p);return true;}});`;

// ------------------------------------------------------------------------------------------------------------------ textures
const SR = 32000;
let rs = 99; const rnd = () => { rs = rs + 0x6D2B79F5 | 0; let t = Math.imul(rs ^ rs >>> 15, 1 | rs); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }, bi = () => rnd() * 2 - 1;
// state-variable filter over an array. mode: 0 low, 1 band, 2 high
function filt(a, f, q = .7, mode = 0) { let l = 0, b = 0; const F = 2 * Math.sin(Math.PI * Math.min(f, SR * .16) / SR), Q = 1 / q; for (let i = 0; i < a.length; i++) for (let k = 0; k < 2; k++) { l += F * .5 * b; const h = a[i] - l - Q * b; b += F * .5 * h; if (k) a[i] = mode === 0 ? l : mode === 1 ? b * Q : h; } return a; }
const arr = s => new Float32Array(s * SR | 0), noise = s => { const a = arr(s); for (let i = 0; i < a.length; i++) a[i] = bi(); return a; }, brown = s => { const a = arr(s); let y = 0; for (let i = 0; i < a.length; i++) a[i] = y = y * .996 + bi() * .06; return a; };
const mixin = (a, b, g = 1) => { for (let i = 0; i < a.length; i++) a[i] += b[i % b.length] * g; return a; }, norm = (a, rms) => { let s = 0, m = 0; for (const v of a) { s += v * v; m = Math.max(m, Math.abs(v)); } const g = Math.min(rms / Math.sqrt(s / a.length || 1), .98 / (m || 1)); for (let i = 0; i < a.length; i++) a[i] *= g; return a; };
const looped = (a, f = .25) => { const n = f * SR | 0, L = a.length - n, o = a.subarray(0, L), r = Float32Array.from(o); for (let i = 0; i < n; i++) { const t = i / n; r[i] = a[i] * Math.sqrt(t) + a[L + i] * Math.sqrt(1 - t); } return r; };
// scatter grains: fn(array, start index)
const grains = (a, perSec, fn) => { const n = a.length / SR * perSec; for (let i = 0; i < n; i++) fn(a, rnd() * a.length | 0); return a; };
const ping = (a, i0, f, d, g, sweep = 0, att = .0008) => { const n = Math.min(a.length - i0, d * 6 * SR | 0); let p = 0; for (let i = 0; i < n; i++) { const t = i / SR; p += (f + sweep * t) / SR; a[i0 + i] += Math.sin(TAU * p) * Math.exp(-t / d) * Math.min(1, t / att) * g; } };
const puff = (a, i0, d, g, att = .001) => { const n = Math.min(a.length - i0, d * 6 * SR | 0); for (let i = 0; i < n; i++) { const t = i / SR; a[i0 + i] += bi() * Math.exp(-t / d) * Math.min(1, t / att) * g; } };
const LOOPS = {
  dirt: () => { const a = filt(noise(3), 420, .7), b = grains(arr(3), 60, (o, i) => puff(o, i, .004 + rnd() * .01, .4 * rnd())); return norm(looped(mixin(a, filt(b, 1300, .8), 1.6)), .16); },
  gravel: () => { const a = arr(3); grains(a, 520, (o, i) => { const q = rnd(); ping(o, i, 1100 + rnd() * 3600, .0012 + .002 * rnd(), .5 * q * q, 0, .0002); puff(o, i, .0015, .35 * q * q, .0002); }); mixin(a, filt(noise(3), 700, .8), .22); return norm(looped(filt(a, 5200, .7)), .15); },
  rock: () => { const a = filt(noise(3), 260, .9), b = filt(noise(3), 1150, 1.6, 1); for (let i = 0; i < a.length; i++) b[i] *= .5 + .5 * Math.sin(TAU * 11 * i / SR + 2 * Math.sin(TAU * 1.3 * i / SR)); grains(a, 16, (o, i) => ping(o, i, 180 + rnd() * 260, .012, .18 * rnd())); return norm(looped(mixin(a, b, .35)), .14); },
  sand: () => norm(looped(mixin(filt(filt(noise(3), 1500, .6, 2), 6500, .7), filt(noise(3), 380, .7), .35)), .12),
  snow: () => { const a = arr(3.4); grains(a, 190, (o, i) => { const q = rnd(); ping(o, i, 520 + rnd() * 900, .006 + .008 * rnd(), .28 * q * q, 300, .001); puff(o, i, .006, .3 * q * q); }); return norm(looped(mixin(filt(a, 2300, .8), filt(noise(3.4), 900, .7), .12)), .15); },
  mud: () => { const a = arr(4), b = filt(noise(4), 330, .8); let e = 0, g = 0; for (let i = 0; i < b.length; i++) { if (i % 2600 === 0) g = rnd() * rnd(); e += (g - e) * .0012; b[i] *= .25 + 2.4 * e; } // wet slap with bursting bubbles: pitch rises as each one closes
    grains(a, 34, (o, i) => { const q = rnd(); ping(o, i, 170 + 420 * rnd(), .012 + .03 * rnd(), .5 * q * q, 1500 + 3500 * rnd(), .004); }); grains(a, 26, (o, i) => puff(o, i, .012 + .02 * rnd(), .3 * rnd(), .006)); return norm(looped(mixin(filt(a, 1700, .8), b, 1.5)), .16); },
  water: () => { const a = arr(4), b = filt(noise(4), 800, .6); let e = 0, g = 0; for (let i = 0; i < b.length; i++) { if (i % 4000 === 0) g = rnd(); e += (g - e) * .0006; b[i] *= .3 + e; } grains(a, 90, (o, i) => ping(o, i, 480 + 1500 * rnd(), .005 + .012 * rnd(), .3 * rnd() ** 2, 2500, .002)); return norm(looped(mixin(a, b, 1.3)), .13); },
  hum: () => { const a = arr(2); let p = 0; const n = filt(noise(2), 900, 1, 1); for (let i = 0; i < a.length; i++) { p = (p + 92 / SR) % 1; const s = p * 2 - 1; a[i] = s * .5 + .35 * Math.sin(TAU * p * 7) + .25 * Math.sin(TAU * p * 13) * (.6 + .4 * n[i]) + n[i] * .4; } return norm(looped(filt(a, 2600, .7), .2), .14); },
  wind: () => norm(looped(mixin(filt(noise(5), 520, .6), filt(noise(5), 1600, .6, 1), .3), .6), .14),
  rumble: () => norm(looped(filt(brown(6), 95, .8), .8), .2),
  hiss: () => norm(looped(filt(filt(noise(3), 1800, .6, 2), 5200, .7)), .1),
  rain: () => { const a = arr(3); grains(a, 900, (o, i) => { const q = rnd() ** 3; ping(o, i, 700 + 1900 * rnd(), .003 + .004 * rnd(), .6 * q, 0, .0003); }); return norm(looped(mixin(a, filt(filt(noise(3), 900, .7, 2), 6000), .22)), .12); },
  stream: () => { const a = arr(5); grains(a, 150, (o, i) => ping(o, i, 380 + 1300 * rnd(), .008 + .02 * rnd(), .2 * rnd() ** 2, 900, .004)); return norm(looped(mixin(a, filt(noise(5), 1100, .6, 1), .16), .5), .09); },
  insects: () => { const a = arr(4); for (const [f, r, g, o] of [[4300, 17, .3, 0], [5150, 23, .2, 1], [3650, 11, .22, 2]]) for (let i = 0; i < a.length; i++) { const t = i / SR, k = Math.max(0, Math.sin(TAU * r * t)) ** 3 * (.5 + .5 * Math.sin(TAU * t * .5 + o)); a[i] += Math.sin(TAU * f * t) * k * g; } return norm(looped(a), .05); },
};
const shot = (s, fn, rms = .16) => { const a = arr(s); fn(a); return norm(a, rms); }, chirp = (a, t0, f0, f1, d, g = .5, trill = 0) => { let p = 0; const n = d * SR | 0, i0 = t0 * SR | 0; for (let i = 0; i < n && i0 + i < a.length; i++) { const t = i / n; p += lerp(f0, f1, t) * (1 + trill * Math.sin(TAU * 34 * i / SR)) / SR; a[i0 + i] += Math.sin(TAU * p) * Math.sin(Math.PI * t) ** .7 * g; } };
const metal = (a, base, d, g, n = 7) => { for (let k = 0; k < n; k++) ping(a, 0, base * (1 + k * .83 + rnd() * .3), d / (1 + k * .45), g / (1 + k * .6), 0, .0004); };
const echo = (a, d, g) => { const n = d * SR | 0; for (let i = n; i < a.length; i++) a[i] += a[i - n] * g; return a; };
const SHOTS = {
  thunk: () => shot(.4, a => { ping(a, 0, 74, .06, 1, -120, .003); ping(a, 0, 160, .025, .5); puff(a, 0, .012, .35); filt(a, 900, .7); }, .2),
  clonk: () => shot(.35, a => { ping(a, 0, 190, .03, .7); metal(a, 420, .035, .3, 4); puff(a, 0, .004, .4); }),
  creak: () => shot(.9, a => { let p = 0; for (let i = 0; i < a.length; i++) { const t = i / a.length, f = 46 + 34 * Math.sin(t * 5.2) + 12 * Math.sin(t * 31); p += f / SR; if (p >= 1) { p -= 1; const e = Math.sin(Math.PI * t) ** .6; ping(a, i, 640 + 120 * t, .006, .5 * e, 0, .0003); ping(a, i, 1480, .003, .25 * e, 0, .0002); } } }, .09),
  strain: () => shot(1.1, a => { let p = 0; for (let i = 0; i < a.length; i++) { const t = i / a.length; p += (21 + 16 * t) / SR; if (p >= 1) { p -= 1; const e = Math.sin(Math.PI * t); ping(a, i, 1900 + 500 * t, .004, .4 * e, 0, .0002); ping(a, i, 310, .01, .4 * e); } } }, .08),
  crash: () => shot(1.1, a => { ping(a, 0, 62, .09, 1, -60); puff(a, 0, .05, .9); metal(a, 210, .16, .5, 9); puff(a, .05 * SR | 0, .12, .25); grains(a.subarray(0, .6 * SR | 0), 40, (o, i) => ping(o, i, 1800 + 2500 * rnd(), .006, .12)); filt(a, 4200, .7); }, .2),
  scrape: () => shot(.5, a => { puff(a, 0, .12, .8, .02); filt(a, 1500, 2.5, 1); metal(a, 330, .08, .12, 4); }, .12),
  squelch: () => shot(.55, a => { ping(a, 0, 150, .06, .7, 700, .02); ping(a, .1 * SR | 0, 260, .05, .5, 1800, .01); puff(a, 0, .07, .5, .03); filt(a, 1200, .9); }, .15),
  splash: () => shot(1.3, a => { puff(a, 0, .16, 1, .01); filt(a, 2600, .7); ping(a, 0, 90, .07, .8, -80); grains(a.subarray(0, a.length * .8 | 0), 120, (o, i) => ping(o, i, 600 + 1700 * rnd(), .01, .1 * (1 - i / a.length), 2500, .002)); }, .16),
  crack: () => shot(1.4, a => { for (let k = 0; k < 9; k++) { const i = (rnd() ** 1.7 * .5 * SR) | 0; puff(a, i, .006 + .01 * rnd(), .9 * rnd(), .0003); ping(a, i, 260 + 600 * rnd(), .016, .6 * rnd()); } puff(a, .55 * SR | 0, .18, .35, .06); filt(a, 3800, .7); }, .17),
  snap: () => shot(.9, a => { puff(a, 0, .008, 1, .0002); ping(a, 0, 1500, .05, .5, -9000); chirp(a, .03, 900, 260, .35, .35, .05); metal(a, 640, .1, .3); }, .18),
  air: () => shot(.7, a => { puff(a, 0, .11, .9, .012); filt(a, 1400, .7, 2); }, .1),
  airin: () => shot(1, a => { for (let k = 0; k < 7; k++) puff(a, (k * .125 * SR) | 0, .035, .6, .02); filt(a, 700, 1, 1); for (let k = 0; k < 7; k++) ping(a, (k * .125 * SR) | 0, 120, .02, .25); }, .1),
  cash: () => shot(.9, a => { ping(a, 0, 1975, .12, .4); ping(a, .07 * SR | 0, 2637, .22, .5); ping(a, .07 * SR | 0, 5274, .08, .12); puff(a, 0, .004, .2); }, .09),
  wrench: () => shot(.6, a => { for (let k = 0; k < 6; k++) { const i = k * .075 * SR | 0; puff(a, i, .0025, .7, .0002); ping(a, i, 2300 + 90 * k, .009, .35); ping(a, i, 760, .008, .3); } }, .1),
  gate: () => shot(.8, a => { ping(a, 0, 660, .16, .5); ping(a, .1 * SR | 0, 990, .26, .5); ping(a, .1 * SR | 0, 1980, .1, .12); }, .1),
  tick: () => shot(.12, a => { ping(a, 0, 1250, .014, .7); puff(a, 0, .002, .2); }, .1),
  horn: () => shot(1, a => { for (const [f, g] of [[233, .5], [294, .45]]) { let p = 0; for (let i = 0; i < a.length; i++) { const t = i / SR; p = (p + f / SR) % 1; const e = Math.min(1, t * 25) * Math.min(1, (1 - t) * 9); a[i] += (Math.tanh(3 * Math.sin(TAU * p)) + .3 * Math.sin(TAU * p * 3)) * e * g; } } filt(a, 2400, 1.1); }, .16),
  load: () => shot(1, a => { ping(a, 0, 58, .1, 1, -30); puff(a, 0, .04, .6); ping(a, .22 * SR | 0, 88, .06, .5); metal(a.subarray(.22 * SR | 0), 300, .07, .2, 5); filt(a, 1900, .7); }, .18),
  stall: () => shot(1.2, a => { for (let k = 0, t = 0; k < 7; k++) { ping(a, t * SR | 0, 52 - k * 2, .035, .8 * (1 - k / 9)); puff(a, t * SR | 0, .012, .3 * (1 - k / 9)); t += .06 + k * .025; } filt(a, 800, .8); }, .16),
  bird1: () => echo(shot(1.6, a => { for (let k = 0; k < 5; k++) chirp(a, .05 + k * .19, 4200 - k * 160, 3300 - k * 120, .11, .5, .03); }, .06), .23, .12),
  bird2: () => echo(shot(1.8, a => { chirp(a, .05, 2700, 2650, .28, .5); chirp(a, .42, 2250, 2230, .5, .5); }, .05), .3, .14),
  bird3: () => echo(shot(1.4, a => { for (let k = 0; k < 11; k++) chirp(a, .04 + k * .075, 5100, 4300, .045, .4); }, .04), .2, .1),
  knockwood: () => echo(shot(1.4, a => { for (let k = 0; k < 13; k++) { ping(a, (.04 + k * .052) * SR | 0, 900, .008, .5 * (1 - k * .05)); } }, .06), .26, .18),
  hawk: () => echo(shot(2.6, a => { const b = arr(2.6); chirp(b, .05, 3350, 2350, 1.15, .4, .035); chirp(b, .05, 3420, 2410, 1.1, .2, .05); mixin(a, b); }, .05), .42, .25),
  steam: () => shot(2.4, a => { puff(a, 0, .55, .8, .25); filt(a, 2100, .6, 2); }, .06),
};

// ------------------------------------------------------------------------------------------------------------------ mixer
export function createAudio({ context = null, forceFallback = false } = {}) {
  let ac = context, G = null, vol = .8, muted = false, started = false, engine = null, last = null, tAmb = 3, tCreak = 0, tSuck = 0, tStrain = 0, tPop = 0, voices = 0, simT = 0; const mix = { ...MIX }; let truckV = .8; const trim = k => TRUCK_BUS.includes(k) ? TRUCK_TRIM * truckV * truckV / .64 : 1; const bank = {}, loops = {}, prevStop = [0, 0, 0, 0], prevRoll = [0, 0], cool = {};
  // render textures in slices, starting straight away
  const jobs = [...Object.entries(LOOPS).map(([k, f]) => [k, f, 1]), ...Object.entries(SHOTS).map(([k, f]) => [k, f, 0])]; let pending = null;
  const work = () => { const j = jobs.shift(); if (!j) return false; const d = j[1](), b = new AudioBuffer({ length: d.length, numberOfChannels: 1, sampleRate: SR }); b.copyToChannel(d, 0); bank[j[0]] = b; if (j[2]) attach(j[0]); return true; };
  const pump = () => { pending = null; if (work()) pending = setTimeout(pump, 6); }; if (!context) pending = setTimeout(pump, 50);

  const gain = (to, v = 0) => { const g = ac.createGain(); g.gain.value = v; g.connect(to); return g; }, set = (p, v, tc = .06) => { if (Number.isFinite(v)) p.setTargetAtTime(v, ac.currentTime, tc); };
  // loop name -> bus, filter
  const ROUTE = { dirt: 'tyres', gravel: 'tyres', rock: 'tyres', sand: 'tyres', snow: 'tyres', mud: 'tyres', water: 'tyres', hum: 'winch', wind: 'wind', rumble: 'ambience', hiss: 'ambience', rain: 'rain', stream: 'ambience', insects: 'ambience' };
  function attach(name) { if (!G || loops[name] || !bank[name]) return; const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = gain(G[ROUTE[name]]); s.buffer = bank[name]; s.loop = true; f.type = 'lowpass'; f.frequency.value = 9000; f.Q.value = .5; s.connect(f); f.connect(g); s.start(0, rnd() * s.buffer.duration); loops[name] = { s, f, g: g.gain, r: s.playbackRate, on: 0 }; }
  const loop = (n, v, rate = 1, freq = 9000, tc = .08) => { const l = loops[n]; if (!l) return; if (v < .0008 && l.on < .0008) return; l.on = v; set(l.g, v, tc); set(l.r, clamp(rate, .25, 3), tc); set(l.f.frequency, clamp(freq, 60, 14000), tc); };
  function play(n, v = 1, rate = 1, bus = 'body', pan = 0, when = 0) { if (!G || !bank[n] || voices > 22 || v < .01) return; const s = ac.createBufferSource(), g = gain(G[bus], v); s.buffer = bank[n]; s.playbackRate.value = rate; if (pan && ac.createStereoPanner) { const p = ac.createStereoPanner(); p.pan.value = clamp(pan, -1, 1); s.connect(p); p.connect(g); } else s.connect(g); voices++; s.onended = () => { voices--; g.disconnect(); }; s.start(ac.currentTime + when); }

  async function build() {
    const master = gain(ac.destination, 0), lim = ac.createDynamicsCompressor(); lim.threshold.value = -9; lim.knee.value = 6; lim.ratio.value = 14; lim.attack.value = .003; lim.release.value = .16; lim.connect(master); const pre = gain(lim, .9);
    G = { master, lim, pre }; for (const k in MIX) G[k] = gain(pre, mix[k] * trim(k));
    // cab filter: the engine and tyres are duller from inside
    G.cab = ac.createBiquadFilter(); G.cab.type = 'lowpass'; G.cab.frequency.value = 12000; G.cab.Q.value = .4; G.cab.connect(G.engine); for (const n in bank) if (LOOPS[n]) attach(n);
    if (context) while (work()); // offline: everything at once
    master.gain.setTargetAtTime(muted ? 0 : vol, ac.currentTime, .12);
    try {
      if (forceFallback || !ac.audioWorklet || typeof AudioWorkletNode === 'undefined') throw 0; const u = URL.createObjectURL(new Blob([WORKLET], { type: 'text/javascript' })); await ac.audioWorklet.addModule(u); URL.revokeObjectURL(u);
      const n = new AudioWorkletNode(ac, 'deeprut-engine', { numberOfInputs: 0, outputChannelCount: [1] }), P = k => n.parameters.get(k); n.connect(G.cab); const par = { rpm: P('rpm'), load: P('load'), boost: P('boost'), on: P('on'), whine: P('whine'), whineA: P('whineA') };
      if (voice) n.port.postMessage(voice); engine = { kind: 'worklet', voice(V) { n.port.postMessage(V); }, set(q) { for (const k in par) set(par[k], q[k], k === 'on' ? .02 : .035); } };
    } catch { engine = loopEngine(); }
    if (last) engine.set(last);
  }
  // Fallback: the same DSP rendered to exact-cycle loops at four speeds and two loads, cross-faded and pitch-shifted.
  let voice = null; // engine character of the current vehicle
  function loopEngine() {
    const sr = 32000, L = [], anchors = [.2, .35, .57, .86].map(a => a * (voice?.redline || 3700)); for (const rpm of anchors) for (const load of [.08, .95]) { const cyc = 120 / rpm, k = Math.round(1.6 / cyc), n = Math.round(k * cyc * sr), pre = sr >> 1, xf = 1200, d = new Float32Array(pre + n + xf); EngineDSP(sr, voice)(d, d.length, { rpm, load, boost: load > .5 ? sat((rpm - 1000) / 1200) : 0, on: 1, whine: 0, whineA: 0 });
      const o = d.slice(pre, pre + n); for (let i = 0; i < xf; i++) { const t = i / xf; o[i] = o[i] * t + d[pre + n + i] * (1 - t); } const b = new AudioBuffer({ length: n, numberOfChannels: 1, sampleRate: sr }); b.copyToChannel(o, 0); const s = ac.createBufferSource(), g = gain(G.cab); s.buffer = b; s.loop = true; s.connect(g); s.start(); L.push({ s, g: g.gain, rpm, load }); }
    const w = ac.createOscillator(), wg = gain(G.cab); w.type = 'triangle'; w.connect(wg); w.start(); const tw = ac.createOscillator(), tg = gain(G.cab); tw.connect(tg); tw.start();
    return { kind: 'loops', set(q) { const r = clamp(q.rpm, 1, 4200); let a = 0; while (a < anchors.length - 2 && r > anchors[a + 1]) a++; const t = sat((r - anchors[a]) / (anchors[a + 1] - anchors[a])), ld = sat(q.load) ** .8; for (const l of L) { const i = anchors.indexOf(l.rpm), k = i === a ? Math.sqrt(1 - t) : i === a + 1 ? Math.sqrt(t) : 0, m = l.load > .5 ? Math.sqrt(ld) : Math.sqrt(1 - ld); set(l.g, k * m * (q.on > .5 ? 1 : .3 * sat(r / 500)), .05); set(l.s.playbackRate, clamp(r / l.rpm, .2, 2.5), .03); } set(w.frequency, Math.max(20, q.whine)); set(wg.gain, q.whineA * .06); set(tw.frequency, 1500 + 7600 * q.boost ** .8, .3); set(tg.gain, q.boost ** 2 * .018, .2); } };
  }

  // ---------------------------------------------------------------- per frame
  function update(dt, v, env = {}) {
    const s = v?.state || v; if (!G || !s || !s.wheels) return; if (!(dt > 0)) dt = 1 / 60; simT += dt; const sp = Math.max(0, env.speed ?? s.speed), B = env.biome || [1, 0, 0, 0, 0], inside = env.cockpit ? 1 : 0;
    // engine. The mesh frequency of the transfer gears follows road speed; low range sings
    const NW = s.wheels.length, share = 1 / NW; let wm = 0; for (let i = 0; i < NW; i++) wm += Math.abs(s.wheels[i].omega) * share; const low = s.range === 'low', gz = low ? 1 : .22; last = last || {}; last.rpm = s.rpm; last.load = s.engineOn ? s.load : 0; last.boost = s.boost; last.on = s.engineOn ? 1 : 0; last.whine = wm * (low ? 118 : 30) / TAU * 4.56 * .9; last.whineA = gz * sat(wm / 6) * (.45 + .55 * s.load) * (s.gear < 0 ? 1.7 : 1); if (engine) engine.set(last); set(G.cab.frequency, inside ? 1500 : 12000, .2);
    // tyres
    const amt = {}; let maxSlip = 0, wat = 0; for (let i = 0; i < NW; i++) { const w = s.wheels[i]; if (!w.contact) continue; const roll = Math.abs(w.omega) * .5, slip = Math.hypot(w.slip, w.slipLat), k = SURFACE[w.surf]?.audio || 'dirt', ld = sat(w.load / 9000) ** .5, a = (amt[k] = amt[k] || { r: 0, s: 0, v: 0 }); a.r += share * ld * sat(roll / 14) ** .75; a.s += share * ld * sat((slip - .25) / 6); a.v = Math.max(a.v, roll + slip * .6); maxSlip = Math.max(maxSlip, slip); if (w.inWater) wat += share * sat((roll + sp) / 7); }
    for (const k of ['dirt', 'gravel', 'rock', 'sand', 'snow', 'mud']) { const a = amt[k]; if (!a) { loop(k, 0, 1, 2000, .12); continue; } const lv = { dirt: [.8, 1.1], gravel: [1.1, 1.3], rock: [.55, 1.2], sand: [.9, 1.2], snow: [1.1, 1], mud: [1.15, 1.5] }[k], slow = k === 'mud' || k === 'snow'; loop(k, a.r * lv[0] + a.s * lv[1], (slow ? .62 : .7) + a.v * (slow ? .05 : .045), 900 + a.v * 420 + a.s * 2500); }
    loop('water', wat * 1.3, .7 + sp * .05, 1500 + sp * 500);
    // sucking noises when a sunk tyre moves
    tSuck -= dt; if (tSuck < 0) { let z = 0, i0 = 0; for (let i = 0; i < NW; i++) { const w = s.wheels[i]; if (SURFACE[w.surf]?.audio === 'mud' && w.contact) { const q = sat(w.sink / .25) * sat((Math.abs(w.omega) * .5 + Math.abs(w.suspV || 0)) / 1.5); if (q > z) { z = q; i0 = i; } } } if (z > .12) { play('squelch', .25 + .6 * z, .7 + rnd() * .6, 'tyres', i0 & 1 ? .35 : -.35); tSuck = .18 + rnd() * .5 / (.3 + z); } else tSuck = .15; }
    // suspension: bump stops thunk, slow articulation creaks
    for (let i = 0; i < NW; i++) { const w = s.wheels[i], f = Math.abs(w.stop || 0), v0 = Math.abs(w.suspV || 0); if (f > 5000 && (prevStop[i] || 0) < 2500 && v0 > .25) { play('thunk', sat(.15 + f / 45000 + v0 * .12), .85 + rnd() * .3, 'body', i & 1 ? .3 : -.3); } prevStop[i] = f; }
    tCreak -= dt; { const r = (Math.abs(s.axleRoll[0] - prevRoll[0]) + Math.abs(s.axleRoll[1] - prevRoll[1])) / dt; prevRoll[0] = s.axleRoll[0]; prevRoll[1] = s.axleRoll[1]; if (tCreak < 0 && r > .05 && r < 3 && Math.abs(s.axleRoll[0]) + Math.abs(s.axleRoll[1]) > .07) { play('creak', .2 + .4 * sat(r), .7 + rnd() * .5, 'body', bi() * .3); tCreak = .5 + rnd() * 1.6; } }
    // winch
    const W = s.winch, T = W?.active ? W.tension : 0; loop('hum', W?.active && W.reeling ? .8 : 0, W?.reeling < 0 ? 1.25 : lerp(1.15, .72, sat(T / 55000)), 2600, .05); tStrain -= dt; if (T > 16000 && tStrain < 0) { play('strain', .2 + .6 * sat(T / 60000), .8 + .5 * sat(T / 60000) + rnd() * .1, 'winch'); tStrain = .5 + rnd() * 1.2; }
    // wind: airspeed + weather + biome
    const amb = env.wind ?? .6, gust = .65 + .35 * Math.sin(simT * .37) * Math.sin(simT * .23 + 1), exposed = B[2] * .8 + B[4] * .5 + B[1] * .35 + .15; loop('wind', sat(sp / 30) ** 1.5 * .9 + gust * exposed * Math.min(1.4, .3 + amb * .5) * .5, .7 + sp * .018 + gust * .25, 350 + sp * 55 + gust * 500 * (1 + B[2]), .25);
    const day = env.timeOfDay === undefined ? 1 : sat((env.timeOfDay - 5.5) * 1.2) * sat((20 - env.timeOfDay) * 1.2), quiet = 1 - .7 * sat(sp / 16), rain = env.rain || 0; loop('rain', rain * .9, inside ? .8 : 1, inside ? 3200 : 7000, .8); loop('stream', B[0] * .35 * quiet, 1, 4000, .8); loop('insects', (B[0] * (1 - day) * .7 + B[1] * (1 - day) * .5) * quiet * (1 - rain), 1, 9000, 1);
    loop('rumble', B[3] * (.36 + .25 * Math.sin(simT * .21)) + B[4] * gust * .6 + B[2] * .22 * gust, B[4] > .5 ? 1.15 : .8, 60 + 80 * B[3] + 120 * B[4], .8); loop('hiss', B[3] * .3 * (.6 + .4 * Math.sin(simT * .5)) + B[4] * .22 * gust, .8, 5200, .8);
    tAmb -= dt; if (tAmb < 0) { tAmb = 2.5 + rnd() * 7; if (rnd() < quiet && rain < .5) { const pan = bi() * .8; if (B[0] > .5 && day > .4) play(['bird1', 'bird2', 'bird3', 'knockwood'][rnd() * 4 | 0], .25 + rnd() * .4, .85 + rnd() * .3, 'ambience', pan); else if (B[1] > .5 && day > .3) { if (rnd() < .4) play('hawk', .3 + rnd() * .3, .9 + rnd() * .2, 'ambience', pan); } else if (B[3] > .4) play('steam', .4 + rnd() * .6, .7 + rnd() * .6, 'ambience', pan); } }
  }

  // ---------------------------------------------------------------- one-shots. Unknown names are ignored
  const ready = (n, t) => { if (cool[n] > simT) return false; cool[n] = simT + t; return true; };
  const EV = {
    scrape: d => { if (ready('scrape', .16)) play('scrape', sat(.16 + (d?.mag ?? 2) * .10), .7 + rnd() * .5, 'body', 0); },
    impact: d => { const m = d?.mag ?? 3; if (!ready('impact', .07)) return; play(m > 3 ? 'crash' : 'thunk', sat(.12 + m * .1), clamp(1.25 - m * .035, .65, 1.2) * (.92 + rnd() * .16)); if (m > 1.5) play('scrape', sat(m * .06), .8 + rnd() * .4, 'body', 0, .03); },
    splash: d => { if (ready('splash', .15)) play('splash', sat(.2 + (d?.mag ?? 3) * .09), .8 + rnd() * .35, 'tyres'); }, shift: () => { play('clonk', .16, .8 + rnd() * .15); }, stall: () => play('stall', .8), break: () => play('crack', .9, .85 + rnd() * .3), winchSnap: () => play('snap', 1),
    cash: () => play('cash', .8, 1, 'ui'), wrench: () => play('wrench', .8, 1, 'ui'), load: () => play('load', .9), gate: () => play('gate', .7, 1, 'ui'), tick: () => play('tick', .8, 1, 'ui'), clunk: () => play('clonk', .7, .72), airout: () => { play('air', .8); play('air', .5, .85, 'body', 0, .3); }, airin: () => play('airin', .8), hook: () => { play('clonk', .6, 1.35); play('tick', .4, .6, 'ui', 0, .09); }, horn: () => { if (ready('horn', .7)) play('horn', .8); },
  };
  return {
    mix, get context() { return ac; }, get engineKind() { return engine?.kind || 'none'; }, get ready() { return !jobs.length && !!engine; },
    async resume() { if (started) { if (!context && !muted) ac.resume?.().catch?.(() => { }); return; } started = true; try { ac = ac || new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' }); if (!context) ac.resume().catch(() => { }); await build(); } catch (e) { console.warn('audio unavailable:', e?.message || e); G = null; } },
    update, event(n, d) { if (G && Object.hasOwn(EV, n)) EV[n](d); },
    setVolume(v) { vol = sat(v); if (G && !muted) G.master.gain.setTargetAtTime(vol, ac.currentTime, .04); },
    // engine character of the vehicle being driven (see EngineDSP)
    setEngine(V) { voice = V || {}; engine?.voice?.(voice); },
    mute(b) { muted = !!b; if (G) G.master.gain.setTargetAtTime(muted ? 0 : vol, ac.currentTime, .05); },                                 // ~0.15 s to silence
    setMix(k, x) { if (k in mix) { mix[k] = x; if (G) set(G[k].gain, x * trim(k)); } },
    setTruck(v) { truckV = sat(v); if (G) for (const k of TRUCK_BUS) set(G[k].gain, mix[k] * trim(k), .06); }, dispose() { if (pending) clearTimeout(pending); jobs.length = 0; if (G && !context) ac.close(); G = null; },
  };
}
