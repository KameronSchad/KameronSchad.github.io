/* Progressive enhancement: project filters, ordering, section navigation, image lightbox and mobile nav. */
(() => {
  const reduceMotion=document.documentElement.dataset.motion==='reduce'||window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const mobile=document.querySelector('[data-menu-toggle]');
  const nav=document.getElementById('main-navigation');
  if(mobile&&nav){
    mobile.addEventListener('click',()=>{
      const open=mobile.getAttribute('aria-expanded')!=='true';
      mobile.setAttribute('aria-expanded',String(open));
      nav.classList.toggle('is-open',open);
    });
    document.addEventListener('keydown',e=>{if(e.key==='Escape'&&mobile.getAttribute('aria-expanded')==='true'){mobile.setAttribute('aria-expanded','false');nav.classList.remove('is-open');mobile.focus();}});
    document.addEventListener('click',e=>{if(mobile.getAttribute('aria-expanded')==='true'&&!nav.contains(e.target)&&!mobile.contains(e.target)){mobile.setAttribute('aria-expanded','false');nav.classList.remove('is-open');}});
    nav.addEventListener('click',e=>{
      if(e.target.closest('a')){mobile.setAttribute('aria-expanded','false');nav.classList.remove('is-open');}
    });
  }
  const filterPanel=document.querySelector('[data-filters]');
  if(filterPanel){
    const buttons=[...filterPanel.querySelectorAll('[data-filter]')];
    const cards=[...document.querySelectorAll('.project-card[data-category]')];
    const empty=document.querySelector('[data-filter-empty]');
    const search=document.querySelector('[data-project-search]');
    const apply=name=>{
      let count=0;
      cards.forEach(card=>{const query=(search?.value||'').toLowerCase().trim().split(/\s+/).filter(Boolean);const haystack=((card.dataset.search||'')+' '+card.textContent).toLowerCase();const visible=(name==='all'||(name.startsWith('role-')?(card.dataset.roles||'').split(/\s+/).includes(name.slice(5)):card.dataset.category===name))&&query.every(word=>haystack.includes(word));card.hidden=!visible;if(visible)count++;});
      buttons.forEach(b=>{const active=b.dataset.filter===name;b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active));});
      if(empty)empty.hidden=count>0;
    };
    let current='all';
    const sorter=document.querySelector('[data-project-sort]');
    const grid=document.getElementById('project-list');
    const countLabel=document.querySelector('[data-project-count]');
    function filter(name){current=name;apply(name);const n=cards.filter(c=>!c.hidden).length;if(countLabel)countLabel.textContent=n+' '+(n===1?'project':'projects');}
    buttons.forEach(b=>b.addEventListener('click',()=>{filter(b.dataset.filter);history.replaceState(null,'',b.dataset.filter==='all'?location.pathname:location.pathname+'#'+b.dataset.filter);}));
    function fromHash(){const name=location.hash.slice(1);filter(buttons.some(b=>b.dataset.filter===name)?name:'all');}
    sorter?.addEventListener('change',()=>{const mode=sorter.value;const sorted=[...cards].sort((a,b)=>{const rank=Number(a.dataset.rank)-Number(b.dataset.rank);return mode==='featured'?rank:(mode==='newest'?Number(b.dataset.year)-Number(a.dataset.year):Number(a.dataset.year)-Number(b.dataset.year))||rank;});sorted.forEach(c=>grid?.appendChild(c));filter(current);});
    search?.addEventListener('input',()=>filter(current));
    fromHash();window.addEventListener('hashchange',fromHash);
  }
  const carousel=document.querySelector('[data-carousel]');
  if(carousel){
    const slides=[...carousel.querySelectorAll('[data-feature-slide]')];
    const tabs=document.querySelector('[data-carousel-tabs]');
    const prev=document.querySelector('[data-carousel-prev]');
    const next=document.querySelector('[data-carousel-next]');
    const pause=document.querySelector('[data-carousel-pause]');
    let active=0;let timer=null;let playing=!reduceMotion;
    if(slides.length&&tabs){
      slides.forEach((slide,i)=>{
        const button=document.createElement('button');button.type='button';
        button.textContent=slide.dataset.title||`Project ${i+1}`;
        button.setAttribute('aria-label',`Show ${slide.dataset.title||'project '+(i+1)}`);
        button.addEventListener('click',()=>{show(i);start();});tabs.appendChild(button);
      });
      const dots=[...tabs.querySelectorAll('button')];
      const show=i=>{
        active=(i+slides.length)%slides.length;
        slides.forEach((s,j)=>{s.hidden=j!==active;s.setAttribute('aria-hidden',String(j!==active));});
        dots.forEach((d,j)=>d.setAttribute('aria-current',String(j===active)));
      };
      const stop=()=>{clearInterval(timer);timer=null;};
      const start=()=>{stop();if(playing&&!document.hidden)timer=setInterval(()=>show(active+1),10000);};
      prev?.addEventListener('click',()=>{show(active-1);start();});
      next?.addEventListener('click',()=>{show(active+1);start();});
      const setPause=()=>{if(pause){pause.textContent=playing?'Pause':'Play';pause.setAttribute('aria-label',playing?'Pause slideshow':'Play slideshow');pause.setAttribute('aria-pressed',String(!playing));}};
      pause?.addEventListener('click',()=>{playing=!playing;setPause();start();});
      document.addEventListener('visibilitychange',start);
      carousel.addEventListener('focusin',stop);
      carousel.addEventListener('focusout',e=>{if(!carousel.contains(e.relatedTarget))start();});
      show(0);setPause();start();
    }
  }
  const toc=[...document.querySelectorAll('.case-toc a[href^="#"]')];
  if(toc.length&&'IntersectionObserver' in window){const tracked=toc.map(a=>({link:a,section:document.getElementById(a.hash.slice(1))})).filter(x=>x.section);let frame=0;const update=()=>{frame=0;let active=tracked[0];for(const x of tracked){if(x.section.getBoundingClientRect().top<=170)active=x;}for(const x of tracked){if(x===active)x.link.setAttribute('aria-current','location');else x.link.removeAttribute('aria-current');}};const onScroll=()=>{if(!frame)frame=requestAnimationFrame(update);};window.addEventListener('scroll',onScroll,{passive:true});update();}
  const dialog=document.getElementById('lightbox');
  const links=[...document.querySelectorAll('[data-lightbox]')];
  const rotation=a=>a.href.endsWith('/claw-build-bracket.jpg')?90:a.href.endsWith('/claw-build-mechanism.jpg')?-90:0;
  const fit=(img,w,h,angle)=>{
    if(!img.naturalWidth||!w||!h)return;
    const scale=Math.min(h/img.naturalWidth,w/img.naturalHeight);
    img.style.width=img.naturalWidth*scale+'px';
    img.style.height=img.naturalHeight*scale+'px';
    img.style.maxWidth='none';img.style.maxHeight='none';
    img.style.transform='rotate('+angle+'deg)';
  };
  for(const a of links){
    const angle=rotation(a),img=a.querySelector('img');
    if(!angle||!img)continue;
    a.style.overflow='hidden';a.style.position='relative';
    img.style.flexShrink='0';
    const resize=()=>fit(img,a.clientWidth,a.clientHeight,angle);
    img.addEventListener('load',resize);
    if('ResizeObserver' in window)new ResizeObserver(resize).observe(a);
    resize();
  }
  if(dialog&&typeof dialog.showModal==='function'){
    const photo=dialog.querySelector('[data-lightbox-image]');
    const caption=dialog.querySelector('[data-lightbox-caption]');
    const style=document.createElement('style');
    style.textContent='.lightbox.gallery-viewer{box-sizing:border-box;width:min(96vw,1400px);max-width:96vw;padding:48px 52px 16px}.gallery-viewer .gallery-stage{height:min(72vh,850px);display:flex;align-items:center;justify-content:center;overflow:hidden;background:#0c1623}.gallery-viewer .gallery-stage img{max-width:100%;max-height:100%;object-fit:contain;background:transparent;flex-shrink:0}.gallery-viewer .gallery-arrow{position:absolute;top:50%;transform:translateY(-50%);width:40px;height:48px;border:1px solid #59728a;border-radius:8px;background:#1e3446;color:#fff;font-size:28px;cursor:pointer}.gallery-viewer .gallery-prev{left:6px}.gallery-viewer .gallery-next{right:6px}.gallery-viewer .gallery-counter{position:absolute;top:15px;left:16px;color:#d3dfeb;font-size:.85rem}@media(max-width:540px){.lightbox.gallery-viewer{padding:48px 10px 64px}.gallery-viewer .gallery-stage{height:62vh;height:min(62dvh,620px)}.gallery-viewer .gallery-arrow{width:44px;height:44px;top:auto;bottom:10px;transform:none}.gallery-viewer .gallery-prev{left:12px}.gallery-viewer .gallery-next{right:12px}}';
    document.head.append(style);
    dialog.classList.add('gallery-viewer');
    const stage=document.createElement('div');stage.className='gallery-stage';photo.before(stage);stage.append(photo);
    const counter=document.createElement('span');counter.className='gallery-counter';counter.setAttribute('aria-live','polite');dialog.append(counter);
    const makeArrow=(name,label,glyph)=>{const b=document.createElement('button');b.type='button';b.className='gallery-arrow gallery-'+name;b.setAttribute('aria-label',label);b.textContent=glyph;dialog.append(b);return b;};
    const prev=makeArrow('prev','Previous image','‹'),next=makeArrow('next','Next image','›');
    let origin,group=[],index=0;
    const resize=()=>{const angle=rotation(group[index]);photo.removeAttribute('style');if(angle)fit(photo,stage.clientWidth,stage.clientHeight,angle);};
    photo.addEventListener('load',resize);
    if('ResizeObserver' in window)new ResizeObserver(()=>{if(dialog.open&&group.length)resize();}).observe(stage);
    const show=i=>{
      index=(i+group.length)%group.length;
      const a=group[index];photo.removeAttribute('style');photo.src=a.href;
      photo.alt=a.querySelector('img')?.alt||'Expanded project image';
      caption.textContent=a.dataset.caption||photo.alt;
      counter.textContent=(index+1)+' / '+group.length;
      prev.hidden=next.hidden=group.length<2;
      resize();
    };
    links.forEach(a=>a.addEventListener('click',e=>{
      e.preventDefault();origin=a;
      const gallery=a.closest('.cad-gallery,.life-gallery,.image-gallery,.gallery,[data-gallery]');
      group=gallery?[...gallery.querySelectorAll('[data-lightbox]')]:[a];
      dialog.showModal();show(group.indexOf(a));
    }));
    prev.addEventListener('click',()=>show(index-1));
    next.addEventListener('click',()=>show(index+1));
    dialog.addEventListener('keydown',e=>{if(group.length<2)return;if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();show(index+(e.key==='ArrowLeft'?-1:1));}});
    dialog.querySelector('[data-lightbox-close]')?.addEventListener('click',()=>dialog.close());
    dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close();});
    dialog.addEventListener('close',()=>{photo.removeAttribute('src');origin?.focus();});
  }
})();

/* Milestones: hover/focus previews on desktop, explicit disclosure on touch. */
(()=>{const rows=[...document.querySelectorAll('[data-milestone]')];if(!rows.length)return;const close= row=>{row.classList.remove('preview-open');row.querySelector('.milestone-toggle').setAttribute('aria-expanded','false');};for(const row of rows){const toggle=row.querySelector('.milestone-toggle');toggle.addEventListener('click',()=>{const open=!row.classList.contains('preview-open');rows.forEach(close);if(open){row.classList.add('preview-open');toggle.setAttribute('aria-expanded','true');}});row.addEventListener('keydown',e=>{if(e.key==='Escape'){close(row);row.querySelector('.milestone-dot').focus();row.classList.add('preview-dismissed');}});row.addEventListener('pointerenter',()=>row.classList.remove('preview-dismissed'));row.addEventListener('focusin',e=>{if(!row.contains(e.relatedTarget))row.classList.remove('preview-dismissed');});}document.addEventListener('click',e=>{if(!e.target.closest('[data-milestone]'))rows.forEach(close);});})();


/* Portfolio interaction enhancements — independent of the existing gallery and CAD viewers. */
(()=>{
  const main=document.querySelector('main');if(!main)return;
  const css=document.createElement('style');
  css.textContent=String.raw`
  .portfolio-top{position:fixed;right:clamp(14px,2.3vw,32px);bottom:clamp(16px,2.8vw,32px);z-index:95;width:48px;height:48px;border-radius:50%;background:var(--accent);color:var(--bg);border:1px solid var(--stroke);box-shadow:0 8px 22px #0004;display:grid;place-items:center;font:700 25px/1 system-ui;cursor:pointer;transition:opacity .18s,transform .18s}.portfolio-top[hidden]{display:none}.portfolio-top:hover{transform:translateY(-3px)}.portfolio-top:focus-visible,.portfolio-enhanced button:focus-visible,.portfolio-enhanced input:focus-visible,.portfolio-enhanced select:focus-visible{outline:2px solid var(--accent);outline-offset:3px}
  .portfolio-fastener{position:relative}.portfolio-fastener:before,.portfolio-fastener:after{content:none!important;display:none!important}.torx-corners{position:absolute;inset:0;pointer-events:none;z-index:4;display:block!important}.torx-corners>svg{position:absolute;width:12px!important;height:12px!important;opacity:.78;display:block!important;margin:0!important;max-width:none!important;max-height:none!important}.torx-corners>svg:nth-child(1){left:7px;top:7px}.torx-corners>svg:nth-child(2){right:7px;top:7px}.torx-corners>svg:nth-child(3){left:7px;bottom:7px}.torx-corners>svg:nth-child(4){right:7px;bottom:7px}.portfolio-fastener.skill-panel,.portfolio-fastener.case-facts,.portfolio-fastener.figure-note{padding-top:24px;padding-bottom:24px}.portfolio-fastener .project-card-art{isolation:isolate}
  .toolbox-tags{display:flex;flex-wrap:wrap;gap:7px;margin-top:10px}.toolbox-tags span{display:inline-flex;align-items:center;min-height:28px;padding:4px 9px;border:1px solid var(--stroke);border-radius:6px;color:var(--ink);background:var(--bg2);font-size:.79rem;line-height:1.35}.toolbox-tags span:before{content:"";width:5px;height:5px;border-radius:50%;background:var(--accent);margin-right:7px}
  @media(min-width:1250px){main.has-side-toc{padding-left:210px}.has-side-toc .case-toc{position:fixed;left:20px;top:112px;width:174px;max-height:calc(100vh - 145px);margin:0;background:transparent!important;border:0!important;backdrop-filter:none;overflow-y:auto;z-index:80}.has-side-toc .case-toc-inner{width:100%;display:flex;flex-direction:column;align-items:stretch;gap:4px;white-space:normal;overflow:visible;padding:0}.has-side-toc .case-toc-label{margin:0 0 12px 10px;color:var(--quiet)}.has-side-toc .case-toc a{display:block;border-left:2px solid var(--stroke);border-radius:0;padding:9px 10px;color:var(--muted);font-size:.83rem;line-height:1.4;background:transparent!important}.has-side-toc .case-toc a[aria-current="location"]{border-left-color:var(--accent);color:var(--ink);font-weight:700}.has-side-toc section[id]{scroll-margin-top:105px}}
  .portfolio-enhanced{border:1px solid var(--stroke);background:var(--panel);border-radius:14px;padding:clamp(14px,2.5vw,25px);margin:20px auto;color:var(--ink);min-width:0}.portfolio-enhanced h3{margin:0 0 8px;color:var(--ink)}.portfolio-enhanced p{color:var(--muted);font-size:.88rem;margin:8px 0}.portfolio-enhanced label{font-size:.85rem;color:var(--muted)}.portfolio-enhanced select,.portfolio-enhanced button{font:inherit;color:var(--ink);background:var(--bg2);border:1px solid var(--stroke);border-radius:7px;padding:8px;cursor:pointer}.portfolio-enhanced input[type=range]{width:100%;accent-color:var(--accent)}.portfolio-enhanced svg{display:block;width:100%;height:auto;overflow:visible}.portfolio-controls{display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin:12px 0}.portfolio-controls label{display:grid;gap:4px;flex:1;min-width:120px}.portfolio-chart-readout{font-variant-numeric:tabular-nums;min-height:46px;padding:10px;border:1px solid var(--stroke);border-radius:7px;background:var(--bg2)}.portfolio-chart-table{overflow:auto;max-height:290px;margin-top:12px}.portfolio-chart-table table{border-collapse:collapse;width:100%;font-size:.78rem;font-variant-numeric:tabular-nums}.portfolio-chart-table th,.portfolio-chart-table td{padding:7px;text-align:right;border-bottom:1px solid var(--stroke);white-space:nowrap}.portfolio-chart-table th:first-child,.portfolio-chart-table td:first-child{text-align:left}.portfolio-chart-table tr[data-active="true"]{background:var(--accent-soft)}.portfolio-chart-table th{position:sticky;top:0;background:var(--panel)}.portfolio-chart-svg{touch-action:pan-y;cursor:crosshair}.portfolio-chart-svg:focus-visible{outline:2px solid var(--accent);outline-offset:4px}.portfolio-chart-svg text{fill:var(--muted);font:12px system-ui}.portfolio-chart-svg .chart-grid{stroke:var(--stroke)}.portfolio-chart-svg .chart-measured{stroke:var(--accent);fill:var(--accent)}.portfolio-chart-svg .chart-cfd{stroke:#e69b52;fill:#e69b52}.gantry-demo svg text{font:12px system-ui;fill:var(--muted)}.gantry-demo .gantry-frame{stroke:var(--quiet);fill:var(--bg2)}.gantry-demo .gantry-axis{stroke:var(--stroke)}.gantry-demo .gantry-beam{stroke:var(--accent)}.gantry-demo .gantry-carriage{fill:var(--accent);stroke:var(--ink)}.gantry-demo output{font-variant-numeric:tabular-nums;color:var(--ink)}.gantry-demo .gantry-status{min-height:22px}
  @media(prefers-reduced-motion:reduce){.portfolio-top{transition:none}}
`;
  css.textContent+=`
@media(min-width:901px){
:root{--container:1120px}
body{font-size:15px;line-height:1.57}
.nav-wrap{min-height:66px;gap:14px}.main-nav{gap:clamp(12px,1.7vw,23px)}.main-nav>a.nav-resume{padding:7px 12px}
.portfolio-hero{padding-top:clamp(34px,4.4vw,68px);padding-bottom:36px;gap:clamp(36px,5vw,76px)}
.portfolio-hero h1{font-size:clamp(3.5rem,6vw,5.7rem);margin-bottom:18px}.portfolio-hero h2{font-size:clamp(1.15rem,1.8vw,1.55rem)}
.profile-visual{max-width:350px}.hero-lead{font-size:1rem!important}.hero-sub{font-size:.9rem!important;margin-bottom:18px!important}
.case-header{padding:32px 0 20px}.case-header h1{font-size:clamp(2.35rem,3.7vw,3.6rem);margin:9px 0 12px}
.inner-hero{padding-block:34px 24px}.inner-hero h1{font-size:clamp(2.4rem,4vw,3.8rem)}
.case-deck{font-size:1rem;line-height:1.6}.case-facts{gap:15px;padding:19px 22px}
.section{padding-block:42px}.section-header{margin-bottom:22px}.section-header h2,.work-copy h2,.case-intro h2{font-size:clamp(1.55rem,2.3vw,2.2rem)}
.work-section{gap:clamp(22px,3.3vw,45px);padding-block:26px}.case-intro{padding-block:25px}.outcome-section{padding:25px 28px}
.project-card-info{padding:16px 20px 20px}.project-card h3{font-size:1.15rem}.project-card-art{min-height:0}.projects-grid{gap:16px}
.about-grid{gap:24px!important;margin-bottom:26px!important}.about-experience-callout,.about-recognition{padding:22px!important}.about-experience-callout h2{font-size:1.7rem}.about-recognition h2{font-size:2.2rem!important}
.toolbox-grid .skill-panel{padding:23px 16px 20px!important}.toolbox-grid{gap:12px!important}.toolbox-tags{gap:5px!important}.toolbox-tags span{padding:3px 7px!important;min-height:25px}
.btn{min-height:39px;padding:8px 14px}.case-toc{top:66px}.case-toc-inner{min-height:43px}
.portfolio-enhanced{padding:18px 22px;margin:24px auto}.portfolio-top{width:42px;height:42px;font-size:22px}
}
@media(min-width:1250px){main.has-side-toc{padding-left:190px}.has-side-toc .case-toc{top:92px;left:16px;width:160px;max-height:calc(100vh - 115px)}.has-side-toc .case-toc a{padding:7px 9px;font-size:.8rem;border-bottom:0}.has-side-toc section[id]{scroll-margin-top:90px}.has-side-toc>.shell{max-width:1050px}}
@media(max-width:900px){.torx-corners>svg{width:10px!important;height:10px!important}}
`;
  css.textContent+="\n/* Phillips hardware: keep the tiny project links screw-free. */\n.portfolio-fastener:before,.portfolio-fastener:after{display:none!important;content:none!important}\n.phillips-corners{position:absolute;inset:0;pointer-events:none;z-index:5;display:block}\n.phillips-screw{position:absolute;width:14px;height:14px;display:grid;place-items:center;pointer-events:auto;touch-action:none;cursor:default;opacity:.64;user-select:none;-webkit-user-select:none}\n.phillips-screw svg{display:block!important;width:11px!important;height:11px!important;max-width:none!important;max-height:none!important;margin:0!important;transform:rotate(var(--turn,0deg));pointer-events:none}\n.phillips-screw:nth-child(1){top:5px;left:5px}.phillips-screw:nth-child(2){top:5px;right:5px}.phillips-screw:nth-child(3){bottom:5px;left:5px}.phillips-screw:nth-child(4){bottom:5px;right:5px}\n.phillips-screw:hover,.phillips-screw.unscrewing,.phillips-screw:focus-visible{opacity:1;cursor:grab}.phillips-screw.removed{opacity:0;pointer-events:none}\n.portfolio-fastener:is(.portfolio-enhanced,.skill-panel,.case-facts,.figure-note,.about-experience-callout,.settings-panel,.outcome-section,.method-card,.technical-case,.snippet-card,.capability){padding-top:25px!important;padding-bottom:25px!important}\n.claw-film .film-caption,.claw-film figcaption{padding-bottom:20px}.claw-film .eyebrow{margin-left:6px}\n.mechanical-cutaway{position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:89}\n.mechanical-falling{z-index:90!important;pointer-events:none!important;position:relative!important}\n.mechanical-fallen{visibility:hidden!important;pointer-events:none!important}\n.mechanical-restore{position:fixed;left:50%;bottom:22px;transform:translateX(-50%);z-index:96;border:1px solid #b58a56;background:#2a211a;color:#f1d4a6;box-shadow:0 6px 20px #0006;padding:8px 14px;border-radius:8px;font-size:.78rem}\n@media(min-width:901px){.secondary-work{grid-template-columns:repeat(5,minmax(0,1fr));gap:12px}.secondary-work>div:first-child{grid-column:1/-1;padding:0 0 3px}.secondary-work>a{padding:12px;min-height:76px}}\n@media(max-width:900px){.phillips-screw{width:12px;height:12px}.phillips-screw svg{width:9px!important;height:9px!important}}\n";
  css.textContent+="\n.portfolio-top{opacity:0;visibility:hidden;pointer-events:none;transform:translateY(10px);transition:opacity .32s ease,transform .32s ease,visibility .32s;background:var(--panel2);color:var(--accent);border:1px solid var(--accent);box-shadow:0 5px 20px #0005;width:43px;height:43px}.portfolio-top.is-visible{opacity:1;visibility:visible;pointer-events:auto;transform:translateY(0)}.portfolio-top.is-visible:hover{transform:translateY(-3px);background:var(--accent);color:var(--bg)}.portfolio-top svg{width:22px;height:22px;display:block}.portfolio-fastener>.phillips-corners{position:absolute!important;inset:0!important;display:block!important;margin:0!important;padding:0!important;line-height:0!important;font-size:0!important;width:auto!important;height:auto!important;pointer-events:none!important}.portfolio-fastener>.phillips-corners>.phillips-screw{position:absolute!important;display:grid!important;margin:0!important;padding:0!important;cursor:default!important;line-height:0!important;letter-spacing:0!important;transform:none!important}.phillips-screw:nth-child(1){top:6px!important;left:6px!important;bottom:auto!important;right:auto!important}.phillips-screw:nth-child(2){top:6px!important;right:6px!important;bottom:auto!important;left:auto!important}.phillips-screw:nth-child(3){bottom:6px!important;left:6px!important;top:auto!important;right:auto!important}.phillips-screw:nth-child(4){bottom:6px!important;right:6px!important;top:auto!important;left:auto!important}.case-facts>div:last-of-type{border-right:0!important}.about-portrait img{border-radius:14px 14px 0 0!important}.about-portrait figcaption{border-radius:0!important}.portfolio-fastener.case-facts{padding-inline:23px!important}.portfolio-fastener.case-facts>div{min-width:0}.portfolio-fastener.claw-film figcaption{padding-bottom:23px!important}.mechanical-cutaway{image-rendering:auto}@media(prefers-reduced-motion:reduce){.portfolio-top{transition:none!important}}\n";
  document.head.append(css);
  const reduced=()=>document.documentElement.dataset.motion==='reduce'||matchMedia('(prefers-reduced-motion: reduce)').matches;
  const top=document.createElement('button');top.type='button';top.className='portfolio-top';top.setAttribute('aria-label','Back to top');top.setAttribute('aria-hidden','true');top.tabIndex=-1;top.innerHTML='<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 19V6m-6 6 6-6 6 6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';document.body.append(top);
  const scroll=()=>{const shown=window.scrollY>420;top.classList.toggle('is-visible',shown);top.setAttribute('aria-hidden',String(!shown));top.tabIndex=shown?0:-1;};window.addEventListener('scroll',scroll,{passive:true});scroll();top.addEventListener('click',()=>{const target=document.querySelector('h1');if(target){target.setAttribute('tabindex','-1');target.focus({preventScroll:true});}window.scrollTo({top:0,behavior:reduced()?'auto':'smooth'});});
  if(main.querySelector('.case-toc'))main.classList.add('has-side-toc');

  // Hidden, reversible mechanical cutaway. Compact navigation links stay clean.
  const screwTargets='.project-card,.skill-panel,.case-facts,.figure-note,.about-experience-callout,.experience-feature,.contact-primary,.portfolio-enhanced,.rocket-morph,.method-card,.capability,.timeline-card,.technical-case,.snippet-card,.settings-panel,.claw-film,.outcome-section,.code-archive';
  const dropped=new Set(),panels=new Map(),particles=[];let scene=null,ctx=null,raf=0,restoreButton=null,lastScene=0;
  const screwIcon='<svg viewBox="0 0 20 20" aria-hidden="true" focusable="false"><defs><radialGradient id="phillips-metal"><stop offset="0" stop-color="#bcc6c9"/><stop offset="1" stop-color="#58656d"/></radialGradient></defs><circle cx="10" cy="10" r="8" fill="var(--panel2)" stroke="var(--quiet)" stroke-width="1.25"/><path d="M8.6 5.1h2.8v3.5h3.5v2.8h-3.5v3.5H8.6v-3.5H5.1V8.6h3.5z" fill="var(--bg)" stroke="var(--quiet)" stroke-width=".55" stroke-linejoin="round"/></svg>';
  function requestScene(){if(!raf)raf=requestAnimationFrame(drawScene);}
  function makeScene(){if(scene)return;scene=document.createElement('canvas');scene.className='mechanical-cutaway';scene.setAttribute('aria-hidden','true');document.body.append(scene);ctx=scene.getContext('2d');restoreButton=document.createElement('button');restoreButton.type='button';restoreButton.className='mechanical-restore';restoreButton.textContent='Reassemble panels ↻';restoreButton.hidden=true;document.body.append(restoreButton);restoreButton.addEventListener('click',restore);requestScene();}
  function restore(){for(const [el,state] of panels){state.animation?.cancel();el.classList.remove('mechanical-fallen','mechanical-falling');if(state.inertBefore)el.inert=true;else el.inert=false;for(const s of state.screws){s.classList.remove('removed','unscrewing');s.tabIndex=0;s.style.removeProperty('--turn');s.setAttribute('aria-label','Fastener');}state.removed=0;}dropped.clear();particles.length=0;restoreButton.hidden=true;requestScene();}

  // The cutaway is one continuous clockwork world. Gear sprites are cached;
  // layer speeds depend only on scroll, not the pointer.
  const gearCache=new Map();
  function gearSprite(teeth,metal){const key=teeth+metal;if(gearCache.has(key))return gearCache.get(key);const cv=document.createElement('canvas');cv.width=cv.height=256;const g=cv.getContext('2d'),r=112;g.translate(128,128);
    const brass=metal==='brass',copper=metal==='copper',hi=brass?'#edcf88':copper?'#d39a66':'#9daeb1',mid=brass?'#9f7434':copper?'#805039':'#4b6268',lo=brass?'#493416':copper?'#39231d':'#1c3037';
    const grad=g.createLinearGradient(-r,-r,r,r);grad.addColorStop(0,hi);grad.addColorStop(.38,mid);grad.addColorStop(.68,lo);grad.addColorStop(.82,mid);grad.addColorStop(1,hi);
    g.beginPath();for(let i=0;i<teeth*4;i++){const a=i*Math.PI*2/(teeth*4),rad=(i%4===1||i%4===2)?r:r*(1-3.2/teeth);const x=Math.cos(a)*rad,y=Math.sin(a)*rad;i?g.lineTo(x,y):g.moveTo(x,y);}g.closePath();g.fillStyle=grad;g.fill();g.strokeStyle=hi;g.lineWidth=1.5;g.stroke();
    // Machined openings and bevels.
    g.globalCompositeOperation='destination-out';const count=teeth>35?7:5;for(let i=0;i<count;i++){g.beginPath();const a=i*Math.PI*2/count;g.arc(Math.cos(a)*r*.49,Math.sin(a)*r*.49,r*.225,0,Math.PI*2);g.fill();}
    g.globalCompositeOperation='source-over';for(let i=0;i<count;i++){g.beginPath();const a=i*Math.PI*2/count;g.arc(Math.cos(a)*r*.49,Math.sin(a)*r*.49,r*.225,0,Math.PI*2);g.strokeStyle=lo;g.lineWidth=3;g.stroke();}
    for(const [rad,col,wd] of [[r*.83,hi,1.5],[r*.78,lo,2],[r*.22,hi,2],[r*.18,lo,3]]){g.beginPath();g.arc(0,0,rad,0,Math.PI*2);g.strokeStyle=col;g.lineWidth=wd;g.stroke();}
    g.beginPath();g.arc(0,0,r*.14,0,Math.PI*2);g.fillStyle=grad;g.fill();g.strokeStyle=hi;g.stroke();g.fillStyle=lo;g.fillRect(-r*.10,-r*.018,r*.20,r*.036);g.fillRect(-r*.018,-r*.10,r*.036,r*.20);
    for(let i=0;i<teeth;i++){const a=i*Math.PI*2/teeth;g.beginPath();g.moveTo(Math.cos(a)*r*.91,Math.sin(a)*r*.91);g.lineTo(Math.cos(a)*r*.98,Math.sin(a)*r*.98);g.strokeStyle='#ffffff24';g.lineWidth=.8;g.stroke();}
    gearCache.set(key,cv);return cv;}
  function wheel(x,y,r,teeth,rot,metal){ctx.save();ctx.translate(x,y);ctx.rotate(rot);ctx.drawImage(gearSprite(teeth,metal),-r*128/112,-r*128/112,2*r*128/112,2*r*128/112);ctx.restore();}
  function pipe(points,width,metal){ctx.lineJoin='round';ctx.lineCap='round';ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.lineWidth=width+5;ctx.strokeStyle='#080706aa';ctx.stroke();ctx.lineWidth=width;ctx.strokeStyle=metal==='copper'?'#704328':'#35494a';ctx.stroke();ctx.lineWidth=width*.66;ctx.strokeStyle=metal==='copper'?'#aa7146':'#607575';ctx.stroke();ctx.lineWidth=width*.22;ctx.strokeStyle=metal==='copper'?'#e4b584':'#97a8a4';ctx.stroke();for(const [x,y] of points.slice(1,-1)){ctx.save();ctx.translate(x,y);ctx.fillStyle='#684c32';ctx.strokeStyle='#bd9866';ctx.fillRect(-width*.6,-width*.65,width*1.2,width*1.3);ctx.strokeRect(-width*.6,-width*.65,width*1.2,width*1.3);ctx.restore();}}
  function gauge(x,y,r,now,seed){ctx.save();ctx.translate(x,y);ctx.beginPath();ctx.arc(0,0,r+5,0,Math.PI*2);ctx.fillStyle='#38261a';ctx.fill();ctx.strokeStyle='#c49e62';ctx.lineWidth=2.4;ctx.stroke();ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.fillStyle='#c7bc99';ctx.fill();for(let i=0;i<11;i++){const a=i*Math.PI*1.5/10+Math.PI*.75;ctx.beginPath();ctx.moveTo(Math.cos(a)*r*.75,Math.sin(a)*r*.75);ctx.lineTo(Math.cos(a)*r*.91,Math.sin(a)*r*.91);ctx.strokeStyle='#514334';ctx.lineWidth=1;ctx.stroke();}const a=-1.5+Math.sin(now*.0004+seed)*.55;ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(Math.cos(a)*r*.72,Math.sin(a)*r*.72);ctx.strokeStyle='#722f22';ctx.lineWidth=2;ctx.stroke();ctx.beginPath();ctx.arc(0,0,2.5,0,Math.PI*2);ctx.fillStyle='#403226';ctx.fill();ctx.restore();}
  function lantern(x,y,now,seed){const flick=.90+.05*Math.sin(now*.004+seed)+.03*Math.sin(now*.011+seed);const glow=ctx.createRadialGradient(x,y,3,x,y,112);glow.addColorStop(0,'rgba(255,183,65,'+(.33*flick)+')');glow.addColorStop(.45,'rgba(228,143,47,.12)');glow.addColorStop(1,'#d6891800');ctx.fillStyle=glow;ctx.fillRect(x-112,y-112,224,224);ctx.save();ctx.translate(x,y);ctx.fillStyle='#32261a';ctx.strokeStyle='#bc9554';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-15,-13);ctx.lineTo(-9,-22);ctx.lineTo(9,-22);ctx.lineTo(15,-13);ctx.closePath();ctx.fill();ctx.stroke();const glass=ctx.createLinearGradient(-11,0,11,0);glass.addColorStop(0,'#7b4b18');glass.addColorStop(.45,'#ffdf8c');glass.addColorStop(.65,'#ffd477');glass.addColorStop(1,'#9b6127');ctx.fillStyle=glass;ctx.fillRect(-11,-13,22,29);ctx.strokeRect(-11,-13,22,29);ctx.strokeStyle='#473320';ctx.beginPath();ctx.moveTo(-4,-13);ctx.lineTo(-4,16);ctx.moveTo(4,-13);ctx.lineTo(4,16);ctx.stroke();ctx.fillStyle='#5e4227';ctx.fillRect(-15,16,30,5);ctx.strokeStyle='#bb9056';ctx.strokeRect(-15,16,30,5);ctx.restore();}
  function steam(x,y,now,seed){for(let i=0;i<7;i++){const f=((now*.00019+i/7+seed)%1+1)%1,r=10+f*28,xx=x+Math.sin(f*4+seed)*22,yy=y-f*108;const g=ctx.createRadialGradient(xx,yy,0,xx,yy,r);g.addColorStop(0,'rgba(190,202,192,'+(.14*Math.sin(Math.PI*f))+')');g.addColorStop(1,'#abb5ad00');ctx.fillStyle=g;ctx.fillRect(xx-r,yy-r,r*2,r*2);}}
  function drawWorld(w,h,now){const sy=scrollY;ctx.fillStyle='#100e0c';ctx.fillRect(0,0,w,h);const base=ctx.createLinearGradient(0,0,w,h);base.addColorStop(0,'#201a15');base.addColorStop(.45,'#0d1110');base.addColorStop(1,'#281a12');ctx.fillStyle=base;ctx.fillRect(0,0,w,h);
    // Riveted rear plates, then three independent depth planes.
    ctx.save();ctx.translate(0,-(sy*.27)%180);for(let y=-180;y<h+180;y+=180)for(let x=-100;x<w+180;x+=230){ctx.fillStyle=((x+y)%3===0)?'#28201a':'#1b1d1b';ctx.strokeStyle='#080a09';ctx.lineWidth=2;ctx.fillRect(x+2,y+2,226,176);ctx.strokeRect(x+2,y+2,226,176);for(const dx of [10,218])for(const dy of [10,170]){ctx.fillStyle='#4e3a29';ctx.beginPath();ctx.arc(x+dx,y+dy,2.2,0,Math.PI*2);ctx.fill();}}ctx.restore();
    for(const [layer,rate,opacity,scale] of [[0,.38,.33,.69],[1,.62,.73,.92],[2,.91,1,1.12]]){ctx.save();ctx.globalAlpha=opacity;ctx.translate(0,-sy*rate);const stride=layer===2?410:330,first=Math.floor((sy*rate-450)/stride)*stride;for(let row=first;row<sy*rate+h+450;row+=stride){const seed=Math.sin(row*.013+layer*1.7)*.5+.5;const cx=w*(.12+.29*seed),cy=row+130+layer*42;const teeth=[42,28,18],r=100*scale,rs=[r,r*28/42,r*18/42],ang=seed*.95-.42,theta=now*.00015*(layer===0?.66:1);const x2=cx+Math.cos(ang)*(rs[0]+rs[1]-8*scale),y2=cy+Math.sin(ang)*(rs[0]+rs[1]-8*scale);const a2=ang+1.15,x3=x2+Math.cos(a2)*(rs[1]+rs[2]-6*scale),y3=y2+Math.sin(a2)*(rs[1]+rs[2]-6*scale);
      if(layer!==0){pipe([[-40,row+32],[w*.44,row+32],[w*.44,row+225],[w+45,row+225]],layer===2?15:10,layer===2?'copper':'steel');pipe([[w*.85,row-40],[w*.85,row+120],[w*.65,row+120],[w*.65,row+stride+45]],layer===2?12:8,'copper');}
      wheel(cx,cy,rs[0],teeth[0],theta+seed,'brass');wheel(x2,y2,rs[1],teeth[1],-theta*42/28+ang+Math.PI/28,'steel');wheel(x3,y3,rs[2],teeth[2],theta*42/18+a2,'copper');
      const far=w*(.78+.12*seed),fr=r*.83;wheel(far,row+92,fr,34,-theta*42/34+seed,'copper');wheel(far-fr*.35,row+92+fr*1.4,fr*.53,18,theta*42/18,'brass');
      if(layer===1){gauge(w*.44,row+225,19,now,seed);gauge(w*.85,row+120,15,now,seed+1);}if(layer===2){lantern(w*(.57+.1*seed),row+285,now,seed);steam(w*.85,row+120,now,seed);gauge(w*.44,row+32,24,now,seed);}
    }ctx.restore();}
    const vignette=ctx.createRadialGradient(w*.5,h*.5,60,w*.5,h*.5,Math.max(w,h)*.72);vignette.addColorStop(0,'#0000');vignette.addColorStop(1,'#0008');ctx.fillStyle=vignette;ctx.fillRect(0,0,w,h);}
  function drawScene(now){raf=0;if(!ctx)return;if(now-lastScene<40&&!reduced()){requestScene();return;}lastScene=now;const w=innerWidth,h=innerHeight,dpr=Math.min(1.5,devicePixelRatio||1);if(scene.width!==Math.round(w*dpr)||scene.height!==Math.round(h*dpr)){scene.width=Math.round(w*dpr);scene.height=Math.round(h*dpr);}ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);if(dropped.size){ctx.save();ctx.beginPath();for(const el of dropped){const r=el.getBoundingClientRect();if(r.bottom>0&&r.top<h){if(ctx.roundRect)ctx.roundRect(r.left,r.top,r.width,r.height,10);else ctx.rect(r.left,r.top,r.width,r.height);}}ctx.clip();drawWorld(w,h,reduced()?0:now);ctx.restore();}
   for(let i=particles.length-1;i>=0;i--){const p=particles[i],t=(now-p.t)/1000;if(t>1.3){particles.splice(i,1);continue;}ctx.save();ctx.translate(p.x+p.vx*t,p.y+p.vy*t+390*t*t);ctx.rotate(p.r+t*8);ctx.globalAlpha=Math.max(0,1-t/1.3);if(p.screw){ctx.fillStyle='#84949c';ctx.strokeStyle='#c4d0d4';ctx.fillRect(-2,-2,4,14);ctx.strokeRect(-2,-2,4,14);ctx.beginPath();ctx.arc(0,-2,6,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.strokeStyle='#26313a';ctx.beginPath();ctx.moveTo(-3,-2);ctx.lineTo(3,-2);ctx.moveTo(0,-5);ctx.lineTo(0,1);ctx.stroke();}else{ctx.fillStyle='#d3b17e';ctx.fillRect(-1,-1,2,2);}ctx.restore();}
   if((!document.hidden&&dropped.size&&!reduced()&&[...dropped].some(el=>{const r=el.getBoundingClientRect();return r.bottom>0&&r.top<h;}))||particles.length)requestScene();}
  function fall(el,state){makeScene();restoreButton.hidden=false;state.inertBefore=el.inert;el.inert=true;el.classList.add('mechanical-falling');const finish=()=>{el.classList.remove('mechanical-falling');el.classList.add('mechanical-fallen');dropped.add(el);requestScene();};if(reduced()||!el.animate){finish();return;}state.animation=el.animate([{transform:'translateY(0) rotate(0)',opacity:1},{transform:'translateY(40px) rotate(3deg)',opacity:1,offset:.22},{transform:'translateY(115vh) rotate(19deg)',opacity:0}],{duration:850,easing:'cubic-bezier(.35,.02,.82,.5)'});state.animation.onfinish=finish;}
  function removeScrew(el,state,s){if(s.classList.contains('removed'))return;makeScene();const r=s.getBoundingClientRect(),now=performance.now();s.classList.add('removed');s.tabIndex=-1;s.setAttribute('aria-label','Removed fastener');state.removed++;restoreButton.hidden=false;if(!reduced()){particles.push({x:r.left+r.width/2,y:r.top+r.height/2,vx:(Math.random()-.5)*50,vy:-35,r:0,t:now,screw:true});for(let i=0;i<7;i++)particles.push({x:r.left+r.width/2,y:r.top+r.height/2,vx:(Math.random()-.5)*110,vy:-Math.random()*90,r:Math.random()*6,t:now,screw:false});}requestScene();if(state.removed===4)fall(el,state);}
  document.querySelectorAll(screwTargets).forEach(el=>{if(el.closest('.secondary-work,.project-pagination,.resource-links')||el.querySelector(':scope > .phillips-corners'))return;el.classList.add('portfolio-fastener');const frame=document.createElement('span');frame.className='phillips-corners';const state={removed:0,screws:[]};panels.set(el,state);for(let i=0;i<4;i++){const s=document.createElement('span');s.className='phillips-screw';s.setAttribute('role','button');s.setAttribute('tabindex','0');s.setAttribute('aria-label','Fastener');s.innerHTML=screwIcon;state.screws.push(s);let spinning=false;const activate=()=>{if(spinning||s.classList.contains('removed'))return;spinning=true;if(reduced()){spinning=false;removeScrew(el,state,s);return;}s.classList.add('unscrewing');const start=performance.now();const tick=now=>{if(!s.classList.contains('unscrewing')){spinning=false;return;}const t=Math.min(1,(now-start)/440);s.style.setProperty('--turn',String(-t*720)+'deg');if(t===1){spinning=false;s.classList.remove('unscrewing');removeScrew(el,state,s);}else requestAnimationFrame(tick);};requestAnimationFrame(tick);};s.addEventListener('pointerdown',e=>{e.stopPropagation();});s.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();activate();});s.addEventListener('keydown',e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();e.stopPropagation();if(!e.repeat)activate();}});frame.append(s);}el.append(frame);});
  window.addEventListener('scroll',()=>{if(dropped.size)requestScene();},{passive:true});window.addEventListener('resize',()=>{if(dropped.size)requestScene();});document.addEventListener('keydown',e=>{if(e.key==='Escape'&&restoreButton&&!restoreButton.hidden)restore();});
  const skills=document.getElementById('skills');
  if(skills&&!skills.querySelector('.toolbox-tags')){const heading=skills.querySelector('h2');if(heading)heading.textContent='Engineering toolbox';skills.querySelectorAll('.skill-panel').forEach((panel,i)=>{if(i>2)return;const p=panel.querySelector('p');if(!p)return;const tags=document.createElement('div');tags.className='toolbox-tags';p.textContent.split(/,\s*(?![^()]*\))/).forEach(s=>{const tag=document.createElement('span');tag.textContent=s;tags.append(tag);});p.replaceWith(tags);});}
  if(!reduced()&&'IntersectionObserver' in window){
    const originals=new Map(),running=new Set(),pending=new Map();
    const countText=(s,t)=>s.replace(/\d+(?:\.\d+)?/g,n=>(Number(n)*t).toFixed((n.split('.')[1]||'').length));
    const io=new IntersectionObserver(entries=>{for(const entry of entries){const el=entry.target,original=originals.get(el);if(!entry.isIntersecting||entry.intersectionRatio<.55){if(pending.has(el)){clearTimeout(pending.get(el));pending.delete(el);}continue;}if(running.has(el)||pending.has(el))continue;pending.set(el,setTimeout(()=>{pending.delete(el);const rect=el.getBoundingClientRect();if(rect.bottom<=0||rect.top>=innerHeight)return;running.add(el);io.unobserve(el);const start=performance.now();function tick(now){const t=Math.min(1,(now-start)/2200),e=1-(1-t)*(1-t);el.textContent=reduced()||t===1?original:countText(original,e);if(t<1&&!reduced())requestAnimationFrame(tick);}requestAnimationFrame(tick);},240));}}, {threshold:[0,.55]});
    document.querySelectorAll('.project-evidence strong,.film-evidence strong,.figure-note h3,.about-recognition h2').forEach(el=>{const original=el.textContent.trim();if(/^\d+(?:\.\d+)?(?:[–—/]\s*\d+(?:\.\d+)?)?(?:%|°|\+| ft|st| GPA)?(?: underprediction)?$/.test(original)){originals.set(el,original);el.setAttribute('aria-label',original);el.textContent=countText(original,0);io.observe(el);}});
  }
})();
