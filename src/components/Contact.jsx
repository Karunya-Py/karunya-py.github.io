import { useEffect, useRef, useState } from 'react';
import { MotionToggle } from '../motion.jsx';
import { isMac } from './CommandPalette.jsx';

/* The last section turns the world over: the page goes white, so the inverting cursor turns black.
   The email is plain text you can select, with a copy button beside it; the clock is Hyderabad's. */

const EMAIL = 'karunya.muddana@outlook.com';
const LINKS = [
  ['GitHub', 'https://github.com/Karunya-Py'],
  ['YouTube', 'https://www.youtube.com/@KarunyaMuddana'],
  ['LinkedIn', 'https://www.linkedin.com/in/karunya-muddana/'],
];

const FITS = [
  ['An agent for a real workflow', 'Something your team does by hand every day, done by an agent you can check'],
  ['An internal tool', 'Dashboards, data entry and reports around the way you already work'],
  ['A site that has to feel right', 'A small site where the details matter'],
];

/* the résumé link appears once public/resume.pdf exists (checked when the site is built), so the page never links to a missing file */
const HAS_RESUME = typeof __HAS_RESUME__ !== 'undefined' && __HAS_RESUME__;

function useClock() {
  const [t, setT] = useState('');
  useEffect(() => {
    const f = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Kolkata' });
    const tick = () => setT(f.format(new Date()));
    tick();
    const id = setInterval(tick, 15000);
    return () => clearInterval(id);
  }, []);
  return t;
}

export default function Contact() {
  const [copied, setCopied] = useState(false);
  const timer = useRef(0);
  const time = useClock();

  const copy = async () => {
    try { await navigator.clipboard.writeText(EMAIL); }
    catch {
      const r = document.createRange(); r.selectNodeContents(document.querySelector('.ct-mail span'));
      const s = getSelection(); s.removeAllRanges(); s.addRange(r); document.execCommand('copy'); s.removeAllRanges();
    }
    setCopied(true); clearTimeout(timer.current); timer.current = setTimeout(() => setCopied(false), 1800);
  };
  useEffect(() => () => clearTimeout(timer.current), []);

  /* when the white section reaches the menu, the menu bubbles turn black */
  const root = useRef(null);
  useEffect(() => {
    const html = document.documentElement;
    /* the bubbles sit in the top 72 px, so flip as soon as the white edge gets there */
    const el = root.current;
    const check = () => { const r = el.getBoundingClientRect(); html.classList.toggle('on-light', r.top < 76 && r.bottom > 40); };
    check();
    addEventListener('scroll', check, { passive: true }); addEventListener('resize', check);
    return () => { removeEventListener('scroll', check); removeEventListener('resize', check); html.classList.remove('on-light'); };
  }, []);

  return (
    <section className="contact" id="contact" aria-labelledby="contact-h" ref={root}>
      <div className="ct-in">
        <p className="lbl ct-lbl">Contact</p>
        <h2 id="contact-h" data-cursor="lens" data-cursor-scale="0.9" aria-label="Let’s build something">Let’s build<br />something</h2>
        <p className="ct-lead">Tell me what you are working on and where it hurts.</p>

        <div className="ct-mail">
          <a href={`mailto:${EMAIL}`} data-cursor="lens" data-cursor-scale="1.8"><span>{EMAIL.split('@')[0]}@<wbr />{EMAIL.split('@')[1]}</span></a>
          <button type="button" className="ct-copy" onClick={copy} aria-label={`Copy email address ${EMAIL}`}>
            {copied ? 'Copied' : 'Copy'}
          </button>
          <span className="sr" aria-live="polite">{copied ? 'Email address copied' : ''}</span>
        </div>

        <ul className="ct-links">
          {LINKS.map(([k, href]) => (
            <li key={k}><a className="btn-s" href={href} target="_blank" rel="noopener noreferrer">{k} <span aria-hidden="true">↗</span></a></li>
          ))}
          {HAS_RESUME && <li><a className="btn-s" href="resume.pdf" target="_blank" rel="noopener">Résumé, one page <span aria-hidden="true">↗</span></a></li>}
          {HAS_RESUME && <li><a className="btn-s" href="resume-full.pdf" target="_blank" rel="noopener">Full résumé <span aria-hidden="true">↗</span></a></li>}
        </ul>

        {/* what people usually come with: one row, same left edge as everything above */}
        <section className="ct-fits" aria-labelledby="ct-fits-h">
          <h3 id="ct-fits-h">Good fits</h3>
          <ul>
            {FITS.map(([t, d]) => (<li key={t}><strong>{t}</strong><p>{d}</p></li>))}
          </ul>
        </section>

        <footer className="ct-foot">
          <span>Hyderabad, India{time && <> · <time>{time}</time> IST</>}</span>
          <span>© 2026 Karunya Muddana · <MotionToggle /></span>
          <button type="button" className="ct-k" onClick={() => dispatchEvent(new Event('open-palette'))}>
            <kbd>{isMac() ? '⌘' : 'Ctrl'}</kbd><kbd>K</kbd> jump anywhere
          </button>
          <a className="btn-s" href="#top">Back to top <span aria-hidden="true">↑</span></a>
        </footer>
      </div>
    </section>
  );
}
