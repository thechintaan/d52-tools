import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        pg = await b.new_page(viewport={"width":1103,"height":932})
        errs=[]; pg.on("console", lambda m: errs.append(m.text) if m.type=="error" else None)
        await pg.goto(__import__("sys").argv[1] if len(__import__("sys").argv)>1 else "http://localhost:4173/"); await pg.wait_for_timeout(1200)
        await pg.screenshot(path="./1-empty.png")
        f=pg.get_by_test_id("task-input-field")
        for t in ["design review deck","reply to recruiter"]:
            await f.fill(t); await f.press("Enter")
        await f.press("Enter"); await pg.wait_for_timeout(2200)
        line=pg.get_by_test_id("receipt-item-line").first
        bb=await line.bounding_box()
        await pg.mouse.move(bb["x"]+30,bb["y"]+bb["height"]/2); await pg.mouse.down()
        await pg.mouse.move(bb["x"]+bb["width"]-5,bb["y"]+bb["height"]/2,steps=10); await pg.mouse.up()
        await pg.wait_for_timeout(600)
        await pg.screenshot(path="./2-printed.png")
        print("done:", await pg.get_by_test_id("receipt-done").inner_text(), "errors:", errs)
        await b.close()
asyncio.run(main())
