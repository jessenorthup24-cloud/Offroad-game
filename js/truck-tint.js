// What each ground layer leaves on the truck and throws into the air. Order = LAYER. Shared by truck.js (weathering) and fx.js (particles).
import * as THREE from 'three';
const lin = (r, g, b) => new THREE.Color().setRGB(r, g, b, THREE.SRGBColorSpace);
// c = wet/thick colour, mud = how well it sticks, d = dust colour, dust = how much it dusts when dry
export const SURF_TINT = [ // colours = mean albedo of assets/ground/NN_a.webp
  { c: lin(0.375, 0.281, 0.215), mud: 0.55, d: lin(0.527, 0.412, 0.332), dust: 0.25 },
  { c: lin(0.403, 0.394, 0.287), mud: 0.45, d: lin(0.561, 0.549, 0.419), dust: 0.10 },
  { c: lin(0.406, 0.300, 0.187), mud: 0.35, d: lin(0.564, 0.435, 0.297), dust: 0.80 },
  { c: lin(0.226, 0.157, 0.086), mud: 1.00, d: lin(0.346, 0.262, 0.174), dust: 0.05 },
  { c: lin(0.432, 0.393, 0.325), mud: 0.18, d: lin(0.596, 0.548, 0.465), dust: 0.60 },
  { c: lin(0.409, 0.397, 0.370), mud: 0.05, d: lin(0.568, 0.554, 0.520), dust: 0.20 },
  { c: lin(0.546, 0.353, 0.259), mud: 0.12, d: lin(0.734, 0.500, 0.385), dust: 0.70 },
  { c: lin(0.548, 0.382, 0.247), mud: 0.35, d: lin(0.738, 0.535, 0.371), dust: 1.00 },
  { c: lin(0.742, 0.606, 0.425), mud: 0.22, d: lin(0.918, 0.762, 0.556), dust: 0.90 },
  { c: lin(0.880, 0.894, 0.915), mud: 0.75, d: lin(0.930, 0.930, 0.930), dust: 0.50 },
  { c: lin(0.165, 0.155, 0.141), mud: 0.05, d: lin(0.270, 0.259, 0.241), dust: 0.30 },
  { c: lin(0.196, 0.178, 0.155), mud: 0.50, d: lin(0.309, 0.287, 0.258), dust: 0.90 },
];
