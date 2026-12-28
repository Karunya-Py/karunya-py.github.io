import { useEffect, useMemo, useRef, useState } from 'react';
import { useLenis } from 'lenis/react';
import { isStill, setStill } from '../motion.jsx';
import { openProject } from './ProjectPage.jsx';

/* ⌘K / Ctrl+K: jump anywhere, copy the email, open a profile, switch motion, or start the Spine replay.
   A combobox over a listbox, so it works the same with a keyboard and a screen reader. */
const EMAIL = 'karunya.muddana@outlook.com';
export const isMac = () => typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);

export default function CommandPalette() {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const [sel, setSel] = useState(0);
  const [note, setNote] = useState('');
  const input = useRef(null), back = useRef(null);
  const lenis = useLenis();

  const go = id => {
    const el = document.getElementById(id);
    if (!el) return;
    if (lenis) lenis.scrollTo(el, { duration: 1.2 }); else el.scrollIntoView({ behavior: isStill() ? 'auto' : 'smooth' });
  };
  const COMMANDS = useMemo(() => [
    { g: 'Go to', k: 'About', run: () => go('about') },
    { g: 'Go to', k: 'Projects', run: () => go('projects') },
    { g: 'Go to', k: 'Open source', run: () => go('open-source') },
    { g: 'Go to', k: 'Videos', run: () => go('videos') },
    { g: 'Go to', k: 'Journey', run: () => go('journey') },
    { g: 'Go to', k: 'Stack', run: () => go('stack') },
    { g: 'Go to', k: 'Contact', run: () => go('contact') },
    { g: 'Go to', k: 'Top of the page', run: () => (lenis ? lenis.scrollTo(0) : scrollTo({ top: 0 })) },
    { g: 'Do', k: 'Run Spine live in your browser', run: () => dispatchEvent(new Event('spine-live')) },
    { g: 'Do', k: 'Replay a real Spine run', run: () => { go('spine'); setTimeout(() => dispatchEvent(new Event('spine-replay')), 900); } },
    { g: 'Read', k: 'Spine, the full write-up', run: () => openProject('spine') },
    { g: 'Read', k: 'IC Manage, the full write-up', run: () => openProject('ic-manage') },
    { g: 'Read', k: 'The protein model, the full write-up', run: () => openProject('protein') },
    { g: 'Do', k: 'Copy email address', hint: EMAIL, keep: true, run: async () => {
      try { await navigator.clipboard.writeText(EMAIL); setNote('Email address copied'); } catch { setNote(EMAIL); }
    } },
    { g: 'Do', k: () => (isStill() ? 'Turn motion on' : 'Turn motion off'), run: () => setStill(!isStill()) },
    { g: 'Open', k: 'Résumé, one page', run: () => window.open('resume.pdf', '_blank', 'noopener') },
    { g: 'Open', k: 'Full résumé', run: () => window.open('resume-full.pdf', '_blank', 'noopener') },
    { g: 'Open', k: 'GitHub', hint: 'Karunya-Py', run: () => window.open('https://github.com/Karunya-Py', '_blank', 'noopener') },
    { g: 'Open', k: 'LinkedIn', run: () => window.open('https://www.linkedin.com/in/karunya-muddana/', '_blank', 'noopener') },
    { g: 'Open', k: 'YouTube channel', run: () => window.open('https://www.youtube.com/@KarunyaMuddana', '_blank', 'noopener') },
    { g: 'Open', k: 'Spine on GitHub', run: () => window.open('https://github.com/Karunya-Py/spine', '_blank', 'noopener') },
    { g: 'Open', k: 'Protein model on GitHub', run: () => window.open('https://github.com/Karunya-Py/protein-transformer-from-scratch', '_blank', 'noopener') },
  // eslint-disable-next-line react-hooks/exhaustive-deps
  ], [lenis]);

  const label = c => (typeof c.k === 'function' ? c.k() : c.k);
  const list = COMMANDS.filter(c => {
    const t = `${c.g} ${label(c)} ${c.hint || ''}`.toLowerCase();
    return q.trim().toLowerCase().split(/\s+/).every(w => t.includes(w));
  });

  useEffect(() => {
    const onKey = e => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setOpen(o => !o); }
    };
    const onOpen = () => setOpen(true);
    addEventListener('keydown', onKey); addEventListener('open-palette', onOpen);
    return () => { removeEventListener('keydown', onKey); removeEventListener('open-palette', onOpen); };
  }, []);
  useEffect(() => {
    if (open) {
      back.current = document.activeElement;
      setQ(''); setSel(0); setNote('');
      lenis?.stop();
      requestAnimationFrame(() => input.current?.focus());
    } else {
      lenis?.start();
      if (back.current && back.current.focus) back.current.focus();
    }
  }, [open, lenis]);
  useEffect(() => { setSel(0); }, [q]);

  if (!open) return null;
  const run = c => { c.run(); if (!c.keep) setOpen(false); };
  const onKey = e => {
    if (e.key === 'Escape') { e.preventDefault(); setOpen(false); }
    else if (e.key === 'ArrowDown') { e.preventDefault(); setSel(s => Math.min(list.length - 1, s + 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setSel(s => Math.max(0, s - 1)); }
    else if (e.key === 'Enter' && list[sel]) { e.preventDefault(); run(list[sel]); }
    else if (e.key === 'Tab') { e.preventDefault(); } // focus stays in the palette while it is open
  };
  let lastG = '';
  return (
    <div className="cmdk" onMouseDown={e => { if (e.target === e.currentTarget) setOpen(false); }}>
      <div className="cmdk-box" role="dialog" aria-modal="true" aria-label="Command menu">
        <input ref={input} className="cmdk-in" value={q} onChange={e => setQ(e.target.value)} onKeyDown={onKey}
          placeholder="Jump to a section, copy the email…" role="combobox" aria-expanded="true" aria-controls="cmdk-list"
          aria-activedescendant={list[sel] ? `cmdk-${sel}` : undefined} aria-autocomplete="list" spellCheck={false} autoComplete="off" />
        <ul className="cmdk-list" data-lenis-prevent id="cmdk-list" role="listbox" aria-label="Commands">
          {list.length === 0 && <li className="cmdk-empty" role="presentation">Nothing matches “{q}”</li>}
          {list.map((c, i) => {
            const head = c.g !== lastG ? (lastG = c.g) : null;
            return (
              <li key={i} role="presentation">
                {head && <span className="cmdk-g" aria-hidden="true">{head}</span>}
                <div id={`cmdk-${i}`} role="option" aria-selected={i === sel} className="cmdk-opt"
                  onMouseMove={() => setSel(i)} onClick={() => run(c)}>
                  <span>{label(c)}</span>{c.hint && <span className="cmdk-hint">{c.hint}</span>}
                </div>
              </li>
            );
          })}
        </ul>
        <p className="cmdk-foot" aria-live="polite">{note || <><kbd>↑</kbd><kbd>↓</kbd> to move · <kbd>↵</kbd> to run · <kbd>esc</kbd> to close</>}</p>
      </div>
    </div>
  );
}
