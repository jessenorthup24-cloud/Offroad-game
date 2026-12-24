#!/usr/bin/env python3
"""Rebuild projects: takes, loads and delivers all of them in the real app. PASS/FAIL per check. Shots go to argv[1]%d.png."""
import sys,os,re
src=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'flow_test.py')).read().split("    J=pg.evaluate")[0]
shots=sys.argv[1] if len(sys.argv)>1 else '/tmp/rb'
body='''
    J=pg.evaluate; pg.on('console',lambda m:print('['+m.type+']',m.text[:300]) if m.type in('error','warning') and 'GPU' not in m.text and 'KHR' not in m.text else None)
    pg.goto(url.replace('index.html?debug&q=low','README.md')); J("localStorage.clear()"); load()
    shot=lambda i:pg.screenshot(path=shots+str(i)+'.png')
    J("""async()=>{ window.R=await import('./js/rebuild.js'); window.CF=await import('./js/config.js'); window.GM=await import('./js/game.js'); (await import('./js/rebuild-app.js')).setFast(true); window.P=id=>CF.POIS.find(p=>p.id===id)||R.SITES.find(p=>p.id===id); window.pw=ms=>new Promise(r=>setTimeout(r,ms)); app.renderer.setAnimationLoop(null);
      window.go=async id=>{ const p=P(id); app.v.setFuel(1); app.teleport(p.x,p.z,0); steps(20); app._acts(true); };
      window.run=async j=>{ G.acceptJob(j.id); if(!G.job)return 'not accepted'; if(j.trailer&&!app.tow?.coupled){ await go('camp'); await app.toggleHitch(); if(!app.tow?.coupled)return 'no trailer'; } await go(j.from); if(!G.job.stage)return 'not loaded'; await go(j.to); for(let i=0;i<60&&app._busy&&!app._cine;i++)await pw(50); if(app._cine){ app._cine.t=99; app.world(.1); } return G.job?'not delivered':'ok'; }; }""")
    ok('sites built at start',J("app.rb.live.size")==10)
    J("menu('rebuild')"); shot(0); ok('Rebuild page lists ten projects',J("document.querySelectorAll('.proj').length")==10); J("document.querySelector('#body').scrollTop=9999"); shot(1)
    J("menu('jobs')"); ok('opened jobs start locked',J("['o1','o6'].every(i=>!G.open(R.OPENED.find(o=>o.id===i)))")); J("menu('map')"); shot(2); J("app.pause(false);app.paused=true")
    # money and refunds
    J("G.acceptJob('mill.0')"); ok('materials are paid when the job is taken',J("S.cash")==350,J("S.cash")); J("G.dropJob()"); ok('dropping refunds them',J("S.cash")==600,J("S.cash"))
    J("S.cash=100;G.acceptJob('mill.0')"); ok('cannot take it without the money',J("!G.job&&S.cash===100")); J("S.cash=600")
    ok('order is enforced',J("!G.open(R.LOADS.find(l=>l.id==='mill.1'))"))
    # first delivery with the menu button
    J("menu('rebuild')"); ok('Take job in the menu',J("(()=>{const c=[...document.querySelectorAll('.proj')].find(e=>e.textContent.includes('Blackwater'));c.querySelector('button').click();return G.job?.id})()")=='mill.0'); J("app.paused=true")
    J("go('sawmill')"); J("app.world(.016);app.draw(.016)"); shot(3); c=J("S.cash"); J("G.save()"); load(); 
'''
rest='''
    r=J("[G.job?.id,G.job?.stage,S.cash]"); ok('reload keeps the load on board',r==['mill.0',1,c],r); J("(async()=>{await go('s_mill');for(let i=0;i<60&&app._busy;i++)await pw(50);})()"); ok('first load delivered',J("S.sites.mill")==1 and J("S.jobs")==1 and J("S.pts")==1,J("JSON.stringify(S)")[:300])
    ok('truck clear of the works',J("app.rb.live.get('mill').cols.every(c=>Math.hypot(c.x-app.st.pos.x,c.z-app.st.pos.z)>2)")); J("app.world(.016);app.draw(.016)"); shot(4)
    J("S.cash=60000;S.jobs=9;for(const v of ['kestrel'])S.owned[v]=1"); pay0=J("G.worth(GM.JOBS[0])")
    for i,l in enumerate(J("R.LOADS.map(l=>l.id)")):
        if l=='mill.0': continue
        r=J("run(R.LOADS.find(l=>l.id==='%s'))"%l); p,s=l.split('.'); ok(l,r=='ok' and J("S.sites['%s']"%p)==int(s)+1,r)
        if l=='mill.2':
            ok('bridge open',J("R.isBuilt(S,'mill')&&!app.linkShut('mill')")); ok('job pay went up',J("G.worth(GM.JOBS[0])")>pay0); ok('opened job unlocked',J("G.open(R.OPENED[0])"))
        if l=='bogcamp.1': J("go('bogcamp')"); J("app.v.setFuel(.4);app._acts(true)"); ok('new outpost sells fuel',J("tap('Refuel')") and J("app.st.fuel")>.99,J("lab()")); ok('new outpost has a garage',any('garage' in x for x in J("lab()")),J("lab()"))
    ok('region rebuilt',J("R.builtCount(S)")==10 and J("S.cash")>60000,J("S.cash")); pg.wait_for_timeout(1500); J("app.pause(false);app.paused=true"); J("menu('rebuild')"); shot(5); J("menu('map')"); shot(6); J("menu('jobs')"); shot(7)
    J("app.pause(false);app.paused=true;G.save()"); load(); J(SETUP); ok('all of it survives a reload',J("R.builtCount(S)")==10 and J("[...app.rb.live.values()].every(o=>o.n>=2)") and J("CF.POIS.filter(p=>p.kind==='depot').length")>=8,J("CF.POIS.filter(p=>p.kind==='depot').length"))
    J(SETUP); r=J("run(R.OPENED[0])"); ok('opened job pays with the bonus',r=='ok',r)
    ok('no page errors',not errs,errs[:3]); print('ALL OK' if not bad else f'{bad} FAILED'); b.close()
'''
setup=body[body.index('    J("""async'):body.index("    ok('sites built")]
SETUP=setup.split('"""')[1]
exec(compile(src+body.rstrip()+'\n'+setup+rest.lstrip('\n'),'rebuild_test','exec'))
