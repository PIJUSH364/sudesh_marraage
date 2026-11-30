import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/*
 * Small Bengali flowers for the falling-flower and burst animations.
 * Each flower is one merged geometry with vertex colours, so hundreds can be drawn
 * with a single instanced mesh. All face +z (towards the viewer).
 *   রজনীগন্ধা rajanigandha: white six-pointed star, the wedding flower
 *   শিউলি    shiuli:       white pinwheel petals around a bright orange tube
 *   গাঁদা     gãda:         marigold, layered orange and yellow petals
 */

const tmp = new THREE.Color();

/** Adds a vertex-colour attribute from fn(x, y, z) -> hex blend, in the geometry's local space. */
function paint(geo, fn) {
  const pos = geo.attributes.position;
  const col = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    fn(pos.getX(i), pos.getY(i), pos.getZ(i), tmp);
    col[i * 3] = tmp.r;
    col[i * 3 + 1] = tmp.g;
    col[i * 3 + 2] = tmp.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return geo;
}

/** Colour that runs from `base` at the petal root to `tip` by `edge` of its length. */
function gradient(base, tip, len, edge = 0.45) {
  const a = new THREE.Color(base);
  const b = new THREE.Color(tip);
  return (x, y, z, out) => out.copy(a).lerp(b, Math.min(1, Math.max(0, y / (len * edge))));
}

/** A ring of `n` petals made from `shape` (drawn pointing up +y from the origin). */
function ring({ n, shape, len, cup = 0.3, twist = 0, z = 0, offset = 0, angle0 = 0, colour }) {
  const parts = [];
  for (let i = 0; i < n; i++) {
    const g = paint(new THREE.ShapeGeometry(shape, 6), colour);
    g.rotateY(twist);
    g.rotateX(cup);
    g.translate(0, offset, 0);
    g.rotateZ(angle0 + (i / n) * Math.PI * 2);
    g.translate(0, 0, z);
    parts.push(g);
  }
  return parts;
}

function disc(r, z, hex) {
  const g = new THREE.CircleGeometry(r, 16);
  g.translate(0, 0, z);
  return paint(g, (x, y, zz, out) => out.set(hex));
}

function merge(parts) {
  const g = mergeGeometries(parts);
  parts.forEach(p => p.dispose());
  return g;
}

/** রজনীগন্ধা: waxy white star with pointed petals and a pale green heart. */
export function rajanigandhaGeometry() {
  const len = 0.13;
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.bezierCurveTo(0.032, 0.03, 0.036, 0.08, 0, len);
  s.bezierCurveTo(-0.036, 0.08, -0.032, 0.03, 0, 0);
  return merge([
    ...ring({ n: 3, shape: s, len, cup: 0.42, z: 0, colour: gradient('#E6E9C2', '#FFFDF4', len) }),
    ...ring({ n: 3, shape: s, len: len * 0.92, cup: 0.5, z: 0.006, angle0: Math.PI / 3, colour: gradient('#E2E6BA', '#FFFFFA', len) }),
    disc(0.017, 0.016, '#D8DE9C'),
  ]);
}

/** শিউলি: six notched white petals in a pinwheel around a bright orange tube. */
export function shiuliGeometry() {
  const len = 0.115;
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.bezierCurveTo(0.02, 0.02, 0.042, 0.07, 0.03, 0.105);
  s.quadraticCurveTo(0.016, 0.118, 0.004, 0.104);
  s.lineTo(0, 0.112);
  s.lineTo(-0.004, 0.104);
  s.quadraticCurveTo(-0.016, 0.118, -0.03, 0.105);
  s.bezierCurveTo(-0.042, 0.07, -0.02, 0.02, 0, 0);
  return merge([
    ...ring({ n: 6, shape: s, len, cup: 0.18, twist: 0.45, colour: gradient('#F7A23A', '#FFFFFB', len, 0.22) }),
    disc(0.02, 0.008, '#F06A10'),
    disc(0.009, 0.012, '#C8460A'),
  ]);
}

/** গাঁদা: a small marigold, two layers of rounded petals over a dark heart. */
export function goldaGeometry() {
  const round = (w, h) => {
    const s = new THREE.Shape();
    s.moveTo(0, 0);
    s.bezierCurveTo(w, h * 0.15, w, h, 0, h);
    s.bezierCurveTo(-w, h, -w, h * 0.15, 0, 0);
    return s;
  };
  return merge([
    ...ring({ n: 12, shape: round(0.03, 0.085), len: 0.085, cup: 0.25, colour: gradient('#D9520B', '#F07A18', 0.085, 1) }),
    ...ring({ n: 10, shape: round(0.026, 0.065), len: 0.065, cup: 0.55, z: 0.01, angle0: 0.3, colour: gradient('#F28C1B', '#FFB43A', 0.065, 1) }),
    ...ring({ n: 7, shape: round(0.02, 0.04), len: 0.04, cup: 0.9, z: 0.018, angle0: 0.6, colour: gradient('#FFA42B', '#FFC94D', 0.04, 1) }),
    disc(0.016, 0.03, '#B5470A'),
  ]);
}

export function bengaliFlowers() {
  // order matters only for the mix: marigolds, then rajanigandha, then shiuli
  return [goldaGeometry(), rajanigandhaGeometry(), shiuliGeometry()];
}
