import threading,http.server,functools,socketserver
from playwright.sync_api import sync_playwright
class H(http.server.SimpleHTTPRequestHandler):
    extensions_map={**http.server.SimpleHTTPRequestHandler.extensions_map,'.js':'text/javascript','.webp':'image/webp'}
    def log_message(s,*a):pass
socketserver.ThreadingTCPServer.daemon_threads=True
s=socketserver.ThreadingTCPServer(('127.0.0.1',0),functools.partial(H,directory='/home/claude/offroad-game'));threading.Thread(target=s.serve_forever,daemon=True).start()
U=f'http://127.0.0.1:{s.server_address[1]}/index.html'
FAKE="const o=WebGL2RenderingContext.prototype.getParameter;WebGL2RenderingContext.prototype.getParameter=function(p){return p===37446?'ANGLE (NVIDIA, NVIDIA GeForce RTX 3060 Direct3D11 vs_5_0 ps_5_0, D3D11)':o.call(this,p)};"
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-angle=swiftshader','--use-gl=angle','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    for name,fake,mark in (('RTX on Windows',1,0),('after a stuck load',1,1),('stuck twice',1,2)):
        c=b.new_context(viewport={'width':320,'height':180});g=c.new_page();g.set_default_timeout(500000);E=[];g.on('pageerror',lambda e:E.append(str(e)[:300]));g.on('console',lambda m:E.append(m.text[:300]) if m.type in('error','warning') and 'GL Driver Message' not in m.text else None)  # a caught 'compile' failure only shows as a warning
        g.add_init_script(FAKE+(f"if(!sessionStorage.x){{sessionStorage.x=1;localStorage.setItem('deeprut.loading','dev');localStorage.setItem('deeprut.simple','dev|{mark-1}')}}" if mark else ''))
        g.goto(U);g.wait_for_function("!document.getElementById('go').hidden");print(name,g.evaluate("import('./js/selftest.js').then(m=>JSON.stringify([m.report.tier,m.report.ground,m.report.notes,localStorage.getItem('deeprut.loading'),localStorage.getItem('deeprut.simple')]))"),E,flush=True);c.close()
    b.close()
