const {chromium}=require('playwright');
const fs=require('node:fs');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({headless:true});
 fs.mkdirSync('audit-screenshots',{recursive:true});
 const pages=['index.html','projects.html','about.html','experience.html','contact.html','timeline.html','settings.html',...fs.readdirSync('projects').filter(x=>x.endsWith('.html')).map(x=>'projects/'+x)];
 let failures=[];
 for(const [width,height] of [[1440,900],[390,844]]){
  const context=await browser.newContext({viewport:{width,height},reducedMotion:'reduce'});
  for(const path of pages){
   const page=await context.newPage();
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   const response=await page.goto('http://127.0.0.1:8000/'+path,{waitUntil:'domcontentloaded'});
   await page.waitForTimeout(250);
   try{
    assert.equal(response.status(),200);
    assert.equal(await page.locator('h1').count(),1);
    const overflow=await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+3);
    assert(!overflow,'horizontal page overflow');
    if(path==='index.html'){
     await page.locator('[data-home-role="analysis"]').click();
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
 await browser.close();
 console.log(failures.length?failures.join('\n'):'All browser smoke checks passed');
 if(failures.length)process.exitCode=1;
})().catch(e=>{console.error(e);process.exit(1)});
