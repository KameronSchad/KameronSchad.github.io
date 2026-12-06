/* Portfolio interaction enhancements — independent of the existing gallery and CAD viewers. */
(()=>{
  const main=document.querySelector('main');if(!main)return;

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
    chamberLoading=true;const script=document.querySelector('script[src*="mechanical.js"]'),url=new URL('clockwork-compositor.js?v=26',script?script.src:location.href);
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
  document.querySelectorAll(screwTargets).forEach(el=>{if(el.closest('button,.secondary-work,.project-pagination,.resource-links')||el.querySelector(':scope > .phillips-corners'))return;el.classList.add('portfolio-fastener');const frame=document.createElement('span');frame.className='phillips-corners';const state={removed:0,screws:[],insideLink:!!el.closest('a')};panels.set(el,state);for(let i=0;i<4;i++){const s=document.createElement('span');s.className='phillips-screw';if(state.insideLink){s.setAttribute('aria-hidden','true');}else{s.setAttribute('role','button');s.setAttribute('tabindex','0');s.setAttribute('aria-label','Fastener');}s.innerHTML=screwIcon;state.screws.push(s);let spinning=false;const activate=()=>{if(spinning||s.classList.contains('removed'))return;spinning=true;if(reduced()||!s.animate){spinning=false;removeScrew(el,state,s);return;}s.classList.add('unscrewing');const face=s.querySelector('svg');const animation=face.animate([{transform:'rotate(0deg)'},{transform:'rotate(-720deg)'}],{duration:390,easing:'cubic-bezier(.2,.6,.4,1)',fill:'none'});animation.onfinish=()=>{spinning=false;if(!s.classList.contains('unscrewing'))return;s.classList.remove('unscrewing');removeScrew(el,state,s);};};s.addEventListener('pointerdown',e=>{e.stopPropagation();});s.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();activate();});s.addEventListener('keydown',e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();e.stopPropagation();if(!e.repeat)activate();}});frame.append(s);}el.append(frame);});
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
