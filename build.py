#!/usr/bin/env python3
"""Puts src/pages/*.html into src/layout.html and writes the site to public/.

Run it after changing anything in src/, then commit public/ too:
    python3 build.py
"""
import html, pathlib, re

SITE = 'https://routeboardapp.com'
REVIEW = True  # edit mode on the test site. False takes it off every page; then delete public/review.js
ORDER = ['made-to-fit', 'reps-day', 'for-owners', 'questions', 'about']
ROOT = pathlib.Path(__file__).parent
TAG = '<script src="/review.js" defer></script>'
# Visitor counts at routeboardapp.goatcounter.com and cloud.umami.is. No cookies, no IP addresses kept.
# Delete a line to drop that tool; empty string turns both off.
STATS = ('<script data-goatcounter="https://routeboardapp.goatcounter.com/count" async src="//gc.zgo.at/count.js"></script>\n'
         '<script defer src="https://cloud.umami.is/script.js" data-website-id="6d6a4da7-6e08-4b68-8121-b7963b06f651"></script>\n')
CTA = '''<section class="contact"><div class="wrap">
  <h2>Tell us what you want built</h2>
  <p>We'll show you a demo and send you a quote.</p>
  <a class="btn light" href="/contact/">Ask for a demo</a>
</div></section>
'''

pages = {}
for f in sorted((ROOT / 'src/pages').glob('*.html')):
    head, body = f.read_text().split('\n---\n', 1)
    meta = dict(line.split(': ', 1) for line in head.splitlines())
    pages[f.stem] = (meta, body.strip())

layout = (ROOT / 'src/layout.html').read_text()
logo = (ROOT / 'src/logo.html').read_text().strip()
urls = []
for name, (meta, body) in pages.items():
    nav = '\n'.join('    <a href="%s"%s>%s</a>' % (pages[n][0]['path'], ' aria-current="page"' if n == name else '', pages[n][0]['nav']) for n in ORDER)
    hidden = 'noindex' in meta
    out = layout
    for key, value in {
        'title': html.escape(meta['title']), 'description': html.escape(meta['description']),
        'robots': '<meta name="robots" content="noindex">' if hidden else '<link rel="canonical" href="%s%s">\n<meta property="og:url" content="%s%s">' % (SITE, meta['path'], SITE, meta['path']),
        'logo': logo, 'nav': nav, 'body': body, 'cta': '' if meta.get('cta') == 'no' else CTA,
        'script': STATS + ('<script src="/map.js" defer></script>\n' if 'id="map"' in body else '') + (TAG if REVIEW else ''),
    }.items():
        out = out.replace('{{%s}}' % key, value)
    out = re.sub(r'[ \t]*<!--.*?-->\n?', '', out, flags=re.S)  # notes stay in src/
    path = meta['path']
    target = ROOT / 'public' / (path.strip('/') + '/index.html' if path.endswith('/') and path != '/' else 'index.html' if path == '/' else path.strip('/'))
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_text(out)
    if not hidden:
        urls.append(SITE + path)
rows = [line.split('|') for line in (ROOT / 'src/customers.txt').read_text().splitlines() if '|' in line and not line.startswith('#')]
customers = '\n'.join('      <li><a href="https://%s.routeboardapp.com/login">%s</a></li>' % (a.strip(), html.escape(n.strip())) for n, a in sorted(rows))
(ROOT / 'public/signin/index.html').write_text((ROOT / 'src/signin.html').read_text().replace('{{customers}}', customers).replace('{{script}}', STATS + (TAG if REVIEW else '')))
(ROOT / 'public/sitemap.xml').write_text('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + ''.join('  <url><loc>%s</loc></url>\n' % u for u in sorted(urls, key=len)) + '</urlset>\n')
(ROOT / 'public/robots.txt').write_text('User-agent: *\nAllow: /\n\nSitemap: %s/sitemap.xml\n' % SITE)
print('Built', len(pages), 'pages')
