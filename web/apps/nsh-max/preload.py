# Adds modulepreload links to the packaged index.html for the small scripts NSH asks for one after another once its
# wasm has arrived (its player, its realm, the app's entry, the facades). They then download beside the wasm.
# They must be cacheable: NSH loads most of them again inside its own frame, which finds them in the HTTP cache.
import glob, os, sys
d = sys.argv[1]; rel = lambda p: os.path.relpath(p, d)
b, = glob.glob(d + '/browser.*')
early = [f'{b}/{n}.js' for n in ('runtime', 'page', 'rewrite', 'bootstrap', 'realm', 'loader')]
early += sorted(glob.glob(d + '/app.*.js') + glob.glob(d + '/facades/*.js'))
missing = [p for p in early if not os.path.exists(p)]
if missing: sys.exit(f'not in this NSH build: {missing}')
page = d + '/index.html'; s = open(page).read(); at = '<link rel="stylesheet" href="nsh-page.'
if s.count(at) != 1 or 'nsh-early' in s: sys.exit('index.html is not as expected')
s = s.replace(at, '<!-- nsh-early -->\n' + ''.join(f'<link rel="modulepreload" href="./{rel(p)}">\n' for p in early) + at)
open(page, 'w').write(s); print(len(early), 'scripts preloaded')
