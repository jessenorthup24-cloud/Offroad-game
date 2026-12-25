#!/usr/bin/env python3
"""Crawling courses and damage in the real app. PASS/FAIL per check. Shots go to argv[1]%d.png."""
import sys,os
src=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'flow_test.py')).read().split("    J=pg.evaluate")[0]
shots=sys.argv[1] if len(sys.argv)>1 else '/tmp/cw'
SET="""async()=>{ window.CR=await import('./js/courses.js'); window.CW=await import('./js/crawl.js'); app._fast=true; window.pw=ms=>new Promise(r=>setTimeout(r,ms)); app.renderer.setAnimationLoop(null);
 window.gate=(k,i)=>{ const w=k.G[i]; app.teleport(w.m.x-w.tx*.2,w.m.z-w.tz*.2,Math.atan2(-w.tx,-w.tz)); for(let n=0;n<4;n++)app.tick(1/30); };
 window.count=()=>{ for(let n=0;n<110;n++)app.tick(1/30); }; }"""
body='''
    J=pg.evaluate; pg.on('console',lambda m:print('['+m.type+']',m.text[:300]) if m.type in('error','warning') and 'GPU' not in m.text and 'KHR' not in m.text else None)
    pg.goto(url.replace('index.html?debug&q=low','README.md')); J("localStorage.clear()"); load(); J(SET); shot=lambda i:pg.screenshot(path=shots+str(i)+'.png')
    J("menu('trails')"); shot(0); ok('course list',J("[...document.querySelectorAll('#body h3')].some(e=>e.textContent==='The Anvil')")); J("menu('map')"); shot(1); ok('courses on the map',J("document.querySelectorAll('#mapw .crawl').length")==6); J("app.pause(false);app.paused=true")
    J("app.startCrawl('rookie')"); ok('started in own truck',J("G.crawl.c.id==='rookie'&&app.vid==='bulldog'")); J("count()"); J("app.world(.016);app.draw(.016)"); shot(2)
    r=J("(()=>{const k=G.crawl,q=k.G.map((w,i)=>i).filter(i=>!k.G[i].bonus);for(const i of q.slice(0,-1))gate(k,i);return [k.n,q.length,k.score,k.done]})()"); ok('gates count in order',r[0]==r[1]-1 and r[2]==100 and not r[3],r)
    J("(()=>{const s=app.st;app._pen('mark','Gate post down');app.crawlReset();})()"); ok('penalties',J("G.crawl.score")==80,J("G.crawl.score")); c=J("S.cash")
    J("(()=>{const k=G.crawl;gate(k,k.i)})()"); ok('finished with silver',J("G.crawl.done&&S.crawls.rookie.medal")=='Silver',J("JSON.stringify(S.crawls)")); ok('counts as a job and pays',J("S.jobs")==1 and J("S.pts")==1 and J("S.cash")>c,J("[S.jobs,S.pts,S.cash]")); J("app.world(.016);app.draw(.016)"); shot(3)
    ok('buttons after the run',J("lab()")[:2]==['Run it again','Leave course'] or set(J("lab()"))>={'Run it again','Leave course'},J("lab()")); J("app.leaveCrawl()"); ok('back where you were',J("Math.hypot(app.st.pos.x,app.st.pos.z)")<40)
    # loaner
    J("app.startCrawl('fins',true)"); ok('loaner',J("app.vid")=='gila' and not J("!!S.owned.gila")); J("count()"); J("app.world(.016);app.draw(.016)"); shot(4); J("app.v.setParts({a:[0,1,1,1],s:[0,0,1,0],p:[0,0,0,0],t:[0,0],r:0,c:1,k:0,l:[0,0],g:0,d:[]})"); J("app._acts(true)"); ok('trailside fix offered',any('Fix' in x for x in J("lab()")),J("lab()")); k0=J("S.kits"); J("app.fieldFix(app.faults()[0])"); ok('fix uses a kit and costs points',J("S.kits")==k0-1 and J("G.crawl.score")==95 and J("app.faults().length")==1)
    J("G.save()"); load(); J(SET); ok('closing the game returns your own truck',J("app.vid")=='bulldog' and not J("!!S.loan")); ok('own truck undamaged by the loaner',J("app.faults().length")==0)
    J("app.startCrawl('reef',true)"); J("count()"); J("app.leaveCrawl()"); ok('leaving returns your own truck',J("app.vid")=='bulldog' and not J("!!S.loan||!!G.crawl"))
    # damage lasts, garage lists and fixes it
    J("app.v.setParts({a:[1,0,1,1],s:[0,0,0,1],p:[1,0,0,0],t:[0,0],r:.7,c:.8,k:0,l:[1,0],g:.4,d:[[-.6,.5,-2.2,0,0,1,.15]]});G.save()"); load(); J(SET); ok('damage survives a reload',J("app.faults().map(f=>f.id).join()")=='tyre1,shaft3,radiator,shock0,lamp0,glass',J("app.faults().map(f=>f.id).join()")); J("S.cash=5000;app.teleport(0,6,0)"); J("for(let n=0;n<12;n++)app.tick(1/30)"); J("menu('garage')"); J("[...document.querySelectorAll('#body h3')].find(e=>e.textContent==='Repairs').scrollIntoView()"); shot(5); J("app.world(.016)"); cost=J("app.repairCost()"); ok('repair cost',cost>900,cost); J("[...document.querySelectorAll('#body .bt')].find(e=>e.textContent.startsWith('Fix all')).click()"); ok('garage fixes everything',J("app.faults().length")==0 and J("S.cash")==5000-cost,J("S.cash"))
    J("app.pause(false);app.paused=true"); J("app.world(.016);app.draw(.016)"); shot(6)
    # posts fall over
    J("app.startCrawl('rookie')"); J("count()"); r=J("(()=>{const e=app.posts.get('rookie'),p=e.P[2];app._postHit(p.o,1,0);p.o.dead=true;for(let n=0;n<30;n++)app.tick(1/30);return [p.fall.t,G.crawl.score]})()"); ok('post falls and costs 5',r==[1,95],r); r=J("(()=>{G.crawl.left=.05;for(let n=0;n<6;n++)app.tick(1/30);return G.crawl.done})()"); ok('clock runs out',r)
    ok('no page errors',not errs,errs[:3]); print('ALL OK' if not bad else f'{bad} FAILED'); b.close()
'''
exec(compile(src+body.lstrip('\n'),'crawl_test','exec'))
