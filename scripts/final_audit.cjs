const {chromium,firefox,webkit}=require('playwright');
const fs=require('node:fs'),assert=require('node:assert/strict');
const origin='http://127.0.0.1:8000/';
const pages=['index.html','projects.html','timeline.html','about.html','experience.html','contact.html','settings.html','404.html',...fs.readdirSync('projects').filter(p=>p.endsWith('.html')).map(p=>'projects/'+p)];
const out='audit-screenshots/final';fs.mkdirSync(out,{recursive:true});
const results=[],failures=[],network=[];
async function matrix(){
 for(const [name,engine] of [['chromium',chromium],['firefox',firefox],['webkit',webkit]]){
  const browser=await engine.launch({headless:true});
  const widths=name==='chromium'?[320,390,768,1440,1920]:[390,1440];
  for(const width of widths)for(const theme of ['dark','light']){
   const ctx=await browser.newContext({viewport:{width,height:width<768?844:900},colorScheme:theme,reducedMotion:'reduce',hasTouch:width<768});
   const pg=await ctx.newPage();pg.setDefaultTimeout(10000);pg.setDefaultNavigationTimeout(18000);
   for(const path of pages){
    const label=[name,width,theme,path].join(' ');const errors=[];const record=e=>errors.push(e.message);pg.on('pageerror',record);
    try{
     const res=await pg.goto(origin+path,{waitUntil:'domcontentloaded'});assert.equal(res.status(),200);await pg.locator('h1').waitFor({state:'visible'});
     assert.equal(await pg.locator('html').getAttribute('data-theme'),theme);
     assert(await pg.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+3),'page overflow');
     if(path==='about.html'&&width>=1440){const scene=await pg.locator('.workshop-scene').boundingBox();assert(scene&&scene.height<650,'workshop height');}
     if(path==='settings.html')assert.equal(await pg.locator('.workshop-settings,[data-mechanical-demo]').count(),0);
     if(path==='timeline.html')assert.deepEqual(await pg.locator('.career-group span:first-child').allTextContents(),['PROJECTS','WORK & LEADERSHIP','EDUCATION & CLASSES']);
     if(width===390||width===1440){await pg.evaluate(async()=>{await document.fonts.ready;const imgs=[...document.images].filter(i=>{const r=i.getBoundingClientRect();return r.width>0&&r.height>0&&r.top<innerHeight&&r.bottom>0&&r.left<innerWidth&&r.right>0});await Promise.all(imgs.map(i=>Promise.race([i.decode(),new Promise((_,reject)=>setTimeout(()=>reject(Error('visible image decode timeout: '+i.src)),6000))])));});await pg.screenshot({path:out+'/'+name+'-'+width+'-'+theme+'-'+path.replaceAll('/','-')+'.png',timeout:10000,animations:'disabled'});}
     assert.deepEqual(errors,[]);results.push({label,passed:true});
    }catch(e){failures.push(label+': '+e.message);results.push({label,passed:false});}
    finally{pg.off('pageerror',record);}
   }
   await ctx.close();
  }
  await browser.close();
 }
}
async function performance(){
 const browser=await chromium.launch({headless:true});
 const ctx=await browser.newContext({viewport:{width:390,height:844},colorScheme:'dark',reducedMotion:'reduce',hasTouch:true});
 await ctx.addInitScript(()=>localStorage.setItem('portfolio.preferences.v1',JSON.stringify({motion:'reduce'})));
 const pg=await ctx.newPage();pg.setDefaultTimeout(12000);
 const cdp=await ctx.newCDPSession(pg);await cdp.send('Network.enable');await cdp.send('Network.setCacheDisabled',{cacheDisabled:true});await cdp.send('Network.emulateNetworkConditions',{offline:false,latency:150,downloadThroughput:200000,uploadThroughput:93750});await cdp.send('Emulation.setCPUThrottlingRate',{rate:4});
 for(const path of ['index.html','projects.html','projects/nose-cone-drag.html','projects/helmet-mount.html','projects/claw-machine.html']){
  const urls=[];const onreq=r=>urls.push(r.url());pg.on('request',onreq);
  const start=Date.now();
  try{
   await pg.goto(origin+path,{waitUntil:'domcontentloaded',timeout:45000});await pg.waitForTimeout(900);
   const timing=await pg.evaluate(()=>{const n=performance.getEntriesByType('navigation')[0];return {domReady:Math.round(n.domContentLoadedEventEnd),resources:performance.getEntriesByType('resource').length,bytes:performance.getEntriesByType('resource').reduce((s,r)=>s+r.transferSize,0)};});
   const initialHeavy=urls.filter(x=>/\.(glb|mp4|step)(?:[.?]|$)|clockwork-compositor/.test(x));
   network.push({path,elapsed:Date.now()-start,...timing,initialHeavy});
   assert.equal(initialHeavy.length,0,'reduced-motion initial page requested heavy media: '+initialHeavy.join(', '));
   if(path==='index.html')assert(await pg.locator('video').evaluateAll(v=>v.every(x=>x.paused)),'reduced-motion autoplay');
  }catch(e){failures.push('slow mobile '+path+': '+e.message);}
  finally{pg.off('request',onreq);}
 }
 await ctx.close();
 const fast=await browser.newContext({viewport:{width:1440,height:900},reducedMotion:'reduce'});
 const p=await fast.newPage();p.setDefaultTimeout(15000);
 try{
  await p.goto(origin+'projects.html',{waitUntil:'domcontentloaded'});
  const card=p.locator('.project-card').first(),href=await card.getAttribute('href');
  await card.locator('.project-card-info').click();await p.waitForURL(u=>u.pathname.endsWith('/'+href));assert(await p.locator('h1').isVisible());
  await p.goto(origin+'projects.html',{waitUntil:'domcontentloaded'});const filter=p.locator('.directory-focus summary');await filter.focus();await p.keyboard.press('Enter');assert(await p.locator('.directory-focus').evaluate(e=>e.open));
  await p.goto(origin+'index.html',{waitUntil:'domcontentloaded'});const fastener=p.locator('.phillips-screw[role="button"]').first();await fastener.focus();await p.keyboard.press('Enter');
  // The default motion setting finishes the unscrewing animation before removal.
  await p.waitForFunction(el=>el.classList.contains('removed'),await fastener.elementHandle());
  await p.keyboard.press('Escape');assert(!(await fastener.evaluate(e=>e.classList.contains('removed'))));
 }catch(e){failures.push('keyboard/navigation/hidden fastener: '+e.message);}
 await fast.close();await browser.close();
}
(async()=>{try{await matrix();await performance();}finally{fs.writeFileSync(out+'/results.json',JSON.stringify({results,network,failures},null,2));console.log(JSON.stringify({passed:results.filter(r=>r.passed).length,total:results.length,network,failures},null,2));}if(failures.length)process.exitCode=1;})().catch(e=>{console.error(e);process.exitCode=1;});
