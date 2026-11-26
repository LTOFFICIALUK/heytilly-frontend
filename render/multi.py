import asyncio, sys
from playwright.async_api import async_playwright
from PIL import Image
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox", "--use-gl=swiftshader", "--enable-unsafe-swiftshader"])
        # mobile chapter 3, mobile ask, mobile closing, mobile talk sheet
        pg = await b.new_page(viewport={"width": 390, "height": 844})
        errs=[]; pg.on("console", lambda m: errs.append(m.text) if m.type=="error" else None)
        await pg.goto("http://localhost:3102/", wait_until="networkidle"); await pg.wait_for_timeout(2500)
        await pg.evaluate("window.scrollTo(0, 1250)"); await pg.wait_for_timeout(1200); await pg.screenshot(path="/tmp/m1.png")
        await pg.evaluate("document.querySelector('#ask').scrollIntoView()"); await pg.wait_for_timeout(1800); await pg.screenshot(path="/tmp/m2.png")
        await pg.evaluate("document.querySelector('.closing').scrollIntoView()"); await pg.wait_for_timeout(1800); await pg.screenshot(path="/tmp/m3.png")
        await pg.click(".nav-cta"); await pg.wait_for_timeout(1800); await pg.screenshot(path="/tmp/m4.png")
        await pg.close()
        # desktop: talk sheet, mint colourway hero, cursor test on chapter 2 (no ringing)
        pg = await b.new_page(viewport={"width": 1440, "height": 900})
        pg.on("console", lambda m: errs.append(m.text) if m.type=="error" else None)
        await pg.goto("http://localhost:3102/", wait_until="networkidle"); await pg.wait_for_timeout(2500)
        await pg.evaluate("document.documentElement.dataset.cw='mint'"); await pg.wait_for_timeout(800); await pg.screenshot(path="/tmp/d1.png")
        await pg.click(".nav-cta"); await pg.wait_for_timeout(1800)
        await pg.fill("#talk-phone", "7700900123"); await pg.click(".sheet .check input"); await pg.click(".sheet .btn.block"); await pg.wait_for_timeout(1500)
        await pg.screenshot(path="/tmp/d2.png")
        await pg.keyboard.press("Escape")
        await pg.evaluate("window.scrollTo(0, 1000)"); await pg.wait_for_timeout(6000)
        for i,(x,y) in enumerate([(300,800),(1250,700)]):
            await pg.mouse.move(x-30,y); await pg.mouse.move(x,y); await pg.wait_for_timeout(400)
            await pg.screenshot(path=f"/tmp/c{i}.png")
            im=Image.open(f"/tmp/c{i}.png").crop((x-150,y-100,x+150,y+100)).resize((900,600))
            from PIL import ImageDraw
            d=ImageDraw.Draw(im); d.line((450-14,300,450+14,300),fill=(255,0,0)); d.line((450,300-14,450,300+14),fill=(255,0,0))
            im.save(f"/tmp/c{i}.png")
        print(errs[:5])
        await b.close()
asyncio.run(main())
for name, files in (("/tmp/msheet.png", ["/tmp/m1.png","/tmp/m2.png","/tmp/m3.png","/tmp/m4.png"]),):
    ims=[Image.open(f) for f in files]; s=Image.new("RGB",(400*len(ims),844),(40,0,40))
    for i,im in enumerate(ims): s.paste(im,(i*400,0))
    s.save(name)
s=Image.new("RGB",(1810,600),(40,0,40)); s.paste(Image.open("/tmp/c0.png"),(0,0)); s.paste(Image.open("/tmp/c1.png"),(910,0)); s.save("/tmp/csheet.png")
