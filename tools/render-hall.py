"""Renders the hall in headless Chromium (SwiftShader) and writes WebP files into public/.
usage: python3 tools/render-hall.py wide|plate   (run `node tools/render-hall.mjs <mode> /tmp/hall.html` first)"""
import asyncio, base64, sys, time
from playwright.async_api import async_playwright
from PIL import Image
mode = sys.argv[1]
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"])
        pg = await b.new_page(viewport={"width": 800, "height": 600})
        await pg.goto("file:///tmp/hall.html"); t0 = time.time()
        while True:
            t = await pg.title()
            if t.startswith('DONE') or t.startswith('ERR') or time.time() - t0 > 1500: break
            await pg.wait_for_timeout(3000)
        print(t[:300], round(time.time() - t0), 's')
        W, H = await pg.evaluate("[c.width,c.height]")
        raw = bytearray()
        for y0 in range(0, H, 250):
            h = min(250, H - y0)
            raw += base64.b64decode(await pg.evaluate(f"strip({y0},{h})"))
        await b.close()
    im = Image.frombytes('RGBA', (W, H), bytes(raw)).transpose(Image.FLIP_TOP_BOTTOM)
    im.save('/tmp/hall-full.png')
    if mode == 'plate':
        im.convert('RGB').save('public/plate-lite.webp', quality=84, method=6)
    else:
        # colour and floor reflectivity ship as separate files: browsers decode images premultiplied,
        # which would wipe the colour wherever the reflectivity (alpha) is zero
        rgb = im.convert('RGB')
        rgb.save('public/hall-wide.webp', quality=97, method=6)
        rgb.resize((2560, 1600), Image.LANCZOS).save('public/hall-wide-s.webp', quality=97, method=6)
        im.getchannel('A').resize((1100, 688), Image.LANCZOS).save('public/hall-refl.webp', quality=90, method=6)
asyncio.run(main())
