# Builds the blog from ../blog/posts/*.md. Run: python -X utf8 build.py
# A new post: add a .md file there (date, picture) and a photo in img/<slug>.webp and img/<slug>-s.webp.
import html, pathlib, re, datetime

HERE = pathlib.Path(__file__).parent
POSTS = HERE.parent / 'blog' / 'posts'
SHORT = 220
CREDIT = {'life':'Kirochnaya Street 22, Artyom Svetlov, CC BY 4.0','frank':'Museum of everyday life of Soviet scientists, Andreykor, CC BY-SA 4.0','grammy':'Nine-storey block in Volgograd, LeAZ-1977, CC BY-SA 4.0','circle-back':'Milky Way over Assy-Turgen Observatory, Astrobond, CC BY-SA 4.0','caffeine':'Aurora and Perseids over Germany, Mindfl0w, CC BY 3.0'}  # posts up to this many characters are set large

def read(p):
    t = p.read_text(encoding='utf-8-sig')
    m = re.match(r'---\n(.*?)\n---\n(.*)', t, re.S)
    meta = dict(l.split(': ', 1) for l in m.group(1).splitlines())
    body = m.group(2).strip()
    slug = p.stem[11:]
    d = datetime.date.fromisoformat(meta['date'])
    first = re.split(r'(?<=[.?!])\s|\n| - ', body, 1)[0].strip()
    return dict(slug=slug, date=d, body=body, first=first, short=len(body) <= SHORT)

def nice(d):
    return f"{d.day} {d.strftime('%B')} {d.year}"

posts = sorted((read(p) for p in POSTS.glob('*.md')), key=lambda x: x['date'], reverse=True)

HEAD = '''<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex">
<title>{title}</title>
<link rel="preload" href="../fonts/lineal/Lineal-Regular.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="blog.css?v=2">
</head><body class="{cls}">
<header class="bar"><a class="mark" href="../">SanderSax</a>{nav}</header>
'''

def paras(body):
    return ''.join(f'<p>{html.escape(x).replace(chr(10), "<br>")}</p>' for x in re.split(r'\n\s*\n', body))

# index
rows = []
for i, p in enumerate(posts):
    line = p['first']
    rows.append(f'''<li><a href="{p['slug']}.html" data-pic="{p['slug']}">
<time datetime="{p['date']}">{nice(p['date'])}</time>
<span class="line">{html.escape(line).replace(chr(10), '<br>')}</span></a></li>''')
bgs = ''.join(f'<i class="pic" data-for="{p["slug"]}" style="--src:url(img/{p["slug"]}.webp);--src-s:url(img/{p["slug"]}-s.webp)"></i>' for p in posts)
idx = HEAD.format(title='SanderSax, blog', cls='index', nav='<a class="nav" href="../">Music</a>')
idx += f'''<div class="sky" aria-hidden="true">{bgs}</div>
<main><h1 class="hide">Blog</h1><ol class="posts">{''.join(rows)}</ol></main>
<footer class="credit">Photos from Wikimedia Commons: {'. '.join(CREDIT[p['slug']] for p in posts)}.</footer>
<script src="blog.js?v=1"></script>
</body></html>'''
(HERE / 'index.html').write_text(idx, encoding='utf-8')

# posts
for i, p in enumerate(posts):
    newer = posts[i - 1] if i > 0 else None
    older = posts[i + 1] if i + 1 < len(posts) else None
    def link(q, word, cls):
        if not q:
            return f'<span class="{cls}"></span>'
        return f'<a class="{cls}" href="{q["slug"]}.html"><small>{word}, {nice(q["date"])}</small><span>{html.escape(q["first"])}</span></a>'
    pg = HEAD.format(title=f'SanderSax, {nice(p["date"])}', cls='post', nav='<a class="nav" href="./">All posts</a>')
    pg += f'''<figure class="place" style="--src:url(img/{p['slug']}.webp);--src-s:url(img/{p['slug']}-s.webp)"></figure>
<main><article class="{'big' if p['short'] else 'long'}">
<time datetime="{p['date']}">{nice(p['date'])}</time>
<div class="text">{paras(p['body'])}</div>
</article>
<nav class="pn">{link(older, 'Older', 'older')}{link(newer, 'Newer', 'newer')}</nav></main>
<footer class="credit">Photo: {CREDIT[p['slug']]}, Wikimedia Commons.</footer>
</body></html>'''
    (HERE / f'{p["slug"]}.html').write_text(pg, encoding='utf-8')
print(len(posts), 'posts')
