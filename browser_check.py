from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from playwright.sync_api import sync_playwright
import os, sys

class Handler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass

site = Path(__file__).resolve().parent / "docs"
external = os.environ.get("SITE_URL")
server = None
if not external:
    server = ThreadingHTTPServer(("127.0.0.1", 0), partial(Handler, directory=str(site)))
    Thread(target=server.serve_forever, daemon=True).start()
url = external or f"http://127.0.0.1:{server.server_port}/"
with sync_playwright() as p:
    launch = {"args": ["--no-sandbox", "--disable-dev-shm-usage"]}
    if os.environ.get("BROWSER_BIN"):
        launch["executable_path"] = os.environ["BROWSER_BIN"]
    browser = p.chromium.launch(**launch)
    for width in (320, 390, 768, 1440):
        page = browser.new_page(viewport={"width":width,"height":960})
        errors, requests = [], []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.on("request", lambda req: requests.append(req.url))
        response=page.goto(url,wait_until="networkidle")
        assert response and response.status==200, (width,response.status if response else None)
        for href in page.locator("a[href^='#']").evaluate_all("(ls)=>ls.map(l=>l.hash)"):
            assert page.evaluate("(hash) => Boolean(document.getElementById(hash.slice(1)))",href),href
        assert page.locator(".chapters details").count()==7
        assert page.locator(".architecture details").count()==5
        page.keyboard.press("Tab")
        assert page.locator(".skip").evaluate("(e)=>e===document.activeElement")
        page.keyboard.press("Enter")
        nav=page.get_by_role("navigation").get_by_role("link",name="架构")
        nav.click();assert page.evaluate("location.hash")== "#architecture"
        page.locator(".architecture details").nth(1).locator("summary").focus()
        page.keyboard.press("Enter")
        assert page.locator(".architecture details").nth(1).get_attribute("open") is not None
        page.goto(url+"#discovery")
        assert page.locator("details#discovery").get_attribute("open") is not None
        page.select_option("#memory-scenario","unknown")
        assert "未确认不更新" in page.locator("#memory-out").inner_text()
        page.select_option("#groups","1");page.fill("#days","50")
        assert "100/100" in page.locator("#rotation-out").inner_text()
        page.fill("#days","1");assert "3/100" in page.locator("#rotation-out").inner_text()
        page.fill("#people","103.5")
        assert "/103" in page.locator("#rotation-out").inner_text()
        page.uncheck("#has-note")
        assert "没有可引用" in page.locator("#context-out").inner_text()
        page.check("#has-shared");page.select_option("#style-bright","bright")
        assert "日落" in page.locator("#context-out").inner_text() and "欸" in page.locator("#context-out").inner_text()
        page.select_option("#ooda-scenario","withdraw")
        assert "不展示当前猜想" in page.locator("#ooda-out").inner_text()
        page.select_option("#stock-scenario","limit")
        assert "0 次" in page.locator("#stock-out").inner_text()
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth+1"),width
        assert not errors, errors
        from urllib.parse import urlsplit
        assert all(urlsplit(x).netloc==urlsplit(url).netloc for x in requests),requests
        if os.environ.get("CAPTURE") and width in (390,1440):
            page.goto(url);page.screenshot(path=str(site.parent/f"preview-{width}.png"))
        page.close()
        print(f"{width}px: navigation, keyboard, 5 labs, internal links, no overflow, no external requests")
    browser.close()
if server:
    server.shutdown()
