const {chromium}=require('playwright');
const assert=require('node:assert/strict'),fs=require('node:fs');
const origin='http://127.0.0.1:8000/';
const results=[],errors=[];
(async()=>{
 const browser=await chromium.launch({headless:true,args:['--enable-webgl','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const run=async(name,path,test)=>{
  const ctx=await browser.newContext({viewport:{width:1440,height:900},reducedMotion:'no-preference'});
  await ctx.addInitScript(()=>localStorage.setItem('portfolio.preferences.v1',JSON.stringify({motion:'system'})));
  const p=await ctx.newPage(),requests=[];p.setDefaultTimeout(15000);
  p.on('request',r=>requests.push(r.url()));p.on('pageerror',e=>errors.push(name+': '+e.message));
  // Controlled visibility change, to exercise the application's event handlers.
  await p.addInitScript(()=>{let hidden=false;Object.defineProperty(document,'hidden',{configurable:true,get:()=>hidden});Object.defineProperty(document,'visibilityState',{configurable:true,get:()=>hidden?'hidden':'visible'});window.testVisibility=v=>{hidden=v;document.dispatchEvent(new Event('visibilitychange'));};});
  try{await p.goto(origin+path,{waitUntil:'domcontentloaded'});await p.waitForTimeout(400);await test(p,requests);results.push({name,passed:true});}
  catch(e){results.push({name,passed:false,error:e.message});}
  finally{await ctx.close();}
 };
 const videoRequest=(urls)=>urls.filter(u=>/\.mp4(?:[?#]|$)/.test(u));
 const modelRequest=(urls)=>urls.filter(u=>/\.glb(?:[?#]|$)/.test(u));
 await run('Homepage selected video and visibility','index.html',async(p,urls)=>{
   assert(!videoRequest(urls).some(u=>/claw-motion|helmet-motion/.test(u)),'unselected video downloaded');
   await p.locator('#engineering-showcase').scrollIntoViewIfNeeded();
   await p.waitForFunction(()=>{const v=document.querySelector('#showcase-rocket video');return !v.paused&&v.currentTime>0;});
   await p.evaluate(()=>window.testVisibility(true));await p.waitForFunction(()=>document.querySelector('#showcase-rocket video').paused);
   const t=await p.locator('#showcase-rocket video').evaluate(v=>v.currentTime);await p.waitForTimeout(350);
   assert(Math.abs(await p.locator('#showcase-rocket video').evaluate(v=>v.currentTime)-t)<.05,'background playback continued');
   await p.evaluate(()=>window.testVisibility(false));await p.waitForFunction(()=>!document.querySelector('#showcase-rocket video').paused);
   await p.emulateMedia({reducedMotion:'reduce'});await p.waitForFunction(()=>document.querySelector('#showcase-rocket video').paused);
   await p.locator('[data-showcase-select="1"]').click();assert(!videoRequest(urls).some(u=>/helmet-motion/.test(u)));
   await p.locator('#showcase-claw [data-showcase-replay]').click();await p.waitForFunction(()=>!document.querySelector('#showcase-claw video').paused);
 });
 await run('Wrench video waits for play','projects/adjustable-wrench.html',async(p,urls)=>{
   const v=p.locator('video').first();assert.equal(await v.getAttribute('preload'),'none');await v.scrollIntoViewIfNeeded();await p.waitForTimeout(250);assert.equal(videoRequest(urls).length,0);await v.evaluate(e=>e.play());assert(videoRequest(urls).some(u=>u.includes('wrench-motion')));
 });
 await run('Helmet CAD waits for explicit load','projects/helmet-mount.html',async(p,urls)=>{
   assert.equal(modelRequest(urls).length,0);await p.locator('[data-helmet-load]').scrollIntoViewIfNeeded();assert.equal(modelRequest(urls).length,0);await p.locator('[data-helmet-load]').click();await p.waitForFunction(()=>document.querySelector('[data-helmet-viewer]').dataset.viewerReady==='true');assert(modelRequest(urls).length>0);
 });
 await run('Rocket point cloud starts at visible stage; detailed CAD is opt-in','projects/nose-cone-drag.html',async(p,urls)=>{
   const imports=()=>urls.filter(u=>/three@0\.170\.0|GLTFLoader\.js|OrbitControls\.js/.test(u));
   assert.equal(imports().length,0,'detailed CAD imports before opt-in');
   const stage=p.locator('#rocket-morph .point-stage');const stageBox=await stage.boundingBox();
   if(stageBox.y>=900)assert.equal(modelRequest(urls).length,0,'point mesh requested while stage offscreen');
   await stage.scrollIntoViewIfNeeded();
   await p.waitForFunction(()=>!document.querySelector('#rocket-morph canvas').hidden);
   assert(modelRequest(urls).length>0,'point mesh did not load when visible');
   assert.equal(imports().length,0,'point cloud must not load detailed CAD modules');
   await p.evaluate(()=>window.testVisibility(true));
   const before=modelRequest(urls).length;
   await p.waitForTimeout(2800);
   assert.equal(modelRequest(urls).length,before,'hidden point cloud requested another profile');
   await p.evaluate(()=>window.testVisibility(false));
   await p.emulateMedia({reducedMotion:'reduce'});
   await p.waitForFunction(()=>document.querySelector('#rocket-morph [data-auto]').getAttribute('aria-pressed')==='false');
   const toggle=p.locator('#rocket-static-toggle');assert(await toggle.isChecked());
   const archive=p.locator('details').filter({has:toggle});
   if(!await archive.evaluate(el=>el.open))await archive.locator(':scope > summary').click();
   await toggle.scrollIntoViewIfNeeded();assert.equal(imports().length,0);
   await Promise.all([
    p.waitForRequest(r=>/three@0\.170\.0/.test(r.url())),
    toggle.uncheck()
   ]);
   await p.waitForFunction(()=>document.querySelector('#rocket-model-status').textContent.includes('Rotate, pan, or zoom'),{},{timeout:30000});
 });
 await run('Claw model proximity loading','projects/claw-machine.html',async(p,urls)=>{
   assert(!urls.some(u=>u.includes('claw-assembly-renderer.js')),'assembly renderer loaded before scroll');const pending=p.waitForRequest(r=>r.url().includes('claw-assembly-renderer.js'));await p.locator('#interactive-gantry').scrollIntoViewIfNeeded();await pending;
 });
 await browser.close();fs.mkdirSync('audit-screenshots',{recursive:true});fs.writeFileSync('audit-screenshots/targeted-results.json',JSON.stringify({results,errors},null,2));console.log(JSON.stringify({results,errors},null,2));if(results.some(r=>!r.passed)||errors.length)process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=1;});
