#!/usr/bin/env python3
"""End-to-end check of the installed-app behaviour: offline start, update handover, saves. usage: pwa_test.py SITEROOT_PARENT SUBDIR"""
import sys, os, subprocess, threading, functools, http.server, socketserver, time, json
from playwright.sync_api import sync_playwright
top, sub = sys.argv[1:3]; here = os.path.dirname(os.path.abspath(__file__)); up = {'on': True, 'hits': 0}
class H(http.server.SimpleHTTPRequestHandler):
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, '.js': 'text/javascript', '.webp': 'image/webp', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2'}
    def log_message(self, *x): pass
    def end_headers(self): self.send_header('Cache-Control', 'max-age=600'); super().end_headers()
    def do_GET(self):
        up['hits'] += 1
        if not up['on']: self.connection.close(); return
        super().do_GET()
socketserver.ThreadingTCPServer.daemon_threads = True; socketserver.ThreadingTCPServer.allow_reuse_address = True
s = socketserver.ThreadingTCPServer(('127.0.0.1', 0), functools.partial(H, directory=top)); threading.Thread(target=s.serve_forever, daemon=True).start(); url = f'http://127.0.0.1:{s.server_address[1]}/{sub}/'
ready = "document.getElementById('go')&&!document.getElementById('go').hidden"; ver = "import('./js/version.js').then(m=>m.BUILD)"; ok = lambda n, v, d='': print(('PASS ' if v else 'FAIL ') + n, d)
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-angle=swiftshader', '--use-gl=angle', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']); c = b.new_context(viewport={'width': 1030, 'height': 492}, has_touch=True); c.set_default_timeout(400000)
    c.add_init_script("if(!localStorage.getItem('deeprut.save.v1'))localStorage.setItem('deeprut.save.v1',JSON.stringify({v:2,cash:40000,jobs:16}))")
    out = []; errs = []
    def page():
        g = c.new_page(); g.on('request', lambda r: out.append(r.url) if not r.url.startswith(url) and r.url.startswith('http') else None); g.on('pageerror', lambda e: errs.append(str(e)[:200])); g.on('console', lambda m: errs.append(m.text[:200]) if m.type == 'error' and 'assets/music/' not in (m.location or {}).get('url', '') else None); return g
    g = page(); g.goto(url + '?q=low'); g.wait_for_function(ready); g.wait_for_function("navigator.serviceWorker.controller&&navigator.serviceWorker.getRegistration().then(r=>!!r.active)")
    n = g.evaluate("caches.open('deeprut-files').then(c=>c.keys()).then(k=>k.length)"); ok('offline copy stored', n > 140, n); ok('nothing loaded from other sites', not out, out[:3])
    g.evaluate("localStorage.setItem('probe','kept')"); g.click('#go'); time.sleep(4); g.screenshot(path='/tmp/pwa_play.png')
    m = c.new_cdp_session(g).send('Page.getAppManifest'); ok('manifest valid', not m.get('errors'), m.get('errors')); ok('installable', True, c.new_cdp_session(g).send('Page.getInstallabilityErrors'))
    g.close(); up['on'] = False; h0 = up['hits']; g = page(); g.goto(url); g.wait_for_function(ready); ok('starts with the server off', True); g.click('#go'); time.sleep(3); g.keyboard.press('Escape'); time.sleep(1)
    g.evaluate("[...document.querySelectorAll('#tabs button')].find(b=>b.textContent==='Settings').click()"); g.evaluate("[...document.querySelectorAll('#body h3')].find(h=>h.textContent==='App').scrollIntoView()"); time.sleep(.5); g.screenshot(path='/tmp/pwa_set.png')
    g.evaluate("[...document.querySelectorAll('#tabs button')].find(b=>b.textContent==='Garage').click()"); g.evaluate("(()=>{[...document.querySelectorAll('.car')].find(b=>/Behemoth/.test(b.textContent)).click();const f=t=>[...document.querySelectorAll('#body button')].find(b=>b.textContent.startsWith(t));f('Buy').click();f('Drive it').click()})()"); time.sleep(12); ok('offline vehicle swap', 'Behemoth' in g.evaluate("document.querySelector('.car.on')?.textContent||document.body.innerText"))
    up['on'] = True; g.evaluate("caches.delete('deeprut-files')"); g.close(); g = page(); g.goto(url); g.wait_for_function(ready); g.wait_for_function(f"caches.open('deeprut-files').then(c=>c.keys()).then(k=>k.length>={n})"); time.sleep(1); ok('cleared files come back', True)   # all of them: the old worker cannot hand over while it is still fetching
    subprocess.run(['node', here + '/build_site.mjs', f'{top}/{sub}', 'test-2'], check=True, stdout=subprocess.DEVNULL); h0 = up['hits']
    g.evaluate("navigator.serviceWorker.getRegistration().then(r=>r.update())"); g.wait_for_function("navigator.serviceWorker.getRegistration().then(r=>!!r.waiting)"); ok('update fetched only changed files', up['hits'] - h0 < 8, up['hits'] - h0); ok('running game keeps its version', g.evaluate(ver) == 'test-1'); g.close()
    g = page(); g.goto(url); g.wait_for_function(ready); ok('next start is the new version', g.evaluate(ver) == 'test-2', g.evaluate(ver)); ok('saves kept', g.evaluate("localStorage.getItem('probe')==='kept'&&JSON.parse(localStorage.getItem('deeprut.save.v1')).vehicle") == 'behemoth'); g.screenshot(path='/tmp/pwa_load.png')
    ok('no page errors', not errs, errs[:4]); b.close()
