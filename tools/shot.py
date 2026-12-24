#!/usr/bin/env python3
"""Screenshot/eval harness. Renders through one shared lock because the box has 2 cores and no GPU.
usage: tools/shot.py URLPATH OUT.png [--w 640 --h 360] [--wait 'window.__ready'] [--timeout 180] [--js 'expr' ...repeatable, each may follow with a shot] [--mobile]
Each --js is awaited in the page and its JSON result printed. Use OUT.png with %d to take a shot after every --js step."""
import sys,argparse,threading,http.server,functools,fcntl,os,json,socketserver
from playwright.sync_api import sync_playwright
a=argparse.ArgumentParser();a.add_argument('path');a.add_argument('out');a.add_argument('--w',type=int,default=640);a.add_argument('--h',type=int,default=360);a.add_argument('--wait',default='window.__ready');a.add_argument('--timeout',type=int,default=180);a.add_argument('--js',action='append',default=[]);a.add_argument('--mobile',action='store_true');a=a.parse_args()
root=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
class H(http.server.SimpleHTTPRequestHandler):
    extensions_map={**http.server.SimpleHTTPRequestHandler.extensions_map,'.js':'text/javascript','.mjs':'text/javascript','.webp':'image/webp'}
    def log_message(self,*x):pass
socketserver.ThreadingTCPServer.daemon_threads=True
s=socketserver.ThreadingTCPServer(('127.0.0.1',0),functools.partial(H,directory=root));threading.Thread(target=s.serve_forever,daemon=True).start()
lock=open('/tmp/shot.lock','w');fcntl.flock(lock,fcntl.LOCK_EX)
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-angle=swiftshader','--use-gl=angle','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required'])
    c=b.new_context(viewport={'width':a.w,'height':a.h},device_scale_factor=1,has_touch=a.mobile,is_mobile=a.mobile);pg=c.new_page();pg.set_default_timeout(a.timeout*1000)
    pg.on('console',lambda m:print('[%s] %s'%(m.type,m.text[:600])) if m.type in('error','warning','log') and 'GPU stall' not in m.text and 'swiftshader' not in m.text.lower() else None);pg.on('pageerror',lambda e:print('[PAGEERROR]',str(e)[:900]))
    pg.goto(f'http://127.0.0.1:{s.server_address[1]}/{a.path.lstrip("/")}')
    try: pg.wait_for_function(a.wait)
    except Exception as e: print('WAIT FAILED',str(e)[:200])
    if '%d' not in a.out and not a.js: pg.screenshot(path=a.out)
    for i,j in enumerate(a.js):
        try: print('js%d ->'%i,json.dumps(pg.evaluate(j))[:3000])
        except Exception as e: print('js%d ERR'%i,str(e)[:600])
        if '%d' in a.out: pg.screenshot(path=a.out%i)
    if '%d' not in a.out and a.js: pg.screenshot(path=a.out)
    b.close()
