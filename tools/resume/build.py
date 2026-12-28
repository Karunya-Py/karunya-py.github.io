"""Builds public/resume.pdf (one page) and public/resume-full.pdf (two pages).

    pip install playwright && playwright install chromium
    python3 tools/resume/build.py

Edit the text below and run it again. The look is in style.css; the fonts are the site's own.
"""
from pathlib import Path
from playwright.sync_api import sync_playwright

HERE = Path(__file__).parent
PUBLIC = HERE.parent.parent / 'public'
GH = 'https://github.com/'


def a(text, url):
    return f'<a href="{url}">{text}</a>'


def item(title, sub='', right='', lines=(), tech='', url='', bullets=False):
    head = (a(title, url) if url else title) + (f' <span>{sub}</span>' if sub else '')
    cls = ' class="b"' if bullets else ''
    return (f'<div class="i"><div class="t"><h3>{head}</h3>' + (f'<span class="r">{right}</span>' if right else '') + '</div>'
            + ''.join(f'<p{cls}>{x}</p>' for x in lines) + (f'<p class="k">{tech}</p>' if tech else '') + '</div>')


def section(name, body):
    return f'<section><h2>{name}</h2><div>{body}</div></section>'


HEAD = f'''<h1>Karunya Muddana</h1>
<p class="lead">Second-year computer science student. I build AI systems from scratch, and software that people use.</p>
<p class="c">{a('karunya.muddana@outlook.com', 'mailto:karunya.muddana@outlook.com')} &nbsp;·&nbsp; {a('karunya-py.github.io', 'https://karunya-py.github.io/')} &nbsp;·&nbsp; {a('github.com/Karunya-Py', GH + 'Karunya-Py')}<br>
{a('linkedin.com/in/karunya-muddana', 'https://www.linkedin.com/in/karunya-muddana/')} &nbsp;·&nbsp; Hyderabad, India</p>'''

SPINE = GH + 'Karunya-Py/spine'
PROTEIN = GH + 'Karunya-Py/protein-transformer-from-scratch'

# the two October fixes link to commits: the account that opened those pull requests is gone
FIXES = [
    ('pytest', a('Tracebacks from bad settings', GH + 'pytest-dev/pytest/pull/15637') + '; ' + a('crash on a bad minversion', GH + 'pytest-dev/pytest/pull/15685')),
    ('Picard', a('Lyrics', GH + 'metabrainz/picard/pull/3707') + ' and ' + a('tags', GH + 'metabrainz/picard/pull/3700') + ' that blocked saving; ' + a('Delete shortcut', GH + 'metabrainz/picard/pull/3711') + '; ' + a('help text', GH + 'metabrainz/picard/pull/3727')),
    ('DocsGPT', a('Inputs lost when importing an API spec', GH + 'arc53/DocsGPT/pull/3479')),
    ('coverage.py', a('Wrong program name in per-command help', GH + 'coveragepy/coveragepy/pull/2452')),
    ('beets', a('Log messages that dropped the reason for a failure', GH + 'beetbox/beets/pull/7274')),
    ('ListenBrainz', a('Fields missing from the artist map API docs', GH + 'metabrainz/listenbrainz-server/pull/4182')),
    ('git-cola', a('Silent failures when opening a repository', GH + 'git-cola/git-cola/commit/d98335f219178ff65b79bee460f8ef01a574e2b3') + '; ' + a('stale branch counts', GH + 'git-cola/git-cola/pull/1675')),
    ('IPython', a('WebP images detected as PNG and sized wrongly', GH + 'ipython/ipython/commit/82ced9331a24c89ed368fc1ed2436993ecf16d9a')),
]
# the one-page version puts the small ones on a single line, to stay on one page
SMALL = ('coverage.py', 'beets', 'ListenBrainz')
FIXES_ONE = [f for f in FIXES if f[0] not in SMALL] + [
    ('Also', a('coverage.py help', GH + 'coveragepy/coveragepy/pull/2452') + ', ' + a('beets log messages', GH + 'beetbox/beets/pull/7274') + ', ' + a('ListenBrainz API docs', GH + 'metabrainz/listenbrainz-server/pull/4182')),
]


def oss(fixes):
    return section('Open source', '<h3>13 fixes merged in 8 projects</h3><ul>' + ''.join(f'<li><b>{n}</b><span>{t}</span></li>' for n, t in fixes) + '</ul>')


GITAM = item('GITAM University, Hyderabad', right='2025 – 2029', lines=['B.Tech, Computer Science (AI and ML). CGPA 9.0'])
DEEKSHA = item('Deeksha Junior College', lines=['Class 12, Maths, Physics and Chemistry (TSBIE). 9.3'])
ACADEMY = item('Claude Academy, Anthropic', right='Dec 2026', lines=['Claude on Google Cloud. AI Fluency: Framework and foundations'])

ONE = HEAD + section('Experience', item(
    'Full-stack developer', 'Innovation Center, GITAM', 'Dec 2026 – now', [
        'Designed and shipped IC Manage, which the club now uses to run its inventory, members, events and projects.',
        'Made each approval one database transaction, so two admins can’t give out the same last part.',
    ], 'FastAPI, PostgreSQL, Supabase, React')
) + section('Projects', item(
    'Spine', 'AI agent runtime', lines=[
        'About 600 lines of Python, with no agent framework. Its invoice agent got all 4 test invoices right: code checks the numbers, a person decides.',
    ], tech='Python, Ollama, MCP', url=SPINE)
    + item(
    'Protein transformer', 'Written from scratch', lines=[
        'Derived the backward pass by hand and matched PyTorch’s gradients. Guesses 20.9% of hidden amino acids in unseen proteins, against 9.5% for always guessing the most common.',
    ], tech='NumPy, CuPy, PyTorch', url=PROTEIN)
) + oss(FIXES_ONE) + section('Skills',
    '<p class="first">Python, SQL, JavaScript, Java, C. Learning Rust.</p>'
    '<p>PyTorch, NumPy, LangGraph, MCP, Ollama, FastAPI, PostgreSQL, Docker, React</p>'
) + section('Education', GITAM + ACADEMY)

FULL = HEAD + section('Experience', item(
    'Full-stack developer', 'Innovation Center, GITAM', 'Dec 2026 – now', [
        'Designed and shipped IC Manage, the system the club now uses to run its inventory, members, events and projects: a FastAPI server and a React app.',
        'Designed the borrowing flow from request to approval, loan and return. Each step is one PostgreSQL transaction with row locks, so two approvals can’t hand out the same stock.',
        'Secured the API with Supabase Auth, checking each token’s signature and each person’s role on the server.',
        'Kept the database’s secret key on the server and made accounts invite-only. Members can return only their own loans.',
        'Redesigned the schema around one users table with foreign keys.',
        'Every upload is stripped of location data and shrunk to 150 KB or less, to fit 1 GB of storage.',
        '35 automated tests cover login, roles, inventory and images.',
    ], 'FastAPI, PostgreSQL, Supabase, React', bullets=True)
    + item('Club website', 'In progress', lines=[
        'The public site reads the same database through a read-only key, so changes appear without a redeploy.',
    ], tech='React, Three.js', bullets=True)
) + section('Projects', item(
    'Spine', 'AI agent runtime', lines=[
        'About 600 lines with no agent framework: tools, saved memory, custom graphs and multiple agents. Covered by 28 tests.',
        'Runs can pause for a person and resume later from another process.',
        'Uses tools from any MCP server. If one fails, the model gets the error and the run goes on.',
        'Its invoice agent reads a PDF, checks it against the purchase order in code and waits for approval. It got all 4 test invoices right, catching a wrong quantity, a wrong sum and a missing order number.',
    ], tech='Python, Ollama, MCP', url=SPINE, bullets=True)
    + item('Protein transformer', 'Written from scratch', lines=[
        'A 235,000-parameter transformer encoder. The backward pass was derived by hand and checked against finite differences and PyTorch.',
        'Guesses 20.9% of hidden amino acids on 518 unseen proteins, against 9.5% for always guessing the most common and 29.5% for Meta’s ESM-2 8M, a model 32 times larger.',
        'Traced overfitting to near-copies in 93% of the first dataset, then retrained on a filtered set.',
    ], tech='NumPy, CuPy, PyTorch', url=PROTEIN, bullets=True)
    + item('K_LIB', 'Library management for schools', lines=[
        'Designed the database for books, copies, members, loans and fines, with ISBN scanning and automatic overdue fines.',
    ], tech='Python, FastAPI, MySQL', bullets=True)
) + oss(FIXES) + section('Skills',
    '<p class="first"><b>Languages</b> Python, SQL, JavaScript, Java, C. Learning Rust.</p>'
    '<p><b>AI and ML</b> LLM agents, MCP, LangGraph, RAG, Ollama, PyTorch, NumPy, scikit-learn, XGBoost</p>'
    '<p><b>Backend and web</b> FastAPI, Supabase, PostgreSQL, MySQL, Docker, React, Three.js</p>'
) + section('Education', GITAM + DEEKSHA + ACADEMY)


def main():
    with sync_playwright() as p:
        browser = p.chromium.launch()
        for name, title, cls, body in (('resume', 'Resume', 'one', ONE), ('resume-full', 'Full resume', 'full', FULL)):
            page_file = HERE / f'.{name}.html'
            page_file.write_text(f'<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Karunya Muddana – {title}</title>'
                                 f'<meta name="author" content="Karunya Muddana"><link rel="stylesheet" href="style.css"></head>'
                                 f'<body class="{cls}">{body}</body></html>', encoding='utf-8')
            page = browser.new_page()
            page.goto(page_file.resolve().as_uri())
            page.evaluate('document.fonts.ready')
            page.pdf(path=str(PUBLIC / f'{name}.pdf'), prefer_css_page_size=True, print_background=True)
            page.close()
            page_file.unlink()
        browser.close()


if __name__ == '__main__':
    main()
