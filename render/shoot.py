import sys, asyncio
from playwright.async_api import async_playwright
# usage: shoot.py out.png url width height [scrollY] [full] [mouse x,y]
async def main():
    out, url, w, h = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4])
    sy = int(sys.argv[5]) if len(sys.argv) > 5 else 0
    full = len(sys.argv) > 6 and sys.argv[6] == "full"
    mouse = sys.argv[7] if len(sys.argv) > 7 else ""
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox", "--use-gl=swiftshader", "--enable-unsafe-swiftshader"])
        pg = await b.new_page(viewport={"width": w, "height": h}, device_scale_factor=1)
        errs = []
        pg.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
        pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.goto(url, wait_until="networkidle", timeout=90000)
        await pg.wait_for_timeout(2500)
        if sy:
            await pg.evaluate(f"window.scrollTo(0,{sy})"); await pg.wait_for_timeout(1200)
        if mouse:
            x, y = [int(v) for v in mouse.split(",")]
            await pg.mouse.move(x - 40, y - 10); await pg.mouse.move(x, y); await pg.wait_for_timeout(500)
            await pg.evaluate(f"(()=>{{const m=document.createElement('div');m.style.cssText='position:fixed;left:{x-6}px;top:{y-6}px;width:12px;height:12px;border:1px solid red;border-radius:50%;z-index:9999;pointer-events:none';document.body.appendChild(m)}})()")
            await pg.wait_for_timeout(200)
        await pg.screenshot(path=out, full_page=full)
        sw = await pg.evaluate("document.documentElement.scrollWidth")
        print(out, "scrollWidth", sw, "errors", errs[:5])
        await b.close()
asyncio.run(main())
