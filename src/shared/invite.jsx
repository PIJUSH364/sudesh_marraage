import { useEffect, useSyncExternalStore } from 'react';

// Sunday 13 Dec 2026, 7:00 PM IST = 13:30 UTC
export const TARGET = Date.UTC(2026, 11, 13, 13, 30, 0);
export const REDUCE =
  typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

export const ADDRESS = 'Amantran Complex, Carshed Road, Kamrabad, Sonarpur, Kolkata 700150';
// The family's own pin: Aamantran, Sonarpur Carshed Rd, Kamrabad (plus code CCWG+W68)
export const MAPS = 'https://maps.app.goo.gl/itaHMru39drmD2Uo8';
export const CAL =
  'https://calendar.google.com/calendar/render?' +
  new URLSearchParams({
    action: 'TEMPLATE',
    text: 'Reception of Sudesh & Rini',
    dates: '20261213T133000Z/20261213T173000Z',
    location: ADDRESS,
    details:
      'প্রীতিভোজ — Wedding reception of Sudesh & Rini. Hosted by Mr Jadab Chandra Ray Mandal & Mrs Ratna Ray Mandal.',
  }).toString();

/** Spread onto <a> tags that open outside the invitation. */
export const ext = { target: '_blank', rel: 'noopener' };

export const pad = n => String(n).padStart(2, '0');

/* ---------- one shared 1-second ticker for every countdown on the page ---------- */
function parts() {
  const diff = Math.max(0, TARGET - Date.now());
  return {
    diff,
    d: Math.floor(diff / 864e5),
    h: Math.floor((diff % 864e5) / 36e5),
    m: Math.floor((diff % 36e5) / 6e4),
    s: Math.floor((diff % 6e4) / 1e3),
  };
}
let snap = parts();
let timer = null;
const subs = new Set();
function subscribe(fn) {
  subs.add(fn);
  if (!timer) {
    snap = parts();
    timer = setInterval(() => {
      snap = parts();
      subs.forEach(f => f());
    }, 1000);
  }
  return () => {
    subs.delete(fn);
    if (!subs.size) {
      clearInterval(timer);
      timer = null;
    }
  };
}
export function useCountdown() {
  return useSyncExternalStore(subscribe, () => snap, () => snap);
}

/** One countdown digit pair. Re-keyed on change so the design's .tick animation replays. */
export function Cd({ u, as: Tag = 'span' }) {
  const v = pad(useCountdown()[u]);
  return (
    <Tag key={v} className={REDUCE ? undefined : 'tick'}>
      {v}
    </Tag>
  );
}

/** Adds .in to every .rv inside rootRef when it scrolls into view. */
export function useReveal(rootRef) {
  useEffect(() => {
    const els = rootRef.current ? rootRef.current.querySelectorAll('.rv') : [];
    if (REDUCE || !('IntersectionObserver' in window)) {
      els.forEach(e => e.classList.add('in'));
      return;
    }
    const io = new IntersectionObserver(
      es =>
        es.forEach(e => {
          if (e.isIntersecting) {
            e.target.classList.add('in');
            io.unobserve(e.target);
          }
        }),
      { threshold: 0.12 }
    );
    els.forEach(e => io.observe(e));
    return () => io.disconnect();
  }, [rootRef]);
}
