# Builds the SanderSax blog from posts/*.md.
#   ../blog-a  "Block": every post is a real lit window in one night tower, newest highest.
#   ../blog-b  "Night pages": every post sits on its own real night photograph.
# Write a post: save posts/YYYY-MM-DD-name.md with "date:" and optional "picture:" (window, river, city, trees, path) between --- lines,
# then run:  python -X utf8 build_blog.py
import html, os, re, datetime, shutil, json

HERE = os.path.dirname(os.path.abspath(__file__))
POSTS = os.path.join(HERE, 'posts')
MONTHS = 'January February March April May June July August September October November December'.split()
CROP = 0.66  # tower.webp keeps the top 66 % of the original photo
WINDOWS = [w for w in json.load(open(os.path.join(HERE, 'windows.json'), encoding='utf-8')) if w[2] >= 1.6]
CREDITS = json.load(open(os.path.join(HERE, 'pictures.json'), encoding='utf-8'))
ORDER = ['window', 'river', 'city', 'trees', 'path']


def read_posts():
    out = []
    for name in sorted(os.listdir(POSTS)):
        if not name.endswith('.md'):
            continue
        raw = open(os.path.join(POSTS, name), encoding='utf-8-sig').read().replace('\r\n', '\n')
        meta, body = {}, raw
        m = re.match(r'---\n(.*?)\n---\n?(.*)', raw, re.S)
        if m:
            for line in m.group(1).split('\n'):
                if ':' in line:
                    k, v = line.split(':', 1)
                    meta[k.strip()] = v.strip()
            body = m.group(2)
        paras = [p.strip() for p in re.split(r'\n\s*\n', body.strip()) if p.strip()]
        d = datetime.date.fromisoformat(meta.get('date', name[:10]))
        slug = re.sub(r'^\d{4}-\d{2}-\d{2}-', '', name[:-3])
        out.append(dict(slug=slug, date=d, title=meta.get('title', ''), picture=meta.get('picture', ''), paras=paras))
    out.sort(key=lambda p: p['date'], reverse=True)
    for i, p in enumerate(out):
        p['win'] = WINDOWS[i] if i < len(WINDOWS) else None
        if p['picture'] not in ORDER:
            p['picture'] = ORDER[i % len(ORDER)]
    return out


def nice_date(d):
    return f'{d.day} {MONTHS[d.month - 1]} {d.year}'


def esc(s):
    return html.escape(s, quote=True)


def para_html(p):
    return '<p>' + '<br>'.join(esc(x) for x in p.split('\n')) + '</p>'


def size_class(post):
    n = sum(len(p) for p in post['paras'])
    return 'big' if n <= 70 else 'mid' if n <= 300 else 'long'


def first_line(post, limit=72):
    s = post['title'] or post['paras'][0].split('\n')[0]
    return s if len(s) <= limit else s[:limit].rsplit(' ', 1)[0] + '…'


def credit(key):
    c = CREDITS[key]
    t = re.sub(r'^File:', '', c['title'] or '')
    t = re.sub(r'\.(jpe?g|png)$', '', t, flags=re.I)
    return f'<a href="{esc(c["page"])}">{esc(t)}</a>, {esc(c["author"] or "")}, {esc(c["licence"] or "")}'


def head(title, body, where, extra=''):
    return f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow">
<title>{esc(title)}</title>
<link rel="preload" href="../fonts/lineal/Lineal-Medium.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="blog.css">
{extra}</head>
<body class="{body}">
<header class="mast"><a class="name" href="../index.html">SanderSax</a><span class="where">{where}</span></header>
'''


def foot(credits):
    return f'''<footer class="foot"><a class="back" href="../index.html">Back to the music</a><p class="credit">Photographs: {credits}</p></footer>
</body>
</html>
'''


def win_style(w):
    x, y, ww, hh = w
    return f'left:{x}%;top:{y / CROP:.2f}%;width:{ww}%;height:{hh / CROP:.2f}%'


def tower(posts, current=None, link=lambda p: f'{p["slug"]}.html'):
    wins = []
    for p in posts:
        if not p['win']:
            continue
        cls = 'win on' if current is p else 'win'
        wins.append(f'<a class="{cls}" data-slug="{p["slug"]}" href="{link(p)}" style="{win_style(p["win"])}" aria-label="{esc(nice_date(p["date"]))}"><span>{esc(nice_date(p["date"]))}</span></a>')
    return ('<div class="tower"><div class="frame"><img src="pictures/tower.webp" alt="A panel tower at night with some windows lit" width="2000" height="1760">'
            + ''.join(wins) + '</div></div>')


def build_a(posts, out):
    doc = [head('Blog, SanderSax', 'a index', 'Blog')]
    doc.append('<div class="split">')
    doc.append(tower(posts))
    doc.append('<main class="rows"><ol>')
    for p in posts:
        doc.append(f'<li><a href="{p["slug"]}.html" data-slug="{p["slug"]}"><time datetime="{p["date"].isoformat()}">{nice_date(p["date"])}</time><span class="line">{esc(first_line(p))}</span></a></li>')
    doc.append('</ol></main></div>')
    doc.append('<script src="blog.js"></script>')
    doc.append(foot(credit('tower')))
    open(os.path.join(out, 'index.html'), 'w', encoding='utf-8').write('\n'.join(doc))
    for i, p in enumerate(posts):
        newer = posts[i - 1] if i > 0 else None
        older = posts[i + 1] if i + 1 < len(posts) else None
        d = [head(f'{first_line(p, 60)}, SanderSax', 'a entry', '<a href="index.html">Blog</a>')]
        d.append('<div class="split">')
        d.append(tower(posts, current=p))
        d.append(f'<main class="entry {size_class(p)}"><time datetime="{p["date"].isoformat()}">{nice_date(p["date"])}</time>')
        if p['title']:
            d.append(f'<h1>{esc(p["title"])}</h1>')
        d.append('<div class="text">' + ''.join(para_html(x) for x in p['paras']) + '</div>')
        nav = []
        if newer:
            nav.append(f'<a href="{newer["slug"]}.html"><small>One floor up</small>{esc(first_line(newer, 60))}</a>')
        if older:
            nav.append(f'<a href="{older["slug"]}.html"><small>One floor down</small>{esc(first_line(older, 60))}</a>')
        d.append('<nav class="turn">' + ''.join(nav) + '</nav></main></div>')
        d.append('<script src="blog.js"></script>')
        d.append(foot(credit('tower')))
        open(os.path.join(out, f'{p["slug"]}.html'), 'w', encoding='utf-8').write('\n'.join(d))


def build_b(posts, out):
    used = sorted({p['picture'] for p in posts}, key=ORDER.index)
    doc = [head('Blog, SanderSax', 'b index', 'Blog')]
    doc.append('<main class="night">')
    for i, p in enumerate(posts):
        load = 'eager' if i == 0 else 'lazy'
        doc.append(f'<a class="page {size_class(p)}" href="{p["slug"]}.html"><img src="pictures/{p["picture"]}.webp" alt="" loading="{load}">'
                   f'<span class="words"><time datetime="{p["date"].isoformat()}">{nice_date(p["date"])}</time><span class="line">{esc(first_line(p))}</span></span></a>')
    doc.append('</main>')
    doc.append(foot('; '.join(credit(k) for k in used)))
    open(os.path.join(out, 'index.html'), 'w', encoding='utf-8').write('\n'.join(doc))
    for i, p in enumerate(posts):
        older = posts[i + 1] if i + 1 < len(posts) else posts[0]
        d = [head(f'{first_line(p, 60)}, SanderSax', 'b entry', '<a href="index.html">Blog</a>')]
        d.append(f'<figure class="hero"><img src="pictures/{p["picture"]}.webp" alt=""><time datetime="{p["date"].isoformat()}">{nice_date(p["date"])}</time></figure>')
        d.append(f'<main class="entry {size_class(p)}">')
        if p['title']:
            d.append(f'<h1>{esc(p["title"])}</h1>')
        d.append('<div class="text">' + ''.join(para_html(x) for x in p['paras']) + '</div></main>')
        d.append(f'<a class="page next {size_class(older)}" href="{older["slug"]}.html"><img src="pictures/{older["picture"]}.webp" alt="" loading="lazy">'
                 f'<span class="words"><time datetime="{older["date"].isoformat()}">{nice_date(older["date"])}</time><span class="line">{esc(first_line(older))}</span></span></a>')
        d.append(foot('; '.join(credit(k) for k in sorted({p['picture'], older['picture']}, key=ORDER.index))))
        open(os.path.join(out, f'{p["slug"]}.html'), 'w', encoding='utf-8').write('\n'.join(d))


def main():
    posts = read_posts()
    base = open(os.path.join(HERE, 'base.css'), encoding='utf-8').read()
    for name, fn, pics in (('blog-a', build_a, ['tower']), ('blog-b', build_b, ORDER)):
        out = os.path.join(HERE, '..', name)
        shutil.rmtree(out, ignore_errors=True)
        os.makedirs(os.path.join(out, 'pictures'))
        fn(posts, out)
        open(os.path.join(out, 'blog.css'), 'w', encoding='utf-8').write(base + open(os.path.join(HERE, name[-1] + '.css'), encoding='utf-8').read())
        js = os.path.join(HERE, name[-1] + '.js')
        if os.path.exists(js):
            shutil.copy(js, os.path.join(out, 'blog.js'))
        for k in pics:
            for suf in ('', '-s'):
                f = os.path.join(HERE, 'pictures', f'{k}{suf}.webp')
                if os.path.exists(f):
                    shutil.copy(f, os.path.join(out, 'pictures'))
        print(name, len(posts), 'entries')


if __name__ == '__main__':
    main()
