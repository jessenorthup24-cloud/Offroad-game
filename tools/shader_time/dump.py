import sys,threading,http.server,functools,socketserver,json
from playwright.sync_api import sync_playwright
class H(http.server.SimpleHTTPRequestHandler):
    extensions_map={**http.server.SimpleHTTPRequestHandler.extensions_map,'.js':'text/javascript','.webp':'image/webp'}
    def log_message(s,*a):pass
socketserver.ThreadingTCPServer.daemon_threads=True
s=socketserver.ThreadingTCPServer(('127.0.0.1',0),functools.partial(H,directory='/home/claude/offroad-game'));threading.Thread(target=s.serve_forever,daemon=True).start()
HOOK="""window.__P=[];const L=WebGL2RenderingContext.prototype.linkProgram;WebGL2RenderingContext.prototype.linkProgram=function(p){L.call(this,p);const s=this.getAttachedShaders(p).map(x=>[this.getShaderParameter(x,this.SHADER_TYPE),this.getShaderSource(x)]);window.__P.push({v:s.find(x=>x[0]===35633)[1],f:s.find(x=>x[0]===35632)[1]})};"""
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-angle=swiftshader','--use-gl=angle','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    for q,ex in (a.split(':') for a in sys.argv[1:]):
        g=b.new_page(viewport={'width':320,'height':180});g.set_default_timeout(200000);g.add_init_script(HOOK);g.goto(f'http://127.0.0.1:{s.server_address[1]}/index.html?debug&q={q}{ex}');g.wait_for_function('window.__ready');g.evaluate("(()=>{for(let i=0;i<4;i++)app.tick(1/60);app.draw(1/60)})()")
        d=g.evaluate("window.__P");open(f'/tmp/el/sh-{q}.json','w').write(json.dumps(d));print(q,len(d));g.close()
    b.close()
