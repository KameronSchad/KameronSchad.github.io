const {chromium}=require('playwright');
const fs=require('node:fs');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({headless:true});
 fs.mkdirSync('audit-screenshots',{recursive:true});
 const pages=['404.html','index.html','projects.html','about.html','experience.html','contact.html','timeline.html','settings.html',...fs.readdirSync('projects').filter(x=>x.endsWith('.html')).map(x=>'projects/'+x)];
 let failures=[],accessibility=[];
 for(const [width,height] of [[1440,900],[390,844]]){
  const context=await browser.newContext({viewport:{width,height},reducedMotion:'reduce'});
  for(const path of pages){
   const page=await context.newPage();page.setDefaultTimeout(12000);page.setDefaultNavigationTimeout(20000);console.log('Checking',width,path);
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   if(path==='timeline.html'){
    // Exercise live OS changes with the site explicitly following the device.
    await page.goto('http://127.0.0.1:8000/settings.html');
    await page.locator('[name=motion][value=system]').check();
   }
   const response=await page.goto('http://127.0.0.1:8000/'+path,{waitUntil:'domcontentloaded'});
   await page.waitForTimeout(250);
   try{
    assert.equal(response.status(),200);
    assert.equal(await page.locator('.title-block-footer').count(),1,'title block footer');
    const badImages=await page.evaluate(async()=>{const urls=[...new Set([...document.images].filter(i=>i.getAttribute('src')||i.currentSrc).map(i=>i.currentSrc||i.src).filter(u=>u&&u.startsWith(location.origin+'/')))];const failures=[];for(let i=0;i<urls.length;i+=6){await Promise.all(urls.slice(i,i+6).map(async url=>{const img=new Image();img.src=url;try{await Promise.race([img.decode(),new Promise((_,reject)=>setTimeout(()=>reject(Error('image decode timeout')),8000))]);if(!img.naturalWidth)failures.push(url);}catch{failures.push(url);}}));}return failures;});
    assert.deepEqual(badImages,[],'local image failed to decode');
    if(path==='index.html'||path==='projects.html')assert(await page.locator('.phillips-screw').count()>0,'site-wide hardware restored');
    if(path==='settings.html'){
     assert.equal(await page.locator('[data-mechanical-demo],.workshop-settings').count(),0,'no advertised clockwork demo');
     const motion=()=>page.locator('html').getAttribute('data-motion');
     assert.equal(await motion(),'full','fresh visit enables full motion even on a reduced-motion device');
     await page.locator('[name=motion][value=reduce]').check();
     await page.reload({waitUntil:'domcontentloaded'});
     assert.equal(await motion(),'reduce','saved reduction survives reload');
     await page.locator('[data-preference-reset]').click();
     assert.equal(await motion(),'full','reset restores full motion');
     await page.locator('[name=motion][value=system]').check();
     assert.equal(await motion(),'reduce','device default follows the OS');
     await page.locator('[name=motion][value=full]').check();
     assert.equal(await motion(),'full','full motion overrides the OS');
    }
    if(path==='about.html'&&width>=1200){const r=await page.locator('.workshop-scene').boundingBox();assert(r&&r.height<height-150,'entire workshop fits desktop viewport below header');assert.equal(await page.locator('.peg-tool').count(),12);}
    if(width<=760){assert(await page.locator('.mobile-resume').isVisible(),'mobile resume without menu');}
    if(path==='projects/claw-machine.html')assert.equal(await page.locator('section#claw-subsystems').count(),0,'redundant systems section removed');
    await page.locator('figure.fit-image img').evaluateAll(imgs=>Promise.all(imgs.map(i=>{i.loading='eager';return Promise.race([i.decode(),new Promise((_,reject)=>setTimeout(()=>reject(Error('figure decode timeout '+i.src)),8000))]);})));const frames=await page.locator('figure.fit-image').evaluateAll(els=>els.filter(e=>e.getBoundingClientRect().width>0&&e.getBoundingClientRect().height>0).map(e=>{const i=e.querySelector('img'),r=i.getBoundingClientRect(),f=e.getBoundingClientRect();return {width:r.width,frame:f.width,ratio:Math.abs((r.width/r.height)/(i.naturalWidth/i.naturalHeight||Number(i.getAttribute('width'))/Number(i.getAttribute('height')))-1)};}));assert(frames.every(x=>x.width>0&&x.frame-x.width<8&&x.ratio<.05),'standalone image proportions and frame fit');
    assert.equal(await page.locator('.title-block-footer .footer-links a').count(),6,'footer links retained');
    assert(await page.evaluate(()=>getComputedStyle(document.body).backgroundSize==='128px 128px, 128px 128px, 32px 32px, 32px 32px'),'engineering grid spacing');
    await page.screenshot({path:'audit-screenshots/initial-'+width+'-'+path.replaceAll('/','-')+'.png',timeout:10000});
    if(path==='projects.html'){const r=await page.locator('#project-list .project-card-art').first().boundingBox();assert(r&&r.y<height-80,'project artwork should enter first viewport');}
    if(path.startsWith('projects/')){const preview=page.locator('.case-opening-media img');assert.equal(await preview.count(),1,'case opening image');const r=await preview.boundingBox();assert(r&&r.y<height-70,'case opening image enters first viewport');}
    if(path==='index.html'){assert(await page.locator('#showcase-rocket').isVisible(),'rocket is default');assert.equal(await page.locator('[data-showcase-select="0"]').getAttribute('aria-pressed'),'true');}
    // Check the first keyboard navigation target and scan WCAG A/AA rules.
    await page.keyboard.press('Tab');
    const focused=await page.evaluate(()=>document.activeElement?.tagName!=='BODY');
    assert(focused,'no keyboard focus target');
    await page.addScriptTag({path:require.resolve('axe-core/axe.min.js')});
    const axe=await page.evaluate(()=>window.axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}}));
    accessibility.push({path,width,violations:axe.violations.map(v=>({id:v.id,impact:v.impact,count:v.nodes.length,targets:v.nodes.slice(0,8).map(n=>n.target)}))});
    assert.equal(await page.locator('h1').count(),1);
    const overflow=await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+3);
    assert(!overflow,'horizontal page overflow');
    if(path==='index.html'){
     await page.locator('[data-home-role="analysis"]').focus();
     await page.keyboard.press('Enter');
     assert(await page.locator('#home-role-analysis').isVisible());
     assert.equal(await page.locator('[data-home-panel]:visible').count(),1);
    }
    if(path==='projects.html'){
     assert.equal(await page.locator('.project-card:visible').count(),10);
     if(!await page.locator('.directory-focus').evaluate(e=>e.open))await page.locator('.directory-focus summary').click();
     await page.locator('[data-filter="role-analysis"]').click();
     assert(await page.locator('.project-card[href="projects/materials-testing.html"]').isVisible());
     await page.locator('[data-project-search]').fill('carburizing');
     assert.equal(await page.locator('.project-card:visible').count(),1);
     await page.locator('[data-project-search]').fill('');
     await page.locator('[data-filter="all"]').click();
     await page.locator('[data-project-sort]').selectOption('newest');
     const years=await page.locator('.project-card:visible').evaluateAll(els=>els.map(e=>Number(e.dataset.year)));
     assert(years.every((x,i)=>i===0||years[i-1]>=x),'date sorting');
    }
    if(path==='timeline.html'){
     assert.equal(await page.locator('.career-row').count(),22,'career overview rows');
     const barBounds=await page.locator('.career-bar').evaluateAll(bars=>bars.map(b=>{const r=b.getBoundingClientRect(),t=b.parentElement.getBoundingClientRect();return {height:r.height,inside:r.top>=t.top-1&&r.bottom<=t.bottom+1};}));assert.equal(barBounds.length,22);assert.deepEqual(await page.locator('.career-group span:first-child').allTextContents(),['PROJECTS','WORK & LEADERSHIP','EDUCATION & CLASSES']);assert(barBounds.every(b=>b.height<=20&&b.inside),'all career bars contained in their own horizontal row');
     const gear=page.locator('.timeline-gear');await gear.scrollIntoViewIfNeeded();await page.waitForFunction(()=>!!document.querySelector('.timeline-gear')?.dataset.rotation);
     assert(await gear.isVisible(),'rack and pinion visible');assert.equal(await gear.getAttribute('aria-hidden'),'true');
     const readGear=()=>gear.evaluate(el=>({p:+el.dataset.pitch,r:+el.dataset.pitchRadius,n:+el.dataset.teeth,y:+el.dataset.travel,angle:+el.dataset.rotation}));
     const rest=await readGear();assert(Math.abs(rest.r-(await page.evaluate(()=>matchMedia('(max-width:760px),(hover:none),(pointer:coarse)').matches)?31.5:63))<1e-8,'enlarged pinion pitch radius');assert(Math.abs(rest.p*rest.n-2*Math.PI*rest.r)<1e-8,'matching circular pitch');
     assert(Math.abs(rest.angle-(180+180/rest.n+rest.y/rest.r*180/Math.PI))<1e-8,'initial phase');
     await page.emulateMedia({reducedMotion:'no-preference'});
     await page.evaluate(()=>{const el=document.querySelector('.timeline-gear');window.scrollTo(0,el.getBoundingClientRect().top+scrollY-100);});await page.waitForTimeout(150);const a=await readGear();
     await page.evaluate(()=>window.scrollBy(0,137));await page.waitForTimeout(150);const b=await readGear();
     assert(Math.abs(b.y-a.y)>20,'pinion advances with scroll');assert(Math.abs((b.angle-a.angle)*Math.PI/180*b.r-(b.y-a.y))<1e-6,'no slip pitch-radius rotation');
     // The rack is static during scrolling and the moving pinion is a separate layer.
     assert.equal(await gear.locator('.timeline-pinion-carriage').count(),0);
     assert(await page.locator('.timeline-pinion-carriage').evaluate(el=>getComputedStyle(el).transform!=='none'),'composited carriage');
     if(width>=1200){
      const box=await page.locator('.milestone-axis').boundingBox();await page.mouse.move(box.x+box.width/2,400);
      const trace=await page.evaluate(()=>{window.__gearTrace=[];let n=0;const run=()=>{const g=document.querySelector('.timeline-gear');window.__gearTrace.push({s:scrollY,y:+g.dataset.travel,a:+g.dataset.rotation});if(++n<36)requestAnimationFrame(run);};requestAnimationFrame(run);return true;});
      await page.mouse.wheel(0,120);await page.waitForTimeout(800);
      const samples=await page.evaluate(()=>window.__gearTrace);
      assert(new Set(samples.map(x=>x.s)).size>3,'wheel notch eased over multiple frames');
      assert(Math.abs(samples.at(-1).s-samples[0].s-120)<5,'wheel travel preserved');
      assert(samples.every(x=>Math.abs(x.a-(180+180/rest.n+x.y/rest.r*180/Math.PI))<1e-6),'meshing preserved through wheel animation');
     }
     await page.emulateMedia({reducedMotion:'reduce'});await page.waitForTimeout(100);const fixed=await readGear();await page.evaluate(()=>window.scrollBy(0,80));await page.waitForTimeout(100);assert.equal((await readGear()).angle,fixed.angle,'reduced-motion gear stays stationary');
     for(const row of await page.locator('[data-milestone]').all()){
      const toggle=row.locator('.milestone-toggle'),preview=row.locator('.milestone-preview'),img=preview.locator('img');
      if(await toggle.isVisible()){await toggle.click();assert(await preview.isVisible(),'mobile timeline preview');assert.equal(await toggle.getAttribute('aria-expanded'),'true');}
      else{await row.locator('.milestone-title').focus();assert(await preview.isVisible(),'desktop timeline preview');}
      await img.evaluate(i=>i.decode());assert(await img.evaluate(i=>i.naturalWidth>0),'timeline image decoded');const size=await img.boundingBox();assert(size&&size.height<=220,'bounded timeline thumbnail');
     }
    }
    if(path==='projects/claw-machine.html'){
     assert.equal(await page.locator('[data-component-catalog] .component-card').count(),0,'catalog should be deferred');
     await page.goto('http://127.0.0.1:8000/'+path+'#case-part-6');
     await page.waitForFunction(()=>document.querySelectorAll('[data-component-catalog] .component-card').length===29);
     const first=page.locator('[data-component-catalog] .component-card').first();
     await first.focus();await page.keyboard.press('Enter');
     assert(await page.locator('dialog[open]').isVisible(),'catalog keyboard lightbox');
     await page.keyboard.press('Escape');
     assert.equal(await page.locator('dialog[open]').count(),0);
     assert(await first.evaluate(e=>e===document.activeElement),'lightbox restores focus');
     await page.goto('http://127.0.0.1:8000/'+path+'#engineering-drawings');
     assert(await page.locator('#engineering-drawings').isVisible(),'deep linked disclosure');
     await page.waitForFunction(()=>[...document.querySelectorAll('#engineering-drawings object')].every(o=>o.getAttribute('data')));
    }
    assert.deepEqual(errors,[],'uncaught JavaScript exceptions');
   }catch(e){failures.push(width+' '+path+': '+e.message);}
   await page.screenshot({path:'audit-screenshots/'+width+'-'+path.replaceAll('/','-')+'.png',timeout:10000}).catch(()=>{});
   if(path==='timeline.html')await page.evaluate(()=>localStorage.removeItem('portfolio.preferences.v1'));
   await page.close();
  }
  await context.close();
 }
 fs.writeFileSync('audit-screenshots/accessibility.json',JSON.stringify(accessibility,null,2));
 console.log('Accessibility scan: '+accessibility.reduce((n,x)=>n+x.violations.length,0)+' page/rule occurrences; see artifact.');
 // A GitHub Pages 404 can be served at any nested missing path.
 const nested=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:'reduce'});
 await nested.route('**/missing/deep/page',route=>route.fulfill({status:404,contentType:'text/html',body:fs.readFileSync('404.html','utf8')}));
 try{await nested.goto('http://127.0.0.1:8000/missing/deep/page',{waitUntil:'domcontentloaded'});assert(await nested.evaluate(()=>[...document.querySelectorAll('link[rel=stylesheet],script[src]')].every(el=>new URL(el.href||el.src).pathname.split('/').filter(Boolean).length===1)),'404 assets must resolve at root');assert(await nested.evaluate(()=>getComputedStyle(document.body).backgroundSize==='128px 128px, 128px 128px, 32px 32px, 32px 32px'),'nested 404 grid and styles loaded');}catch(e){failures.push('Nested 404: '+e.message);}await nested.close();
 await browser.close();
 console.log(failures.length?failures.join('\n'):'All browser smoke checks passed');
 if(failures.length)process.exitCode=1;
})().catch(e=>{console.error(e);process.exit(1)});
