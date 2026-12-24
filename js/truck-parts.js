// Shared vocabulary of the truck build: rigid bones (moving parts) and the material palette.
import { mat } from './truck-geo.js';

// Every moving part is a rigid "bone" of one merged mesh. All geometry is authored in the static rest pose, so bone matrix = identity at rest.
export const BONE = {
  BODY: 0, AXF: 1, AXR: 2, KNL: 3, KNR: 4,            // chassis/body, axles, steering knuckles
  SHB: 5, SHR: 9,                                     // shock bodies 5-8, shock rods 9-12 (FL FR RL RR)
  DSF: 13, DSR: 14, PNF: 15, PNR: 16, TCF: 17, TCR: 18, // propshafts, pinion flanges, transfer-case flanges (all spin)
  PIT: 19, WHEEL: 20, NRPM: 21, NSPD: 22,             // pitman arm, steering wheel, gauge needles
  FLAP0: 23,                                          // mud flaps 23-26
  ANT: 27, HOOK: 28, TOOLBOX: 29, WIPL: 30, WIPR: 31, // aerial tip, stowed winch hook, bed box, wipers
  AXT: 32, KNL3: 33, KNR3: 34,                        // third axle and its steering knuckles
  DST: 35, PNT: 36, TCT: 37,                          // shaft from the middle to the third axle, and its flanges
  BML: 38, BMR: 39,                                   // walking beams of the rear bogie
};
export const NBONE = 40;

export const M = {
  // paint mesh (k 5 = takes uPaint colour)
  paint: mat('#ffffff', .42, 0, { wear: .9, clear: 1, k: 5 }),
  roof: mat('#c9c4b2', .45, 0, { wear: .7, clear: .8 }),
  // exterior trim
  blackPoly: mat('#1d1e1f', .62, 0, { wear: .15, k: 2 }), flare: mat('#1b1c1d', .74, 0, { wear: .12, k: 2 }),
  blackSteel: mat('#191a1b', .50, .15, { wear: 1, k: 3 }), voidBlack: mat('#050505', .95, 0, { mud: .4 }), jamb: mat('#0b0b0a', .9, 0, { mud: .5 }), liner: mat('#121211', .92, 0, { k: 2 }),
  rubber: mat('#111112', .80, 0, { k: 4 }), zinc: mat('#8c8d8a', .42, 1, { wear: .2 }), alu: mat('#8f908e', .46, 1, { wear: .2 }), alloyDark: mat('#2c2d2d', .55, .8),
  chrome: mat('#d9dadc', .07, 1, { mud: .15 }), mirror: mat('#e6e8ea', .03, 1, { mud: .25 }), rope: mat('#76736a', .50, .9, { k: 3 }), hook: mat('#7d1d16', .5, .1, { wear: 1, k: 3 }), shackle: mat('#8a8984', .5, .9, { wear: .5, k: 3 }),
  bed: mat('#202122', .82, 0, { wear: .5, k: 2 }), strap: mat('#5b5236', .88, 0, { k: 1 }), plate: mat('#b9b7a8', .55, .3),
  canvas: mat('#6a6248', .95, 0, { k: 1 }), canvasDark: mat('#35372e', .95, 0, { k: 1 }), caseGrey: mat('#3d423a', .68, 0, { k: 2, wear: .3 }), board: mat('#7a4a2f', .80, 0, { k: 2, wear: .3 }),
  wood: mat('#7c5a34', .75, 0), toolSteel: mat('#4b4b49', .5, .9, { wear: .8, k: 3 }), jerry: mat('#4c5038', .55, .1, { wear: 1 }), jackRed: mat('#7a1c15', .52, .1, { wear: 1 }), jackIron: mat('#33302c', .7, .7, { k: 3 }),
  // running gear
  frame: mat('#1a1a19', .66, .2, { wear: .8, k: 3 }), axle: mat('#2a2927', .62, .5, { wear: .8, k: 3 }), cast: mat('#4a4743', .72, .75, { wear: .5, k: 3 }), castAlu: mat('#7d7c78', .62, .85, { k: 3 }), link: mat('#232322', .5, .5, { wear: .8, k: 3 }), spring: mat('#8d2018', .42, .1, { wear: .5 }),
  shockBody: mat('#b9b9b6', .30, .9), shockRod: mat('#d4d4d2', .10, 1), shockRes: mat('#3a3b3d', .35, .8), bush: mat('#0f0f0f', .75, 0, { k: 4 }), disc: mat('#8b8884', .34, 1), caliper: mat('#57524a', .6, .7, { k: 3 }), exhaust: mat('#6b5c4e', .55, .85, { k: 3 }), hose: mat('#141414', .6, 0, { k: 4 }), skid: mat('#8f8f8b', .5, .9, { wear: 1, k: 3 }), tank: mat('#1c1c1b', .7, 0, { k: 2 }), engine: mat('#3b3a37', .7, .6, { k: 3 }), brass: mat('#8f6b32', .45, .9),
  // cabin (mud: 0 keeps the weathering outside; floor mats are dirty on purpose)
  dash: mat('#232422', .80, 0, { mud: 0, k: 2 }), dashLt: mat('#4a463b', .82, 0, { mud: 0, k: 2 }), seat: mat('#4b4537', .90, 0, { mud: 0, k: 1 }), seatDk: mat('#25241f', .88, 0, { mud: 0, k: 1 }), headliner: mat('#77705f', .97, 0, { mud: 0, k: 1 }), trimIn: mat('#34332d', .84, 0, { mud: 0, k: 2 }), leather: mat('#1a1917', .55, 0, { mud: 0, k: 4 }), cage: mat('#1b1b1b', .45, .2, { mud: 0 }), knob: mat('#0e0e0e', .35, 0, { mud: 0 }), alloyIn: mat('#8b8c8c', .35, 1, { mud: 0 }), needle: mat('#e8501c', .5, 0, { mud: 0, k: 6 }), carpet: mat('#2a2722', .98, 0, { mud: .5, k: 1 }), wheelPaintIn: mat('#6f6a50', .5, 0, { mud: 0 }),
  // glass + lamps (lamp group = k*2 + metal, indexes uLamp[] in truck-mat.js)
  glass: mat('#20261f', .05, 0, { mud: 1, k: 1 }), windscreen: mat('#1c211c', .04, 0, { mud: 1, k: 2 }),
  lensClear: mat('#dfe6ea', .05, 0, { k: 0 }), lampHead: mat('#eef2f5', .06, 0, { k: 1 }), lampDRL: mat('#e9edf0', .2, 0, { k: 2 }), lampIndF: mat('#b4560d', .15, 0, { k: 3 }), lampFog: mat('#e6e7de', .08, 0, { k: 4 }), lampRoof: mat('#eef0f0', .06, 0, { k: 5 }), lampBrake: mat('#7a0906', .14, 0, { k: 6 }), lampTail: mat('#6d0a07', .14, 0, { k: 7 }), lampInd: mat('#b0520c', .14, 0, { k: 3 }), lampRev: mat('#d3d6d6', .12, 1, { k: 4 }),
  // wheels
  rim: mat('#3a3b3c', .46, .55, { wear: .8, k: 3 }), beadlock: mat('#8f9091', .40, .95, { wear: .3, k: 3 }), lug: mat('#1c1c1c', .3, .8), hubcap: mat('#55534e', .5, .9, { k: 3 }),
};
