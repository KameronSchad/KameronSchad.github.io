import {beltRoute,mountMechanism} from './clockwork-mechanisms.js?v=5';

/* Continuous virtual clockwork world. Baked 3D assets, CSS compositing only
   during scrolling. All apertures use the same document-space tile registry. */
const SPAN=900,TAU=Math.PI*2;
const PLANES=[{layer:-1,speed:.075},{layer:-2,speed:.075},{layer:0,speed:.42},{layer:1,speed:.66},{layer:2,speed:.92}];
const WORLD_URL=new URL('./clockwork-interior.js?v=26',import.meta.url).href;
const spriteKey=(g,layer)=>'g:'+layer+':'+g.n+':'+g.material+':'+g.style+':'+(g.large?'large':'normal');
const tileKey=(layer,index)=>'t:'+layer+':'+index;
const make=(tag,cls)=>{const e=document.createElement(tag);if(cls)e.className=cls;return e;};
const px=v=>Math.round(v*100)/100+'px';
function theme(){return document.documentElement.dataset.theme==='light';}
export function createClockworkCompositor(){
 const views=new Map(),assets=new Map(),pending=new Map();
 // Fresh layout on each page load, stable across every aperture and theme change.
 const worldSeed=typeof crypto!=='undefined'&&crypto.getRandomValues?crypto.getRandomValues(new Uint32Array(1))[0]:Math.floor(Math.random()*4294967296);
 const nativeScroll=typeof CSS!=='undefined'&&CSS.supports('animation-timeline: scroll(root block)');
 let worker=null,local=null,ready=false,failed=false,loading=false,inFlight=null,generation=0,light=theme(),width=0,lastScroll=0,maxScroll=0,workTimer=0,pumpTimer=0,epoch=document.timeline.currentTime||performance.now(),motion=false,disposed=false;
 const activeMotion=()=>!document.hidden&&document.documentElement.dataset.motion!=='reduce'&&!matchMedia('(prefers-reduced-motion: reduce)').matches;
 function release(key){const e=assets.get(key);if(!e)return;e.refs=Math.max(0,e.refs-1);if(!e.refs&&!e.data&&pending.has(key)){pending.delete(key);assets.delete(key);}}
 function trim(){
  const unused=[...assets.entries()].filter(([k,e])=>!e.refs&&e.data&&k.startsWith('t:')).sort((a,b)=>a[1].used-b[1].used);
  while(unused.length>42){const [k,e]=unused.shift();URL.revokeObjectURL(e.data.url);assets.delete(k);}
 }
 function resetAssets(){
  generation++;clearTimeout(pumpTimer);pumpTimer=0;worker?.terminate();worker=null;local=null;ready=false;failed=false;loading=false;inFlight=null;pending.clear();
  for(const v of views.values())clearView(v);for(const e of assets.values())if(e.data)URL.revokeObjectURL(e.data.url);assets.clear();
 }
 function finishAsset(m){
  if(!inFlight||inFlight.key!==m.key)return;const job=inFlight,e=assets.get(m.key);inFlight=null;
  if(m.type==='assetError'&&e?.refs&&job.message.type==='sprite'&&!job.retried){
   job.retried=true;pending.set(job.key,job);pump();return;
  }
  if(e){
   if(m.type==='assetError'){e.failed=true;for(const cb of e.listeners)cb(null);console.warn('Clockwork asset unavailable',m.message);}
   else{e.data={...m,url:URL.createObjectURL(m.blob)};delete e.data.blob;e.used=performance.now();for(const cb of e.listeners)cb(e.data);}
   e.listeners.clear();
  }
  trim();pump();
 }
 function fallback(g){
  if(g!==generation||disposed||loading)return;worker?.terminate();worker=null;ready=false;loading=true;
  if(inFlight){pending.set(inFlight.key,inFlight);inFlight=null;}
  import(WORLD_URL).then(m=>{if(g!==generation||disposed)return;local=m.createClockwork({bake:true,lightTheme:light,worldSeed,pixelRatio:Math.min(1.25,devicePixelRatio||1)});loading=false;ready=true;pump();}).catch(e=>{if(g!==generation)return;loading=false;failed=true;console.warn('Clockwork asset renderer unavailable',e);});
 }
 function start(){
  if(worker||local||loading||failed||disposed)return;const g=generation;
  if(typeof Worker!=='function'||typeof OffscreenCanvas!=='function'){fallback(g);return;}
  try{worker=new Worker(WORLD_URL,{type:'module',name:'clockwork-asset-baker'});
   worker.onmessage=e=>{if(g!==generation||disposed)return;const m=e.data;if(m.type==='bakeReady'){ready=true;pump();}else if(m.type==='error')fallback(g);else if(m.type==='asset'||m.type==='assetError')finishAsset(m);};
   worker.onerror=()=>fallback(g);worker.postMessage({type:'bakeInit',light,seed:worldSeed,dpr:Math.min(1.25,devicePixelRatio||1)});
  }catch(e){fallback(g);}
 }
 function pump(){
  if(!ready||failed||disposed||inFlight||document.hidden)return;
  // Even asset baking can contend for the GPU. Pause the queue while the page is moving.
  if(performance.now()-lastScroll<180){if(!pumpTimer)pumpTimer=setTimeout(()=>{pumpTimer=0;pump();},190);return;}
  const next=[...pending.values()].sort((a,b)=>a.priority-b.priority)[0];if(!next)return;
  pending.delete(next.key);inFlight=next;
  if(worker){worker.postMessage(next.message);return;}
  // Fallback still bakes once, and avoids CPU work during active scrolling.
  const g=generation,run=async()=>{if(g!==generation||disposed)return;if(performance.now()-lastScroll<180){setTimeout(run,200);return;}
   try{const m=next.message,asset=m.type==='tile'?await local.bakeTile(m.w,m.index,m.layer,1):await local.bakeSprite(m.spec,1);if(g===generation)finishAsset({type:'asset',key:next.key,...asset});}
   catch(e){if(g===generation)finishAsset({type:'assetError',key:next.key,message:String(e)});}
  };
  if('requestIdleCallback'in window)requestIdleCallback(run);else setTimeout(run,50);
 }
 function acquire(key,message,priority,listener){
  let e=assets.get(key);
  if(!e){e={refs:0,listeners:new Set(),used:performance.now(),data:null,failed:false};assets.set(key,e);pending.set(key,{key,message:{...message,key},priority});}
  e.refs++;e.used=performance.now();
  if(e.data||e.failed)listener(e.data);else{e.listeners.add(listener);const p=pending.get(key);if(p)p.priority=Math.min(p.priority,priority);}
  start();pump();return ()=>{e.listeners.delete(listener);release(key);};
 }
 function rotateGear(el,g){
  const period=TAU/Math.abs(g.speed),phase=g.phase*180/Math.PI,sign=Math.sign(g.speed);
  el.style.transform='rotate('+phase+'deg)';
  if(!activeMotion()||!el.animate)return;
  const a=el.animate([{transform:'rotate('+phase+'deg)'},{transform:'rotate('+(phase+sign*360)+'deg)'}],{duration:period,iterations:Infinity,easing:'linear'});
  // Shared phase across windows and newly-mounted tiles.
  a.startTime=epoch;return a;
 }
 function rotorRadius(g){return g.radius??(g.n*2.3+24)*g.scale;}
 function visibleRotor(rect,plane,index,g,sy,h){
  const top=Math.max(rect.top,sy),bottom=Math.min(rect.top+rect.height,sy+h);
  if(top>=bottom)return false;
  const r=rotorRadius(g),cy=index*SPAN+(1-plane.speed)*sy+g.y;
  return g.x+r>rect.left&&g.x-r<rect.left+rect.width&&cy+r>top&&cy-r<bottom;
 }
 function trackRotor(tile,g,key){
  const rotor={g,key,state:'loading'};
  tile.rotors.push(rotor);
  return rotor;
 }
 function visibleMechanism(rect,plane,index,spec,sy,h,pad=0){
  const top=Math.max(rect.top,sy),bottom=Math.min(rect.top+rect.height,sy+h);
  if(top>=bottom)return false;
  const cy=index*SPAN+(1-plane.speed)*sy+spec.y;
  return spec.x+spec.width/2>rect.left&&spec.x-spec.width/2<rect.left+rect.width
   &&cy+spec.height/2>top-pad&&cy-spec.height/2<bottom+pad;
 }
 function drivesMechanism(g,spec){return spec&&g.x===spec.hostX&&g.y===spec.hostY;}
 function rotorPriority(tile,g,targets=[...items,...warmItems],sy=scrollY,h=innerHeight){
  const spec=tile.mechanism?.spec,host=drivesMechanism(g,spec);
  return targets.some(rect=>visibleRotor(rect,tile.plane,tile.index,g,sy,h)
   ||(host&&visibleMechanism(rect,tile.plane,tile.index,spec,sy,h)))?.24:2;
 }
 function addGear(tile,g){
  const el=make('img','clockwork-gear'+(g.large?' clockwork-gear-large':''));el.alt='';el.decoding='async';el.draggable=false;
  const wrap=make('div','clockwork-gear-anchor');wrap.style.left=px(g.x);wrap.style.top=px(g.y);if(g.large)wrap.classList.add('clockwork-gear-anchor-large');
  wrap.style.visibility='hidden';
  el.style.left='0';el.style.top='0';wrap.append(el);tile.node.append(wrap);
  const rotor=trackRotor(tile,g,spriteKey(g,tile.layer));
  const free=acquire(rotor.key,{type:'sprite',spec:{n:g.n,material:g.material,style:g.style,layer:tile.layer,large:!!g.large}},rotorPriority(tile,g),data=>{
   if(!tile.alive)return;if(!data){rotor.state='failed';return;}const size=data.side*g.scale;wrap.style.width=px(size);wrap.style.height=px(size);wrap.style.marginLeft=px(-size/2);wrap.style.marginTop=px(-size/2);el.src=data.url;
   // The wheel and its bearing should enter the view on the same paint.
   decodeAsset(el,rotor,()=>{
    if(!tile.alive)return;
    if(g.mounted||g.bearing){
     const bearing=make('div','clockwork-bearing-mount');
     bearing.style.left=px(g.x);bearing.style.top=px(g.y);
     bearing.style.width=px(g.n*2.3*g.scale*.82);
     tile.bearings.append(bearing);
    }
    const animation=rotateGear(el,g);
    if(tile.active===false)animation?.pause();
    tile.animations.push({el,gear:g,animation});
    wrap.style.visibility='';
   });
  });
  tile.releases.push(free);
 }
 // A single reusable impeller image, in the very back of the chamber.
 // The rear plate carries the stationary duct and its local lighting.
 function addFan(tile,f){
  const wrap=make('div','clockwork-fan-anchor'),el=make('img','clockwork-fan-rotor');el.alt='';el.decoding='async';el.draggable=false;
  wrap.style.left=px(f.x);wrap.style.top=px(f.y);wrap.append(el);tile.node.append(wrap);
  const rotor=trackRotor(tile,f,'fan:axial:deep');
  const free=acquire(rotor.key,{type:'sprite',spec:{kind:'fan',layer:-2}},rotorPriority(tile,f),data=>{
   if(!tile.alive)return;if(!data){rotor.state='failed';return;}
   const size=data.side*f.radius*.735/data.pitch;
   Object.assign(wrap.style,{width:px(size),height:px(size),marginLeft:px(-size/2),marginTop:px(-size/2)});
   el.src=data.url;decodeAsset(el,rotor);const animation=rotateGear(el,f);if(tile.active===false)animation?.pause();tile.animations.push({el,gear:f,animation});schedule();
  });tile.releases.push(free);
 }
 // Use the same tangent solver as the belts, with a roller chain's
 // thinner links and the occasional stationary guide bracket.
 function addChain(tile,g){
  const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg'),pad=12;
  const left=Math.min(...g.rollers.map(p=>p.x-p.r))-pad,top=Math.min(...g.rollers.map(p=>p.y-p.r))-pad;
  const right=Math.max(...g.rollers.map(p=>p.x+p.r))+pad,bottom=Math.max(...g.rollers.map(p=>p.y+p.r))+pad;
  svg.setAttribute('class','clockwork-chain');svg.setAttribute('viewBox',[left,top,right-left,bottom-top].join(' '));Object.assign(svg.style,{left:px(left),top:px(top),width:px(right-left),height:px(bottom-top)});
  function draw(tag,attrs){const node=document.createElementNS(ns,tag);for(const [name,value] of Object.entries(attrs))node.setAttribute(name,value);svg.append(node);return node;}
  for(const p of g.rollers){
   if(p.side===1)continue;
   draw('rect',{x:p.x-p.r*.5,y:p.y-p.r*.5,width:p.r*1.6,height:p.r*1.3,rx:3,fill:'#201a16',stroke:'#574639'});
   draw('circle',{cx:p.x,cy:p.y,r:p.r-1,fill:'#312a23',stroke:'#110e0c','stroke-width':2});
   draw('circle',{cx:p.x,cy:p.y,r:p.r*.32,fill:'#594b3e',stroke:'#201a16'});
  }
  const d=beltRoute(g.rollers).d;
  const path=(color,width)=>draw('path',{d,fill:'none',stroke:color,'stroke-width':width});
  path('#0c0b0a','7');path('#25221f','5');const links=path(tile.layer===1?'#302b25':'#473b30','4'),pins=path(tile.layer===1?'#40392f':'#60503f','1.4');
  tile.node.append(svg);
  const total=links.getTotalLength(),pitch=total/Math.max(12,Math.round(total/8)),dur=pitch/Math.abs(g.velocity);
  links.setAttribute('stroke-dasharray',(pitch*.68)+' '+(pitch*.32));links.setAttribute('stroke-linecap','round');pins.setAttribute('stroke-dasharray','1 '+(pitch-1));pins.setAttribute('stroke-linecap','round');
  for(const el of [links,pins]){el.style.setProperty('--chain-pitch',(-Math.sign(g.velocity)*pitch)+'px');el.style.animationDuration=dur+'ms';el.style.animationDelay=(-(document.timeline.currentTime-epoch)%dur)+'ms';el.classList.add('clockwork-chain-motion');}
 }
 // Short, intermittent showers at actual gear contacts. CSS animations
 // only; no additional simulation or per-frame canvas drawing.
 function addSparks(tile,g){
  const source=make('div','clockwork-spark-source');source.style.left=px(g.x);source.style.top=px(g.y);
  for(let i=0;i<7;i++){
   const e=make('i','clockwork-spark'),spread=(i-3)*7;
   e.style.setProperty('--spark-x',px(g.dir*(12+i*5)+spread));
   e.style.setProperty('--spark-y',px(45+i*9));
   e.style.setProperty('--spark-angle',(g.dir*(12+i*8))+'deg');
   e.style.setProperty('--spark-period',g.period+'s');
   e.style.animationDelay=(-(g.phase+i*.055))+'s';
   source.append(e);
  }
  tile.node.append(source);
 }
 function decodeAsset(img,record,onReady){
  const finish=()=>{record.state='ready';onReady?.();schedule();};
  const fail=()=>{record.state='failed';schedule();};
  if(img.decode)img.decode().then(finish,fail);
  else if(img.complete)(img.naturalWidth?finish:fail)();
  else{img.addEventListener('load',finish,{once:true});img.addEventListener('error',fail,{once:true});}
 }
 function mountTile(plane,index,priority){
  if(plane.tiles.has(index)){
   const queued=pending.get(tileKey(plane.layer,index));
   if(queued)queued.priority=priority;
   return;
  }
  const node=make('div','clockwork-tile'),tile={node,plane,index,layer:plane.layer,alive:true,picture:{state:'loading'},rotors:[],releases:[],animations:[],mechanism:null};node.style.top=px(index*SPAN);node.style.height=px(SPAN);node.style.width=px(width);plane.el.append(node);plane.tiles.set(index,tile);
  const free=acquire(tileKey(plane.layer,index),{type:'tile',w:width,layer:plane.layer,index},priority,data=>{
   if(!tile.alive)return;if(!data){tile.picture.state='failed';return;}
   const pipes=make('img','clockwork-pipe-tile');pipes.alt='';pipes.draggable=false;pipes.decoding='async';pipes.src=data.url;
   node.append(pipes);decodeAsset(pipes,tile.picture);
   for(const f of data.fans||[])addFan(tile,f);
   // Keep every bearing behind this tile's wheels even if sprites finish out of order.
   tile.bearings=make('div');node.append(tile.bearings);
   for(const g of data.gears||[]){const radius=(g.n*4.6/2+24)*g.scale;if(g.x+radius>=0&&g.x-radius<=width)addGear(tile,g);}
   for(const g of data.chains||[]){if(Math.min(g.x-g.r1,g.x2-g.r2)<=plane.view.item.left+plane.view.item.width&&Math.max(g.x+g.r1,g.x2+g.r2)>=plane.view.item.left)addChain(tile,g);}
   for(const g of data.sparks||[]){if(g.x>=0&&g.x<=width)addSparks(tile,g);}
   for(const lamp of data.lamps||[]){if(lamp.x+85<plane.view.item.left||lamp.x-85>plane.view.item.left+plane.view.item.width)continue;const e=make('i','clockwork-lamp-halo');e.style.left=px(lamp.x);e.style.top=px(lamp.y);e.style.animationDelay=(-lamp.phase)+'s';node.append(e);}
   for(const steam of data.steam||[]){if(steam.x+75<plane.view.item.left||steam.x-75>plane.view.item.left+plane.view.item.width)continue;for(let k=0;k<3;k++){const e=make('i','clockwork-steam');e.style.left=px(steam.x);e.style.top=px(steam.y);e.style.animationDelay=(-steam.phase-k*1.7)+'s';node.append(e);}}
   if(data.mechanism){tile.mechanism={spec:data.mechanism,animations:null,active:false};schedule();}
  });tile.releases.push(free);
 }
 function unmount(plane,index){const t=plane.tiles.get(index);if(!t)return;t.alive=false;for(const a of t.animations)a.animation?.cancel();for(const a of t.mechanism?.animations||[])a.cancel();t.releases.forEach(f=>f());t.node.remove();plane.tiles.delete(index);}
 function clearView(v){for(const p of v.planes)for(const i of [...p.tiles.keys()])unmount(p,i);v.root.remove();}
 function newView(item){
  const root=make('div','clockwork-window clockwork-shared-world');root.setAttribute('aria-hidden','true');document.body.append(root);
  const planes=PLANES.map(p=>{const el=make('div','clockwork-plane '+(p.layer===-2?'clockwork-plane-vault':'clockwork-plane-'+(p.layer+1)));root.append(el);return {...p,el,tiles:new Map()};});
  const v={root,planes,item};for(const p of planes)p.view=v;views.set('world',v);return v;
 }
 function updateTransforms(){
  const sy=scrollY;
  for(const v of views.values())for(const p of v.planes){
   if(nativeScroll){const travel=px((1-p.speed)*maxScroll);if(p.travel!==travel){p.travel=travel;p.el.style.setProperty('--clockwork-travel',travel);}}
   else p.el.style.transform='translate3d(0,'+px((1-p.speed)*sy)+',0)';
  }
 }
 function layout(items,force=false){
  if(disposed)return;
  const w=Math.max(1,Math.round(document.documentElement.clientWidth)),h=innerHeight,sy=scrollY;
  const nextLight=theme();if(w!==width||nextLight!==light){resetAssets();views.clear();width=w;light=nextLight;force=true;}
  const nowMotion=activeMotion();if(nowMotion!==motion){motion=nowMotion;for(const v of views.values())for(const p of v.planes)for(const t of p.tiles.values())for(const a of t.animations){a.animation?.cancel();a.animation=rotateGear(a.el,a.gear);}}
  // One document-space world, clipped by the union of all removed panels.
  // All gears and their animations are instantiated once, regardless of
  // how many adjacent openings show the same machinery.
  maxScroll=Math.max(0,document.documentElement.scrollHeight-h);
  if(!items.length&&!warmItems.length){for(const v of views.values())clearView(v);views.clear();trim();return;}
  const bounds={left:0,top:0,width:w,height:maxScroll+h};
  const v=views.get('world')||newView(bounds);v.item=bounds;
  v.root.classList.toggle('clockwork-daylight',light);v.root.classList.toggle('clockwork-reduced',!motion);
  v.root.style.width=px(w);v.root.style.height=px(bounds.height);
  const fmt=n=>Math.round(n*10)/10;
  const mask=items.filter(i=>i.width>0&&i.height>0).map(i=>{
   const l=fmt(i.left),t=fmt(i.top),r=fmt(i.left+i.width),b=fmt(i.top+i.height),k=Math.min(10,i.width/2,i.height/2);
   return 'M'+(l+k)+' '+t+' H'+(r-k)+' Q'+r+' '+t+' '+r+' '+(t+k)+' V'+(b-k)+' Q'+r+' '+b+' '+(r-k)+' '+b+' H'+(l+k)+' Q'+l+' '+b+' '+l+' '+(b-k)+' V'+(t+k)+' Q'+l+' '+t+' '+(l+k)+' '+t+' Z';
  }).join(' ');
  if(v.mask!==mask){v.mask=mask;v.root.style.clipPath=mask?'path("'+mask+'")':'inset(100%)';}
  const exposed=items.filter(i=>i.top+i.height>sy&&i.top<sy+h);
  const spritePriority=new Map(),spriteTargets=[...exposed,...warmItems];
  const firstRotor=new Map(),coveredWarm=new Set();
  const preparing=warmItems.filter(i=>i.top+i.height>sy&&i.top<sy+h);
  const nearby=[...items,...warmItems].filter(i=>i.top+i.height>=sy-h*.45&&i.top<=sy+h*1.45);
  for(const p of v.planes){
   p.el.style.left='0px';p.el.style.top='0px';p.el.style.width=px(width);
   p.el.classList.toggle('clockwork-native-scroll',nativeScroll);
   const wanted=new Map(),offset=(1-p.speed)*sy,reach=p.layer===-2?2:1;
   for(const item of nearby){
    const top=Math.max(item.top,sy-h*.45),bottom=Math.min(item.top+item.height,sy+h*1.45);
    const lo=Math.floor((top-offset)/SPAN)-reach,hi=Math.floor((bottom-offset)/SPAN)+reach;
    for(let i=lo;i<=hi;i++){
     const tileTop=i*SPAN+offset,tileBottom=tileTop+SPAN;
     const chainReach=p.layer===1&&i%2===0?250:0;
     const visible=tileTop<Math.min(bottom,sy+h)&&tileBottom+chainReach>Math.max(top,sy);
     const distance=Math.abs(tileTop+SPAN*.5-(sy+h*.5))/SPAN;
     // Finish both halves of a visible pipe run ahead of neighboring tiles
     // or their decorative sprites.
     const pri=visible?.06*Math.min(3,distance)+(p.layer===-1?0:.06):1+distance;
     wanted.set(i,Math.min(wanted.get(i)??Infinity,pri));
    }
   }
   for(const [i,pri] of [...wanted].sort((a,b)=>a[1]-b[1]))mountTile(p,i,pri);
   for(const i of [...p.tiles.keys()])if(!wanted.has(i))unmount(p,i);
   // Offscreen tiles may be cached but do not need moving compositor layers.
   for(const [i,t] of p.tiles){
    const top=i*SPAN+offset-sy,bottom=top+SPAN;
    const active=!document.hidden&&exposed.length>0&&(p.layer===-2?bottom>=-1500&&top<=h+1500:bottom>=-240&&top<=h+240);
    if(t.active!==active){
     t.active=active;t.node.classList.toggle('clockwork-tile-idle',!active);
    }
    for(const rotor of t.rotors){
     if(pending.has(rotor.key)){
      const priority=rotorPriority(t,rotor.g,spriteTargets,sy,h);
      spritePriority.set(rotor.key,Math.min(priority,spritePriority.get(rotor.key)??Infinity));
     }
     if(rotor.g.large)continue;
     for(const rect of preparing){
      if(coveredWarm.has(rect)||!visibleRotor(rect,p,i,rotor.g,sy,h))continue;
      if(rotor.state==='ready'){coveredWarm.add(rect);continue;}
      if(!pending.has(rotor.key))continue;
      const cy=i*SPAN+offset+rotor.g.y;
      const score=Math.hypot((rotor.g.x-rect.left-rect.width*.5)/rect.width,
       (cy-rect.top-rect.height*.5)/rect.height)-(p.layer*.12);
      if(score<(firstRotor.get(rect)?.score??Infinity))firstRotor.set(rect,{key:rotor.key,score});
     }
    }
    const mechanism=t.mechanism;
    if(mechanism){
     const {spec}=mechanism;
     if(!mechanism.animations&&t.rotors.some(r=>drivesMechanism(r.g,spec)&&r.state==='ready')){
      mechanism.animations=mountMechanism(t.node,spec,light,`clockwork-${p.layer}-${i}`);
     }
     const moving=!!mechanism.animations&&motion&&active&&exposed.some(q=>visibleMechanism(q,p,i,spec,sy,h,100));
     if(moving!==mechanism.active){
      mechanism.active=moving;
      for(const a of mechanism.animations){
       if(moving){a.play();a.startTime=epoch;}
       else a.pause();
      }
     }
    }
    for(const a of t.animations){
     if(!a.animation)continue;
     const g=a.gear,r=(g.radius??(g.n*2.3+24)*g.scale)+32;
     const cy=i*SPAN+offset+g.y;
     // A little overscan keeps a rotor moving as it enters an opening.
     const visible=active&&exposed.some(q=>g.x+r>q.left&&g.x-r<q.left+q.width
      &&cy+r>Math.max(q.top,sy)-100&&cy-r<Math.min(q.top+q.height,sy+h)+100);
     if(visible===(a.animation.playState==='running'))continue;
     if(visible){a.animation.play();a.animation.startTime=epoch;}else a.animation.pause();
    }
   }
  }
  // For a cold bulk reveal, paint a visible gear in each opening before
  // completing the long tail of cosmetic sprites across the tiles.
  for(const [rect,{key}] of firstRotor)if(!coveredWarm.has(rect))spritePriority.set(key,.20);
  for(const [key,priority] of spritePriority){
   const job=pending.get(key);
   if(job)job.priority=priority;
  }
  updateTransforms();trim();
 }
 let items=[],warmItems=[],scheduled=false;
 function schedule(){if(scheduled||disposed||(!items.length&&!warmItems.length))return;scheduled=true;workTimer=setTimeout(()=>{scheduled=false;layout(items);},100);}
 function scroll(){if(!items.length&&!warmItems.length)return;lastScroll=performance.now();if(!nativeScroll)updateTransforms();schedule();}
 function resize(){layout(items,true);}
 const observer=new MutationObserver(()=>layout(items,true));observer.observe(document.documentElement,{attributes:true,attributeFilter:['data-theme','data-motion']});
 window.addEventListener('scroll',scroll,{passive:true});window.addEventListener('resize',resize,{passive:true});const visibility=()=>{layout(items,true);if(!document.hidden)pump();};document.addEventListener('visibilitychange',visibility);
 const media=matchMedia('(prefers-reduced-motion: reduce)');media.addEventListener('change',resize);
 function sync(next,warm=[]){items=next;warmItems=warm;layout(items,true);}
 function destroy(){disposed=true;clearTimeout(workTimer);observer.disconnect();media.removeEventListener('change',resize);window.removeEventListener('scroll',scroll);window.removeEventListener('resize',resize);document.removeEventListener('visibilitychange',visibility);resetAssets();views.clear();}
 // Only material that can cover the exposed viewport holds a panel in
 // place. Farther prefetch tiles can finish in the background.
 function revealReadiness(rect,bulk=false){
  if(failed)return 'failed';
  const v=views.get('world');
  if(!v||!rect)return 'loading';
  const sy=scrollY,top=Math.max(rect.top,sy),bottom=Math.min(rect.top+rect.height,sy+innerHeight);
  if(bottom<=top)return 'ready';
  let loading=false,hasMachinery=false,pendingRotor=false;
  for(const p of v.planes){
   const offset=(1-p.speed)*sy,lo=Math.floor((top-offset)/SPAN),hi=Math.ceil((bottom-offset)/SPAN)-1;
   // A chain belongs to its even tile, but can reach into the odd tile below.
   const first=p.layer===1&&lo%2!==0&&top-offset-lo*SPAN<250?lo-1:lo;
   for(let i=first;i<=hi;i++){
    const tile=p.tiles.get(i);
    if(tile?.picture.state==='failed')return 'failed';
    if(tile?.picture.state!=='ready')loading=true;
    const mechanism=tile?.mechanism;
    if(mechanism&&visibleMechanism(rect,p,i,mechanism.spec,sy,innerHeight)){
     if(mechanism.animations)hasMachinery=true;
     else if(tile.rotors.some(r=>drivesMechanism(r.g,mechanism.spec)&&r.state!=='failed'))pendingRotor=true;
    }
    for(const rotor of tile?.rotors||[]){
     if(!visibleRotor(rect,p,i,rotor.g,sy,innerHeight))continue;
     if(rotor.state==='ready')hasMachinery=true;
     if(rotor.state==='loading')pendingRotor=true;
     if(rotor.state==='failed'&&!bulk)return 'failed';
    }
   }
  }
  // For a bulk reveal, an already populated opening can let its remaining
  // rotor sprites finish while the other openings prepare.
  return loading||(pendingRotor&&(!bulk||!hasMachinery))?'loading':'ready';
 }
 return {sync,destroy,revealReadiness};
}
