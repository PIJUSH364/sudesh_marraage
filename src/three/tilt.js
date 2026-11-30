/*
 * Where the guest is "looking": the mouse on computers, the phone's tilt on phones.
 * Values run from -1 to 1. Android gives orientation without asking; iPhone Safari
 * needs a permission prompt, which we skip to keep the opening moment clean
 * (iPhones simply get the scene without tilt).
 */
const coarse =
  typeof matchMedia === 'function' && matchMedia('(hover: none) and (pointer: coarse)').matches;

export const aim = { x: 0, y: 0, touch: coarse };

let base = null;
let listening = false;
const clamp = v => Math.max(-1, Math.min(1, v));

function onOrient(e) {
  if (e.gamma == null || e.beta == null) return;
  if (!base) base = { g: e.gamma, b: e.beta };
  aim.x = clamp((e.gamma - base.g) / 22);
  aim.y = clamp(-(e.beta - base.b) / 22);
}

export function startTilt() {
  const D = typeof window !== 'undefined' && window.DeviceOrientationEvent;
  if (!coarse || listening || !D || typeof D.requestPermission === 'function') return () => {};
  listening = true;
  addEventListener('deviceorientation', onOrient);
  return () => {
    listening = false;
    base = null;
    removeEventListener('deviceorientation', onOrient);
  };
}

/** Pointer on desktop, tilt on phones. */
export function aimOf(state) {
  return coarse ? aim : state.pointer;
}
