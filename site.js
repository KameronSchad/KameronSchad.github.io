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
    const roleRanks={"aerospace":["nose-cone-drag","matlab-methods","helmet-mount","claw-machine"],"mechanical":["claw-machine","helmet-mount","client-device","adjustable-wrench","nose-cone-drag","scene-shop","garage-shelves","trebuchet"],"manufacturing":["scene-shop","materials-testing","claw-machine","garage-shelves","adjustable-wrench","client-device","helmet-mount","trebuchet"],"analysis":["nose-cone-drag","materials-testing","matlab-methods","helmet-mount","claw-machine","trebuchet"],"product":["helmet-mount","claw-machine","garage-shelves","client-device","scene-shop","adjustable-wrench"]};
    const roleLabels={"role-aerospace":"Aerospace & propulsion: Aerodynamics, CFD, test data and hardware prototyping.","role-mechanical":"Mechanical design: CAD, assemblies, mechanisms, fits and failure investigation.","role-manufacturing":"Manufacturing & fabrication: Shop work, digital fabrication, assembly and tooling.","role-analysis":"Analysis & test: Numerical models, simulation and experimental results.","role-product":"Product & outdoor equipment: Practical products, user testing and iterative prototyping."};
    const roleStatus=document.querySelector('[data-role-status]');
    function dateCompare(a,b,direction){const ay=Number(a.dataset.year),by=Number(b.dataset.year);if(ay!==by)return direction*(ay-by);const ap=Number(a.dataset.period||0),bp=Number(b.dataset.period||0);if(!ap||!bp)return ap?-1:bp?1:0;return direction*(ap-bp);}
    function reorder(){const mode=sorter?.value||'featured';const dateNote=document.getElementById('date-order-note');if(dateNote)dateNote.hidden=mode==='featured';const order=roleRanks[current.slice(5)]||[];const rank=c=>Number(c.dataset.rank);const relevance=c=>{const key=(c.getAttribute('href')||'').split('/').pop().replace('.html','');const n=order.indexOf(key);return n<0?999:n;};[...cards].sort((a,b)=>mode==='newest'?dateCompare(a,b,-1)||rank(a)-rank(b):mode==='oldest'?dateCompare(a,b,1)||rank(a)-rank(b):current.startsWith('role-')?relevance(a)-relevance(b)||rank(a)-rank(b):rank(a)-rank(b)).forEach(c=>grid?.appendChild(c));document.dispatchEvent(new Event('portfolio:layout-change'));}
    const aliases={design:'role-mechanical',analysis:'role-analysis',fabrication:'role-manufacturing'};
    function filter(name){current=name;apply(name);reorder();const n=cards.filter(c=>!c.hidden).length;if(countLabel)countLabel.textContent=n+' '+(n===1?'project':'projects');}
    function choose(name){filter(name);history.replaceState(null,'',location.pathname+location.search+(name==='all'?'':'#'+name));}
    buttons.forEach(b=>b.addEventListener('click',()=>choose(b.dataset.filter)));
    function fromHash(){const raw=location.hash.slice(1),name=aliases[raw]||raw;filter(buttons.some(b=>b.dataset.filter===name)?name:'all');}
    document.querySelector('[data-reset-filters]')?.addEventListener('click',()=>{if(search)search.value='';if(sorter)sorter.value='featured';choose('all');search?.focus();});
    sorter?.addEventListener('change',()=>filter(current));
    search?.addEventListener('input',()=>filter(current));
    fromHash();window.addEventListener('hashchange',fromHash);
  }
  // Compact, progressively enhanced role chooser. Without JS all role narratives remain visible.
  const roleExplorer=document.querySelector('.role-explorer');
  if(roleExplorer){const roleButtons=[...roleExplorer.querySelectorAll('[data-home-role]')],rolePanels=[...roleExplorer.querySelectorAll('[data-home-panel]')];const selectRole=key=>{roleButtons.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.homeRole===key)));rolePanels.forEach(x=>x.hidden=x.dataset.homePanel!==key);};roleButtons.forEach(b=>b.addEventListener('click',()=>selectRole(b.dataset.homeRole)));selectRole(roleButtons[0].dataset.homeRole);}
  const catalog=document.querySelector('[data-catalog-src]');
  if(catalog){const disclosure=catalog.closest('details');let started=false;const load=()=>{if(started)return;started=true;const script=document.createElement('script');script.src=catalog.dataset.catalogSrc;script.onerror=()=>{started=false;catalog.textContent='Catalog unavailable. See the operator’s manual.';};document.head.append(script);};if(!disclosure||disclosure.open)load();else disclosure.addEventListener('toggle',()=>{if(disclosure.open)load();});}
  function loadDrawingPdfs(root){root.querySelectorAll('object[data-deferred-pdf]').forEach(o=>{if(!o.closest('details')||o.closest('details').open){o.data=o.dataset.deferredPdf;o.removeAttribute('data-deferred-pdf');}});}
  document.addEventListener('toggle',e=>{if(e.target instanceof HTMLDetailsElement&&e.target.open)loadDrawingPdfs(e.target);},true);loadDrawingPdfs(document);
  const copyEmail=document.querySelector('[data-copy-email]');if(copyEmail)copyEmail.addEventListener('click',async()=>{const status=document.querySelector('[data-copy-status]');try{await navigator.clipboard.writeText('kameronschad6@gmail.com');if(status)status.textContent='Email address copied.';}catch{if(status)status.textContent='Copy unavailable. Email: kameronschad6@gmail.com';}});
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
  // Open supporting material before following a section deep link.
  function revealAnchor(hash){if(!hash||hash==='#')return null;let id;try{id=decodeURIComponent(hash.slice(1));}catch{return null;}const target=document.getElementById(id);if(!target)return null;if(target.tagName==='DETAILS')target.open=true;for(let parent=target.parentElement;parent;parent=parent.parentElement){if(parent.tagName==='DETAILS')parent.open=true;}return target;}
  document.addEventListener('click',e=>{const a=e.target instanceof Element?e.target.closest('a[href^="#"]'):null;if(a)revealAnchor(a.hash);});
  window.addEventListener('hashchange',()=>{const target=revealAnchor(location.hash);if(target)requestAnimationFrame(()=>target.scrollIntoView({block:'start'}));});
  document.addEventListener('toggle',e=>{if(e.target instanceof HTMLDetailsElement){document.dispatchEvent(new Event('portfolio:layout-change'));}},true);
  const initialAnchor=revealAnchor(location.hash);if(initialAnchor)requestAnimationFrame(()=>initialAnchor.scrollIntoView({block:'start'}));
  const toc=[...document.querySelectorAll('.case-toc a[href^="#"]')];
  if(toc.length&&'IntersectionObserver' in window){const tracked=toc.map(a=>({link:a,section:document.getElementById(a.hash.slice(1))})).filter(x=>x.section);let frame=0;const update=()=>{frame=0;let active=tracked[0];for(const x of tracked){if(x.section.getClientRects().length&&x.section.getBoundingClientRect().top<=170)active=x;}for(const x of tracked){if(x===active)x.link.setAttribute('aria-current','location');else x.link.removeAttribute('aria-current');}};const onScroll=()=>{if(!frame)frame=requestAnimationFrame(update);};window.addEventListener('scroll',onScroll,{passive:true});update();}
  const dialog=document.getElementById('lightbox');
  const links=[...document.querySelectorAll('[data-lightbox]')];
  const rotation=a=>{
    if(a.hasAttribute('data-full-turn'))return Number(a.dataset.fullTurn)||0;
    const file=new URL(a.href,location.href).pathname.split('/').pop();
    return ({'claw-build-bracket.jpg':90,'claw-build-mechanism.jpg':180,'claw-iteration-02.jpg':90,'claw-iteration-04.jpg':180})[file]||0;
  };
  const fit=(img,w,h,angle)=>{
    if(!img.naturalWidth||!w||!h)return;
    const quarterTurn=Math.abs(angle)%180===90;
    const scale=Math.min(w/(quarterTurn?img.naturalHeight:img.naturalWidth),h/(quarterTurn?img.naturalWidth:img.naturalHeight));
    img.style.width=img.naturalWidth*scale+'px';
    img.style.height=img.naturalHeight*scale+'px';
    img.style.maxWidth='none';img.style.maxHeight='none';
    img.style.transform='rotate('+angle+'deg)';
  };
  for(const a of links){
    const angle=rotation(a),img=a.querySelector('img');
    if(!angle||!img||a.dataset.previewOriented==='true')continue;
    if(Math.abs(angle)%180===0){img.style.transform='rotate('+angle+'deg)';continue;}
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
    const resize=()=>{if(!group.length)return;const angle=rotation(group[index]);photo.removeAttribute('style');if(angle)fit(photo,stage.clientWidth,stage.clientHeight,angle);};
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
    document.addEventListener('click',e=>{const a=e.target instanceof Element?e.target.closest('[data-lightbox]'):null;if(!a)return;
      e.preventDefault();origin=a;
      const gallery=a.closest('.cad-gallery,.life-gallery,.image-gallery,.gallery,[data-gallery]');
      group=gallery?[...gallery.querySelectorAll('[data-lightbox]')]:[a];
      dialog.showModal();show(group.indexOf(a));
    });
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
  css.textContent+="\n/* Phillips hardware: keep the tiny project links screw-free. */\n.portfolio-fastener:before,.portfolio-fastener:after{display:none!important;content:none!important}\n.phillips-corners{position:absolute;inset:0;pointer-events:none;z-index:5;display:block}\n.phillips-screw{position:absolute;width:14px;height:14px;display:grid;place-items:center;pointer-events:auto;touch-action:none;cursor:default;opacity:1;user-select:none;-webkit-user-select:none}\n.phillips-screw svg{display:block!important;width:11px!important;height:11px!important;max-width:none!important;max-height:none!important;margin:0!important;transform:rotate(var(--turn,0deg));pointer-events:none}\n.phillips-screw:nth-child(1){top:5px;left:5px}.phillips-screw:nth-child(2){top:5px;right:5px}.phillips-screw:nth-child(3){bottom:5px;left:5px}.phillips-screw:nth-child(4){bottom:5px;right:5px}\n.phillips-screw:hover,.phillips-screw.unscrewing,.phillips-screw:focus-visible{opacity:1;cursor:default;outline:none;box-shadow:none}.phillips-screw.removed{opacity:0;pointer-events:none}\n.portfolio-fastener:is(.portfolio-enhanced,.skill-panel,.case-facts,.figure-note,.about-experience-callout,.settings-panel,.outcome-section,.method-card,.technical-case,.snippet-card,.capability){padding-top:25px!important;padding-bottom:25px!important}\n.claw-film .film-caption,.claw-film figcaption{padding-bottom:20px}.claw-film .eyebrow{margin-left:6px}\n.mechanical-cutaway{position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:89}\n.mechanical-falling,.mechanical-falling *{visibility:hidden!important;pointer-events:none!important}.mechanical-falling{position:relative!important}.mechanical-fall-proxy{position:fixed;z-index:91;pointer-events:none;isolation:isolate;transform-origin:center}\n.mechanical-fallen{visibility:hidden!important;pointer-events:none!important}\n.mechanical-restore{position:fixed;left:50%;bottom:22px;transform:translateX(-50%);z-index:96;border:1px solid #b58a56;background:#2a211a;color:#f1d4a6;box-shadow:0 6px 20px #0006;padding:8px 14px;border-radius:8px;font-size:.78rem}\n@media(min-width:901px){.secondary-work{grid-template-columns:repeat(5,minmax(0,1fr));gap:12px}.secondary-work>div:first-child{grid-column:1/-1;padding:0 0 3px}.secondary-work>a{padding:12px;min-height:76px}}\n@media(max-width:900px){.phillips-screw{width:12px;height:12px}.phillips-screw svg{width:9px!important;height:9px!important}}\n";
  css.textContent+="\n.portfolio-top{opacity:0;visibility:hidden;pointer-events:none;transform:translateY(10px);transition:opacity .32s ease,transform .32s ease,visibility .32s;background:var(--panel2);color:var(--accent);border:1px solid var(--accent);box-shadow:0 5px 20px #0005;width:43px;height:43px}.portfolio-top.is-visible{opacity:1;visibility:visible;pointer-events:auto;transform:translateY(0)}.portfolio-top.is-visible:hover{transform:translateY(-3px);background:var(--accent);color:var(--bg)}.portfolio-top svg{width:22px;height:22px;display:block}.portfolio-fastener>.phillips-corners{position:absolute!important;inset:0!important;display:block!important;margin:0!important;padding:0!important;line-height:0!important;font-size:0!important;width:auto!important;height:auto!important;pointer-events:none!important}.portfolio-fastener>.phillips-corners>.phillips-screw{position:absolute!important;display:grid!important;margin:0!important;padding:0!important;cursor:default!important;line-height:0!important;letter-spacing:0!important;transform:none!important}.phillips-screw:nth-child(1){top:6px!important;left:6px!important;bottom:auto!important;right:auto!important}.phillips-screw:nth-child(2){top:6px!important;right:6px!important;bottom:auto!important;left:auto!important}.phillips-screw:nth-child(3){bottom:6px!important;left:6px!important;top:auto!important;right:auto!important}.phillips-screw:nth-child(4){bottom:6px!important;right:6px!important;top:auto!important;left:auto!important}.case-facts>div:last-of-type{border-right:0!important}.about-portrait img{border-radius:14px 14px 0 0!important}.about-portrait figcaption{border-radius:0!important}.portfolio-fastener.case-facts{padding-inline:23px!important}.portfolio-fastener.case-facts>div{min-width:0}.portfolio-fastener.claw-film figcaption{padding-bottom:23px!important}.mechanical-cutaway{image-rendering:auto}@media(prefers-reduced-motion:reduce){.portfolio-top{transition:none!important}}\n";
  css.textContent+="\n/* Engineering notebook grid: two very low-contrast scales, stationary in document space. */\nbody{--paper-minor:rgba(151,183,201,.030);--paper-major:rgba(151,183,201,.050);background-image:linear-gradient(var(--paper-major) 1px,transparent 1px),linear-gradient(90deg,var(--paper-major) 1px,transparent 1px),linear-gradient(var(--paper-minor) 1px,transparent 1px),linear-gradient(90deg,var(--paper-minor) 1px,transparent 1px),radial-gradient(ellipse at 85% -8%,#20374688 0,transparent 34rem),radial-gradient(ellipse at 3% 24rem,#14323b48,transparent 30rem);background-size:128px 128px,128px 128px,32px 32px,32px 32px,100% 100%,100% 100%;background-position:0 0;background-repeat:repeat,repeat,repeat,repeat,no-repeat,no-repeat;background-color:var(--bg);background-attachment:scroll}\n:root[data-theme=\"light\"] body{--paper-minor:rgba(64,103,129,.038);--paper-major:rgba(64,103,129,.065);background-image:linear-gradient(var(--paper-major) 1px,transparent 1px),linear-gradient(90deg,var(--paper-major) 1px,transparent 1px),linear-gradient(var(--paper-minor) 1px,transparent 1px),linear-gradient(90deg,var(--paper-minor) 1px,transparent 1px),radial-gradient(ellipse at 85% -8%,#d9ecf1 0,transparent 34rem);background-size:128px 128px,128px 128px,32px 32px,32px 32px,100% 100%;background-repeat:repeat,repeat,repeat,repeat,no-repeat}\n.mechanical-restore{background:var(--panel2);color:var(--accent);border-color:var(--accent);transition:background .18s,color .18s,box-shadow .18s}.mechanical-restore:hover{background:var(--accent);color:var(--bg);box-shadow:0 6px 20px #0005}\n";
  css.textContent+="\n/* One uninterrupted notebook surface. Section spacing supplies the hierarchy. */\nbody{--paper-minor:rgba(151,183,201,.035);--paper-major:rgba(151,183,201,.065)}\n:root[data-theme=\"light\"] body{--paper-minor:rgba(64,103,129,.045);--paper-major:rgba(64,103,129,.075)}\n:root body{background-color:var(--bg)!important;background-image:linear-gradient(var(--paper-major) 1px,transparent 1px),linear-gradient(90deg,var(--paper-major) 1px,transparent 1px),linear-gradient(var(--paper-minor) 1px,transparent 1px),linear-gradient(90deg,var(--paper-minor) 1px,transparent 1px)!important;background-size:128px 128px,128px 128px,32px 32px,32px 32px!important;background-position:0 0!important;background-repeat:repeat!important;background-attachment:scroll!important}\n:root body :is(.featured-section,.selected-work,.design-reveal-section,.claw-film-section,.showcase-section,.proof-section,.contact-band){background:transparent!important;border-block:0!important}\n:root body :is(.inner-hero,.work-section,.case-intro,.cad-section,.project-resources,.skill-ribbon-items,.project-pagination,.showcase-controls){border-block:0!important}\n.site-footer{border-top:0!important}\n/* Controls are solid surfaces. Preserve intentional accent states and primary gradients. */\n:where(button,select,input[type=\"search\"],input[type=\"text\"]){background-color:var(--panel)}\n:root body :is(.filter-row button,.main-nav>a.nav-resume,.btn-secondary,.showcase-tabs button,.showcase-buttons button,.showcase-controls button,.milestone-toggle,.project-view-switch a,.preference-option,.chart-profile-picker button,.portfolio-enhanced select,.portfolio-enhanced button,.point-actions button,.point-profile-controls button,.sort-label select,.project-search input,.rocket-model-controls select){background-color:var(--panel)!important}\n:root body :is(.filter-row button,.main-nav>a.nav-resume,.btn-secondary,.showcase-tabs button,.showcase-buttons button,.showcase-controls button,.milestone-toggle,.project-view-switch a,.preference-option,.chart-profile-picker button,.portfolio-enhanced select,.portfolio-enhanced button,.point-actions button,.point-profile-controls button):hover{background-color:var(--panel2)!important}\n:root body :is(.filter-row button.active,.filter-row button[aria-pressed=\"true\"],.showcase-tabs button[aria-current=\"true\"],.showcase-selectors button[aria-pressed=\"true\"],.project-view-switch a[aria-current=\"page\"],.preference-option:has(input:checked),.chart-profile-picker button[aria-pressed=\"true\"]){background-color:color-mix(in srgb,var(--accent) 14%,var(--panel))!important;color:var(--accent)}\n:root body :is(.gantry-demo-controls button[aria-pressed=\"true\"],.point-actions button[aria-pressed=\"true\"],.point-profile-controls button[aria-pressed=\"true\"]){background-color:var(--accent)!important;color:var(--bg)}\n:root body .btn-primary{background-color:var(--accent)!important}\n.mechanical-aperture{position:absolute;z-index:89;pointer-events:none;border-radius:10px;box-shadow:inset 0 0 5px 3px #090807,inset 0 0 24px 9px #0009,inset 0 0 45px #0005;contain:paint}\n";
  css.textContent+=".portfolio-fastener>.phillips-corners>.phillips-screw:not(.removed):is(:hover,:focus,:focus-visible,:active){opacity:1!important;cursor:default!important;outline:none!important;box-shadow:none!important;background:none!important;filter:none!important}.portfolio-fastener>.phillips-corners>.phillips-screw svg{filter:none!important}";
  css.textContent+=".phillips-screw{--screw-face:#354650;--screw-rim:#61717a;--screw-slot:#17232b}.phillips-screw:not(.removed){opacity:1!important}.phillips-screw.removed{opacity:0!important}:root[data-theme=\"light\"] .phillips-screw{--screw-face:#aebbc1;--screw-rim:#798a93;--screw-slot:#65747d}";
  css.textContent+="\n/* Opaque control surfaces, including anchor elements styled as cards.\n   Keep ordinary inline links, diagrams and native range tracks untouched. */\n:root body :is(button,select,input[type=\"search\"],input[type=\"text\"],input[type=\"email\"],a.btn,a.nav-resume,.secondary-work>a,.quick-project-grid a,.resource-links>a,.project-pagination>a:not(.pagination-all),.contact-grid>a,.contact-primary,.project-card,.method-card,.timeline-card,.capability,.skill-ribbon-items a,.project-view-switch,.project-view-switch>a,.preference-option,.milestone-preview,.toolbox-tags>span){background-color:var(--panel)!important}\n:root body :is(.secondary-work>a,.quick-project-grid a,.resource-links>a,.contact-grid>a,.contact-primary,.project-pagination>a:not(.pagination-all),.method-card,.project-view-switch>a,.skill-ribbon-items a):hover{background-color:var(--panel2)!important}\n:root body :is(.filter-row button.active,.filter-row button[aria-pressed=\"true\"],.showcase-tabs button[aria-current=\"true\"],.showcase-selectors button[aria-pressed=\"true\"],.project-view-switch a[aria-current=\"page\"],.preference-option:has(input:checked),.chart-profile-picker button[aria-pressed=\"true\"]){background-color:color-mix(in srgb,var(--accent) 14%,var(--panel))!important}\n:root body :is(.gantry-demo-controls button[aria-pressed=\"true\"],.point-actions button[aria-pressed=\"true\"],.point-profile-controls button[aria-pressed=\"true\"],.btn-primary,.portfolio-top.is-visible:hover,.mechanical-restore:hover){background-color:var(--accent)!important;color:var(--bg)}\n:root body .portfolio-top{background-color:var(--panel2)!important}\n:root body .portfolio-top.is-visible:hover{background-color:var(--accent)!important}\n:root body .card-number{background-color:var(--panel)!important}\n";
  css.textContent+="\n/* Baked clockwork: one shared virtual world behind independently clipped openings. */\n.mechanical-aperture{overflow:hidden!important;background:#211c15;box-shadow:none!important;isolation:isolate}\n.mechanical-aperture::after{content:\"\";position:absolute;inset:0;z-index:9;pointer-events:none;border-radius:inherit;box-shadow:inset 0 0 5px 3px #0a0907,inset 0 0 22px 7px #0008,inset 0 0 45px #0004}\n:root[data-theme=\"light\"] .mechanical-aperture{background:#94816b}\n:root[data-theme=\"light\"] .mechanical-aperture::after{box-shadow:inset 0 0 4px 2px #514535bb,inset 0 0 18px 5px #463a2866,inset 0 0 34px #503a2022}\n.clockwork-window{position:absolute;inset:0;overflow:hidden;isolation:isolate;pointer-events:none;background:radial-gradient(ellipse at 45% 35%,#433629,#191510)}\n.clockwork-daylight{background:radial-gradient(ellipse at 45% 35%,#d0c0a4,#89765d)}\n.clockwork-plane{position:absolute;height:1px;overflow:visible;pointer-events:none;will-change:transform;transform:translate3d(0,0,0)}\n.clockwork-plane-0{z-index:0;filter:brightness(.8)}\n.clockwork-plane-1{z-index:1;opacity:.62;filter:brightness(.74)}\n.clockwork-plane-2{z-index:2;opacity:.90;filter:brightness(.90)}\n.clockwork-plane-3{z-index:3}\n.clockwork-daylight .clockwork-plane-0{filter:brightness(.88)}\n.clockwork-daylight .clockwork-plane-1{opacity:.65;filter:brightness(.76)}\n.clockwork-daylight .clockwork-plane-2{opacity:.9;filter:brightness(.94)}\n.clockwork-tile{position:absolute;left:0;overflow:visible}\n.clockwork-window img{display:block!important;max-width:none!important;max-height:none!important;pointer-events:none;user-select:none}\n.clockwork-pipe-tile{position:absolute;inset:0;width:100%;height:100%;z-index:3}\n.clockwork-gear-anchor{position:absolute;z-index:2;pointer-events:none}\n.clockwork-gear-anchor-large{z-index:1;opacity:.84}\n.clockwork-gear{position:absolute;width:100%;height:100%;transform-origin:50% 50%;will-change:transform}\n.clockwork-lamp-halo{position:absolute;z-index:4;width:170px;height:170px;margin:-85px;pointer-events:none;background:radial-gradient(circle,#ffc57528 0,#e49b3c13 34%,transparent 70%);animation:clockwork-glow 7s ease-in-out infinite alternate}\n.clockwork-steam{position:absolute;z-index:5;width:48px;height:48px;margin:-24px;border-radius:50%;background:radial-gradient(circle,#d6d5ca45, #c1c0b51a 40%, transparent 72%);will-change:transform,opacity;animation:clockwork-vapor 5.1s linear infinite}\n.clockwork-daylight .clockwork-steam{background:radial-gradient(circle,#fff9e680,#eee5cf30 45%,transparent 72%)}\n@keyframes clockwork-vapor{0%{transform:translate3d(0,0,0) scale(.38);opacity:0}15%{opacity:.55}75%{opacity:.15}100%{transform:translate3d(21px,-99px,0) scale(2.15);opacity:0}}\n@keyframes clockwork-glow{0%,100%{opacity:.75}40%{opacity:.94}65%{opacity:.81}}\n@keyframes clockwork-parallax{from{transform:translate3d(0,0,0)}to{transform:translate3d(0,var(--clockwork-travel,0px),0)}}\n@supports (animation-timeline:scroll(root block)){.clockwork-native-scroll{animation-name:clockwork-parallax;animation-duration:auto;animation-timing-function:linear;animation-fill-mode:both;animation-timeline:scroll(root block);animation-range:0% 100%}}\n.clockwork-reduced :is(.clockwork-steam,.clockwork-lamp-halo){animation:none!important}\n.mechanical-debris{position:fixed;z-index:95;pointer-events:none;will-change:transform,opacity;transform-origin:center;display:block}\n.screw-debris{width:15px;height:21px;margin:-7.5px 0 0 -7.5px;filter:drop-shadow(1px 2px 1px #0006)}\n.screw-debris svg{width:100%;height:100%;display:block}\n.metal-filing{background:linear-gradient(100deg,#43515a,#b9c2c6 48%,#53636e);clip-path:polygon(0 35%,92% 0,100% 50%,20% 100%)}\n";
  css.textContent+="/* Avoid filtering or pre-promoting hundreds of large scrolling sprite surfaces. */.clockwork-plane-0{filter:none}.clockwork-plane-1{filter:none;opacity:.52}.clockwork-plane-2{filter:none;opacity:.82}.clockwork-daylight .clockwork-plane-0{filter:none}.clockwork-daylight .clockwork-plane-1{filter:none;opacity:.64}.clockwork-daylight .clockwork-plane-2{filter:none;opacity:.88}.clockwork-gear{will-change:auto}.clockwork-reduced .clockwork-gear{will-change:auto}";
  css.textContent+="\n/* Deep copper workshop, not a bright illustration. Light mode reveals the\n   same hidden chamber, with a small lift in foreground readability. */\n.mechanical-aperture{background:#100e0c}\n:root[data-theme=\"light\"] .mechanical-aperture{background:#211a15}\n:root[data-theme=\"light\"] .mechanical-aperture::after{box-shadow:inset 0 0 4px 3px #21170fdd,inset 0 0 18px 6px #1b120fa8,inset 0 0 38px #1b120f55}\n.clockwork-window{background:radial-gradient(ellipse at 45% 35%,#2a2119,#0e0c0b)}\n.clockwork-daylight{background:radial-gradient(ellipse at 45% 35%,#3a2e22,#171310)}\n.clockwork-plane-0{opacity:.82}.clockwork-plane-1{opacity:.37}.clockwork-plane-2{opacity:.72}\n.clockwork-daylight .clockwork-plane-0{opacity:.88}.clockwork-daylight .clockwork-plane-1{opacity:.43}.clockwork-daylight .clockwork-plane-2{opacity:.78}\n.clockwork-chain{position:absolute;z-index:2;overflow:visible;pointer-events:none;opacity:.88}\n.clockwork-chain-motion{animation-name:clockwork-chain-feed;animation-iteration-count:infinite;animation-timing-function:linear}\n@keyframes clockwork-chain-feed{from{stroke-dashoffset:0}to{stroke-dashoffset:var(--chain-pitch)}}\n.clockwork-connecting-rod{position:absolute;height:10px;z-index:3;border:1px solid #775a40;border-radius:8px;background:linear-gradient(180deg,#3a291c,#997451 16%,#64472f 40%,#39261b 82%,#896849);box-shadow:0 2px 2px #0009,inset 0 1px 1px #d3ae7d33;box-sizing:border-box}\n.clockwork-connecting-rod .rod-pin{position:absolute;width:15px;height:15px;top:50%;transform:translate(-50%,-50%);border-radius:50%;border:1px solid #70543c;background:radial-gradient(circle at 34% 30%,#ae8b64 0,#71543a 32%,#39271c 57%,#8a6846 67%,#37261b 85%);box-shadow:0 2px 3px #0008}\n.clockwork-connecting-rod .rod-pin:first-child{left:0}.clockwork-connecting-rod .rod-pin:last-child{left:100%}\n.clockwork-reduced .clockwork-chain-motion{animation:none!important}\n.screw-debris-3d{width:15px;height:21px;margin:-7.5px 0 0 -7.5px;transform-style:preserve-3d;transform-origin:50% 48%;backface-visibility:visible}\n.screw-debris-3d .screw-facet{position:absolute;display:block;backface-visibility:visible;transform-origin:center}\n.screw-shank-facet{background:repeating-linear-gradient(12deg,#35434c 0,#aebcc3 .45px,#d4dde0 .8px,#667984 1.25px,#34444e 1.75px)}\n.screw-head-facet{background:linear-gradient(180deg,#c4cdd0 0,#84959e 20%,#485a65 65%,#29343c 100%)}\n.screw-tip-facet{clip-path:polygon(0 0,100% 0,50% 100%);background:linear-gradient(180deg,#80939d,#34434c)}\n.screw-head-disc,.screw-under-disc{position:absolute;left:2.7px;width:9.6px;height:9.6px;border-radius:50%;transform:rotateX(90deg);backface-visibility:visible;box-sizing:border-box;border:1px solid #65757f}\n.screw-head-disc{top:-2.8px;background:radial-gradient(circle at 33% 25%,#dce3e5,#91a2ab 36%,#4c5c66 85%)}\n.screw-head-disc b{position:absolute;inset:1.7px;background:#26343c;clip-path:polygon(36% 0,64% 0,64% 36%,100% 36%,100% 64%,64% 64%,64% 100%,36% 100%,36% 64%,0 64%,0 36%,36% 36%)}\n.screw-under-disc{top:.3px;background:radial-gradient(circle,#3e505a,#7e8c94 52%,#35444f)}\n";
  css.textContent+=".clockwork-plane-0{opacity:1}.clockwork-plane-1{opacity:.32}.clockwork-plane-2{opacity:.68}.clockwork-plane-3{opacity:1}.clockwork-daylight .clockwork-plane-0{opacity:1}.clockwork-daylight .clockwork-plane-1{opacity:.38}.clockwork-daylight .clockwork-plane-2{opacity:.74}.clockwork-daylight .clockwork-plane-3{opacity:1}.mesh-screw-debris{width:32px;height:32px;margin:-16px 0 0 -16px;pointer-events:none;will-change:transform,opacity;}";
  css.textContent+="/* Depth is baked into RGB, never simulated with transparency. */\n.clockwork-window .clockwork-plane,.clockwork-window .clockwork-gear-anchor-large,.clockwork-window .clockwork-chain{opacity:1!important;filter:none!important}\n.clockwork-plane-2 .clockwork-connecting-rod{background:linear-gradient(180deg,#211d18,#51473c 17%,#3b3028 42%,#241e19 82%,#56483a);border-color:#493b2f}\n.clockwork-plane-2 .clockwork-connecting-rod .rod-pin{background:radial-gradient(circle at 34% 30%,#62564a,#41352b 32%,#241e19 57%,#514438 67%,#211a15 85%);border-color:#493b2f}\n.clockwork-window{background:#141210}.clockwork-daylight{background:#1a1714}\n";
  css.textContent+="/* The distant vault moves much more slowly than the foreground.\n   Darkness is baked into the metal itself; no see-through gears. */\n.clockwork-window .clockwork-plane-0{z-index:0}\n.clockwork-window .clockwork-plane-vault{z-index:1}\n.clockwork-window .clockwork-plane-1{z-index:2}\n.clockwork-window .clockwork-plane-2{z-index:3}\n.clockwork-window .clockwork-plane-3{z-index:4}\n.clockwork-window .clockwork-plane-vault .clockwork-gear-anchor-large{opacity:1!important}\n.mechanical-aperture::after{box-shadow:inset 0 0 5px 3px #080706,inset 0 0 18px 5px #070605c4,inset 0 0 42px 2px #0a080566,inset 0 0 86px #08060544}\n:root[data-theme=\"light\"] .mechanical-aperture::after{box-shadow:inset 0 0 5px 3px #211a13e6,inset 0 0 18px 6px #17110cc4,inset 0 0 42px 2px #1b130e66,inset 0 0 86px #120e0944}\n";
  css.textContent+="\n/* Shared document-space cutaway: one animated world behind all openings. */\n.clockwork-shared-world{position:absolute;inset:0 auto auto 0;z-index:88;overflow:hidden;isolation:isolate;pointer-events:none;contain:layout paint}\nbody:has(>.clockwork-shared-world) .mechanical-aperture{background:transparent!important}\n.clockwork-tile-idle :is(.clockwork-chain-motion,.clockwork-steam,.clockwork-lamp-halo){animation-play-state:paused!important}\n/* A machined aperture lip and asymmetric shadow suggest a deep recess,\n   without painting the expensive shadow every animation frame. */\n.mechanical-aperture::before{content:\"\";position:absolute;inset:0;z-index:8;pointer-events:none;border-radius:inherit;background:linear-gradient(180deg,#050403b0,transparent 19px),linear-gradient(90deg,#08060495,transparent 16px),linear-gradient(270deg,#1e160d45,transparent 12px),linear-gradient(0deg,#9c765421,transparent 4px)}\n.mechanical-aperture::after{box-shadow:inset 0 0 4px 2px #080705,inset 3px 7px 22px 4px #050403b0,inset 0 0 55px #08060548}\n:root[data-theme=\"light\"] .mechanical-aperture::after{box-shadow:inset 0 0 4px 2px #18110ce6,inset 3px 7px 22px 4px #0e0906aa,inset 0 0 55px #100b0748}\n";
  css.textContent+=".mesh-screw-debris{width:36px;height:36px;margin:-18px 0 0 -18px;filter:none}";
  css.textContent+="\n/* Occasional brief showers; particles are dormant for most of each cycle. */\n.clockwork-spark-source{position:absolute;z-index:6;width:0;height:0;pointer-events:none}\n.clockwork-spark{display:block;position:absolute;top:0;left:0;width:1.5px;height:6px;border-radius:50%;background:linear-gradient(180deg,#b25d23,#f4b160 55%,#ffe2ad);opacity:0;transform-origin:center;animation:clockwork-spark-rain var(--spark-period,22s) linear infinite}\n@keyframes clockwork-spark-rain{0%,.5%{opacity:0;transform:translate3d(0,0,0) scale(.5)}.8%{opacity:.95;transform:translate3d(2px,4px,0) rotate(var(--spark-angle))}.9%{opacity:.82}2.4%{opacity:.65;transform:translate3d(calc(var(--spark-x)*.62),calc(var(--spark-y)*.42),0) rotate(var(--spark-angle))}4.4%{opacity:0;transform:translate3d(var(--spark-x),var(--spark-y),0) rotate(var(--spark-angle)) scale(.4)}100%{opacity:0;transform:translate3d(var(--spark-x),var(--spark-y),0) scale(.4)}}\n.clockwork-tile-idle .clockwork-spark{animation-play-state:paused!important}\n.clockwork-reduced .clockwork-spark{animation:none!important;opacity:0}\n.mesh-screw-debris{width:31px;height:31px;margin:-15.5px 0 0 -15.5px}\n";
  css.textContent+="/* Ventilation fans sit within the deepest riveted wall, never in front of gears. */\n.clockwork-fan-anchor{position:absolute;z-index:4;pointer-events:none;transform-origin:center}\n.clockwork-fan-rotor{position:absolute;inset:0;width:100%;height:100%;transform-origin:50% 50%;pointer-events:none}\n";
  css.textContent+=".clockwork-bearing-mount{position:absolute;z-index:2;aspect-ratio:1;transform:translate(-50%,-50%);border:2px solid #40352a;border-radius:36%;background:radial-gradient(circle,#100f0e 27%,#5b4a37 32%,#221c17 42%,#42362c 48%,#211d19 67%);box-shadow:4px 8px 13px #080705c2,inset 0 2px 2px #8d6c4538}.clockwork-bearing-mount::before{content:'';position:absolute;top:62%;left:38%;width:24%;height:106%;background:linear-gradient(90deg,#140f0b,#47382b 35%,#241c16 69%,#14100d);border-inline:1px solid #3e3226;border-radius:0 0 4px 4px}";
  css.textContent+=".mechanical-reveal-status{bottom:65px;margin:0;max-width:calc(100% - 24px);width:max-content;pointer-events:none}";
  css.textContent+="\n:root body [data-mechanical-demo]>.phillips-corners>.phillips-screw:focus-visible{outline:2px solid var(--accent)!important;outline-offset:2px!important;cursor:pointer!important}.static-fasteners,.static-fasteners *{pointer-events:none!important}";
  document.head.append(css);
  const reduced=()=>document.documentElement.dataset.motion==='reduce'||matchMedia('(prefers-reduced-motion: reduce)').matches;
  const top=document.createElement('button');top.type='button';top.className='portfolio-top';top.setAttribute('aria-label','Back to top');top.setAttribute('aria-hidden','true');top.tabIndex=-1;top.innerHTML='<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 19V6m-6 6 6-6 6 6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';document.body.append(top);
  const scroll=()=>{const shown=window.scrollY>420;top.classList.toggle('is-visible',shown);top.setAttribute('aria-hidden',String(!shown));top.tabIndex=shown?0:-1;};window.addEventListener('scroll',scroll,{passive:true});scroll();top.addEventListener('click',()=>{const target=document.querySelector('h1');if(target){target.setAttribute('tabindex','-1');target.focus({preventScroll:true});}window.scrollTo({top:0,behavior:reduced()?'auto':'smooth'});});
  if(main.querySelector('.case-toc'))main.classList.add('has-side-toc');

  // Hidden, reversible mechanical cutaway. Compact navigation links stay clean.
  const screwTargets='.context-main,.project-card,.contact-primary,.contact-card,.internship-copy,.case-summary-grid,.case-attribution,.skill-panel,.case-facts,.figure-note,.about-experience-callout,.experience-feature,.portfolio-enhanced,.rocket-morph,.method-card,.capability,.timeline-card,.technical-case,.snippet-card,.settings-panel,.claw-film,.outcome-section,.code-archive,[data-mechanical-demo]';

  const dropped=new Set(),panels=new Map(),particles=new Set(),apertureCache=new Map();let restoreButton=null,revealStatus=null,chamber=null,chamberLoading=false,chamberFailed=false,debrisId=0;
  const screwIcon='<svg viewBox="0 0 20 20" aria-hidden="true" focusable="false"><circle cx="10" cy="10" r="8" fill="var(--screw-face)" stroke="var(--screw-rim)" stroke-width="1.15"/><path d="M8.6 5.1h2.8v3.5h3.5v2.8h-3.5v3.5H8.6v-3.5H5.1V8.6h3.5z" fill="var(--screw-slot)" stroke="var(--screw-slot)" stroke-width=".55" stroke-linejoin="round"/></svg>';

  function panelRect(el){const r=el.getBoundingClientRect();return {left:r.left+scrollX,top:r.top+scrollY,width:r.width,height:r.height};}
  function requestScene(){if(!chamber)return;const warm=[];for(const [el,state] of panels){if(state.warming&&!dropped.has(el)&&!el.classList.contains('mechanical-fallen'))warm.push(state.warmRect||panelRect(el));}chamber.sync([...apertureCache.values()],warm);}
  function warmPanel(el,state){if(!state.warming){state.warming=true;state.warmRect=panelRect(el);makeScene();requestScene();}}
  function releaseWhenReady(el,state,instant=false,bulk=false){
   const token=state.releaseToken=(state.releaseToken||0)+1;
   state.warmRect=panelRect(el);
   const deadline=performance.now()+(bulk?40000:20000);
   const check=()=>{
    if(state.releaseToken!==token||state.removed!==4||!el.isConnected)return;
    const rect=state.warmRect,offscreen=rect.top+rect.height<=scrollY||rect.top>=scrollY+innerHeight;
    const readiness=chamber?.revealReadiness(rect,bulk);
    if((instant&&offscreen)||readiness==='ready'){fall(el,state,instant);return;}
    if(chamberFailed||readiness==='failed'||performance.now()>=deadline){
     chamberFailed=true;
     revealStatus.textContent='The machinery could not load. Reassemble the panels to try again.';
     revealStatus.hidden=false;
     return;
    }
    setTimeout(check,50);
   };
   check();
  }
  function makeScene(){
   if(!restoreButton){
    restoreButton=document.createElement('button');restoreButton.type='button';restoreButton.className='mechanical-restore';restoreButton.textContent='Reassemble panels ↻';restoreButton.hidden=true;document.body.append(restoreButton);restoreButton.addEventListener('click',restore);
    revealStatus=document.createElement('p');revealStatus.className='mechanical-restore mechanical-reveal-status';revealStatus.setAttribute('role','status');revealStatus.hidden=true;document.body.append(revealStatus);
   }
   if(!chamber&&!chamberLoading&&!chamberFailed){
    chamberLoading=true;const script=document.querySelector('script[src*="site.js"]'),url=new URL('clockwork-compositor.js?v=25',script?script.src:location.href);
    import(url.href).then(m=>{chamber=m.createClockworkCompositor();requestScene();}).catch(e=>{chamberFailed=true;console.warn('Clockwork compositor unavailable',e);}).finally(()=>{chamberLoading=false;});
   }
  }
  function restore(){
   for(const [el,state] of panels){state.releaseToken=(state.releaseToken||0)+1;state.warming=false;state.warmRect=null;state.animation?.cancel();state.fallProxy?.remove();state.fallProxy=null;el.classList.remove('mechanical-fallen','mechanical-falling');if(state.inertBefore)el.inert=true;else el.inert=false;for(const s of state.screws){s.classList.remove('removed','unscrewing');if(state.insideLink){s.removeAttribute('tabindex');s.removeAttribute('aria-label');}else{s.tabIndex=0;s.setAttribute('aria-label','Fastener');}s.style.removeProperty('--turn');}state.removed=0;}
   dropped.clear();for(const item of apertureCache.values())item.shadow.remove();apertureCache.clear();
   if(chamberFailed){chamber?.destroy();chamber=null;chamberFailed=false;}
   requestScene();revealStatus.hidden=true;
   for(const e of particles){e.getAnimations().forEach(a=>a.cancel());e.remove();}particles.clear();restoreButton.hidden=true;
  }
  function measureApertures(){
   for(const el of dropped){
    if(el.parentElement?.closest('.mechanical-fallen,.mechanical-falling')){apertureCache.get(el)?.shadow.remove();apertureCache.delete(el);continue;}
    const rect=el.classList.contains('mechanical-falling')?panels.get(el).warmRect:panelRect(el);let item=apertureCache.get(el);if(el.hidden||rect.width<=0||rect.height<=0){item?.shadow.remove();apertureCache.delete(el);continue;}
    if(!item){const shadow=document.createElement('div');shadow.className='mechanical-aperture';shadow.setAttribute('aria-hidden','true');document.body.append(shadow);item={shadow};apertureCache.set(el,item);}
    Object.assign(item,rect);
    Object.assign(item.shadow.style,{left:item.left+'px',top:item.top+'px',width:item.width+'px',height:item.height+'px'});
   }
   requestScene();
  }
  const apertureObserver=typeof ResizeObserver==='function'?new ResizeObserver(()=>{if(dropped.size)measureApertures();}):null;
  if(apertureObserver)apertureObserver.observe(main);document.addEventListener('portfolio:layout-change',()=>{if(dropped.size)measureApertures();});
  let bulkRelease=false;
  // Moving visuals live outside the ancestor stacking contexts, while the
  // original panel reserves its layout slot and the opening stays stationary.
  function makeFallProxy(el){
   const rect=el.getBoundingClientRect();
   if(rect.width<=0||rect.height<=0)return null;
   const proxy=document.createElement('div');proxy.className='mechanical-fall-proxy';
   proxy.setAttribute('aria-hidden','true');proxy.inert=true;
   Object.assign(proxy.style,{position:'fixed',left:rect.left+'px',top:rect.top+'px',width:rect.width+'px',height:rect.height+'px',zIndex:'91',pointerEvents:'none',overflow:'visible',margin:'0',padding:'0'});
   const copy=el.cloneNode(true),originals=[el,...el.querySelectorAll('*')],clones=[copy,...copy.querySelectorAll('*')];
   for(let i=0;i<originals.length;i++){
    const source=originals[i];let target=clones[i];
    if(!target||!target.style)continue;
    if(source instanceof HTMLVideoElement){
     const replacement=source.readyState>=2?document.createElement('canvas'):document.createElement('img');
     if(replacement instanceof HTMLCanvasElement){replacement.width=source.videoWidth||1;replacement.height=source.videoHeight||1;try{replacement.getContext('2d').drawImage(source,0,0);}catch{}}
     else if(source.poster)replacement.src=source.poster;
     target.replaceWith(replacement);target=replacement;
    }else if(source instanceof HTMLCanvasElement&&target instanceof HTMLCanvasElement){try{target.getContext('2d').drawImage(source,0,0);}catch{}}
    const style=getComputedStyle(source);
    for(const name of style){try{target.style.setProperty(name,style.getPropertyValue(name),'important');}catch{}}
    target.style.setProperty('animation','none','important');target.style.setProperty('transition','none','important');
    target.removeAttribute('id');target.removeAttribute('autofocus');
   }
   copy.querySelectorAll('iframe,object,embed,script').forEach(node=>node.remove());
   for(const [name,value] of Object.entries({position:'relative',inset:'auto',margin:'0',width:rect.width+'px',height:rect.height+'px',minWidth:'0',maxWidth:'none',minHeight:'0',maxHeight:'none',transform:'none',opacity:'1',visibility:'visible',pointerEvents:'none',boxSizing:'border-box'}))copy.style.setProperty(name.replace(/[A-Z]/g,m=>'-'+m.toLowerCase()),value,'important');
   proxy.append(copy);document.body.append(proxy);return proxy;
  }
  function fall(el,state,instant=false){
   makeScene();restoreButton.hidden=false;state.warmRect=panelRect(el);
   const animate=!instant&&!reduced()&&typeof el.animate==='function';
   let proxy=null;if(animate){try{proxy=makeFallProxy(el);}catch(e){console.warn('Panel animation snapshot unavailable',e);}}
   state.fallProxy=proxy;state.inertBefore=el.inert;el.inert=true;el.classList.add('mechanical-falling');
   dropped.add(el);if(!bulkRelease)measureApertures();
   const finish=()=>{proxy?.remove();state.fallProxy=null;el.classList.remove('mechanical-falling');el.classList.add('mechanical-fallen');if(!bulkRelease)measureApertures();};
   if(!proxy){finish();return;}
   state.animation=proxy.animate([{transform:'translateY(0) rotate(0)',opacity:1},{transform:'translateY(40px) rotate(3deg)',opacity:1,offset:.22},{transform:'translateY(115vh) rotate(19deg)',opacity:0}],{duration:850,easing:'cubic-bezier(.35,.02,.82,.5)'});state.animation.onfinish=finish;state.animation.oncancel=()=>{proxy.remove();};
  }
  function animateDebris(node,x,y,vx,vy,rotation,duration,scale=1){
   node.style.left=x+'px';node.style.top=y+'px';document.body.append(node);particles.add(node);
   const points=[0,.25,.5,.75,1].map(t=>({offset:t,transform:'translate3d('+px(vx*t)+','+px(vy*t+460*t*t)+',0) rotateZ('+(rotation*t)+'deg) rotateY('+(t*400)+'deg) rotateX('+(t*220)+'deg) scale('+scale*(1-.25*t)+')',opacity:t<.75?1:Math.max(0,(1-t)*4)}));
   const animation=node.animate(points,{duration,easing:'linear',fill:'forwards'});const cleanup=()=>{node.remove();particles.delete(node);};animation.onfinish=cleanup;animation.oncancel=cleanup;
  }
  const px=n=>n.toFixed(2)+'px';
  // Live, small software 3D renderer. A mesh is projected and shaded at
  // each frame, rather than rotating a flat image or CSS surface.
  const screwMesh=(()=>{
   const faces=[],N=36,TAU=2*Math.PI,ring=(y,r,n=N)=>Array.from({length:n},(_,i)=>[r*Math.cos(i*TAU/n),y,r*Math.sin(i*TAU/n)]);
   const face=(v,material=0,smooth=false)=>faces.push({v,material,smooth});
   function join(a,b,mat=0,smooth=false){for(let i=0;i<a.length;i++){const j=(i+1)%a.length;face([a[i],a[j],b[j],b[i]],mat,smooth);}}
   const rings=[ring(-7,3.8),ring(-6.8,4.65),ring(-6.3,5.05),ring(-4.3,5.05),ring(-3.8,4.65),ring(-3.6,2.3),ring(-2.9,2.3),ring(6.7,2.3),ring(7.2,2.05),ring(7.2,.02)];
   for(let i=0;i<rings.length-1;i++)join(rings[i],rings[i+1],0,true);
   // Cross-shaped recessed drive, including bevel walls and recessed floor.
   const cross=[[-.95,-3.25],[.95,-3.25],[.95,-.95],[3.25,-.95],[3.25,.95],[.95,.95],[.95,3.25],[-.95,3.25],[-.95,.95],[-3.25,.95],[-3.25,-.95],[-.95,-.95]];
   const angles=[...Array.from({length:40},(_,i)=>i*TAU/40),...cross.map(p=>(Math.atan2(p[1],p[0])+TAU)%TAU)].sort((a,b)=>a-b);
   function crossRadius(a){const dx=Math.cos(a),dz=Math.sin(a);let best=Infinity;for(let i=0;i<cross.length;i++){const p=cross[i],q=cross[(i+1)%cross.length],ex=q[0]-p[0],ez=q[1]-p[1],den=dx*ez-dz*ex;if(Math.abs(den)<1e-9)continue;const t=(p[0]*ez-p[1]*ex)/den,u=(p[0]*dz-p[1]*dx)/den;if(t>0&&u>=-1e-7&&u<=1+1e-7)best=Math.min(best,t);}return best;}
   const outer=angles.map(a=>[3.8*Math.cos(a),-7,3.8*Math.sin(a)]),inner=angles.map(a=>{const r=crossRadius(a);return [r*Math.cos(a),-7,r*Math.sin(a)];}),floor=inner.map(p=>[p[0]*.82,-5.8,p[2]*.82]);
   // Winding for the head is opposite to the shank's underside.
   join(inner,outer,0);join(floor,inner,1);for(let i=0;i<floor.length;i++)face([[0,-5.8,0],floor[(i+1)%floor.length],floor[i]],2);
   // Continuous triangular helical thread, not painted stripes.
   const turns=7.0,steps=224;
   for(let i=0;i<steps;i++){
    const section=k=>{const t=k/steps,y=-2.55+t*9.1,a=t*turns*TAU,rr=2.3+.48*Math.min(1,t*14,(1-t)*14);return [[2.3*Math.cos(a),y-.38,2.3*Math.sin(a)],[rr*Math.cos(a),y,rr*Math.sin(a)],[2.3*Math.cos(a),y+.38,2.3*Math.sin(a)]];};
    const p=section(i),q=section(i+1);face([p[0],q[0],q[1],p[1]],0);face([p[1],q[1],q[2],p[2]],0);
   }
   return faces;
  })();
  // Shared, tiny depth-buffered WebGL renderer for real metal surfaces.
  // One context for every falling screw; no context or animation loop at rest.
  let screwGPU=null,screwGPUTried=false;
  function getScrewGPU(){
   if(screwGPUTried)return screwGPU;screwGPUTried=true;
   try{
    const canvas=document.createElement('canvas');canvas.width=canvas.height=128;
    const gl=canvas.getContext('webgl',{alpha:true,antialias:true,premultipliedAlpha:true,preserveDrawingBuffer:true,powerPreference:'low-power'});
    if(!gl)return null;
    const vertex='attribute vec3 p;attribute vec3 n;attribute float m;uniform mat3 rot;varying vec3 N;varying vec3 P;varying float M;void main(){P=rot*p;N=rot*n;M=m;gl_Position=vec4(P.x*.077,-P.y*.077,-P.z/40.0,1.0-P.z/70.0);}';
    const fragment='precision mediump float;varying vec3 N;varying vec3 P;varying float M;void main(){vec3 n=normalize(N),v=normalize(vec3(0.0,0.0,70.0)-P);if(dot(n,v)<0.0)n=-n;vec3 r=reflect(-v,n);float key=max(0.0,dot(n,normalize(vec3(-.55,-.65,.7))));float stripe=(r.x+.48)*4.7;float strip=exp(-stripe*stripe)*smoothstep(-.35,.35,r.z);float rim=pow(max(0.0,dot(r,normalize(vec3(.85,.2,.5)))),12.0);float pin=pow(max(0.0,dot(r,normalize(vec3(-.6,-.55,.7)))),44.0);float base=M>1.5?.10:M>.5?.18:.24;float light=base+.31*key+.24*strip+.10*rim+.19*pin;gl_FragColor=vec4(vec3(light*.94,light*.99,light*1.03),1.0);}';
    function shader(type,src){const sh=gl.createShader(type);gl.shaderSource(sh,src);gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));return sh;}
    const program=gl.createProgram();gl.attachShader(program,shader(gl.VERTEX_SHADER,vertex));gl.attachShader(program,shader(gl.FRAGMENT_SHADER,fragment));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));gl.useProgram(program);
    const data=[];
    for(const f of screwMesh){const [a,b,c]=f.v,u=b.map((v,i)=>v-a[i]),v=c.map((q,i)=>q-a[i]);let n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],l=Math.hypot(...n);if(l<1e-8)continue;n=n.map(q=>-q/l);
     // Lathed surfaces have analytic smooth radial normals, threads retain sharp flanks.
     const emit=p=>{let normal=n;if(f.smooth){const rad=Math.hypot(p[0],p[2]),r=Math.hypot(n[0],n[2]);if(rad>1e-7)normal=[r*p[0]/rad,n[1],r*p[2]/rad];}data.push(...p,...normal,f.material);};
     for(let i=1;i<f.v.length-1;i++){emit(f.v[0]);emit(f.v[i]);emit(f.v[i+1]);}
    }
    const buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.STATIC_DRAW);
    for(const [name,size,offset] of [['p',3,0],['n',3,12],['m',1,24]]){const loc=gl.getAttribLocation(program,name);gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,size,gl.FLOAT,false,28,offset);}
    const uniform=gl.getUniformLocation(program,'rot');gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.clearColor(0,0,0,0);gl.viewport(0,0,128,128);
    screwGPU={canvas,draw(rotate){const matrix=[...rotate([1,0,0]),...rotate([0,1,0]),...rotate([0,0,1])];gl.uniformMatrix3fv(uniform,false,new Float32Array(matrix));gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.drawArrays(gl.TRIANGLES,0,data.length/7);}};return screwGPU;
   }catch(e){console.warn('Fastener mesh fallback',e);return null;}
  }
  let screwFrame=0;const fallingScrews=new Map();
  function renderScrews(now){
   screwFrame=0;
   for(const [node,s] of fallingScrews){
    if(!node.isConnected){fallingScrews.delete(node);continue;}
    const t=Math.min(1,(now-s.start)/1100);if(t>=1){node.remove();particles.delete(node);fallingScrews.delete(node);continue;}
    const ax=-1.35+t*5.2,ay=s.phase+t*6.5,az=-.15+s.spin*t,cx=Math.cos(ax),sx=Math.sin(ax),cy=Math.cos(ay),sy=Math.sin(ay),cz=Math.cos(az),sz=Math.sin(az);
    const rotate=p=>{let [x,y,z]=p;[y,z]=[y*cx-z*sx,y*sx+z*cx];[x,z]=[x*cy+z*sy,-x*sy+z*cy];return [x*cz-y*sz,x*sz+y*cz,z];};
    const gpu=getScrewGPU();if(gpu){gpu.draw(rotate);s.ctx.clearRect(0,0,128,128);s.ctx.drawImage(gpu.canvas,0,0);}else{
    const polys=[];
    for(const f of screwMesh){const v=f.v.map(rotate),a=v[0],b=v[1],c=v[2],u=b.map((q,i)=>q-a[i]),w=c.map((q,i)=>q-a[i]);let n=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]],l=Math.hypot(...n);if(l<1e-9)continue;n=n.map(q=>q/l);const z=v.reduce((sum,p)=>sum+p[2],0)/v.length;
     // Two-sided facets are depth sorted; directional and specular shading
     // depend on the actual rotated surface normal, not a sprite gradient.
     if(n[2]<0)n=n.map(q=>-q);
     const diffuse=Math.max(0,-.43*n[0]-.51*n[1]+.745*n[2]),spec=Math.pow(Math.max(0,-.22*n[0]-.26*n[1]+.94*n[2]),22);
     const k=f.material===2?35:f.material===1?65:88,shade=Math.min(245,k+105*diffuse+62*spec);
     polys.push({v,z,col:'rgb('+Math.round(shade*.91)+','+Math.round(shade*.98)+','+Math.round(shade)+')'});
    }
    polys.sort((a,b)=>a.z-b.z);const g=s.ctx;g.clearRect(0,0,128,128);
    for(const f of polys){g.beginPath();f.v.forEach(([x,y,z],i)=>{const p=4.6*55/(55-z),xx=64+x*p,yy=64+y*p;i?g.lineTo(xx,yy):g.moveTo(xx,yy);});g.closePath();g.fillStyle=f.col;g.fill();g.strokeStyle=f.col;g.lineWidth=.5;g.stroke();}}
    node.style.transform='translate3d('+px(s.vx*t)+','+px(-12*t+440*t*t)+',0)';node.style.opacity=String(t<.8?1:(1-t)*5);
   }
   if(fallingScrews.size)screwFrame=requestAnimationFrame(renderScrews);
  }
  function dropFastener(x,y,filings=true){
   const node=document.createElement('canvas');node.width=node.height=128;node.className='mechanical-debris mesh-screw-debris';node.setAttribute('aria-hidden','true');node.style.left=x+'px';node.style.top=y+'px';document.body.append(node);particles.add(node);
   const ctx=node.getContext('2d');if(ctx){fallingScrews.set(node,{ctx,start:performance.now(),phase:(Math.random()-.5)*.45,spin:(Math.random()<.5?-1:1)*(3.8+Math.random()*2),vx:(Math.random()-.5)*58});if(!screwFrame)screwFrame=requestAnimationFrame(renderScrews);}else{node.remove();particles.delete(node);}
   if(filings)for(let i=0;i<3;i++){const flake=document.createElement('span');flake.className='mechanical-debris metal-filing';flake.setAttribute('aria-hidden','true');flake.style.width=(2.5+Math.random()*2.3)+'px';flake.style.height=(.7+Math.random()*.55)+'px';animateDebris(flake,x+(Math.random()-.5)*7,y,(Math.random()-.5)*75,-18-Math.random()*36,360*(Math.random()-.5),720+Math.random()*140,.85);}
  }
  function removeScrew(el,state,s){
   if(s.classList.contains('removed'))return;const r=s.getBoundingClientRect();s.classList.add('removed');s.tabIndex=-1;s.setAttribute('aria-label','Removed fastener');state.removed++;warmPanel(el,state);restoreButton.hidden=false;
   if(!reduced()&&s.animate)dropFastener(r.left+r.width/2,r.top+r.height/2);if(state.removed===4)releaseWhenReady(el,state);
  }
  document.querySelectorAll(screwTargets).forEach(el=>{if(el.closest('button,.secondary-work,.project-pagination,.resource-links')||el.querySelector(':scope > .phillips-corners'))return;el.classList.add('portfolio-fastener');const frame=document.createElement('span');frame.className='phillips-corners';if(!el.hasAttribute('data-mechanical-demo')){frame.classList.add('static-fasteners');frame.setAttribute('aria-hidden','true');for(let i=0;i<4;i++){const s=document.createElement('span');s.className='phillips-screw';s.style.setProperty('pointer-events','none','important');s.innerHTML=screwIcon;frame.append(s);}el.append(frame);return;}const state={removed:0,screws:[],insideLink:!!el.closest('a')};panels.set(el,state);for(let i=0;i<4;i++){const s=document.createElement('span');s.className='phillips-screw';if(state.insideLink){s.setAttribute('aria-hidden','true');}else{s.setAttribute('role','button');s.setAttribute('tabindex','0');s.setAttribute('aria-label','Fastener');}s.innerHTML=screwIcon;state.screws.push(s);let spinning=false;const activate=()=>{if(spinning||s.classList.contains('removed'))return;spinning=true;if(reduced()||!s.animate){spinning=false;removeScrew(el,state,s);return;}s.classList.add('unscrewing');const face=s.querySelector('svg');const animation=face.animate([{transform:'rotate(0deg)'},{transform:'rotate(-720deg)'}],{duration:390,easing:'cubic-bezier(.2,.6,.4,1)',fill:'none'});animation.onfinish=()=>{spinning=false;if(!s.classList.contains('unscrewing'))return;s.classList.remove('unscrewing');removeScrew(el,state,s);};};s.addEventListener('pointerdown',e=>{e.stopPropagation();});s.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();activate();});s.addEventListener('keydown',e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();e.stopPropagation();if(!e.repeat)activate();}});frame.append(s);}el.append(frame);});
  // Only the designated, nonessential inspection panel is interactive.
  if(!panels.size)return;
  // Hidden shortcut: Ctrl+Alt+Shift+K. Release all panels on the current page.
  document.addEventListener('keydown',e=>{
   if(e.code!=='KeyK'||!e.ctrlKey||!e.altKey||!e.shiftKey||e.metaKey||e.repeat)return;
   if(e.target instanceof Element&&e.target.closest('input,textarea,select,[contenteditable="true"]'))return;
   e.preventDefault();makeScene();restoreButton.hidden=false;bulkRelease=true;let debrisBudget=5;
   try{const entries=[...panels.entries()].filter(([el,state])=>state.removed<4&&el.isConnected);
    const set=new Set(entries.map(([el])=>el));
    for(const [el,state] of entries){const rect=el.getBoundingClientRect(),visible=rect.bottom>0&&rect.top<innerHeight&&rect.right>0&&rect.left<innerWidth;
     const nested=!!el.parentElement?.closest('.portfolio-fastener');
     for(const screw of state.screws){if(screw.classList.contains('removed'))continue;const r=screw.getBoundingClientRect();screw.classList.remove('unscrewing');screw.classList.add('removed');screw.tabIndex=-1;screw.setAttribute('aria-label','Removed fastener');
      if(!nested&&visible&&!reduced()&&debrisBudget>0&&r.bottom>0&&r.top<innerHeight){dropFastener(r.left+r.width/2,r.top+r.height/2,false);debrisBudget--;}
     }state.removed=4;
     // Parent apertures already reveal the entire nested assembly.
     if(nested){let p=el.parentElement,covered=false;while(p){if(set.has(p)||p.classList.contains('mechanical-fallen')||p.classList.contains('mechanical-falling')){covered=true;break;}p=p.parentElement;}if(covered){state.inertBefore=el.inert;continue;}}
     state.warming=true;releaseWhenReady(el,state,!visible,true);
    }
   }finally{bulkRelease=false;measureApertures();}
  });
  window.addEventListener('resize',()=>{for(const [el,state] of panels)if(state.warming&&!dropped.has(el))state.warmRect=panelRect(el);if(dropped.size)measureApertures();else requestScene();},{passive:true});document.addEventListener('keydown',e=>{if(e.key==='Escape'&&restoreButton&&!restoreButton.hidden)restore();});
})();
