/* Progressive enhancement: project filters, ordering, section navigation, image lightbox and mobile nav. */
(() => {
  const reduceMotion=document.documentElement.dataset.motion==='reduce';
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
    const roleLabels={"role-aerospace":"Aerospace & propulsion: Aerodynamics, CFD, test data, and hardware prototyping.","role-mechanical":"Mechanical design: CAD, assemblies, mechanisms, fits, and failure investigation.","role-manufacturing":"Manufacturing & fabrication: Shop work, digital fabrication, assembly, and tooling.","role-analysis":"Analysis & test: Numerical models, simulation, and experimental results.","role-product":"Product & outdoor equipment: Practical products, user testing, and iterative prototyping."};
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
      new MutationObserver(()=>{
        if(document.documentElement.dataset.motion==='reduce'){
          playing=false;
          stop();
          setPause();
        }
      }).observe(document.documentElement,{attributeFilter:['data-motion']});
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


