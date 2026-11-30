import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/*
 * Organic Bengali flowers, built from curved petal surfaces.
 * Every petal bends, cups and curls in 3D, and no two petals are quite alike:
 * length, width, angle, twist and shade all vary a little (seeded, so each variant is stable).
 * Each flower is one merged geometry with vertex colours, facing +z, centred on the origin.
 *   রজনীগন্ধা rajanigandha: waxy white star, tips curling back, pale green tube behind
 *   শিউলি    shiuli:       notched white petals in a pinwheel on a bright orange stalk
 *   গাঁদা     gãda:         marigold, a dome of frilled orange and saffron petals
 */

/* small seeded random generator (mulberry32) */
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const jit = (r, amt) => (r() * 2 - 1) * amt;
const smooth = t => {
  const x = Math.min(1, Math.max(0, t));
  return x * x * (3 - 2 * x);
};

/**
 * One petal as a curved surface, pointing up +y from the origin and facing +z.
 *  width(v)  half-width along the length (v runs 0 at the base to 1 at the tip)
 *  lift      how far the petal rises towards the viewer at its base (radians)
 *  curl      bend along the length; negative opens the petal outwards
 *  tipCurl   extra bend concentrated at the tip (negative curls it back)
 *  cupW      how much the sides rise, making the petal a shallow spoon
 *  twist     rotation about the long axis towards the tip
 *  skew      pushes the widest part to one side (asymmetric petals)
 *  ruffle    wavy edges (amplitude), ruffleFreq waves along the edge
 *  notch     shortens the tip at the centre, giving two lobes
 *  color     fn(u, v, out) for vertex colour; u runs -1..1 across
 */
function petal(o) {
  const {
    len, width, segU = 4, segV = 8, lift = 0.3, curl = 0, tipCurl = 0, cupW = 0.3,
    twist = 0, skew = 0, ruffle = 0, ruffleFreq = 3, ruffleSeed = 0, notch = 0, color,
  } = o;
  const cols = segU + 1;
  const rows = segV + 1;
  const pos = new Float32Array(cols * rows * 3);
  const col = new Float32Array(cols * rows * 3);
  const c = new THREE.Color();
  for (let j = 0; j < cols; j++) {
    const u = (j / segU) * 2 - 1;
    const lenScale = 1 - notch * Math.pow(1 - Math.abs(u), 2);
    let y = 0;
    let z = 0;
    let theta = lift;
    for (let i = 0; i < rows; i++) {
      const v = i / segV;
      if (i > 0) {
        const vm = (i - 0.5) / segV;
        theta = lift + curl * vm + tipCurl * vm * vm * vm;
        const dl = (len * lenScale) / segV;
        y += Math.cos(theta) * dl;
        z += Math.sin(theta) * dl;
      }
      const w = width(v);
      const x = u * w + skew * w * (1 - u * u) * v;
      const off = cupW * u * u * w + ruffle * Math.sin(v * Math.PI * ruffleFreq + ruffleSeed + u * 2.2) * Math.abs(u) * v;
      const tw = twist * v;
      const xr = x * Math.cos(tw) - off * Math.sin(tw);
      const or = x * Math.sin(tw) + off * Math.cos(tw);
      const k = (j * rows + i) * 3;
      pos[k] = xr;
      pos[k + 1] = y - Math.sin(theta) * or;
      pos[k + 2] = z + Math.cos(theta) * or;
      color(u, v, c);
      col[k] = c.r;
      col[k + 1] = c.g;
      col[k + 2] = c.b;
    }
  }
  const idx = [];
  for (let j = 0; j < segU; j++)
    for (let i = 0; i < segV; i++) {
      const a = j * rows + i;
      const b = (j + 1) * rows + i;
      const d = j * rows + i + 1;
      idx.push(a, b, d, b, b + 1, d);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** Colour running base -> tip by `edge` of the length, a per-petal shade shift, and a faint midrib. */
function shade(base, tip, { edge = 0.45, light = 0, hue = 0, vein = 0 } = {}) {
  const a = new THREE.Color(base);
  const b = new THREE.Color(tip);
  return (u, v, out) => {
    out.copy(a).lerp(b, smooth(v / edge));
    const rib = vein * Math.pow(1 - Math.min(1, Math.abs(u) * 3), 2) * (1 - v);
    out.offsetHSL(hue, 0, light - rib);
  };
}

function paintFlat(g, hexFront, hexBack) {
  const pos = g.attributes.position;
  const f = new THREE.Color(hexFront);
  const bk = new THREE.Color(hexBack ?? hexFront);
  const zs = [];
  for (let i = 0; i < pos.count; i++) zs.push(pos.getZ(i));
  const zMin = Math.min(...zs);
  const zMax = Math.max(...zs);
  const col = new Float32Array(pos.count * 3);
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const t = zMax === zMin ? 0 : (zMax - pos.getZ(i)) / (zMax - zMin);
    c.copy(f).lerp(bk, t);
    col[i * 3] = c.r;
    col[i * 3 + 1] = c.g;
    col[i * 3 + 2] = c.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.deleteAttribute('uv');
  return g;
}

/** Floral tube running back from the flower's centre (z = 0 to -len), bending gently like a real stalk. */
function tube(len, rFront, rBack, front, back, bend = 0) {
  const g = new THREE.CylinderGeometry(rBack, rFront, len, 10, 8, true);
  g.rotateX(-Math.PI / 2);
  g.translate(0, 0, -len / 2);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const t = -pos.getZ(i) / len;
    pos.setY(i, pos.getY(i) + bend * len * t * t);
  }
  g.computeVertexNormals();
  return paintFlat(g, front, back);
}

function disc(r, z, hex) {
  const g = new THREE.SphereGeometry(r, 12, 8);
  g.scale(1, 1, 0.5);
  g.translate(0, 0, z);
  return paintFlat(g, hex);
}

function merge(parts) {
  const g = mergeGeometries(parts);
  parts.forEach(p => p.dispose());
  let r = 0;
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) r = Math.max(r, Math.hypot(pos.getX(i), pos.getY(i)));
  g.userData.radius = r;
  return g;
}

/** রজনীগন্ধা: two whorls of three waxy tepals that open into a star and curl back at the tips. */
export function rajanigandhaGeometry(seed = 1) {
  const r = rng(seed);
  const parts = [];
  for (let whorl = 0; whorl < 2; whorl++)
    for (let i = 0; i < 3; i++) {
      const len = 0.13 * (whorl ? 0.88 : 1) * (1 + jit(r, 0.1));
      const wid = 0.034 * (1 + jit(r, 0.12));
      const g = petal({
        len,
        width: v => wid * Math.pow(Math.sin(Math.PI * (0.06 + 0.94 * v)), 0.85),
        lift: 0.75 - whorl * 0.12 + jit(r, 0.12),
        curl: -0.7 + jit(r, 0.2),
        tipCurl: -0.9 + jit(r, 0.35),
        segU: 5,
        segV: 10,
        cupW: 0.5,
        twist: jit(r, 0.3),
        skew: jit(r, 0.15),
        color: shade('#D6DDA5', '#FFFDF4', { edge: 0.45, light: jit(r, 0.025), vein: 0.04 }),
      });
      g.rotateZ((i / 3) * Math.PI * 2 + (whorl * Math.PI) / 3 + jit(r, 0.14));
      g.translate(0, 0, whorl * 0.005);
      parts.push(g);
    }
  parts.push(tube(0.095, 0.016, 0.008, '#ECEFCF', '#B5C47A', 0.5 + jit(r, 0.3)));
  parts.push(disc(0.011, 0.01, '#EEEACB'));
  return merge(parts);
}

/** শিউলি: six or seven notched petals twisted into a pinwheel, on a long orange stalk. */
export function shiuliGeometry(seed = 1) {
  const r = rng(seed);
  const n = r() < 0.55 ? 6 : 7;
  const parts = [];
  for (let i = 0; i < n; i++) {
    const len = 0.105 * (1 + jit(r, 0.1));
    const wid = 0.03 * (1 + jit(r, 0.12));
    const g = petal({
      len,
      width: v => wid * (0.3 + 0.7 * Math.sin((Math.PI / 2) * Math.min(1, v * 1.3))) * (v > 0.86 ? 1 - (v - 0.86) * 2.2 : 1),
      notch: 0.13 + jit(r, 0.04),
      lift: 0.14 + jit(r, 0.1),
      curl: -0.12 + jit(r, 0.18),
      tipCurl: 0.25 + jit(r, 0.3),
      cupW: 0.12,
      twist: 0.55 + jit(r, 0.18),
      skew: 0.4 + jit(r, 0.12),
      segU: 5,
      segV: 10,
      ruffle: 0.0035,
      ruffleFreq: 2.2,
      ruffleSeed: r() * 6,
      color: shade('#FFD9B0', '#FFFFFB', { edge: 0.22, light: jit(r, 0.02) }),
    });
    g.rotateZ((i / n) * Math.PI * 2 + jit(r, 0.1));
    parts.push(g);
  }
  parts.push(tube(0.1, 0.0095, 0.0055, '#F47A12', '#D9530A', 0.6 + jit(r, 0.35)));
  parts.push(disc(0.012, 0.006, '#F06A10'));
  return merge(parts);
}

/** গাঁদা: a dome of frilled petals, deep orange outside to saffron at the heart. */
export function marigoldGeometry(seed = 1, detail = 1) {
  const r = rng(seed);
  const layers =
    detail > 1
      ? [
          { n: 22, len: 0.105, lift: 0.1, off: 0.03, base: '#C9470A', tip: '#E86512' },
          { n: 20, len: 0.095, lift: 0.38, off: 0.026, base: '#D9560B', tip: '#F07A16' },
          { n: 17, len: 0.083, lift: 0.68, off: 0.02, base: '#E66A10', tip: '#F78F1E' },
          { n: 14, len: 0.068, lift: 0.98, off: 0.014, base: '#F07A14', tip: '#FFA42B' },
          { n: 10, len: 0.052, lift: 1.25, off: 0.008, base: '#F58C1C', tip: '#FFB738' },
          { n: 7, len: 0.036, lift: 1.5, off: 0.003, base: '#F9A02A', tip: '#FFC64A' },
        ]
      : [
          { n: 14, len: 0.09, lift: 0.18, off: 0.02, base: '#D24E0B', tip: '#EE7214' },
          { n: 12, len: 0.075, lift: 0.58, off: 0.015, base: '#E3640F', tip: '#F8901F' },
          { n: 9, len: 0.058, lift: 0.98, off: 0.008, base: '#F27E17', tip: '#FFAE33' },
          { n: 6, len: 0.04, lift: 1.32, off: 0.003, base: '#F9A02A', tip: '#FFC64A' },
        ];
  const parts = [];
  layers.forEach((L, k) => {
    for (let i = 0; i < L.n; i++) {
      const len = L.len * (1 + jit(r, 0.12));
      const wid = L.len * 0.44 * (1 + jit(r, 0.15));
      const g = petal({
        len,
        width: v => wid * Math.pow(Math.sin(Math.PI * (0.1 + 0.86 * v)), 0.42),
        segU: detail > 1 ? 6 : 4,
        segV: detail > 1 ? 9 : 6,
        notch: 0.09 + jit(r, 0.04),
        lift: L.lift + jit(r, 0.12),
        curl: -0.3 + jit(r, 0.25),
        tipCurl: jit(r, 0.4),
        cupW: 0.28,
        twist: jit(r, 0.35),
        skew: jit(r, 0.2),
        ruffle: 0.065 * len,
        ruffleFreq: 2.4 + r() * 1.2,
        ruffleSeed: r() * 6,
        color: shade(L.base, L.tip, { edge: 0.9, light: jit(r, 0.035), hue: jit(r, 0.008), vein: 0.05 }),
      });
      g.translate(0, L.off, 0);
      g.rotateZ((i / L.n) * Math.PI * 2 + k * 0.37 + jit(r, 0.1));
      g.translate(0, 0, k * 0.006);
      parts.push(g);
    }
  });
  parts.push(disc(detail > 1 ? 0.016 : 0.011, layers.length * 0.006 + 0.02, '#9C3D08'));
  return merge(parts);
}

/** Two variants of each flower so the falling shower never repeats exactly. */
export function bengaliFlowers() {
  return [
    marigoldGeometry(11),
    rajanigandhaGeometry(21),
    shiuliGeometry(31),
    marigoldGeometry(12),
    rajanigandhaGeometry(22),
    shiuliGeometry(32),
  ];
}
