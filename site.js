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
  document.head.append(css);
  const reduced=()=>document.documentElement.dataset.motion==='reduce'||matchMedia('(prefers-reduced-motion: reduce)').matches;
  const top=document.createElement('button');top.type='button';top.className='portfolio-top';top.hidden=true;top.setAttribute('aria-label','Back to top');top.textContent='↑';document.body.append(top);
  const scroll=()=>{top.hidden=window.scrollY<420;};window.addEventListener('scroll',scroll,{passive:true});scroll();top.addEventListener('click',()=>{const target=document.querySelector('h1');if(target){target.setAttribute('tabindex','-1');target.focus({preventScroll:true});}window.scrollTo({top:0,behavior:reduced()?'auto':'smooth'});});
  if(main.querySelector('.case-toc'))main.classList.add('has-side-toc');
  const screwTargets='.project-card,.skill-panel,.case-facts,.figure-note,.about-experience-callout,.experience-feature,.contact-primary,.contact-grid>a,.portfolio-enhanced,.rocket-morph,.method-card,.capability,.timeline-card,.resource-links>a,.technical-case,.snippet-card,.settings-panel,.claw-film,.outcome-section,.code-archive,.project-pagination>a:not(.pagination-all),.secondary-work>a,.concurrent-work';
  document.querySelectorAll(screwTargets).forEach(el=>{el.classList.add('portfolio-fastener');if(el.querySelector(':scope > .torx-corners'))return;const frame=document.createElement('span');frame.className='torx-corners';frame.setAttribute('aria-hidden','true');const ns='http://www.w3.org/2000/svg';for(let i=0;i<4;i++){const svg=document.createElementNS(ns,'svg');svg.setAttribute('viewBox','0 0 20 20');svg.setAttribute('focusable','false');const ring=document.createElementNS(ns,'circle');ring.setAttribute('cx','10');ring.setAttribute('cy','10');ring.setAttribute('r','8.2');ring.setAttribute('fill','var(--panel2)');ring.setAttribute('stroke','var(--quiet)');ring.setAttribute('stroke-width','1.25');svg.append(ring);const star=document.createElementNS(ns,'path');let d='';for(let k=0;k<12;k++){const a=(k*30-90)*Math.PI/180,rad=k%2===0?5.35:3.15;d+=(k===0?'M':'L')+(10+rad*Math.cos(a)).toFixed(2)+' '+(10+rad*Math.sin(a)).toFixed(2);}star.setAttribute('d',d+'Z');star.setAttribute('fill','var(--bg)');star.setAttribute('stroke','var(--quiet)');star.setAttribute('stroke-width','.7');star.setAttribute('stroke-linejoin','round');svg.append(star);frame.append(svg);}el.append(frame);});
  const skills=document.getElementById('skills');
  if(skills&&!skills.querySelector('.toolbox-tags')){const heading=skills.querySelector('h2');if(heading)heading.textContent='Engineering toolbox';skills.querySelectorAll('.skill-panel').forEach((panel,i)=>{if(i>2)return;const p=panel.querySelector('p');if(!p)return;const tags=document.createElement('div');tags.className='toolbox-tags';p.textContent.split(/,\s*(?![^()]*\))/).forEach(s=>{const tag=document.createElement('span');tag.textContent=s;tags.append(tag);});p.replaceWith(tags);});}
  if(!reduced()&&'IntersectionObserver' in window){
    const io=new IntersectionObserver(entries=>{entries.forEach(entry=>{if(!entry.isIntersecting)return;const el=entry.target;io.unobserve(el);const original=el.textContent;const matches=[...original.matchAll(/\d+(?:\.\d+)?/g)];if(!matches.length)return;el.setAttribute('aria-label',original);const start=performance.now();const tick=now=>{if(reduced()){el.textContent=original;return;}const t=Math.min(1,(now-start)/850),e=1-(1-t)**3;el.textContent=t===1?original:original.replace(/\d+(?:\.\d+)?/g,s=>(Number(s)*e).toFixed((s.split('.')[1]||'').length));if(t<1)requestAnimationFrame(tick);};requestAnimationFrame(tick);});},{threshold:.35});
    document.querySelectorAll('.project-evidence strong,.film-evidence strong,.figure-note h3').forEach(el=>{if(/^\d+(?:\.\d+)?(?:[–—/]\s*\d+(?:\.\d+)?)?(?:%|°|\+| ft|st)?(?: underprediction)?$/.test(el.textContent.trim()))io.observe(el);});
  }
})();
