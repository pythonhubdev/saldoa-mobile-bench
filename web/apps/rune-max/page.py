"""Finish Rune's static folder: the app's page (Rune's generated one preloads nothing) and the WOFF2 fonts.
  python3 page.py <web-build.sh output>"""
import json, pathlib, re, shutil, sys
out = pathlib.Path(sys.argv[1])
here = pathlib.Path(__file__).resolve().parent
page = (out / "index.html").read_text()
js = re.search(r"from '(\./app\.js[^']*)'", page).group(1)
wasm = re.search(r"module_or_path: '([^']+)'", page).group(1)
for f in list(out.glob("*.d.ts")) + [out / "assets.json"]: f.unlink(missing_ok=True)
shutil.copytree(here / "../tanstack-max/public/fonts", out / "fonts", dirs_exist_ok=True)   # the max builds' font subset
# Every script app.js imports, by the exact URL it imports it with, so nothing is fetched twice.
app = (out / "app.js").read_text()
mods = [js] + list(dict.fromkeys(re.findall(r"""from\s*["'](\./snippets/[^"']+)["']""", app)))
# What Welcome draws (WELCOME_FONTS in src/lib.rs). Rune fetches the files itself, so they are preloaded as fetches.
fonts = ["Geist-Regular", "Geist-Medium", "SourceSerif4Display-Regular", "SourceSerif4Display-It", "SaldoaIcons"]
head = "\n".join([f'<link rel="preload" as="fetch" href="{wasm}" crossorigin>'] + [f'<link rel="modulepreload" href="{m}">' for m in mods]
                 + [f'<link rel="preload" as="fetch" href="fonts/{f}.woff2" crossorigin>' for f in fonts])
(out / "index.html").write_text(f"""<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>Saldoa</title>
{head}
<style>html,body{{margin:0;width:100%;height:100%;overflow:hidden;overscroll-behavior:none;touch-action:pinch-zoom;background:#F1EFE7}}</style>
<script type="module">
import init from '{js}';
await init({{ module_or_path: '{wasm}' }});
</script>
</html>
""")
print(len(mods), "scripts and", len(fonts), "fonts preloaded")
