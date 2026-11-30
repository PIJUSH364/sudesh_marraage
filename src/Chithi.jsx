import { useEffect, useRef, useState } from 'react';
import './chithi.css';
import sudesh from './assets/sudesh.jpg';
import rini from './assets/rini.jpg';
import { CAL, Cd, MAPS, REDUCE, ext, useReveal } from './shared/invite.jsx';
import Rsvp from './shared/Rsvp.jsx';

/* desk props, as constant SVG strings */
const STAMP = `<rect width="62" height="74" fill="#F2E3C6"/>${Array.from({ length: 8 }, (_, i) => `<circle cx="${4 + i * 7.7}" cy="0" r="2.6" fill="#E6D5B8"/><circle cx="${4 + i * 7.7}" cy="74" r="2.6" fill="#E6D5B8"/>`).join('')}${Array.from({ length: 9 }, (_, i) => `<circle cx="0" cy="${5 + i * 8}" r="2.6" fill="#E6D5B8"/><circle cx="62" cy="${5 + i * 8}" r="2.6" fill="#E6D5B8"/>`).join('')}<rect x="7" y="7" width="48" height="60" fill="none" stroke="#9E1B1B" stroke-width="1.2"/><path d="M12,50 L50,50 M14,50 L22,30 L31,44 L40,30 L48,50 M22,30 L40,30 M18,40 L44,40" stroke="#3B2414" stroke-width="1.4" fill="none"/><text x="31" y="21" text-anchor="middle" font-family="Inter" font-size="7" font-weight="600" fill="#9E1B1B">INDIA ₹13</text><text x="31" y="61" text-anchor="middle" font-family="Inter" font-size="5.5" fill="#3B2414">HOWRAH</text>`;
const TAXI = `<svg viewBox="0 0 160 80" width="150"><path d="M10,52 C10,40 20,36 34,34 L50,16 C54,12 60,10 70,10 L104,10 C114,10 120,14 124,20 L136,34 C148,36 152,42 152,52 L152,60 L10,60Z" fill="#F2B705" stroke="#2A1C10" stroke-width="2.5"/><path d="M56,18 L52,34 L84,34 L84,16 L66,16Z M90,16 L90,34 L126,34 L116,20 C114,17 110,16 104,16Z" fill="#BFD7E0" stroke="#2A1C10" stroke-width="2"/><rect x="10" y="44" width="142" height="5" fill="#2A1C10"/><circle cx="40" cy="62" r="13" fill="#2A1C10"/><circle cx="40" cy="62" r="5" fill="#BBB"/><circle cx="124" cy="62" r="13" fill="#2A1C10"/><circle cx="124" cy="62" r="5" fill="#BBB"/><rect x="72" y="4" width="20" height="7" rx="2" fill="#2A1C10"/><text x="82" y="10" font-size="5" fill="#F2B705" text-anchor="middle" font-family="Inter">TAXI</text></svg>`;
const marigold = s =>
  `<svg viewBox="-30 -30 60 60" width="${s}">${[26, 20, 13]
    .map((r, k) => Array.from({ length: 18 }, (_, i) => `<circle cx="${Math.cos((i / 18) * 6.283) * r * 0.7}" cy="${Math.sin((i / 18) * 6.283) * r * 0.7}" r="${r * 0.33}" fill="${['#E86A10', '#F28C1B', '#FFB938'][k]}"/>`).join(''))
    .join('')}<circle r="5" fill="#C24E0A"/></svg>`;
const KEY = `<svg viewBox="0 0 120 40" width="110"><circle cx="20" cy="20" r="14" fill="none" stroke="#B8862F" stroke-width="6"/><rect x="32" y="16" width="80" height="8" fill="#B8862F"/><rect x="90" y="24" width="8" height="12" fill="#B8862F"/><rect x="102" y="24" width="8" height="9" fill="#B8862F"/></svg>`;
const JASMINE = `<svg viewBox="0 0 120 30" width="130">${Array.from({ length: 9 }, (_, i) => `<g transform="translate(${8 + i * 13},${15 + Math.sin(i) * 5})">${[0, 72, 144, 216, 288].map(a => `<ellipse cy="-4" rx="2.5" ry="4.5" transform="rotate(${a})" fill="#FFFDF5"/>`).join('')}<circle r="1.5" fill="#F1C24B"/></g>`).join('')}</svg>`;
// [svg, left, top, rotation, parallax depth]
const PROPS = [
  [TAXI, '4%', '70%', -10, 24],
  [marigold(90), '78%', '62%', 0, 30],
  [marigold(64), '4%', '22%', 0, 18],
  [`<svg viewBox="0 0 62 74" width="70">${STAMP}</svg>`, '80%', '24%', 12, 22],
  [`<svg viewBox="0 0 62 74" width="56">${STAMP}</svg>`, '14%', '10%', -14, 14],
  [KEY, '68%', '76%', -20, 16],
  [JASMINE, '34%', '12%', 6, 12],
  [marigold(50), '88%', '44%', 0, 26],
];

const Stamp = props => <svg viewBox="0 0 62 74" aria-hidden="true" dangerouslySetInnerHTML={{ __html: STAMP }} {...props} />;

export default function Chithi() {
  const root = useRef(null);
  const props = useRef(null);
  const env = useRef(null);
  const form = useRef(null);
  const drag = useRef(null);
  const scrollTimer = useRef(0);
  const opened = useRef(false);
  const [open, setOpen] = useState(false);
  const [hint, setHint] = useState('Tap the wax seal to open');
  const [torn, setTorn] = useState(false);
  const [admit, setAdmit] = useState(2);
  useReveal(root);

  /* props drift and the envelope tilts toward the pointer */
  useEffect(() => {
    if (REDUCE) return;
    const box = props.current;
    const e3 = env.current;
    const onMove = e => {
      const x = e.clientX / innerWidth - 0.5;
      const y = e.clientY / innerHeight - 0.5;
      box.querySelectorAll('.prop').forEach(p => {
        const d = +p.dataset.d;
        p.style.transform = `translate(${x * d}px,${y * d}px) rotate(${p.dataset.r}deg)`;
      });
      e3.style.transform = e3.classList.contains('open')
        ? `rotateY(${x * 8}deg) rotateX(${-y * 8}deg)`
        : `rotateX(${14 - y * 10}deg) rotateY(${x * 12}deg) rotateZ(-2deg)`;
    };
    addEventListener('pointermove', onMove, { passive: true });
    return () => removeEventListener('pointermove', onMove);
  }, []);
  useEffect(() => () => clearTimeout(scrollTimer.current), []);

  // The whole closed envelope is the tap target: on touch screens a tap on the
  // seal can hit-test to the envelope front inside the 3D scene.
  const breakSeal = () => {
    if (opened.current) return;
    opened.current = true;
    setOpen(true);
    setHint('Scroll down to read the letter ↓');
    scrollTimer.current = setTimeout(
      () => document.getElementById('letter')?.scrollIntoView({ behavior: REDUCE ? 'auto' : 'smooth' }),
      2400
    );
  };

  /* tear the tram-ticket stub to the right to send the RSVP */
  const stubDown = e => {
    drag.current = e.clientX;
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const stubMove = e => {
    if (drag.current == null) return;
    const dx = Math.max(0, e.clientX - drag.current);
    e.currentTarget.style.transform = `translateX(${dx}px) rotate(${dx / 6}deg)`;
  };
  const stubUp = e => {
    const dx = e.clientX - (drag.current ?? e.clientX);
    drag.current = null;
    e.currentTarget.style.transform = '';
    if (dx > 50) form.current?.requestSubmit();
  };

  return (
    <div ref={root}>
      <header className="hero" id="hero">
        <div className="postmark" aria-label="Countdown postmark">
          <small>SONARPUR · 13·XII·26</small>
          <b>
            <Cd u="d" />d <Cd u="h" />h
          </b>
          <small>
            <Cd u="m" />m <Cd u="s" />s TO GO
          </small>
        </div>
        <div id="props" ref={props} aria-hidden="true">
          {PROPS.map(([html, left, top, r, d], i) => (
            <div key={i} className="prop" data-r={r} data-d={d} style={{ left, top, transform: `rotate(${r}deg)` }} dangerouslySetInnerHTML={{ __html: html }} />
          ))}
        </div>
        <div className={open ? 'env open' : 'env'} id="env" ref={env} onClick={breakSeal}>
          <div className="env-back" />
          <div className="letter">
            <p className="bn" style={{ color: 'var(--wax)' }}>শুভ প্রীতিভোজ</p>
            <p className="gv">Sudesh &amp; Rini</p>
            <p className="tw" style={{ fontSize: 13 }}>SUN · 13 DEC 2026 · 7 PM</p>
          </div>
          <div className="env-front" />
          <div className="flap" />
          <button className="seal" id="seal" type="button" aria-label="Break the seal to open the letter">
            সু-রি
          </button>
        </div>
        <div className="hero-t">
          <p className="bn">আপনার জন্য একটি চিঠি</p>
          <p className="hint" id="hint">{hint}</p>
        </div>
      </header>

      <main>
        <article className="sheet rv" id="letter">
          <div className="head">
            <p className="bn salute">সবিনয় নিবেদন,</p>
            <Stamp className="stamp" style={{ position: 'static', width: 64 }} />
          </div>
          <p className="bn body">
            প্রজাপতি ঋষির আশীর্বাদে আগামী ২৪শে অগ্রহায়ণ, ১৪৩৩ (ইং ১১ই ডিসেম্বর, ২০২৬) শুক্রবার আমাদের পুত্র কল্যাণীয় সুদেশ-এর সহিত সুভাষগ্রাম নিবাসী শ্রী নির্মল চন্দ্র বিশ্বাস ও শ্রীমতী কনিকা বিশ্বাস-এর কন্যা কল্যাণীয়া রিনি-র শুভ পরিণয় সুসম্পন্ন হইবে। তদুপলক্ষে আগামী ২৬শে অগ্রহায়ণ (ইং ১৩ই ডিসেম্বর) রবিবার সন্ধ্যায় প্রীতিভোজ অনুষ্ঠানে উপস্থিত থাকিয়া নবদম্পতিকে আশীর্বাদ করিয়া বাধিত করিবেন।
          </p>
          <div className="pols">
            <figure className="pol" style={{ margin: 0 }}>
              <img src={sudesh} alt="Sudesh" />
              <figcaption className="gv">Sudesh</figcaption>
            </figure>
            <figure className="pol" style={{ margin: 0 }}>
              <img src={rini} alt="Rini" />
              <figcaption className="gv">Rini</figcaption>
            </figure>
          </div>
          <p style={{ fontStyle: 'italic', color: 'var(--muted)' }}>
            With the blessings of Prajapati, Mr Jadab Chandra Ray Mandal &amp; Mrs Ratna Ray Mandal invite you to the reception of their son Sudesh and Rini.
          </p>
          <div className="sign">
            <p className="bn" style={{ fontSize: 15 }}>ইতি — বিনীত</p>
            <p className="gv">Jadab &amp; Ratna Ray Mandal</p>
          </div>
        </article>

        <section className="post">
          <article className="card rv">
            <Stamp className="stamp" />
            <p className="k">POSTCARD · THE WEDDING</p>
            <p className="bn">শুভবিবাহ</p>
            <p className="d">Friday, 11 December 2026</p>
            <p className="bn" style={{ fontSize: 15, color: 'var(--ink)' }}>২৪শে অগ্রহায়ণ, ১৪৩৩</p>
          </article>
          <article className="card inland rv">
            <Stamp className="stamp" />
            <p className="k">INLAND LETTER · YOU ARE INVITED</p>
            <p className="bn">প্রীতিভোজ</p>
            <p className="d">Sunday, 13 December 2026 · 7 PM</p>
            <p className="bn" style={{ fontSize: 15, color: 'var(--ink)' }}>২৬শে অগ্রহায়ণ · রবিবার সন্ধ্যায়</p>
            <a className="btn ghost" href={CAL} {...ext} style={{ marginTop: 8 }}>Add to calendar</a>
          </article>
        </section>

        <section className="venue rv">
          <p className="k" style={{ font: '600 10px Inter', letterSpacing: '.16em', color: 'var(--muted)' }}>THE ADDRESS</p>
          <svg viewBox="0 0 320 170" aria-label="Illustrated map">
            <rect width="320" height="170" rx="6" fill="#F3E7CF" />
            <path d="M-10,120 C70,96 150,146 330,86" stroke="#D9C39C" strokeWidth="16" fill="none" />
            <path d="M-10,120 C70,96 150,146 330,86" stroke="#fff" strokeDasharray="6 6" fill="none" />
            <path d="M112,-5 L150,175" stroke="#E3D2B2" strokeWidth="8" />
            <g transform="translate(166,78)">
              <circle r="24" fill="#9E1B1B" opacity=".14" />
              <path d="M0,0 C-12,-14 -14,-21 -14,-26 A14,14 0 1 1 14,-26 C14,-21 12,-14 0,0Z" fill="#9E1B1B" />
              <circle cy="-26" r="5" fill="#FBF5E6" />
            </g>
            <text x="186" y="62" fontFamily="Cormorant Garamond" fontWeight="600" fontSize="14" fill="#3B2414">Amantran Complex</text>
          </svg>
          <p style={{ fontWeight: 600, fontSize: 22 }}>Amantran Complex</p>
          <p>Carshed Road, Kamrabad, Sonarpur, Kolkata 700150</p>
          <p className="bn" style={{ fontSize: 15, color: 'var(--muted)' }}>আমন্ত্রণ কমপ্লেক্স, কারশেড রোড, কামরাবাদ, সোনারপুর</p>
          <a className="btn" href={MAPS} {...ext}>Get directions</a>
        </section>

        <section className="ticket rv" id="rsvp" aria-label="RSVP tram ticket">
          <div className="main">
            <p className="k">CALCUTTA TRAMWAYS · No. 131226 · RSVP</p>
            <p style={{ fontWeight: 600, fontSize: 22, lineHeight: 1.2 }}>Will you ride with us to the reception?</p>
            <Rsvp formRef={form} onGuests={setAdmit} onDone={() => setTorn(true)} onEdit={() => setTorn(false)} />
          </div>
          <div
            className={torn ? 'stub torn' : 'stub'}
            id="stub"
            title="Drag to tear"
            onPointerDown={stubDown}
            onPointerMove={stubMove}
            onPointerUp={stubUp}
            onPointerCancel={e => {
              drag.current = null;
              e.currentTarget.style.transform = '';
            }}
          >
            <small>ADMIT</small>
            <b id="stubN">{admit}</b>
            <small>
              TEAR TO
              <br />
              CONFIRM ✂
            </small>
          </div>
        </section>
      </main>
      <footer>
        <p className="bn">পত্রদ্বারা নিমন্ত্রণের ত্রুটি মার্জনীয়</p>
        <p className="bn" style={{ fontSize: 15, color: 'var(--muted)' }}>শ্রী যাদব চন্দ্র রায় মন্ডল ও শ্রীমতী রত্না রায় মন্ডল</p>
      </footer>
    </div>
  );
}
