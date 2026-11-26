# Renders the 1200x630 social card from the live hero (real coins, de-duplicated). Usage: og.py <site url> <out.png>
import sys, asyncio
from playwright.async_api import async_playwright
url, out = sys.argv[1], sys.argv[2]
CSS = """
.nav,.tabbar,.hero-note,.cta-row,.foot{display:none!important}
.call{margin-top:0!important}
.stage{height:630px!important;min-height:0!important}
.stage>.device{--dh:760px!important;top:-9%!important;left:calc(69% - 760px*0.652)!important}
.chapter-hero{min-height:630px!important;padding:0 0 0 64px!important;gap:20px!important;justify-content:center!important}
.chapter-hero h1{font-size:76px!important}
.chapter-hero .lede{font-size:23px!important;max-width:19em!important;color:#c9c9d1!important}
.og-brand{display:flex;align-items:center;gap:12px;color:#fff;margin-bottom:10px}
.tok-text{display:none!important}
*{animation-play-state:paused!important}
"""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox", "--use-gl=swiftshader", "--enable-unsafe-swiftshader"])
        pg = await b.new_page(viewport={"width": 1200, "height": 630}, device_scale_factor=1)
        await pg.goto(url, wait_until="networkidle"); await pg.wait_for_timeout(2500)
        await pg.add_style_tag(content=CSS)
        await pg.evaluate("""() => { const b = document.querySelector('.nav .brand').cloneNode(true); b.className = 'og-brand'; b.innerHTML = b.innerHTML.replaceAll('heymia-', 'ogmark-'); b.querySelectorAll('svg').forEach((s, i) => { s.setAttribute('height', i ? 26 : 38); s.setAttribute('width', i ? '' : 38); if (i) s.removeAttribute('width') }); document.querySelector('.chapter-hero').prepend(b) }""")
        await pg.wait_for_timeout(1500)
        await pg.screenshot(path=out, clip={"x": 0, "y": 0, "width": 1200, "height": 630})
        await b.close()
asyncio.run(main())
