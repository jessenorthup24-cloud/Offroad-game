// Tarantula palette, frame nodes and the small helpers its files share.
import { mat } from '../truck-geo.js';
export const C = {
  raw: mat('#a9aaa6', .40, .95, { wear: .3, k: 3, mud: .8 }), rawDk: mat('#5f615f', .46, .9, { wear: .5, k: 3 }), satin: mat('#17181a', .46, .2, { wear: 1, k: 3 }), carbon: mat('#121314', .34, .1, { k: 2, wear: .2 }),
  link: mat('#b4b5b1', .36, .95, { wear: .3, k: 3 }), spring: mat('#d8d4c6', .38, .1, { wear: .4 }), suit: mat('#22262b', .86, 0, { k: 1, mud: .25 }), suitLt: mat('#b7b4a8', .84, 0, { k: 1, mud: .25 }), glove: mat('#121213', .80, 0, { k: 4, mud: .3 }), helmet: mat('#d6d3c8', .22, 0, { wear: .2, clear: 1, mud: .3 }), visor: mat('#0a0b0d', .06, .1, { mud: .25 }),
  belt: mat('#a02a1c', .82, 0, { k: 1, mud: .2 }), cloth: mat('#33363a', .92, 0, { k: 1, mud: .25 }), flagA: mat('#d9d5c8', .9, 0, { k: 1, mud: .2 }), optic: mat('#59626a', .05, 0, { k: 1 }), roofOptic: mat('#6c7478', .06, 0, { k: 5 }), yellow: mat('#c9a227', .10, 0, { k: 4 }),
};
export const R1 = .0230, R2 = .0190;             // 1.75 in main tube, 1.5 in secondary
// the half width of the belt / slider plane, used by side panels
export const sideX = (z, y) => .668 - .030 * Math.max(0, (y - .02) / .42) - .10 * Math.max(0, -.38 - z);
