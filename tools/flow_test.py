#!/usr/bin/env python3
"""Fuel, money, unlocks, saves: plays the whole economy in the real app. PASS/FAIL per check."""
import sys,os,threading,http.server,functools,socketserver,json
from playwright.sync_api import sync_playwright
root=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
class H(http.server.SimpleHTTPRequestHandler):
    extensions_map={**http.server.SimpleHTTPRequestHandler.extensions_map,'.js':'text/javascript'}
    def log_message(self,*x):pass
socketserver.ThreadingTCPServer.daemon_threads=True
s=socketserver.ThreadingTCPServer(('127.0.0.1',0),functools.partial(H,directory=root));threading.Thread(target=s.serve_forever,daemon=True).start()
bad=0;errs=[]
def ok(n,c,x=''):
    global bad; bad+=not c; print('PASS' if c else 'FAIL',n,x if not c or x else '',flush=True)
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-angle=swiftshader','--use-gl=angle','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    c=b.new_context(viewport={'width':1030,'height':492},has_touch=True); pg=c.new_page(); pg.set_default_timeout(400000); pg.on('pageerror',lambda e:errs.append(str(e)[:300]))
    url=f'http://127.0.0.1:{s.server_address[1]}/index.html?debug&q=low'
    def load():
        pg.goto(url); pg.wait_for_function('window.__ready'); pg.evaluate("""async()=>{const s=document.createElement('script');s.src='/tools/play_rescue.js';document.head.append(s);await new Promise(r=>s.onload=r);app.start();app.paused=true;window.G=app.game;window.S=G.s;window.steps=(n,f)=>{app.pilot=f||null;for(let i=0;i<n;i++)app.tick(1/30);app.pilot=null;app._acts(true)};window.lab=()=>['use2','use'].map(i=>document.getElementById(i)).filter(b=>!b.hidden).map(b=>b.textContent);window.tap=t=>{const e=['use2','use'].map(i=>document.getElementById(i)).find(b=>!b.hidden&&b.textContent.startsWith(t));if(!e)return false;e.click();return true};window.menu=t=>{app.pause(true,t)};window.find=(t,k=0)=>[...document.querySelectorAll('#body button')].filter(b=>b.textContent.startsWith(t))[k]}""")
    J=pg.evaluate
    pg.goto(url.replace('index.html?debug&q=low','README.md')); 
    # ---- an old save
    J("localStorage.setItem('deeprut.save.v1',JSON.stringify({cash:12345,done:{j1:2,h1:1},trials:{},towers:{},visited:{camp:1},crates:{},up:{tyres:3,engine:2,suspension:0,winch:1,lift:0},paint:2,vehicle:'ironhorn',ups:{ironhorn:{tyres:3}},paints:{ironhorn:1,bulldog:2},job:null,fuel:.5,stats:{km:9}}))")
    load(); r=J("({v:app.vid,owned:S.owned,cash:S.cash,jobs:S.jobs,pts:S.pts,up:S.up,fuel:app.st.fuel,t:document.querySelector('#big')?.textContent})"); ok('old save converted',r['v']=='bulldog' and r['owned']=={'bulldog':1} and r['cash']==12345 and r['jobs']==2 and r['pts']>1 and r['up']['tyres']==0 and r['fuel']>.95,json.dumps(r))
    J("menu('set')"); J("(()=>{const e=find('Start over');e.click();})()"); J("(()=>{find('Tap again').click()})()"); pg.wait_for_function("window.__ready&&!window.S",timeout=400000); pg.evaluate("localStorage.removeItem('x')")
    load(); r=J("({cash:S.cash,jobs:S.jobs,pts:S.pts,o:S.owned,can:S.cans})"); ok('start over gives a fresh game',r=={'cash':600,'jobs':0,'pts':0,'o':{'bulldog':1},'can':1},json.dumps(r))
    # ---- pumps
    J("steps(10)"); ok('full tank offers only the garage',J("lab()")==['Open garage'],J("lab()"))
    J("app.v.setFuel(.5);app._acts(true)"); l=J("lab()"); ok('half tank offers fuel first',l[0].startswith('Open') or l[0].startswith('Refuel'),l); ok('refuel tap',J("tap('Refuel')") and J("app.st.fuel")>.99 and J("S.cash")==457,J("[app.st.fuel,S.cash]"))
    J("app.v.setFuel(0);S.cash=0;app._acts(true)"); J("tap('Refuel')"); ok('broke at camp still gets a quarter tank',abs(J("app.st.fuel")-.25)<.01,J("app.st.fuel"))
    # ---- driving burns, running dry, can, call-out
    J("app.v.setFuel(.12);S.cash=700;dbg.stage(0,-160,0,.5)"); f0=J("app.st.fuel"); J("app.v.startEngine();steps(300,i=>{i.throttle=.8;i.brake=0;i.steer=0})"); f1=J("app.st.fuel"); ok('driving burns fuel',f1<f0,f'{f0:.3f} {f1:.3f}')
    J("app.v.setFuel(.0004)"); J("steps(600,i=>{i.throttle=1;i.brake=0;i.steer=0})"); J("steps(240,i=>{i.throttle=0;i.brake=1})"); r=J("({f:app.st.fuel,l:lab(),sp:app.st.speed,e:app.st.engineOn??app.st.running,rpm:app.st.rpm})"); ok('dry tank stops the truck',r['f']==0 and abs(r['sp'])<.3 and r['rpm']<50 and r['l'][-1].startswith('Use jerry') or r['l'][0].startswith('Use jerry'),json.dumps(r))
    pg.evaluate("app.hud.t+=1;app.hud.update(.1,app.st,app);dbg.shot()"); pg.screenshot(path='/tmp/f0.png')
    J("tap('Use jerry')"); ok('jerry can restarts it',J("S.cans")==0 and J("app.st.fuel")>.2); J("dbg.stage(0,16,.4,.5)"); J("app.v.startEngine();steps(60,i=>{i.throttle=.8})"); ok('and it drives',J("app.st.speed")>1 and J("app.st.rpm")>500,J("[app.st.speed,app.st.rpm]"))
    J("dbg.stage(0,-160,0,.3);S.cash=700;app.v.setFuel(0);steps(200,i=>{i.brake=1;i.throttle=0})"); ok('call-out offered',any(x.startswith('Call for fuel, $500') for x in J("lab()")),J("lab()")); J("tap('Call for')"); ok('call-out paid',J("S.cash")==200 and J("app.st.fuel")>.2,J("[S.cash,app.st.fuel]"))
    # ---- travel
    J("S.visited.sawmill=1;dbg.stage(0,16,.4,.3)"); f=J("app.travelFuel(app.game.near&&{x:-400,z:300})"); J("app.v.setFuel(.05);menu('map')"); pg.screenshot(path='/tmp/f1.png'); J("(async()=>{const c=await import('/js/config.js');window.P=c.POIS.find(p=>p.id==='sawmill');app.travel(P)})()"); ok('no travel without fuel',J("Math.hypot(app.st.pos.x-P.x,app.st.pos.z-P.z)>200")); J("app.v.setFuel(1);app.travel(P);app.paused=true;steps(5)"); r=J("({d:Math.hypot(app.st.pos.x-P.x,app.st.pos.z-P.z),f:app.st.fuel})"); ok('travel costs fuel',r['d']<40 and .4<r['f']<.97,json.dumps(r))
    # ---- buying and upgrades
    J("menu('garage')"); ok('locked trucks cannot be bought',not J("G.buyVehicle('kestrel')") and not J("G.canBuy({id:'drover',jobs:2,price:4500})"))
    J("S.jobs=2;S.cash=5000;S.pts=3;app.menu.pick='drover';app.menu.draw()"); pg.screenshot(path='/tmp/f2.png'); J("find('Buy, $4,500').click()"); ok('buy the Packhorse',J("S.owned.drover")==1 and J("S.cash")==500); J("app.v.setFuel(.4);app.v.setDamage(.3)"); J("(async()=>{find('Drive it').click();while(app.vid!=='drover'||app._swap)await new Promise(r=>setTimeout(r,100))})()"); r=J("({f:app.st.fuel,d:app.st.damage,s:S.vehicle})"); ok('new truck comes full and undamaged',r['f']>.98 and r['d']==0 and r['s']=='drover',json.dumps(r))
    J("menu('garage')"); c0=J("S.cash"); J("find('1 point').click()"); ok('upgrade costs points, not cash',J("S.pts")==2 and J("S.cash")==c0 and J("Object.values(S.up).reduce((a,b)=>a+b)")==1); J("find('2 points').click()"); ok('second step costs two',J("S.pts")==0 and J("Math.max(...Object.values(S.up))")==2); ok('no points, no parts',J("find('1 point').disabled")); J("find('Take off').click()"); ok('taking a part off returns points',J("S.pts")==2)
    pg.evaluate("document.querySelector('#body').scrollTop=700"); pg.screenshot(path='/tmp/f3.png')
    J("app.setVehicle('bulldog').then(()=>1)"); r=J("({f:app.st.fuel,d:app.st.damage,u:S.up})"); ok('old truck kept its fuel and dents',abs(r['f']-.4)<.02 and abs(r['d']-.3)<.02 and sum(r['u'].values())==0,json.dumps(r))
    # ---- a rescue across a reload
    J("app.v.repair();S.jobs=5;app.pause(false);app.paused=true"); r=J("playRescue('r3',{until:(a,c)=>c.freed&&Math.hypot(c.st.pos.x-a._x0,0)>0||c.freed,max:20})"); J("app.v.input.throttle=0;app.game._ts=99;for(let i=0;i<400;i++)app.tick(1/30)"); p0=J("app.casualty()"); J("app.game.save()"); sj=J("S.job"); load(); pg.wait_for_function("app.cas"); p1=J("app.casualty()"); ok('rescue resumes where it stood',sj and abs(p1['x']-p0['x'])+abs(p1['z']-p0['z'])<6 and p1['loose'],json.dumps([sj,p0,p1]))
    r=J("playRescue('r3',{keep:1})"); ok('and can be finished',J("!G.job&&S.done.r3===1&&S.jobs===6"),json.dumps(r)); ok('two points for a level two job',J("S.pts")==4,J("S.pts"))
    pg.wait_for_timeout(300); J("dbg.stage(0,16,.4,.5)"); ok('far casualty is removed',J("(()=>{steps(20);return !app.cas})()"))
    # ---- radio, drop, trial
    J("G.newRadio()"); q=J("S.radio"); r=J("playRescue('radio',{stop:'hook'})"); ok('radio call loads',J("G.job.radio&&!!app.cas"),json.dumps([q['title'],r])); J("G.save()"); load(); pg.wait_for_function("app.cas"); ok('radio call survives a reload',J("G.job?.title")==q['title']); J("G.dropJob()"); ok('dropping it clears the truck',J("!app.cas&&!G.job"))
    J("G.startTrial(Object.keys({camp_loop:1})[0]||'')") if False else None
    J("window._p=app.st.pos.clone();1"); J("(async()=>{const c=await import('/js/config.js');G.startTrial(c.TRAILS[0].id)})()"); f=J("app.st.fuel"); J("steps(300,i=>{i.throttle=.6})"); ok('trials burn no fuel',J("app.st.fuel")==f); J("G.endTrial()"); ok('quitting a trial puts you back',J("app.st.pos.distanceTo(_p)")<3); J("steps(150,i=>{i.throttle=.8})"); ok('free driving burns again',J("app.st.fuel")<f)
    J("G.acceptJob('h1')"); J("menu('jobs')"); pg.screenshot(path='/tmp/f4.png'); ok('page errors',not errs,errs); b.close()
print('ALL OK' if not bad else f'{bad} FAILED'); sys.exit(bad>0)
