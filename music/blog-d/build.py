# Builds the blog from ../blog/posts/*.md. Run: python -X utf8 build.py
# A new post: add a .md file there with a date line. It gets the next light from LIGHTS on its own.
import html, pathlib, re, datetime

HERE = pathlib.Path(__file__).parent
POSTS = HERE.parent / 'blog' / 'posts'
SHORT = 300  # posts up to this many characters are set large

# Frames from the hub's own night footage (set_p.mp4): file, focus x, focus y, zoom
LIGHTS = [
    ('l1', .56, .48, 1.0),  # burning eclipse ring
    ('l7', .62, .62, 1.0),  # sparks
    ('l4', .50, .45, 1.3),  # thin crescent
    ('l8', .62, .50, 1.0),  # lamp and lightning
    ('l2', .22, .64, 1.0),  # flare
    ('l5', .68, .45, 1.0),  # fog lamp
    ('l6', .50, .50, 1.9),  # blood moon
]

def read(p):
    t = p.read_text(encoding='utf-8-sig')
    m = re.match(r'---\n(.*?)\n---\n(.*)', t, re.S)
    meta = dict(l.split(': ', 1) for l in m.group(1).splitlines())
    body = m.group(2).strip()
    d = datetime.date.fromisoformat(meta['date'])
    first = re.split(r'(?<=[.?!])\s|\n| - ', body, 1)[0].strip()
    return dict(slug=p.stem[11:], date=d, body=body, first=first, short=len(body) <= SHORT)

def nice(d):
    return f"{d.day} {d.strftime('%B')} {d.year}"

oldest_first = sorted((read(p) for p in POSTS.glob('*.md')), key=lambda x: x['date'])
for i, p in enumerate(oldest_first):  # a post keeps its light when newer posts arrive
    p['light'] = LIGHTS[i % len(LIGHTS)]
posts = oldest_first[::-1]

def canvas(p, cls='light'):
    f, x, y, z = p['light']
    return (f'<canvas class="{cls}" aria-hidden="true" data-src="light/{f}.webp" '
            f'data-x="{x}" data-y="{y}" data-z="{z}"></canvas>')

def esc(s):
    return html.escape(s).replace('\n', '<br>')

HEAD = '''<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="robots" content="noindex">
<meta name="theme-color" content="#0d0b0b">
<title>{title}</title>
<link rel="icon" href="data:,">
<link rel="preload" href="../fonts/Lineal-Regular.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="blog.css?v=1">
<script defer src="blog.js?v=1"></script>
</head><body class="{cls}">
<header class="bar"><a class="logo" href="../">SanderSax</a>{nav}</header>
'''
FOOT = ('<footer class="credit">The light in every button is cut from the night footage on '
        '<a href="../">the music page</a>, sources in <a href="../CREDITS.txt">CREDITS.txt</a>.</footer>\n'
        '</body></html>')

def paras(body):
    return ''.join(f'<p>{esc(x)}</p>' for x in re.split(r'\n\s*\n', body))

# index
rows = []
for p in posts:
    n = len(p['body'])
    rows.append(f'''<li><a class="post" href="{p['slug']}.html" style="--n:{min(n, 1400)}">
{canvas(p)}<span class="words"><time datetime="{p['date']}">{nice(p['date'])}</time>
<span class="line">{esc(p['first'])}</span></span></a></li>''')
idx = HEAD.format(title='SanderSax, blog', cls='index', nav='<a class="nav" href="../">Music</a>')
idx += f'''<main><h1>Blog</h1><ol class="posts">{''.join(rows)}</ol></main>
{FOOT}'''
(HERE / 'index.html').write_text(idx, encoding='utf-8')

# posts
for i, p in enumerate(posts):
    newer = posts[i - 1] if i > 0 else None
    older = posts[i + 1] if i + 1 < len(posts) else None
    def link(q, word, cls):
        if not q:
            return ''
        return (f'<a class="post {cls}" href="{q["slug"]}.html">{canvas(q)}'
                f'<span class="words"><span class="dir">{word}</span>'
                f'<span class="line">{esc(q["first"])}</span></span></a>')
    pg = HEAD.format(title=f'SanderSax, {nice(p["date"])}', cls='page', nav='<a class="nav" href="./">All posts</a>')
    pg += f'''<main><article class="{'big' if p['short'] else 'long'}">
{canvas(p, 'light head')}
<time datetime="{p['date']}">{nice(p['date'])}</time>
<div class="text">{paras(p['body'])}</div>
</article>
<nav class="pn" aria-label="More posts">{link(older, 'Older', 'older')}{link(newer, 'Newer', 'newer')}</nav></main>
{FOOT}'''
    (HERE / f'{p["slug"]}.html').write_text(pg, encoding='utf-8')
print(len(posts), 'posts')
