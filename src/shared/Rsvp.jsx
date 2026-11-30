import { useEffect, useRef, useState } from 'react';

const KEY = 'sr-rsvp';
function load() {
  try {
    return JSON.parse(localStorage.getItem(KEY) || 'null') || {};
  } catch {
    return {};
  }
}

/**
 * WhatsApp RSVP shared by every design. Class names and ids match the
 * original markup so each design's own CSS styles it.
 */
export default function Rsvp({ onGuests, onDone, onEdit, formRef }) {
  const [saved] = useState(load);
  const [name, setName] = useState(saved.n || '');
  const [note, setNote] = useState(saved.m || '');
  const [guests, setGuests] = useState(saved.g || 2);
  const [yes, setYes] = useState(true);
  const [err, setErr] = useState('');
  const [msg, setMsg] = useState(null);
  const [copyLabel, setCopyLabel] = useState('Copy message');
  const nameRef = useRef(null);
  const copyTimer = useRef(0);

  useEffect(() => {
    onGuests?.(guests);
  }, [guests, onGuests]);
  useEffect(() => () => clearTimeout(copyTimer.current), []);

  const step = d => {
    const next = Math.min(15, Math.max(1, guests + d));
    setGuests(next);
    onGuests?.(next);
  };

  function submit(e) {
    e.preventDefault();
    const n = name.trim();
    const m = note.trim();
    if (!n) {
      setErr('Please enter your name.');
      nameRef.current?.focus();
      return;
    }
    setErr('');
    let text = yes
      ? `নমস্কার 🙏\nI, ${n}, will joyfully attend the reception of Sudesh & Rini on Sunday, 13 December 2026, 7 PM at Amantran Complex, Sonarpur.\nGuests: ${guests}`
      : `নমস্কার 🙏\nI, ${n}, regretfully cannot attend the reception of Sudesh & Rini on 13 December 2026, but send my heartfelt blessings.`;
    if (m) text += `\n\nBlessing: ${m}`;
    try {
      localStorage.setItem(KEY, JSON.stringify({ n, m, g: guests }));
    } catch {
      /* private mode: nothing to remember */
    }
    setMsg(text);
    onDone?.();
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(msg);
      setCopyLabel('Copied ✓');
    } catch {
      setCopyLabel('Select the text to copy');
    }
    clearTimeout(copyTimer.current);
    copyTimer.current = setTimeout(() => setCopyLabel('Copy message'), 2200);
  }

  if (msg !== null) {
    return (
      <div className="done" id="rDone" aria-live="polite">
        <p className="done-t">ধন্যবাদ!</p>
        <p>Your RSVP is ready — send it to the family on WhatsApp:</p>
        <pre id="rText">{msg}</pre>
        <div className="btns">
          <a className="btn" id="waBtn" href={'https://wa.me/?text=' + encodeURIComponent(msg)} target="_blank" rel="noopener">
            Send on WhatsApp
          </a>
          <button className="btn ghost" type="button" id="copyBtn" onClick={copy}>
            {copyLabel}
          </button>
        </div>
        <button
          className="link"
          type="button"
          id="editBtn"
          onClick={() => {
            setMsg(null);
            onEdit?.();
          }}
        >
          Edit my answer
        </button>
      </div>
    );
  }

  return (
    <form id="rsvpForm" className="rsvp" noValidate onSubmit={submit} ref={formRef}>
      <label className="f">
        Your name
        <input
          ref={nameRef}
          type="text"
          id="rName"
          autoComplete="name"
          placeholder="e.g. Ananya Ghosh"
          value={name}
          onChange={e => setName(e.target.value)}
        />
      </label>
      <div className="choice" role="radiogroup" aria-label="Will you attend?">
        <input type="radio" name="att" id="rYes" checked={yes} onChange={() => setYes(true)} />
        <label htmlFor="rYes">Joyfully attending</label>
        <input type="radio" name="att" id="rNo" checked={!yes} onChange={() => setYes(false)} />
        <label htmlFor="rNo">Sending blessings</label>
      </div>
      <div className="f" id="guestsWrap" style={yes ? undefined : { display: 'none' }}>
        Number of guests
        <div className="stepper">
          <button type="button" id="gMinus" aria-label="Fewer guests" onClick={() => step(-1)}>
            −
          </button>
          <output id="gCount">{guests}</output>
          <button type="button" id="gPlus" aria-label="More guests" onClick={() => step(1)}>
            +
          </button>
        </div>
      </div>
      <label className="f">
        A blessing for the couple (optional)
        <textarea
          id="rMsg"
          placeholder="Wishing you a lifetime of happiness…"
          value={note}
          onChange={e => setNote(e.target.value)}
        />
      </label>
      <p className="err" id="rErr" role="alert">
        {err}
      </p>
      <button className="btn" type="submit">
        Prepare my RSVP
      </button>
    </form>
  );
}
