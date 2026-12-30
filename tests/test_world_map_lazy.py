#!/usr/bin/env python3
"""Headless Chromium regression tests for on-demand world map loading."""

import http.server
import os
import socketserver
import threading
import unittest
from playwright.sync_api import sync_playwright

REPO_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MAP_ASSETS = {"globe.js", "world.js", "relief.js", "relief/0.webp"}
MAP_SCRIPTS = {"globe.js", "world.js", "relief.js"}

INSTRUMENT_SCRIPT = """
window.__testMetrics = {
  path2dCount: 0,
  path2dStrokes: 0,
};
const OrigPath2D = window.Path2D;
window.Path2D = function(...args) {
  window.__testMetrics.path2dCount++;
  return new OrigPath2D(...args);
};
window.Path2D.prototype = OrigPath2D.prototype;

const origStroke = CanvasRenderingContext2D.prototype.stroke;
CanvasRenderingContext2D.prototype.stroke = function(...args) {
  if (args[0] instanceof OrigPath2D) {
    window.__testMetrics.path2dStrokes++;
  }
  return origStroke.apply(this, args);
};
"""


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=REPO_DIR, **kwargs)

    def log_message(self, format, *args):
        pass


class WorldMapLazyTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.httpd = socketserver.TCPServer(("127.0.0.1", 0), QuietHandler)
        cls.port = cls.httpd.server_address[1]
        cls.base_url = f"http://127.0.0.1:{cls.port}"
        cls.server_thread = threading.Thread(target=cls.httpd.serve_forever, daemon=True)
        cls.server_thread.start()
        cls.pw = sync_playwright().start()
        cls.browser = cls.pw.chromium.launch(headless=True)

    @classmethod
    def tearDownClass(cls):
        cls.browser.close()
        cls.pw.stop()
        cls.httpd.shutdown()
        cls.httpd.server_close()

    def _new_page(self):
        context = self.browser.new_context(viewport={"width": 1280, "height": 800})
        page = context.new_page()
        page.add_init_script(INSTRUMENT_SCRIPT)
        page.route("https://fonts.googleapis.com/**", lambda route: route.fulfill(status=200, content_type="text/css", body=""))
        page.route("https://fonts.gstatic.com/**", lambda route: route.fulfill(status=200, body=b""))
        errors = []
        page.on("pageerror", lambda err: errors.append(f"pageerror: {err}"))
        page.on("console", lambda msg: errors.append(f"console.{msg.type}: {msg.text}") if msg.type == "error" else None)
        requests = []

        def on_request(req):
            if req.url.startswith(self.base_url + "/"):
                rel = req.url[len(self.base_url) + 1:].split("?")[0]
                requests.append(rel)

        page.on("request", on_request)
        return context, page, requests, errors

    def test_non_map_routes_skip_world_map_assets_and_paints(self):
        routes = [
            "/",
            "/#song-80448dd90fa0bd54a1",
            "/#artist-slowdive",
        ]
        for route in routes:
            with self.subTest(route=route):
                context, page, requests, errors = self._new_page()
                try:
                    page.goto(self.base_url + route, wait_until="networkidle")
                    page.evaluate("() => document.fonts.ready")
                    page.wait_for_timeout(300)

                    fetched_map = [r for r in requests if r in MAP_ASSETS]
                    self.assertEqual(fetched_map, [], f"Unexpected map requests on {route}: {fetched_map}")

                    metrics = page.evaluate("() => window.__testMetrics")
                    self.assertEqual(metrics["path2dCount"], 0, f"Expected 0 Path2D constructions on {route}")
                    self.assertEqual(metrics["path2dStrokes"], 0, f"Expected 0 Path2D strokes on {route}")
                    self.assertEqual(errors, [], f"Console/page errors on {route}: {errors}")
                finally:
                    context.close()

    def test_world_route_loads_once_and_builds_outlines_lazily(self):
        context, page, requests, errors = self._new_page()
        try:
            page.goto(self.base_url + "/", wait_until="networkidle")
            self.assertEqual([r for r in requests if r in MAP_ASSETS], [])

            # Navigate to #world
            page.click("#toWorld")
            page.wait_for_function("() => window.__testMetrics.path2dStrokes > 0", timeout=10000)
            page.wait_for_timeout(400)

            for script in MAP_SCRIPTS:
                self.assertEqual(requests.count(script), 1, f"{script} should load exactly once")
            self.assertGreaterEqual(requests.count("relief/0.webp"), 1)

            # Default zoom builds only rough (land + borders = 2 Path2D instances)
            metrics_default = page.evaluate("() => window.__testMetrics")
            self.assertEqual(metrics_default["path2dCount"], 2, "Default #world zoom should only build rough outline")

            # Places sidebar is populated
            self.assertGreater(page.locator("#places .towns a").count(), 10)

            # Hover city link (tests globe.hint)
            page.locator("#places .towns a").first.hover()
            page.wait_for_timeout(150)

            # Fullscreen toggle (#gwide is visible at viewport < 1000px)
            page.set_viewport_size({"width": 800, "height": 800})
            page.click("#gwide")
            self.assertTrue(page.locator("#globeBox").evaluate("el => el.classList.contains('full')"))
            page.keyboard.press("Escape")
            self.assertFalse(page.locator("#globeBox").evaluate("el => el.classList.contains('full')"))
            page.set_viewport_size({"width": 1280, "height": 800})

            # Language switch while on #world
            page.click("button[data-lang='en']")
            page.wait_for_timeout(150)
            self.assertEqual(page.locator("#where").inner_text(), "World map")

            # Zoom in until cam.k * d >= 3600 to trigger exact outline construction
            for _ in range(5):
                page.click("#gin")
                page.wait_for_timeout(550)

            metrics_zoomed = page.evaluate("() => window.__testMetrics")
            self.assertEqual(metrics_zoomed["path2dCount"], 4, "Zooming to cam.k * d >= 3600 should build exact outline once")

            # Zooming again should not rebuild exact
            page.click("#gin")
            page.wait_for_timeout(550)
            self.assertEqual(page.evaluate("() => window.__testMetrics.path2dCount"), 4)

            # Reset to whole map
            page.click("#gwhole")
            page.wait_for_timeout(550)

            # Navigate to a #place-* route and verify scripts are not re-fetched
            page.locator("#places .towns a").first.click()
            page.wait_for_timeout(300)
            for script in MAP_SCRIPTS:
                self.assertEqual(requests.count(script), 1, f"{script} should still only have loaded once")

            self.assertEqual(errors, [], f"Console/page errors: {errors}")
        finally:
            context.close()

    def test_blocked_script_shows_retry_and_recovers_without_reload(self):
        context, page, requests, errors = self._new_page()
        block_world = {"blocked": True}

        def handle_world(route):
            if block_world["blocked"]:
                route.abort("failed")
            else:
                route.continue_()

        page.route("**/world.js", handle_world)
        try:
            page.goto(self.base_url + "/#world", wait_until="domcontentloaded")
            page.wait_for_selector("#gmsg:not([hidden]) button", timeout=10000)

            # Sidebar remains populated and clickable
            self.assertGreater(page.locator("#places .towns a").count(), 10)

            # Hovering #places and clicking globe buttons before init must not throw
            page.locator("#places .towns a").first.hover()
            page.click("#gin")
            page.click("#gout")
            page.click("#gwhole")
            page.wait_for_timeout(150)

            # Clear expected network error console message from aborted world.js
            js_errors = [e for e in errors if "ERR_FAILED" not in e and "net::" not in e and "Failed to load resource" not in e]
            self.assertEqual(js_errors, [], f"Unexpected JS errors while globe failed to load: {js_errors}")
            errors.clear()

            # Unblock world.js and click retry
            block_world["blocked"] = False
            globe_before = requests.count("globe.js")
            relief_before = requests.count("relief.js")
            world_before = requests.count("world.js")

            page.click("#gmsg button")
            page.wait_for_function("() => window.__testMetrics.path2dStrokes > 0", timeout=10000)
            page.wait_for_timeout(300)

            self.assertTrue(page.locator("#gmsg").is_hidden(), "Error message should hide after retry succeeds")
            self.assertEqual(requests.count("globe.js"), globe_before, "globe.js should not be reloaded on retry")
            self.assertEqual(requests.count("relief.js"), relief_before, "relief.js should not be reloaded on retry")
            self.assertEqual(requests.count("world.js"), world_before + 1, "Only failed world.js should be reloaded on retry")
            self.assertEqual(errors, [], f"Console/page errors after retry: {errors}")
        finally:
            context.close()

    def test_rapid_navigation_away_cancels_stale_world_update(self):
        context, page, requests, errors = self._new_page()
        gate = threading.Event()

        def delay_world(route):
            gate.wait(timeout=5)
            route.continue_()

        page.route("**/world.js", delay_world)
        try:
            page.goto(self.base_url + "/", wait_until="networkidle")
            # Start navigating to #world, then immediately navigate back to home
            page.click("#toWorld")
            page.wait_for_timeout(100)
            page.click(".brand")
            page.wait_for_timeout(100)
            # Release delayed world.js
            gate.set()
            page.wait_for_timeout(400)

            self.assertTrue(page.locator("#earth").is_hidden(), "#earth should remain hidden after navigating home")
            self.assertTrue(page.evaluate("() => document.body.classList.contains('home')"))
            self.assertEqual(errors, [], f"Console/page errors on rapid navigation: {errors}")
        finally:
            gate.set()
            context.close()


if __name__ == "__main__":
    unittest.main(verbosity=2)
