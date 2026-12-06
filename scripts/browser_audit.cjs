const {chromium}=require('playwright');
const fs=require('node:fs');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({headless:true});
 fs.mkdirSync('audit-screenshots',{recursive:true});
 const pages=['index.html','projects.html','about.html','experience.html','contact.html','timeline.html','settings.html',...fs.readdirSync('projects').filter(x=>x.endsWith('.html')).map(x=>'projects/'+x)];
 let failures=[],accessibility=[];
 for(const [width,height] of [[1440,900],[390,844]]){
  const context=await browser.newContext({viewport:{width,height},reducedMotion:'reduce'});
  for(const path of pages){
   const page=await context.newPage();
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   const response=await page.goto('http://127.0.0.1:8000/'+path,{waitUntil:'domcontentloaded'});
   await page.waitForTimeout(250);
   try{
    assert.equal(response.status(),200);
    assert.equal(await page.locator('.title-block-footer').count(),1,'title block footer');
    assert.equal(await page.locator('.title-block-footer .footer-links a').count(),6,'footer links retained');
    assert(await page.evaluate(()=>getComputedStyle(document.body).backgroundSize==='128px 128px, 128px 128px, 32px 32px, 32px 32px'),'engineering grid spacing');
    await page.screenshot({path:'audit-screenshots/initial-'+width+'-'+path.replaceAll('/','-')+'.png',timeout:10000});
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
   await page.close();
  }
  await context.close();
 }
 fs.writeFileSync('audit-screenshots/accessibility.json',JSON.stringify(accessibility,null,2));
 console.log('Accessibility scan: '+accessibility.reduce((n,x)=>n+x.violations.length,0)+' page/rule occurrences; see artifact.');
 await browser.close();
 console.log(failures.length?failures.join('\n'):'All browser smoke checks passed');
 if(failures.length)process.exitCode=1;
})().catch(e=>{console.error(e);process.exit(1)});
