# real-time smoke test with touch: start, drive, change every toggle, open every tab, finish a job
import threading,http.server,functools,fcntl,socketserver,json,os
from playwright.sync_api import sync_playwright
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
class H(http.server.SimpleHTTPRequestHandler):
    extensions_map={**http.server.SimpleHTTPRequestHandler.extensions_map,'.js':'text/javascript','.webp':'image/webp'}
    def log_message(s,*x):pass
s=socketserver.ThreadingTCPServer(('127.0.0.1',0),functools.partial(H,directory=R));threading.Thread(target=s.serve_forever,daemon=True).start()
fcntl.flock(open('/tmp/shot.lock','w'),fcntl.LOCK_EX)
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-angle=swiftshader','--use-gl=angle','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required'])
    c=b.new_context(viewport={'width':780,'height':360},has_touch=True,is_mobile=True);g=c.new_page();g.set_default_timeout(300000);er=[]
    g.on('pageerror',lambda e:er.append('PE '+str(e)[:400]));g.on('console',lambda m:er.append(m.type+' '+m.text[:300]) if m.type=='error' else None)
    g.goto(f'http://127.0.0.1:{s.server_address[1]}/index.html?debug&run&q=low');g.wait_for_function('window.__ready');g.evaluate("app.dpr=.5;app.resize();document.getElementById('go').click()");g.wait_for_timeout(3000)
    cd=c.new_cdp_session(g);box=g.evaluate("['steer','gas','brk','hb'].map(i=>{const r=document.getElementById(i).getBoundingClientRect();return [r.x+r.width/2,r.y+r.height*.3]})");print(box)
    T=lambda t,pts:cd.send('Input.dispatchTouchEvent',{'type':t,'touchPoints':[{'x':x,'y':y,'id':i} for i,(x,y) in pts]})
    S=lambda:g.evaluate("[app.input.steer,app.input.throttle,app.input.brake,app.st.speed,app.st.gear,app.fps].map(v=>+v.toFixed(2))")
    st,ga,br,hb=box;T('touchStart',[(1,ga)]);T('touchStart',[(1,ga),(2,st)]);T('touchMove',[(1,ga),(2,(st[0]+45,st[1]))]);g.wait_for_timeout(9000);print('gas+right',S());T('touchEnd',[]);
    T('touchStart',[(3,br)]);g.wait_for_timeout(12000);print('brake→reverse',S());T('touchEnd',[]);g.wait_for_timeout(1500);print('released',S())
    for a in ['range','awd','lockF','lockR','psi','lights','camera','camera','camera','camera','camera','winch']: g.evaluate(f"app.input.fire('{a}')");g.wait_for_timeout(700)
    print('winch markers',g.evaluate("document.querySelectorAll('.wp').length"));g.evaluate("[...document.querySelectorAll('.wp')].find(e=>e.style.display!='none')?.click()");g.wait_for_timeout(600);print('winch',g.evaluate("app.st.winch.active"));g.evaluate("app.input.wIn=true");g.wait_for_timeout(3000);print('tension',g.evaluate("[app.st.winch.tension,app.st.winch.length]"));g.evaluate("app.input.wIn=false;app.v.releaseWinch()")
    for t in ['map','jobs','trails','garage','set','help']: g.evaluate(f"app.pause(true,'{t}')")
    g.evaluate("app.menu.open('map');document.querySelector('#mapw button').click()");print(g.evaluate("document.getElementById('mapi').innerText"));g.evaluate("app.pause(false);app.game.acceptJob('j1');app.v.setRange('high')")
    g.wait_for_timeout(1500);print('job',g.evaluate("[app.game.job?.stage,app.st.cargo]"));g.evaluate("app.teleport(-330,336,0)");g.wait_for_timeout(5000);print('delivered',g.evaluate("[app.game.job,app.game.s.cash,app.game.s.done]"))
    g.evaluate("app.game.s.cash=9000;app.game.buy('tyres');app.game.buy('lift');app.photo(true)");g.wait_for_timeout(1500);g.evaluate("app.photo(false);app.game.startTrial('taiga_main')");g.wait_for_timeout(6000);print('trial',g.evaluate("[app.game.trial?.time,app.game.trial?.gold]"));g.screenshot(path=R+'/shots/lead_live.png');print('ERR',er)
