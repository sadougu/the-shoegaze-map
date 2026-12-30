#!/usr/bin/env python3
"""Automated regression tests for lazy-loading songs.js on demand."""

import http.server
import os
import re
import socketserver
import threading
import unittest

from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


class StaticHandler(http.server.SimpleHTTPRequestHandler):
    songs_gate = None

    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=ROOT, **kwargs)

    def log_message(self, format, *args):
        pass

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def do_GET(self):
        if self.path.split("?")[0] == "/songs.js" and self.songs_gate is not None:
            self.songs_gate.wait(timeout=10)
        super().do_GET()


class ThreadingTCPServer(socketserver.ThreadingMixIn, socketserver.TCPServer):
    allow_reuse_address = True


class LazyLoadSongsTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.server = ThreadingTCPServer(("127.0.0.1", 0), StaticHandler)
        cls.port = cls.server.server_address[1]
        cls.base_url = f"http://127.0.0.1:{cls.port}/"
        cls.thread = threading.Thread(target=cls.server.serve_forever, daemon=True)
        cls.thread.start()
        cls.pw = sync_playwright().start()
        cls.browser = cls.pw.chromium.launch(headless=True)

    @classmethod
    def tearDownClass(cls):
        cls.browser.close()
        cls.pw.stop()
        cls.server.shutdown()
        cls.server.server_close()

    def _new_page(self):
        ctx = self.browser.new_context(viewport={"width": 1280, "height": 900})
        page = ctx.new_page()
        page.route(
            "https://fonts.googleapis.com/**",
            lambda r: r.fulfill(status=200, content_type="text/css", body=""),
        )
        page.route(
            "https://fonts.gstatic.com/**",
            lambda r: r.fulfill(status=200, content_type="font/woff2", body=b""),
        )
        errors = []
        songs_reqs = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
        page.on("request", lambda r: songs_reqs.append(r.url) if r.url.endswith("/songs.js") else None)
        return ctx, page, errors, songs_reqs

    def test_01_index_html_has_no_sync_songs_script(self):
        with open(os.path.join(ROOT, "index.html"), "r", encoding="utf-8") as f:
            html = f.read()
        self.assertIsNone(
            re.search(r'<script\b[^>]*\bsrc\s*=\s*["\']songs\.js["\']', html, re.I),
            "index.html must not contain a synchronous <script src=\"songs.js\"> tag",
        )

    def test_02_home_load_skips_songs_js_and_renders_samples_and_stats(self):
        ctx, page, errors, songs_reqs = self._new_page()
        try:
            page.goto(self.base_url, wait_until="load")
            page.wait_for_timeout(300)
            self.assertEqual(songs_reqs, [], "Home load must not fetch songs.js")
            self.assertEqual(errors, [], f"Console/page errors on home: {errors}")

            samples = page.locator("#samples a")
            self.assertEqual(samples.count(), 4)
            texts = [samples.nth(i).inner_text() for i in range(4)]
            self.assertIn("Alison", texts[0])
            self.assertIn("Slowdive", texts[0])
            self.assertIn("only shallow", texts[1])
            self.assertIn("Fade Into You", texts[2])
            self.assertIn("1999", texts[3])

            self.assertEqual(page.locator("#nSongs").inner_text(), "23,371")
            self.assertEqual(page.locator("#nBands").inner_text(), "419")
            self.assertEqual(page.locator("#nDirect").inner_text(), "17,690")
            self.assertTrue(int(page.locator("#nPlaces").inner_text()) > 0)
            self.assertTrue(page.locator("#sky").is_visible())
        finally:
            ctx.close()

    def test_03_world_and_place_load_skip_songs_js(self):
        ctx, page, errors, songs_reqs = self._new_page()
        try:
            page.goto(self.base_url + "#world", wait_until="load")
            page.wait_for_timeout(300)
            self.assertEqual(songs_reqs, [], "#world must not fetch songs.js")
            self.assertEqual(errors, [], f"Console/page errors on #world: {errors}")
            self.assertTrue(page.locator("#globe").is_visible())
            self.assertTrue(page.locator("#places .land").count() > 0)

            first_place_href = page.locator("#places .towns a").first.get_attribute("href")
            page.goto(self.base_url + first_place_href, wait_until="load")
            page.wait_for_timeout(200)
            self.assertEqual(songs_reqs, [], "#place-* must not fetch songs.js")
            self.assertEqual(errors, [], f"Console/page errors on #place-*: {errors}")
        finally:
            ctx.close()

    def test_04_search_shows_artists_immediately_and_loads_songs_once(self):
        ctx, page, errors, songs_reqs = self._new_page()
        gate = threading.Event()
        StaticHandler.songs_gate = gate
        try:
            page.goto(self.base_url, wait_until="load")
            self.assertEqual(songs_reqs, [])

            page.locator("#q").fill("Slowdive")
            # Artist match and loading indicator should appear immediately while songs.js is held.
            page.wait_for_selector("#hits .bands [role=option]", timeout=3000)
            self.assertIn("Slowdive", page.locator("#hits .bands [role=option]").first.inner_text())
            self.assertTrue(page.locator("#hits .none").is_visible())

            gate.set()
            # After songs.js loads, song matches appear in #hits.
            page.wait_for_selector("#hits > [role=option]", timeout=10000)
            self.assertGreater(page.locator("#hits > [role=option]").count(), 5)
            self.assertEqual(len(songs_reqs), 1, "songs.js should be fetched exactly once")
            self.assertEqual(errors, [], f"Errors during search: {errors}")
        finally:
            gate.set()
            StaticHandler.songs_gate = None
            ctx.close()

    def test_05_direct_song_deep_link_and_sample_click(self):
        ctx, page, errors, songs_reqs = self._new_page()
        try:
            page.goto(self.base_url + "#song-80448dd90fa0bd54a1", wait_until="load")
            page.wait_for_selector("#list li", timeout=10000)
            self.assertEqual(page.locator("#title").inner_text(), "Alison")
            self.assertEqual(page.locator("#list li").count(), 20)
            self.assertEqual(len(songs_reqs), 1)
            self.assertEqual(errors, [], f"Errors on direct song link: {errors}")
        finally:
            ctx.close()

        ctx2, page2, errors2, songs_reqs2 = self._new_page()
        try:
            page2.goto(self.base_url, wait_until="load")
            self.assertEqual(songs_reqs2, [])
            page2.locator("#samples a").first.click()
            page2.wait_for_selector("#list li", timeout=10000)
            self.assertEqual(page2.locator("#title").inner_text(), "Alison")
            self.assertEqual(page2.locator("#list li").count(), 20)
            self.assertEqual(len(songs_reqs2), 1)
            self.assertEqual(errors2, [], f"Errors on sample click: {errors2}")
        finally:
            ctx2.close()

    def test_06_direct_artist_deep_link_and_album_highlight(self):
        ctx, page, errors, songs_reqs = self._new_page()
        gate = threading.Event()
        StaticHandler.songs_gate = gate
        try:
            page.goto(self.base_url + "#artist-slowdive", wait_until="domcontentloaded")
            # Artist profile from ATLAS renders immediately before songs.js completes.
            self.assertEqual(page.locator("#title").inner_text(), "Slowdive")
            self.assertTrue(page.locator("#near a").count() > 0)
            self.assertEqual(page.locator("#albums li").count(), 0)

            gate.set()
            page.wait_for_selector("#albums li", timeout=10000)
            self.assertGreater(page.locator("#albums li").count(), 0)
            self.assertEqual(len(songs_reqs), 1)

            # Navigate to a song and click its album link to verify data-album highlight.
            page.locator("#albums li p a").first.click()
            page.wait_for_selector("#list li", timeout=10000)
            album_link = page.locator("#meta a[data-album]")
            album_id = album_link.get_attribute("data-album")
            album_link.click()
            page.wait_for_selector(f"#r{album_id}.mark", timeout=5000)
            self.assertEqual(errors, [], f"Errors on artist flow: {errors}")
        finally:
            gate.set()
            StaticHandler.songs_gate = None
            ctx.close()

    def test_07_failed_songs_js_shows_retry_and_recovers(self):
        ctx, page, _, songs_reqs = self._new_page()
        should_fail = {"value": True}

        def maybe_fail(route):
            if should_fail["value"]:
                route.abort("failed")
            else:
                route.continue_()

        try:
            page.route("**/songs.js", maybe_fail)
            page.goto(self.base_url + "#song-80448dd90fa0bd54a1", wait_until="load")
            page.wait_for_selector("#msg button", timeout=5000)
            self.assertFalse(page.locator("#msg").is_hidden())

            should_fail["value"] = False
            page.locator("#msg button").click()
            page.wait_for_selector("#list li", timeout=10000)
            self.assertEqual(page.locator("#title").inner_text(), "Alison")
            self.assertEqual(page.locator("#list li").count(), 20)
            self.assertEqual(len(songs_reqs), 2)
        finally:
            ctx.close()


if __name__ == "__main__":
    unittest.main(verbosity=2)
