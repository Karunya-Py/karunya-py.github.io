import { useEffect, useRef, useState } from 'react';
import { useOnLight } from '../onLight.js';
import { useStill } from '../motion.jsx';

/* Fixes merged into other people's projects, grouped by project, the most recent project first. Each fix says
   what was wrong and what happens now, links to the change, and carries what the screen showed before and after.
   The before and after text is the programs' own output, shortened where a line starts with "…".
   The two oldest link to commits, because the account that opened those pull requests is gone and the commits
   are not. Line prefixes: "$ " is a command, "! " is the part that was wrong, "+ " is the part that is right. */
const MERGED = [
  { name: 'pytest', fixes: [
    { when: 'Dec 2026', href: 'https://github.com/pytest-dev/pytest/pull/15685', ref: '#15685',
      was: 'A typo in minversion crashed pytest with a traceback.', now: 'Now one line says what’s wrong.',
      before: ['$ pytest', '… File "_pytest/config/__init__.py", in parse', '    self._checkversion()', '… File "_pytest/config/__init__.py", in _checkversion', '    if Version(minver) > Version(pytest.__version__):', '… File "packaging/version.py", in __init__', '    raise InvalidVersion(f"Invalid version: {version!r}")', "! packaging.version.InvalidVersion: Invalid version: 'abc'"],
      after: ['$ pytest', "+ ERROR: pytest.ini: 'minversion' expects a version number, got 'abc'"] },
    { when: 'Dec 2026', href: 'https://github.com/pytest-dev/pytest/pull/15637', ref: '#15637',
      was: 'A setting that should be a number, but wasn’t, made it look like your own test had crashed.', now: 'Now pytest stops at startup and names the setting.',
      before: ['$ pytest', '… max_lines=(', '>   DEFAULT_MAX_LINES if max_lines is None else int(max_lines)', "! E   ValueError: invalid literal for int() with base 10: 'abc'", '… _pytest/assertion/truncate.py:87: ValueError', '! FAILED test_a.py::test_total'],
      after: ['$ pytest', "+ ERROR: pytest.ini: config option 'truncation_limit_lines' expects an int, got 'abc'"] },
  ] },
  { name: 'MusicBrainz Picard', fixes: [
    { when: 'Dec 2026', href: 'https://github.com/metabrainz/picard/pull/3707', ref: '#3707',
      was: 'Synced lyrics with a colon before the fraction, like [00:01:50], crashed the save to ID3, and some timestamps came out a millisecond off.', now: 'Now they save correctly.',
      before: ['[00:01:50] Hello', '! ValueError: too many values to unpack (expected 2)', '', '[00:02.01] Hi', '! 2009 ms'],
      after: ['[00:01:50] Hello', '+ 1500 ms', '', '[00:02.01] Hi', '+ 2010 ms'] },
    { when: 'Dec 2026', href: 'https://github.com/metabrainz/picard/pull/3700', ref: '#3700',
      was: 'Invalid LINK frames broke the conversion to ID3v2.3.', now: 'Now they’re removed first, and the log names the file.',
      before: ['LINK  frameid=\'\\x00htt\'  url=\'p://…\'', 'Save as ID3v2.3', '! ValueError: Invalid frame ID'],
      after: ['LINK  frameid=\'\\x00htt\'  url=\'p://…\'', 'Save as ID3v2.3', "+ Removing invalid LINK frame from 'song.mp3'", '+ Saved'] },
  ] },
  { name: 'coverage.py', fixes: [
    { when: 'Dec 2026', href: 'https://github.com/coveragepy/coveragepy/pull/2452', ref: '#2452',
      was: 'Run as a Python module, the help for a single command called the program __main__.py.', now: 'Now it says coverage.',
      before: ['$ python -m coverage report --help', '! Usage: __main__.py report [options] [modules]'],
      after: ['$ python -m coverage report --help', '+ Usage: coverage report [options] [modules]'] },
  ] },
  { name: 'beets', fixes: [
    { when: 'Dec 2026', href: 'https://github.com/beetbox/beets/pull/7274', ref: '#7274',
      was: 'Three log messages dropped the useful part, such as why a Plex update failed.', now: 'Now the reason is in the log.',
      before: ['! Plex library update failed: %s'],
      after: ['+ Plex library update failed: No music library named Music'] },
  ] },
  { name: 'git-cola', fixes: [
    { when: 'Dec 2026', href: 'https://github.com/git-cola/git-cola/pull/1675', ref: '#1675',
      was: 'Changing a branch’s upstream left the old ahead and behind counts on screen.', now: 'Now they update straight away.',
      before: ['main → origin/one   ↑1', 'Set upstream to origin/two', '! main → origin/two   ↑1'],
      after: ['main → origin/one   ↑1', 'Set upstream to origin/two', '+ main → origin/two   ↑3'] },
    { when: 'Oct 2026', href: 'https://github.com/git-cola/git-cola/commit/d98335f219178ff65b79bee460f8ef01a574e2b3', ref: 'd98335f',
      was: 'When a repository couldn’t be opened, nothing happened, as if the click was ignored.', now: 'Now a dialog says what went wrong.',
      before: ['File → Open…', '! Nothing on screen'],
      after: ['File → Open…', '+ Error Opening Repository', '+ Could not open /home/me/repo.'] },
  ] },
  { name: 'IPython', fixes: [
    { when: 'Oct 2026', href: 'https://github.com/ipython/ipython/commit/82ced9331a24c89ed368fc1ed2436993ecf16d9a', ref: '82ced93',
      was: 'WebP images were taken for PNGs, and reading their size failed or came out wrong.', now: 'Now all three kinds of WebP are read correctly.',
      before: ['>>> Image(webp_data).format', "! 'png'"],
      after: ['>>> Image(webp_data).format', "+ 'webp'"] },
  ] },
];

/* when one of these lands, move it up to MERGED */
const REVIEW = [
  ['ListenBrainz', '#4183', 'https://github.com/metabrainz/listenbrainz-server/pull/4183', 'Paging stops skipping songs played at the same second'],
  ['ListenBrainz', '#4182', 'https://github.com/metabrainz/listenbrainz-server/pull/4182', 'Docs for every field the artist map returns'],
  ['Picard', '#3727', 'https://github.com/metabrainz/picard/pull/3727', 'Help that explains how to mix commands and files'],
  ['Picard', '#3713', 'https://github.com/metabrainz/picard/pull/3713', 'Lyrics files move and rename with their song'],
  ['Picard', '#3711', 'https://github.com/metabrainz/picard/pull/3711', 'Remove shows its Delete shortcut in the menu'],
  ['icalendar', '#2253', 'https://github.com/PyCalendar/icalendar/pull/2253', 'Broken properties raise an error, not a wrong value'],
  ['BinderHub', '#2152', 'https://github.com/jupyterhub/binderhub/pull/2152', 'Shows your own GitHub or GitLab hostname'],
  ['DocsGPT', '#3479', 'https://github.com/arc53/DocsGPT/pull/3479', 'Importing an API spec keeps its form fields and shared parameters'],
];

const REVIEWED = { name: 'Picard', ref: '#3726', href: 'https://github.com/metabrainz/picard/pull/3726#pullrequestreview-6445199250',
  line: 'I tested someone else’s change, which fills in an album’s language, and found that one instrumental track stopped it for the whole album. The author fixed that and added a test.' };

const ALL = MERGED.flatMap(p => p.fixes.map(f => ({ ...f, name: p.name })));

const KIND = { '$ ': 'cmd', '! ': 'bad', '+ ': 'good', '… ': 'dim' };
function Lines({ lines, on, side }) {
  return (
    <div className={`ox-lines ox-${side}${on ? ' on' : ''}`} aria-hidden={!on}>
      {lines.map((l, i) => {
        const k = KIND[l.slice(0, 2)];
        const text = k === 'bad' || k === 'good' ? l.slice(2) : l;
        return <span key={i} className={k} style={{ '--i': i }}>{text || '\u00a0'}</span>;
      })}
    </div>
  );
}

/* The screen: what you saw before the fix, then what you see now. It plays once when a fix becomes the active
   one, and the two buttons go back and forth. With motion off it waits on "before". */
function Screen({ fix, name = fix.name, play }) {
  const [after, setAfter] = useState(false);
  const still = useStill();
  const timer = useRef(0);
  useEffect(() => {
    setAfter(false);
    if (!play || still) return undefined;
    timer.current = setTimeout(() => setAfter(true), 1500);
    return () => clearTimeout(timer.current);
  }, [fix, play, still]);
  const pick = v => { clearTimeout(timer.current); setAfter(v); };
  return (
    <div className="ox" role="group" aria-label={`${name} ${fix.ref}, before and after`}>
      <div className="ox-bar">
        <span className="ox-name" translate="no">{name} <span>{fix.ref}</span></span>
        <span className="ox-sw" data-nosnap>
          <button type="button" aria-pressed={!after} onClick={() => pick(false)}>Before</button>
          <button type="button" aria-pressed={after} onClick={() => pick(true)}>After</button>
        </span>
      </div>
      <div className="ox-body" translate="no">
        <Lines lines={fix.before} on={!after} side="before" />
        <Lines lines={fix.after} on={after} side="after" />
      </div>
    </div>
  );
}

const WIDE = '(min-width: 1000px)';
function useWide() {
  const [w, set] = useState(() => typeof matchMedia !== 'undefined' && matchMedia(WIDE).matches);
  useEffect(() => {
    const mq = matchMedia(WIDE), f = () => set(mq.matches);
    f(); mq.addEventListener('change', f);
    return () => mq.removeEventListener('change', f);
  }, []);
  return w;
}

export default function OpenSource() {
  const sheet = useRef(null), list = useRef(null);
  const [active, setActive] = useState(null);
  const [open, setOpen] = useState(null); // phones: the one fix whose screen is open
  const wide = useWide();
  useOnLight(sheet);

  /* wide screens: the fix nearest the middle is on the screen beside the list; pointing at or tabbing to a fix
     picks it too. Phones open each screen with a tap instead, so the list stays short. */
  useEffect(() => {
    if (!wide) return undefined;
    const rows = [...list.current.querySelectorAll('[data-ref]')];
    let raf = 0;
    const find = () => {
      raf = 0;
      const box = list.current.getBoundingClientRect();
      if (box.top > innerHeight * 0.8 || box.bottom < 0) return;
      let best = null, bd = Infinity;
      rows.forEach(r => { const b = r.getBoundingClientRect(), d = Math.abs(b.top + b.height / 2 - innerHeight * 0.5); if (d < bd) { bd = d; best = r; } });
      if (best) setActive(best.dataset.ref);
    };
    const kick = () => { if (!raf) raf = requestAnimationFrame(find); };
    find();
    addEventListener('scroll', kick, { passive: true }); addEventListener('resize', kick);
    return () => { removeEventListener('scroll', kick); removeEventListener('resize', kick); cancelAnimationFrame(raf); };
  }, [wide]);

  const current = ALL.find(f => f.ref === active) || ALL[0];
  return (
    <section className="oss" id="open-source" aria-labelledby="oss-h">
      <div className="oss-sheet" ref={sheet}>
        <div className="pj-in">
          <p className="lbl pj-lbl">Open source</p>
          <h2 id="oss-h" data-cursor="lens">Fixes in other people’s code</h2>
          <p className="oss-sum">{ALL.length} merged in {MERGED.length} projects, {REVIEW.length} in review.</p>

          <div className="oss-main">
            <div className="oss-list" ref={list}>
              {MERGED.map(p => (
                <section className="oss-proj" key={p.name}>
                  <h3 translate="no">{p.name}</h3>
                  <ul>
                    {p.fixes.map(f => (
                      <li key={f.ref} data-ref={f.ref} className={f.ref === current.ref ? 'on' : undefined}
                        onPointerEnter={e => { if (e.pointerType === 'mouse') setActive(f.ref); }} onFocus={() => setActive(f.ref)}>
                        <a href={f.href} target="_blank" rel="noopener noreferrer">
                          <p>{f.was} <strong>{f.now}</strong></p>
                          <span className="oss-meta">{f.when} <span translate="no">{f.ref} <i aria-hidden="true">↗</i></span></span>
                        </a>
                        {!wide && (
                          <>
                            <button type="button" className="oss-see" aria-expanded={open === f.ref} aria-controls={`ox-${f.ref}`}
                              onClick={() => setOpen(o => (o === f.ref ? null : f.ref))}>
                              <i aria-hidden="true" />{open === f.ref ? 'Hide before and after' : 'See before and after'}
                              <span className="sr"> for {p.name} {f.ref}</span>
                            </button>
                            <div id={`ox-${f.ref}`} hidden={open !== f.ref}>{open === f.ref && <Screen fix={f} name={p.name} play />}</div>
                          </>
                        )}
                      </li>
                    ))}
                  </ul>
                </section>
              ))}
            </div>
            {wide && <div className="oss-side"><Screen key={current.ref} fix={current} play={!!active} /></div>}
          </div>

          <section className="oss-more" aria-labelledby="oss-rev">
            <h3 id="oss-rev">In review</h3>
            <ul>
              {REVIEW.map(([n, r, h, line]) => (
                <li key={h}><a href={h} target="_blank" rel="noopener noreferrer">
                  <span className="oss-rn" translate="no">{n} <span>{r}</span></span><span>{line}</span>
                </a></li>
              ))}
            </ul>
          </section>
          <section className="oss-more" aria-labelledby="oss-red">
            <h3 id="oss-red">Reviewed</h3>
            <ul className="is-one">
              <li><a href={REVIEWED.href} target="_blank" rel="noopener noreferrer">
                <span className="oss-rn" translate="no">{REVIEWED.name} <span>{REVIEWED.ref}</span></span><span>{REVIEWED.line}</span>
              </a></li>
            </ul>
          </section>
        </div>
      </div>
    </section>
  );
}
