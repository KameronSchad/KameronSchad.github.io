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
  .portfolio-fastener{position:relative}.portfolio-fastener:before,.portfolio-fastener:after{content:"";position:absolute;width:9px;height:9px;border-radius:50%;border:1px solid var(--quiet);background:linear-gradient(135deg,transparent 43%,var(--quiet) 44%,var(--quiet) 56%,transparent 57%),var(--panel2);opacity:.7;pointer-events:none;z-index:1;top:8px}.portfolio-fastener:before{left:8px}.portfolio-fastener:after{right:8px}.portfolio-fastener.skill-panel,.portfolio-fastener.case-facts,.portfolio-fastener.figure-note{padding-top:26px}.portfolio-fastener .project-card-art{isolation:isolate}
  .toolbox-tags{display:flex;flex-wrap:wrap;gap:7px;margin-top:10px}.toolbox-tags span{display:inline-flex;align-items:center;min-height:28px;padding:4px 9px;border:1px solid var(--stroke);border-radius:6px;color:var(--ink);background:var(--bg2);font-size:.79rem;line-height:1.35}.toolbox-tags span:before{content:"";width:5px;height:5px;border-radius:50%;background:var(--accent);margin-right:7px}
  @media(min-width:1250px){main.has-side-toc{padding-left:210px}.has-side-toc .case-toc{position:fixed;left:20px;top:112px;width:174px;max-height:calc(100vh - 145px);margin:0;background:transparent!important;border:0!important;backdrop-filter:none;overflow-y:auto;z-index:80}.has-side-toc .case-toc-inner{width:100%;display:flex;flex-direction:column;align-items:stretch;gap:4px;white-space:normal;overflow:visible;padding:0}.has-side-toc .case-toc-label{margin:0 0 12px 10px;color:var(--quiet)}.has-side-toc .case-toc a{display:block;border-left:2px solid var(--stroke);border-radius:0;padding:9px 10px;color:var(--muted);font-size:.83rem;line-height:1.4;background:transparent!important}.has-side-toc .case-toc a[aria-current="location"]{border-left-color:var(--accent);color:var(--ink);font-weight:700}.has-side-toc section[id]{scroll-margin-top:105px}}
  .portfolio-enhanced{border:1px solid var(--stroke);background:var(--panel);border-radius:14px;padding:clamp(14px,2.5vw,25px);margin:20px auto;color:var(--ink);min-width:0}.portfolio-enhanced h3{margin:0 0 8px;color:var(--ink)}.portfolio-enhanced p{color:var(--muted);font-size:.88rem;margin:8px 0}.portfolio-enhanced label{font-size:.85rem;color:var(--muted)}.portfolio-enhanced select,.portfolio-enhanced button{font:inherit;color:var(--ink);background:var(--bg2);border:1px solid var(--stroke);border-radius:7px;padding:8px;cursor:pointer}.portfolio-enhanced input[type=range]{width:100%;accent-color:var(--accent)}.portfolio-enhanced svg{display:block;width:100%;height:auto;overflow:visible}.portfolio-controls{display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin:12px 0}.portfolio-controls label{display:grid;gap:4px;flex:1;min-width:120px}.portfolio-chart-readout{font-variant-numeric:tabular-nums;min-height:46px;padding:10px;border:1px solid var(--stroke);border-radius:7px;background:var(--bg2)}.portfolio-chart-table{overflow:auto;max-height:290px;margin-top:12px}.portfolio-chart-table table{border-collapse:collapse;width:100%;font-size:.78rem;font-variant-numeric:tabular-nums}.portfolio-chart-table th,.portfolio-chart-table td{padding:7px;text-align:right;border-bottom:1px solid var(--stroke);white-space:nowrap}.portfolio-chart-table th:first-child,.portfolio-chart-table td:first-child{text-align:left}.portfolio-chart-table tr[data-active="true"]{background:var(--accent-soft)}.portfolio-chart-table th{position:sticky;top:0;background:var(--panel)}.portfolio-chart-svg{touch-action:pan-y;cursor:crosshair}.portfolio-chart-svg:focus-visible{outline:2px solid var(--accent);outline-offset:4px}.portfolio-chart-svg text{fill:var(--muted);font:12px system-ui}.portfolio-chart-svg .chart-grid{stroke:var(--stroke)}.portfolio-chart-svg .chart-measured{stroke:var(--accent);fill:var(--accent)}.portfolio-chart-svg .chart-cfd{stroke:#e69b52;fill:#e69b52}.gantry-demo svg text{font:12px system-ui;fill:var(--muted)}.gantry-demo .gantry-frame{stroke:var(--quiet);fill:var(--bg2)}.gantry-demo .gantry-axis{stroke:var(--stroke)}.gantry-demo .gantry-beam{stroke:var(--accent)}.gantry-demo .gantry-carriage{fill:var(--accent);stroke:var(--ink)}.gantry-demo output{font-variant-numeric:tabular-nums;color:var(--ink)}.gantry-demo .gantry-status{min-height:22px}
  @media(prefers-reduced-motion:reduce){.portfolio-top{transition:none}}
`;
  document.head.append(css);
  const reduced=()=>document.documentElement.dataset.motion==='reduce'||matchMedia('(prefers-reduced-motion: reduce)').matches;
  const top=document.createElement('button');top.type='button';top.className='portfolio-top';top.hidden=true;top.setAttribute('aria-label','Back to top');top.textContent='↑';document.body.append(top);
  const scroll=()=>{top.hidden=window.scrollY<420;};window.addEventListener('scroll',scroll,{passive:true});scroll();top.addEventListener('click',()=>{const target=document.querySelector('h1');if(target){target.setAttribute('tabindex','-1');target.focus({preventScroll:true});}window.scrollTo({top:0,behavior:reduced()?'auto':'smooth'});});
  if(main.querySelector('.case-toc'))main.classList.add('has-side-toc');
  document.querySelectorAll('.project-card,.skill-panel,.case-facts,.figure-note').forEach(el=>el.classList.add('portfolio-fastener'));
  const skills=document.getElementById('skills');
  if(skills&&!skills.querySelector('.toolbox-tags')){const heading=skills.querySelector('h2');if(heading)heading.textContent='Engineering toolbox';skills.querySelectorAll('.skill-panel').forEach((panel,i)=>{if(i>2)return;const p=panel.querySelector('p');if(!p)return;const tags=document.createElement('div');tags.className='toolbox-tags';p.textContent.split(/,\s*(?![^()]*\))/).forEach(s=>{const tag=document.createElement('span');tag.textContent=s;tags.append(tag);});p.replaceWith(tags);});}
  if(!reduced()&&'IntersectionObserver' in window){
    const io=new IntersectionObserver(entries=>{entries.forEach(entry=>{if(!entry.isIntersecting)return;const el=entry.target;io.unobserve(el);const original=el.textContent;const matches=[...original.matchAll(/\d+(?:\.\d+)?/g)];if(!matches.length)return;el.setAttribute('aria-label',original);const start=performance.now();const tick=now=>{if(reduced()){el.textContent=original;return;}const t=Math.min(1,(now-start)/850),e=1-(1-t)**3;el.textContent=t===1?original:original.replace(/\d+(?:\.\d+)?/g,s=>(Number(s)*e).toFixed((s.split('.')[1]||'').length));if(t<1)requestAnimationFrame(tick);};requestAnimationFrame(tick);});},{threshold:.35});
    document.querySelectorAll('.project-evidence strong,.film-evidence strong,.figure-note h3').forEach(el=>{if(/^\d+(?:\.\d+)?(?:[–—/]\s*\d+(?:\.\d+)?)?(?:%|°|\+| ft|st)?(?: underprediction)?$/.test(el.textContent.trim()))io.observe(el);});
  }
  const gantry=!document.getElementById('interactive-gantry')&&location.pathname.endsWith('/claw-machine.html')&&document.getElementById('case-part-3');
  if(gantry){
    const section=document.createElement('div');section.className='portfolio-enhanced gantry-demo shell';section.innerHTML='<h3>Explore the manual gantry</h3><p>Move both cranks to see the CoreXY-style motion described in the original team poster. This is a normalized kinematic illustration, not the actual machine geometry or a force simulation.</p><svg viewBox="0 0 440 275" role="img" aria-label="Top-view schematic of the gantry and moving claw carriage"><rect class="gantry-frame" x="50" y="22" width="340" height="210" rx="7" stroke-width="3"/><g class="gantry-axis" stroke-dasharray="4 5"><path d="M220 22V232M50 127H390"/></g><g stroke="var(--quiet)" fill="var(--panel)" stroke-width="2"><circle cx="65" cy="38" r="11"/><circle cx="375" cy="38" r="11"/><circle cx="65" cy="216" r="11"/><circle cx="375" cy="216" r="11"/></g><g class="gantry-beam" stroke-width="6" stroke-linecap="round"><line id="gantry-beam" x1="65" x2="375" y1="127" y2="127"/></g><g id="gantry-carriage"><rect class="gantry-carriage" x="-17" y="-15" width="34" height="30" rx="5"/><circle cx="0" cy="0" r="5" fill="var(--bg)"/></g><text x="50" y="255">Top view · normalized travel</text><text x="372" y="255">X →</text><text x="12" y="38">Y ↑</text></svg><div class="portfolio-controls"><label>Left crank <input type="range" min="-100" max="100" value="0" data-crank="left"></label><label>Right crank <input type="range" min="-100" max="100" value="0" data-crank="right"></label></div><div class="portfolio-controls"><button type="button" data-preset="same">Same direction</button><button type="button" data-preset="opposite">Opposite direction</button><button type="button" data-preset="left">Left only</button><button type="button" data-preset="right">Right only</button><button type="button" data-preset="reset">Reset</button></div><p class="gantry-status"><output aria-live="polite"></output></p><p>Same direction = X travel · opposite direction = Y travel · single crank = diagonal travel.</p>';
    gantry.after(section);const left=section.querySelector('[data-crank=left]'),right=section.querySelector('[data-crank=right]');const update=()=>{const x=(+left.value + +right.value)/2,y=(+left.value - +right.value)/2;const py=127-y*.8;section.querySelector('#gantry-beam').setAttribute('y1',py);section.querySelector('#gantry-beam').setAttribute('y2',py);section.querySelector('#gantry-carriage').setAttribute('transform','translate('+(220+x*1.35)+' '+py+')');section.querySelector('output').textContent='X: '+x.toFixed(0)+'% · Y: '+y.toFixed(0)+'% of normalized half-travel';};[left,right].forEach(i=>i.addEventListener('input',update));const presets={same:[80,80],opposite:[80,-80],left:[80,0],right:[0,80],reset:[0,0]};section.querySelectorAll('[data-preset]').forEach(b=>b.addEventListener('click',()=>{[left.value,right.value]=presets[b.dataset.preset];update();}));update();
  }
  const source={"names":["Blunt","Hemisphere","Biconic","Conic","Bowed","Elliptical","Parabolic","Ogive"],"measured":[[20,0,0,0,0,0,0,0,0],[30,0.01,0,0,0.01,0,0,0,0],[40,0.02,0,0,0.01,0.01,0,0,0],[50,0.03,0.01,0.01,0.02,0.01,0.01,0.01,0.01],[60,0.04,0.02,0.02,0.02,0.01,0.01,0.01,0.01],[70,0.06,0.02,0.03,0.03,0.02,0.02,0.02,0.02],[80,0.09,0.03,0.04,0.04,0.03,0.03,0.03,0.03],[90,0.11,0.04,0.05,0.05,0.04,0.04,0.04,0.04],[100,0.14,0.05,0.06,0.06,0.06,0.06,0.05,0.06],[110,0.17,0.08,0.08,0.08,0.07,0.08,0.06,0.07],[120,0.21,0.09,0.1,0.1,0.09,0.09,0.08,0.09]],"cfd":[[20,0.00321495188,0.00184143418,0.00108542985,0.00147670155,0.00153606132,0.00151259145,0.00142117701,0.00151452238],[30,0.00712230156,0.00398487028,0.00245337554,0.00317871626,0.00324256425,0.00324052405,0.00303711239,0.00324624799],[40,0.0125212718,0.006921056,0.00437839524,0.00549521078,0.00555284201,0.0055757205,0.00522688549,0.00559200433],[50,0.01941663,0.010607207,0.00683835226,0.00842618061,0.00849450835,0.00850206614,0.00796448893,0.00852652806],[60,0.0278072914,0.0150980305,0.0098513541,0.011921026,0.0119848547,0.0120205164,0.0112838924,0.0120958743],[70,0.0376891185,0.0203998366,0.0134279171,0.0160145069,0.0160665248,0.0161301374,0.0150917077,0.0162256003],[80,0.0490529338,0.026405509,0.0174886154,0.0207194692,0.0207370856,0.0208186117,0.0194848503,0.0209704334],[90,0.061952319,0.0332199144,0.022176082,0.02594985,0.0259310517,0.0260461281,0.0245210549,0.0263367255],[100,0.0763679779,0.0409602707,0.0273719531,0.0318641786,0.0317193517,0.0319754708,0.0299291105,0.0322085835],[110,0.0922585566,0.0493882669,0.033069038,0.0383318853,0.0380968241,0.0385037348,0.0359325385,0.0387086435],[120,0.10965568,0.0586193188,0.0393505671,0.0453055598,0.0449269451,0.0455558742,0.042531654,0.0458926608]],"re":[[20,11419.637273295808,11419.637273295808,11419.637273295808,11419.637273295808,11419.637273295808,11419.637273295808,11419.637273295808,11419.637273295808],[30,17129.455909943714,17129.455909943714,17129.455909943714,17129.455909943714,17129.455909943714,17129.455909943714,17129.455909943714,17129.455909943714],[40,22839.274546591616,22839.274546591616,22839.274546591616,22839.274546591616,22839.274546591616,22839.274546591616,22839.274546591616,22839.274546591616],[50,28549.09318323952,28549.09318323952,28549.09318323952,28549.09318323952,28549.09318323952,28549.09318323952,28549.09318323952,28549.09318323952],[60,34258.91181988743,34258.91181988743,34258.91181988743,34258.91181988743,34258.91181988743,34258.91181988743,34258.91181988743,34258.91181988743],[70,39968.73045653533,39968.73045653533,39968.73045653533,39968.73045653533,39968.73045653533,39968.73045653533,39968.73045653533,39968.73045653533],[80,45678.54909318323,45678.54909318323,45678.54909318323,45678.54909318323,45678.54909318323,45678.54909318323,45678.54909318323,45678.54909318323],[90,51388.36772983114,51388.36772983114,51388.36772983114,51388.36772983114,51388.36772983114,51388.36772983114,51388.36772983114,51388.36772983114],[100,57098.18636647904,57098.18636647904,57098.18636647904,57098.18636647904,57098.18636647904,57098.18636647904,57098.18636647904,57098.18636647904],[110,62808.00500312696,62808.00500312696,62808.00500312696,62808.00500312696,62808.00500312696,62808.00500312696,62808.00500312696,62808.00500312696],[120,68517.82363977486,68517.82363977486,68517.82363977486,68517.82363977486,68517.82363977486,68517.82363977486,68517.82363977486,68517.82363977486]],"measuredCd":[[20,null,null,null,null,null,null,null,null],[30,1.241914830459388,null,null,1.241914830459388,null,null,null,null],[40,1.3971541842668118,null,null,0.6985770921334059,0.6985770921334059,null,null,null],[50,1.341268016896139,0.4470893389653797,0.4470893389653797,0.8941786779307594,0.4470893389653797,0.4470893389653797,0.4470893389653797,0.4470893389653797],[60,1.241914830459388,0.620957415229694,0.620957415229694,0.620957415229694,0.310478707614847,0.310478707614847,0.310478707614847,0.310478707614847],[70,1.368640833567489,0.456213611189163,0.6843204167837444,0.6843204167837444,0.456213611189163,0.456213611189163,0.456213611189163,0.456213611189163],[80,1.5717984573001633,0.5239328191000544,0.6985770921334059,0.6985770921334059,0.5239328191000544,0.5239328191000544,0.5239328191000544,0.5239328191000544],[90,1.5178959038948074,0.5519621468708391,0.6899526835885489,0.6899526835885489,0.5519621468708391,0.5519621468708391,0.5519621468708391,0.5519621468708391],[100,1.5648126863788292,0.5588616737067247,0.6706340084480695,0.6706340084480695,0.6706340084480695,0.6706340084480695,0.5588616737067247,0.6706340084480695],[110,1.5703551162007137,0.7389906429179829,0.7389906429179829,0.7389906429179829,0.6466168125532351,0.7389906429179829,0.5542429821884871,0.6466168125532351],[120,1.630013214977947,0.6985770921334058,0.7761967690371177,0.7761967690371177,0.6985770921334058,0.6985770921334058,0.620957415229694,0.6985770921334058]],"cfdCd":[[20,0.8983566942716906,0.5145534939277852,0.3033025713311196,0.4126359498991573,0.4292229001056804,0.4226646946907408,0.3971206812210593,0.42320425607654605],[30,0.8845291934368035,0.4948869498188855,0.30468834678123097,0.39476948651164007,0.4026988630792423,0.402445487615532,0.3771834918912957,0.40315635221299795],[40,0.8747073643856018,0.48348911749724616,0.3058646614969946,0.38388283673525453,0.38790882244220165,0.389507061343862,0.3651382466518493,0.39064461240488146],[50,0.8680968271635361,0.47423691658989486,0.30573543915358103,0.37672555189278,0.3797804123037399,0.3801183130372538,0.3560838090910784,0.3812119794015162],[60,0.863357189614145,0.46876169971695425,0.30586356892242245,0.3701224745922989,0.3721042198207725,0.3732114396735074,0.3503408329216995,0.37555114201356427],[70,0.8597144426710644,0.46533415614774276,0.30629992754698565,0.3653018012131384,0.3664883649134122,0.3679394116115688,0.3442521234414148,0.3701169853287483],[80,0.8566813963654115,0.46115709233806196,0.30542865228928756,0.36185366360709165,0.3621613239442381,0.36358513059101255,0.340291751580718,0.3662366096337313],[90,0.8548833749716769,0.4584033817772376,0.3060089457475943,0.3580833729244061,0.35782397417376804,0.3594119195937222,0.3383673526535427,0.36342188871319936],[100,0.8535827189358431,0.4578225087776503,0.3059427104417594,0.35615336367371997,0.35453459959908484,0.35739730257697006,0.3345246557316702,0.3600028576506559],[110,0.8522276257064889,0.45621833886294916,0.3054713706537401,0.3540863070263172,0.3519149566849038,0.3556737466824439,0.3319226215973771,0.35756656683185],[120,0.8511438452256808,0.45500125855716766,0.30543783042798295,0.3516602913617792,0.3487214962932796,0.35360322364701385,0.330129324166046,0.35621735035476376]]};
  if(!document.getElementById('interactive-drag-data')&&location.pathname.endsWith('/nose-cone-drag.html')){
    const host=document.getElementById('case-part-1');if(!host)return;
    const section=document.createElement('section');section.className='shell portfolio-enhanced';section.id='interactive-drag-data';section.innerHTML='<h3>Explore the corrected drag data</h3><p>All eight profiles, eleven speeds, and the revised full-body CFD workbook. Hover, tap, or use the selection controls to inspect individual data points.</p><div class="portfolio-controls"><label>Chart<select data-mode><option value="bars">Compare all shapes at a speed</option><option value="force">Drag vs. speed</option><option value="cd">Drag coefficient vs. Reynolds number</option></select></label><label data-profile-label>Nose profile<select data-profile></select></label><label>Test speed / cursor<input data-speed type="range" min="0" max="10" value="10" step="1"><output data-speed-text></output></label></div><svg class="portfolio-chart-svg" viewBox="0 0 680 330" role="img" aria-label="Interactive measured and simulated drag chart"></svg><div class="portfolio-controls"><span style="color:var(--accent)">● Wind tunnel</span><span style="color:#e69b52">● Full-body CFD</span></div><div class="portfolio-chart-readout" aria-live="polite"></div><div class="portfolio-chart-table" tabindex="0" aria-label="Scrollable numerical results table"><table><thead></thead><tbody></tbody></table></div><p>Source: revised November 2026 workbook. Measured force is reported to 0.01 lbf; zero-force measurements are omitted in the coefficient view. CFD values are shown to four decimal places for comparison, not as a claim of experimental precision.</p>';
    host.after(section);
    const mode=section.querySelector('[data-mode]'),profile=section.querySelector('[data-profile]'),speed=section.querySelector('[data-speed]'),svg=section.querySelector('svg'),readout=section.querySelector('.portfolio-chart-readout'),thead=section.querySelector('thead'),tbody=section.querySelector('tbody');source.names.forEach((n,i)=>{const opt=document.createElement('option');opt.value=i;opt.textContent=n;profile.append(opt);});
    let cursor=0;const NS='http://www.w3.org/2000/svg',L=64,R=660,T=18,B=270;
    function draw(tag,attrs,text){const node=document.createElementNS(NS,tag);Object.entries(attrs).forEach(([k,v])=>node.setAttribute(k,v));if(text!==undefined)node.textContent=text;svg.append(node);return node;}
    function fmt(v,measured,cd){return v==null?'—':v.toFixed(cd?3:measured?2:4);}
    function render(){const bars=mode.value==='bars',cd=mode.value==='cd',i=+speed.value,j=+profile.value;const a=cd?source.measuredCd:source.measured,b=cd?source.cfdCd:source.cfd;const rows=bars?source.names.map((name,k)=>[name,a[i][k+1],b[i][k+1]]):a.map((row,k)=>[cd?source.re[k][1]:row[0],row[j+1],b[k][j+1]]);
      section.querySelector('[data-speed-text]').textContent=source.measured[i][0]+' mph';section.querySelector('[data-profile-label]').hidden=bars;svg.replaceChildren();const max=cd?1.8:.24,y=v=>B-v/max*(B-T),x=k=>bars?L+(k+.5)*(R-L)/rows.length:L+k*(R-L)/(rows.length-1);
      for(let k=0;k<=6;k++){const v=max*k/6,py=y(v);draw('line',{x1:L,x2:R,y1:py,y2:py,class:'chart-grid'});draw('text',{x:L-8,y:py+4,'text-anchor':'end'},v.toFixed(cd?1:2));}
      draw('text',{x:12,y:13},cd?'Cd':'Drag (lbf)');
      const active=bars?cursor:i;draw('rect',{x:x(active)-(bars?33:12),y:T,width:bars?66:24,height:B-T,fill:'var(--accent-soft)'});
      for(let s=1;s<=2;s++){const cls=s===1?'chart-measured':'chart-cfd';if(!bars){let d='',started=false;rows.forEach((r,k)=>{if(r[s]==null){started=false;return;}d+=(started?' L':' M')+x(k)+' '+y(r[s]);started=true;});draw('path',{d,class:cls,'stroke-width':2.2,style:'fill:none'});}
        rows.forEach((r,k)=>{if(r[s]==null)return;const px=x(k),py=y(r[s]);if(bars)draw('rect',{x:px+(s===1?-19:2),y:py,width:17,height:Math.max(0,B-py),rx:2,class:cls});else draw('circle',{cx:px,cy:py,r:k===active?5:3,class:cls});});}
      rows.forEach((r,k)=>{if(!bars&&k%2)return;const lab=bars?r[0].slice(0,4):cd?Math.round(r[0]/1000)+'k':r[0];draw('text',{x:x(k),y:B+22,'text-anchor':'middle'},lab);});
      draw('text',{x:(L+R)/2,y:318,'text-anchor':'middle'},bars?'Nose shape':cd?'Reynolds number':'Speed (mph)');
      const selected=rows[active];readout.textContent=(bars?selected[0]+' · '+a[i][0]+' mph':source.names[j]+' · '+a[i][0]+' mph'+(cd?' · Re '+Math.round(selected[0]).toLocaleString():''))+' | Wind tunnel: '+fmt(selected[1],true,cd)+' | CFD: '+fmt(selected[2],false,cd)+(cd?'':' lbf');
      thead.innerHTML='<tr><th>'+(bars?'Profile':cd?'Reynolds number':'Speed (mph)')+'</th><th>Wind tunnel</th><th>CFD</th></tr>';tbody.replaceChildren();rows.forEach((r,k)=>{const tr=document.createElement('tr');tr.dataset.active=String(k===active);[bars?r[0]:cd?Math.round(r[0]).toLocaleString():r[0],fmt(r[1],true,cd),fmt(r[2],false,cd)].forEach(v=>{const td=document.createElement('td');td.textContent=v;tr.append(td);});tr.addEventListener('click',()=>{if(bars)cursor=k;else speed.value=k;render();});tbody.append(tr);});
    }
    [mode,profile,speed].forEach(el=>el.addEventListener('input',render));const point=e=>{const rect=svg.getBoundingClientRect();const v=(e.clientX-rect.left)*680/rect.width;const bars=mode.value==='bars';const k=Math.max(0,Math.min(bars?7:10,bars?Math.floor((v-L)/(R-L)*8):Math.round((v-L)/(R-L)*10)));if(bars){if(cursor===k)return;cursor=k;}else{if(+speed.value===k)return;speed.value=k;}render();};svg.addEventListener('pointermove',point);svg.addEventListener('pointerdown',point);svg.setAttribute('tabindex','0');svg.addEventListener('keydown',e=>{if(!['ArrowLeft','ArrowRight'].includes(e.key))return;e.preventDefault();const d=e.key==='ArrowRight'?1:-1;if(mode.value==='bars')cursor=Math.max(0,Math.min(7,cursor+d));else speed.value=Math.max(0,Math.min(10,+speed.value+d));render();});render();
  }
})();
