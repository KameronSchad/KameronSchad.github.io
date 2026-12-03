/* Continuous virtual clockwork world. Baked 3D assets, CSS compositing only
   during scrolling. All apertures use the same document-space tile registry. */
const SPAN=900,TAU=Math.PI*2;
const PLANES=[{layer:-1,speed:.075},{layer:-2,speed:.20},{layer:0,speed:.42},{layer:1,speed:.66},{layer:2,speed:.92}];
const WORLD_URL=new URL('./clockwork-interior.js?v=12',import.meta.url).href;
const spriteKey=(g,layer)=>'g:'+layer+':'+g.n+':'+g.material+':'+g.style;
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
 const activeMotion=()=>document.documentElement.dataset.motion!=='reduce'&&!matchMedia('(prefers-reduced-motion: reduce)').matches;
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
  if(!inFlight||inFlight.key!==m.key)return;const e=assets.get(m.key);inFlight=null;
  if(e){
   if(m.type==='assetError'){e.failed=true;console.warn('Clockwork asset unavailable',m.message);}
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
  if(!ready||failed||disposed||inFlight)return;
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
  if(e.data)listener(e.data);else if(!e.failed){e.listeners.add(listener);const p=pending.get(key);if(p)p.priority=Math.min(p.priority,priority);}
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
 function addGear(tile,g,priority){
  const el=make('img','clockwork-gear'+(g.large?' clockwork-gear-large':''));el.alt='';el.decoding='async';el.draggable=false;el.style.left=px(g.x);el.style.top=px(g.y);
  const wrap=make('div','clockwork-gear-anchor');wrap.style.left=px(g.x);wrap.style.top=px(g.y);if(g.large)wrap.classList.add('clockwork-gear-anchor-large');
  el.style.left='0';el.style.top='0';wrap.append(el);tile.node.append(wrap);
  const free=acquire(spriteKey(g,tile.layer),{type:'sprite',spec:{n:g.n,material:g.material,style:g.style,layer:tile.layer}},priority+.1,data=>{
   if(!tile.alive)return;const size=data.side*g.scale;wrap.style.width=px(size);wrap.style.height=px(size);wrap.style.marginLeft=px(-size/2);wrap.style.marginTop=px(-size/2);el.src=data.url;
   if(!tile.animations.some(a=>a.el===el))tile.animations.push({el,gear:g,animation:rotateGear(el,g)});
  });
  tile.releases.push(free);
 }
 // The chain follows the external tangents and wraps the pitch circles.
 function chainPath(g){
  const dx=g.x2-g.x,dy=g.y2-g.y,d=Math.hypot(dx,dy),ux=dx/d,uy=dy/d,cos=(g.r1-g.r2)/d,sin=Math.sqrt(1-cos*cos);
  const a=[ux*cos+uy*sin,uy*cos-ux*sin],b=[ux*cos-uy*sin,uy*cos+ux*sin];
  const pt=(x,y,r,n)=>[x+r*n[0],y+r*n[1]];
  const A=pt(g.x,g.y,g.r1,a),B=pt(g.x2,g.y2,g.r2,a),C=pt(g.x2,g.y2,g.r2,b),D=pt(g.x,g.y,g.r1,b);
  return 'M'+A.join(' ')+' L'+B.join(' ')+' A'+g.r2+' '+g.r2+' 0 '+(g.r2>=g.r1?1:0)+' 1 '+C.join(' ')+' L'+D.join(' ')+' A'+g.r1+' '+g.r1+' 0 '+(g.r1>g.r2?1:0)+' 1 '+A.join(' ')+' Z';
 }
 function addChain(tile,g){
  const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg'),pad=12,left=Math.min(g.x-g.r1,g.x2-g.r2)-pad,top=Math.min(g.y-g.r1,g.y2-g.r2)-pad,right=Math.max(g.x+g.r1,g.x2+g.r2)+pad,bottom=Math.max(g.y+g.r1,g.y2+g.r2)+pad;
  svg.setAttribute('class','clockwork-chain');svg.setAttribute('viewBox',[left,top,right-left,bottom-top].join(' '));Object.assign(svg.style,{left:px(left),top:px(top),width:px(right-left),height:px(bottom-top)});
  const d=chainPath(g),path=(color,width)=>{const p=document.createElementNS(ns,'path');p.setAttribute('d',d);p.setAttribute('fill','none');p.setAttribute('stroke',color);p.setAttribute('stroke-width',width);svg.append(p);return p;};
  path('#100d0b','7');path('#38312b','5');const links=path(tile.layer===1?'#50463a':'#7a614b','4'),pins=path(tile.layer===1?'#6a6152':'#a38c6f','1.4');
  tile.node.append(svg);
  const total=links.getTotalLength(),pitch=total/Math.max(12,Math.round(total/8)),dur=pitch/Math.abs(g.velocity);
  links.setAttribute('stroke-dasharray',(pitch*.68)+' '+(pitch*.32));links.setAttribute('stroke-linecap','round');pins.setAttribute('stroke-dasharray','1 '+(pitch-1));pins.setAttribute('stroke-linecap','round');
  for(const el of [links,pins]){el.style.setProperty('--chain-pitch',-pitch+'px');el.style.animationDuration=dur+'ms';el.style.animationDelay=(-(document.timeline.currentTime-epoch)%dur)+'ms';el.classList.add('clockwork-chain-motion');}
 }
 function addLinkage(tile,g){
  const e=make('div','clockwork-connecting-rod');Object.assign(e.style,{left:px(g.x),top:px(g.y),width:px(g.len),marginTop:'-5px'});e.append(make('i','rod-pin'),make('i','rod-pin'));tile.node.append(e);
  const period=TAU/Math.abs(g.speed);e.style.setProperty('--rod-throw',px(g.throw));e.style.animationDuration=period+'ms';e.style.animationDelay=(-(document.timeline.currentTime-epoch)%period)+'ms';
  // Translation follows the same eccentric phase as the two equal-speed wheels.
  if(activeMotion()&&e.animate){const frames=Array.from({length:33},(_,i)=>{const a=i*TAU/32*Math.sign(g.speed);return {transform:'translate3d('+px(Math.cos(a)*g.throw)+','+px(Math.sin(a)*g.throw)+',0)'};});const anim=e.animate(frames,{duration:period,iterations:Infinity,easing:'linear'});anim.startTime=epoch;tile.extraAnimations.push(anim);}
  else e.style.transform='translateX('+px(g.throw)+')';
 }
 function mountTile(plane,index,priority){
  if(plane.tiles.has(index))return;
  const node=make('div','clockwork-tile'),tile={node,layer:plane.layer,alive:true,releases:[],animations:[],extraAnimations:[]};node.style.top=px(index*SPAN);node.style.height=px(SPAN);node.style.width=px(width);plane.el.append(node);plane.tiles.set(index,tile);
  const free=acquire(tileKey(plane.layer,index),{type:'tile',w:width,layer:plane.layer,index},priority,data=>{
   if(!tile.alive)return;
   const pipes=make('img','clockwork-pipe-tile');pipes.alt='';pipes.draggable=false;pipes.decoding='async';pipes.src=data.url;
   node.append(pipes);
   for(const g of data.gears||[]){const radius=(g.n*4.6/2+12)*g.scale,item=plane.view.item;if(g.x+radius>=item.left-30&&g.x-radius<=item.left+item.width+30)addGear(tile,g,priority);}
   for(const g of data.chains||[]){if(Math.min(g.x-g.r1,g.x2-g.r2)<=plane.view.item.left+plane.view.item.width&&Math.max(g.x+g.r1,g.x2+g.r2)>=plane.view.item.left)addChain(tile,g);}
   for(const g of data.linkages||[]){if(g.x-g.throw<=plane.view.item.left+plane.view.item.width&&g.x+g.len+g.throw>=plane.view.item.left)addLinkage(tile,g);}
   for(const lamp of data.lamps||[]){if(lamp.x+85<plane.view.item.left||lamp.x-85>plane.view.item.left+plane.view.item.width)continue;const e=make('i','clockwork-lamp-halo');e.style.left=px(lamp.x);e.style.top=px(lamp.y);e.style.animationDelay=(-lamp.phase)+'s';node.append(e);}
   for(const steam of data.steam||[]){if(steam.x+75<plane.view.item.left||steam.x-75>plane.view.item.left+plane.view.item.width)continue;for(let k=0;k<3;k++){const e=make('i','clockwork-steam');e.style.left=px(steam.x);e.style.top=px(steam.y);e.style.animationDelay=(-steam.phase-k*1.7)+'s';node.append(e);}}
  });tile.releases.push(free);
 }
 function unmount(plane,index){const t=plane.tiles.get(index);if(!t)return;t.alive=false;for(const a of t.animations)a.animation?.cancel();for(const a of t.extraAnimations)a.cancel();t.releases.forEach(f=>f());t.node.remove();plane.tiles.delete(index);}
 function clearView(v){for(const p of v.planes)for(const i of [...p.tiles.keys()])unmount(p,i);v.root.remove();}
 function newView(item){
  const root=make('div','clockwork-window');root.setAttribute('aria-hidden','true');item.shadow.prepend(root);
  const planes=PLANES.map(p=>{const el=make('div','clockwork-plane '+(p.layer===-2?'clockwork-plane-vault':'clockwork-plane-'+(p.layer+1)));root.append(el);return {...p,el,tiles:new Map()};});
  const v={root,planes,item};for(const p of planes)p.view=v;views.set(item.shadow,v);return v;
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
  maxScroll=Math.max(0,document.documentElement.scrollHeight-h);
  const wanted=new Set(items.map(a=>a.shadow));for(const [key,v] of views)if(!wanted.has(key)){clearView(v);views.delete(key);}
  for(const item of items){
   const v=views.get(item.shadow)||newView(item);v.item=item;v.root.classList.toggle('clockwork-daylight',light);v.root.classList.toggle('clockwork-reduced',!motion);
   // Mount only nearby tiles, but all locations and phases are global.
   const near=item.top+item.height>=sy-h*1.1&&item.top<=sy+h*2.1;
   for(const p of v.planes){
    p.el.style.left=px(-item.left);p.el.style.top=px(-item.top);p.el.style.width=px(width);
    p.el.classList.toggle('clockwork-native-scroll',nativeScroll);
    if(!near){for(const i of [...p.tiles.keys()])unmount(p,i);continue;}
    const top=Math.max(item.top,sy-h*.75),bottom=Math.min(item.top+item.height,sy+h*1.75);
    // Giant wheels extend well past their owning tile. Retain neighboring
    // deep tiles until the entire wheel has passed outside an opening.
    const reach=p.layer===-2?2:1,offset=(1-p.speed)*sy,lo=Math.floor((top-offset)/SPAN)-reach,hi=Math.floor((bottom-offset)/SPAN)+reach;
    const visibleMid=(Math.max(item.top,sy)+Math.min(item.top+item.height,sy+h))/2-offset;
    const order=Array.from({length:Math.max(0,hi-lo+1)},(_,k)=>lo+k).sort((a,b)=>Math.abs((a+.5)*SPAN-visibleMid)-Math.abs((b+.5)*SPAN-visibleMid));
    for(const index of order)mountTile(p,index,Math.abs((index+.5)*SPAN-visibleMid)/SPAN+(p.layer===-1?0:p.layer===2?.25:p.layer===1?.5:p.layer===0?.75:1));
    for(const index of [...p.tiles.keys()])if(index<lo-1||index>hi+1)unmount(p,index);
   }
  }
  updateTransforms();trim();
 }
 let items=[],scheduled=false;
 function schedule(){if(scheduled||disposed||!items.length)return;scheduled=true;workTimer=setTimeout(()=>{scheduled=false;layout(items);},100);}
 function scroll(){if(!items.length)return;lastScroll=performance.now();if(!nativeScroll)updateTransforms();schedule();}
 function resize(){layout(items,true);}
 const observer=new MutationObserver(()=>layout(items,true));observer.observe(document.documentElement,{attributes:true,attributeFilter:['data-theme','data-motion']});
 window.addEventListener('scroll',scroll,{passive:true});window.addEventListener('resize',resize,{passive:true});
 const media=matchMedia('(prefers-reduced-motion: reduce)');media.addEventListener('change',resize);
 function sync(next){items=next;layout(items,true);}
 function destroy(){disposed=true;clearTimeout(workTimer);observer.disconnect();media.removeEventListener('change',resize);window.removeEventListener('scroll',scroll);window.removeEventListener('resize',resize);resetAssets();views.clear();}
 return {sync,destroy};
}
