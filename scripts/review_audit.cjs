const {chromium}=require('playwright');
const fs=require('node:fs');
const assert=require('node:assert/strict');
const origin='http://127.0.0.1:8000/';
(async()=>{
 const browser=await chromium.launch({headless:true,args:['--enable-webgl','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const out='audit-screenshots/review';fs.mkdirSync(out,{recursive:true});
 const results=[],failures=[],violations=[];
 const files=['index.html','projects.html','about.html','experience.html','timeline.html','contact.html','settings.html','projects/client-device.html','projects/claw-machine.html','projects/nose-cone-drag.html','projects/materials-testing.html','projects/helmet-mount.html','projects/garage-shelves.html','projects/trebuchet.html','projects/adjustable-wrench.html','projects/scene-shop.html','404.html'];
 for(const theme of ['dark','light']){
  const ctx=await browser.newContext({viewport:{width:1440,height:900},colorScheme:theme,reducedMotion:'reduce'});
  for(const path of files){
   const pg=await ctx.newPage();pg.setDefaultTimeout(12000);pg.setDefaultNavigationTimeout(20000);console.log('Reviewing',theme,path);const errors=[];pg.on('pageerror',e=>errors.push(e.message));
   try{
    await pg.goto(origin+path,{waitUntil:'domcontentloaded'});await pg.waitForTimeout(200);
    assert.equal(await pg.locator('html').getAttribute('data-theme'),theme);
    assert.equal(await pg.locator('.title-block-footer').count(),1);
    const primary=pg.locator('a.btn-primary,button.btn-primary').first();
    if(await primary.count()){const c=await primary.evaluate(el=>{const s=getComputedStyle(el);return {bg:s.backgroundColor,fg:s.color,image:s.backgroundImage};});assert.equal(c.image,'none');assert.equal(c.bg,theme==='light'?'rgb(0, 103, 106)':'rgb(130, 216, 210)');assert.equal(c.fg,theme==='light'?'rgb(255, 255, 255)':'rgb(11, 17, 25)');}
    const checkImg=async(sel,maxDelta=.04)=>{
     const img=pg.locator(sel).first();await img.scrollIntoViewIfNeeded();
     await img.evaluate(i=>i.decode());const d=await img.evaluate(i=>({w:i.getBoundingClientRect().width,h:i.getBoundingClientRect().height,nw:i.naturalWidth,nh:i.naturalHeight}));
     assert(d.w>0&&d.h>0&&d.nw>0,'missing image '+sel);
     assert(Math.abs((d.w/d.h)/(d.nw/d.nh)-1)<maxDelta,'image ratio '+sel+' '+JSON.stringify(d));
    };
    const shot=async(sel,name)=>{const el=pg.locator(sel).first();await el.scrollIntoViewIfNeeded();await el.screenshot({path:out+'/'+theme+'-'+name+'.png',timeout:15000});};
    const open=async(id)=>{await pg.locator('#'+id).evaluate(e=>{if(e.tagName==='DETAILS')e.open=true;for(let p=e.parentElement;p;p=p.parentElement)if(p.tagName==='DETAILS')p.open=true;});};
    if(path==='index.html'){await pg.locator('[data-home-role="product"]').click();assert(await pg.locator('#home-role-product').isVisible());assert(await pg.locator('.featured-project-heading').isVisible());await shot('#featured','featured');}
    if(path==='projects.html'){const c=await pg.locator('.card-number').first().evaluate(e=>({color:getComputedStyle(e).color,background:getComputedStyle(e).backgroundColor}));if(theme==='light')assert.equal(c.color,'rgb(18, 59, 69)');await shot('.projects-grid','directory');}
    if(path==='about.html'){assert.equal(await pg.locator('.peg-tool').count(),12);await pg.locator('#peg-project').selectOption('claw');assert(await pg.locator('.peg-tool.off-project').count()>0);await pg.locator('#peg-project').selectOption('all');await checkImg('.about-portrait img');assert.equal(await pg.locator('.course-year').count(),3);assert.equal(await pg.locator('.skill-group').count(),4);await shot('.about-lead','about');await shot('#coursework','coursework');await shot('#skills','skills');}
    if(path==='experience.html'){await checkImg('.experience-feature>img');await shot('.experience-feature','experience');}
    if(path==='projects/claw-machine.html'){await open('fabrication-gallery');assert.equal(await pg.locator('#pneumatic-analysis').count(),0);const image=pg.locator('#fabrication-gallery [data-photo-turn="180"] img');assert.equal(await image.count(),1);assert.equal(await image.evaluate(e=>getComputedStyle(e).transform),'matrix(-1, 0, 0, -1, 0, 0)');await shot('#fabrication-gallery','claw-photos');}
    if(path==='projects/nose-cone-drag.html'){await open('cfd-workflow');assert.equal(await pg.locator('#cfd-workflow .flow-field-figure img').count(),3);assert.equal(await pg.locator('.rocket-velocity-image').count(),0);for(const img of await pg.locator('#cfd-workflow img').all()){await img.scrollIntoViewIfNeeded();await img.evaluate(e=>e.decode());assert(await img.evaluate(async e=>{const full=new Image();full.src=e.getAttribute('src');await full.decode();return full.naturalWidth===2048&&e.naturalWidth>0&&Math.abs((e.naturalWidth/e.naturalHeight)/(full.naturalWidth/full.naturalHeight)-1)<.02;}),'CFD original and responsive aspect ratio');}await shot('#cfd-workflow','cfd-fields');await pg.locator('#rocket-morph').scrollIntoViewIfNeeded();await pg.waitForTimeout(400);await shot('#rocket-morph','rocket-points');}
    if(path==='projects/materials-testing.html'){await checkImg('.hardness-figure img');const bg=await pg.locator('.audit-data-table tbody td').first().evaluate(e=>getComputedStyle(e).backgroundColor);assert(!bg.includes('rgba(0, 0, 0, 0)'),'transparent data table');await shot('.hardness-figure','hardness-graph');await shot('#flexure','flexure-table');}
    if(path==='projects/helmet-mount.html'){assert.equal(await pg.locator('#controlled-test-plan').count(),0);assert(await pg.locator('.helmet-poster').isVisible());await pg.locator('[data-helmet-load]').click();await pg.waitForFunction(()=>document.querySelector('[data-helmet-viewer]').dataset.viewerReady==='true',{},{timeout:20000});assert(await pg.locator('[data-helmet-viewer] canvas').isVisible());await pg.locator('[data-helmet-reset]').click();await pg.locator('[data-helmet-zoom-in]').click();await shot('.local-cad-viewer','helmet-cad');}
    if(path==='projects/garage-shelves.html'){assert.equal(await pg.locator('#load-path-sketch').count(),0);}
    if(path==='projects/trebuchet.html'){assert.equal(await pg.locator('.treb-double').count(),1);assert.equal(await pg.locator('#treb-result svg text').filter({hasText:/^×2$/}).count(),0);await shot('#treb-result','trebuchet-chart');}
    if(path==='projects/adjustable-wrench.html'){await open('drawings');assert.equal(await pg.locator('#drawings .cad-gallery-item img').count(),4);assert.equal(await pg.locator('#drawings .drawing-sheet-link').count(),0);await checkImg('#drawings .cad-gallery-item img');await shot('#drawings','wrench-drawings');}
    if(path==='projects/scene-shop.html'){await checkImg('.work-media img[width="732"]');await shot('.work-media .media-figure:has(img[width="732"])','shop-photo');}
    if(path==='404.html'){assert(await pg.locator('a[href="/index.html"]').count()>0);await shot('.error-layout','404');}
    await pg.addScriptTag({path:require.resolve('axe-core/axe.min.js')});
    const axe=await pg.evaluate(()=>window.axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}}));
    violations.push({theme,path,rules:axe.violations.map(x=>({id:x.id,targets:x.nodes.map(n=>n.target)}))});
    assert.deepEqual(errors,[],'page errors');results.push({theme,path,result:'passed'});
   }catch(e){failures.push(theme+' '+path+': '+e.message);await pg.screenshot({path:out+'/'+theme+'-failure-'+path.replaceAll('/','-')+'.png'}).catch(()=>{});}
   await pg.close();
  }
  await ctx.close();
 }
 // Ensure both directions form one complete cycle and every previous link is reciprocal.
 const slugs=fs.readdirSync('projects').filter(x=>x.endsWith('.html'));
 const nav={};for(const slug of slugs){const s=fs.readFileSync('projects/'+slug,'utf8');const m=s.match(/<section class="shell project-pagination"[^>]*>([\s\S]*?)<\/section>/);assert(m);const links=[...m[1].matchAll(/href="([^"]+)"/g)].map(x=>x[1]);assert.equal(links.length,3);nav[slug]={prev:links[0],next:links[2]};}
 let key=slugs[0],seen=new Set();while(!seen.has(key)){seen.add(key);assert(nav[key]);assert.equal(nav[nav[key].next].prev,key);key=nav[key].next;}assert.equal(key,slugs[0]);assert.equal(seen.size,10);
 fs.writeFileSync(out+'/results.json',JSON.stringify({results,failures,violations,navigation:nav},null,2));
 console.log('Review checks passed:',results.length,'Failures:',failures.length,'Project cycle:',seen.size,'Accessibility rule occurrences:',violations.reduce((s,x)=>s+x.rules.length,0));console.log(failures.join('\n'));
 await browser.close();if(failures.length)process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=1;});
