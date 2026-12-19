/* Fixes merged into other people's projects, newest first. Each row says what was wrong and what happens now,
   and links to the change itself. The two oldest link to commits, because the account that opened those pull
   requests is gone and the commits are not. */
const MERGED = [
  { name: 'MusicBrainz Picard', when: 'Dec 2026', href: 'https://github.com/metabrainz/picard/pull/3707', ref: '#3707',
    was: 'Synced lyrics with a colon before the fraction, like [00:01:50], crashed the save to ID3, and some timestamps came out a millisecond off.', now: 'Now they save correctly.' },
  { name: 'MusicBrainz Picard', when: 'Dec 2026', href: 'https://github.com/metabrainz/picard/pull/3700', ref: '#3700',
    was: 'Invalid LINK frames broke the conversion to ID3v2.3.', now: 'Now they’re removed first, and the log names the file.' },
  { name: 'coverage.py', when: 'Dec 2026', href: 'https://github.com/coveragepy/coveragepy/pull/2452', ref: '#2452',
    was: 'Run as a Python module, the help for a single command called the program __main__.py.', now: 'Now it says coverage.' },
  { name: 'beets', when: 'Dec 2026', href: 'https://github.com/beetbox/beets/pull/7274', ref: '#7274',
    was: 'Three log messages dropped the useful part, such as why a Plex update failed.', now: 'Now the reason is in the log.' },
  { name: 'git-cola', when: 'Dec 2026', href: 'https://github.com/git-cola/git-cola/pull/1675', ref: '#1675',
    was: 'Changing a branch’s upstream left the old ahead and behind counts on screen.', now: 'Now they update straight away.' },
  { name: 'IPython', when: 'Oct 2026', href: 'https://github.com/ipython/ipython/commit/82ced9331a24c89ed368fc1ed2436993ecf16d9a', ref: '82ced93',
    was: 'WebP images were taken for PNGs, and reading their size failed or came out wrong.', now: 'Now all three kinds of WebP are read correctly.' },
  { name: 'git-cola', when: 'Oct 2026', href: 'https://github.com/git-cola/git-cola/commit/d98335f219178ff65b79bee460f8ef01a574e2b3', ref: 'd98335f',
    was: 'When a repository couldn’t be opened, nothing happened, as if the click was ignored.', now: 'Now a dialog says what went wrong.' },
];

/* move a row up to MERGED when its pull request lands */
const REVIEW = [
  ['pytest', 'https://github.com/pytest-dev/pytest/pull/15637'],
  ['Picard #3713', 'https://github.com/metabrainz/picard/pull/3713'],
  ['Picard #3711', 'https://github.com/metabrainz/picard/pull/3711'],
  ['icalendar', 'https://github.com/PyCalendar/icalendar/pull/2253'],
  ['BinderHub', 'https://github.com/jupyterhub/binderhub/pull/2152'],
  ['DocsGPT', 'https://github.com/arc53/DocsGPT/pull/3479'],
];

export default function OpenSource() {
  return (
    <section className="oss" id="open-source" aria-labelledby="oss-h">
      <div className="pj-in">
        <p className="lbl pj-lbl">Open source</p>
        <h2 id="oss-h" data-cursor="lens">Fixes in other people’s code</h2>
        <p className="pj-key"><span><i aria-hidden="true" />Merged</span><span className="o"><i aria-hidden="true" />In review</span></p>
        <ul className="oss-list">
          {MERGED.map(m => (
            <li key={m.ref}>
              <a href={m.href} target="_blank" rel="noopener noreferrer">
                <h3 translate="no">{m.name}</h3>
                <p>{m.was} <strong>{m.now}</strong></p>
                <span className="oss-meta">{m.when}<span translate="no">{m.ref} <i aria-hidden="true">↗</i></span></span>
              </a>
            </li>
          ))}
        </ul>
        <div className="oss-review">
          <h3>In review</h3>
          <ul>{REVIEW.map(([n, h]) => <li key={h}><a href={h} target="_blank" rel="noopener noreferrer" translate="no">{n} <span aria-hidden="true">↗</span></a></li>)}</ul>
        </div>
      </div>
    </section>
  );
}
