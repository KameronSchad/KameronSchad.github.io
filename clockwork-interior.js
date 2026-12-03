/* Lazy-loaded, perspective-rendered clockwork chamber. Original procedural geometry. */
import * as T from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';
const PI=Math.PI,TAU=2*PI;
function random(seed){return()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;};}
export function createClockwork(options={}){
 const {canvas=null,pixelRatio=1,worker=false}=options,makeCanvas=()=>typeof document==='undefined'?new OffscreenCanvas(1,1):document.createElement('canvas');
 const renderer=new T.WebGLRenderer({...(canvas?{canvas}:{}),alpha:false,antialias:!worker,powerPreference:'high-performance',preserveDrawingBuffer:false});
 renderer.setPixelRatio(1);renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.26;renderer.setClearColor(0x080706,1);
 const scene=new T.Scene();scene.background=new T.Color(0x080706);scene.fog=new T.FogExp2(0x100c08,.00029);
 const camera=new T.PerspectiveCamera(37,1,10,4200);
 scene.add(new T.AmbientLight(0xaca292,.50));const hemi=new T.HemisphereLight(0xb8b1a4,0x413020,.55);scene.add(hemi);
 const key=new T.DirectionalLight(0xf1c195,1.55);key.position.set(-450,600,1100);scene.add(key);
 const fill=new T.DirectionalLight(0x929ba1,.40);fill.position.set(550,-240,400);scene.add(fill);
 const rng=random(18237),texCanvas=makeCanvas();texCanvas.width=texCanvas.height=256;const tc=texCanvas.getContext('2d'),im=tc.createImageData(256,256);
 // Fine machining scratches mixed with larger mottling; neutral map for metals.
 const coarse=Array.from({length:256},()=>rng());function noise(x,y){const fx=x/16,fy=y/16,ix=Math.floor(fx)%16,iy=Math.floor(fy)%16,tx=fx%1,ty=fy%1;const a=coarse[iy*16+ix],b=coarse[iy*16+(ix+1)%16],c=coarse[((iy+1)%16)*16+ix],d=coarse[((iy+1)%16)*16+(ix+1)%16];return a*(1-tx)*(1-ty)+b*tx*(1-ty)+c*(1-tx)*ty+d*tx*ty;}
 for(let y=0;y<256;y++)for(let x=0;x<256;x++){const v=Math.max(30,Math.min(240,155+noise(x,y)*52+(rng()-.5)*62+Math.sin(y*2.7)*7));const i=4*(y*256+x);im.data[i]=im.data[i+1]=im.data[i+2]=v;im.data[i+3]=255;}tc.putImageData(im,0,0);
 const tex=new T.CanvasTexture(texCanvas);tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());
 const bump=tex.clone();bump.colorSpace=T.NoColorSpace;bump.needsUpdate=true;
 const mat=(color,roughness=.65,metalness=.57)=>new T.MeshStandardMaterial({color,roughness,metalness,map:tex,bumpMap:bump,bumpScale:.45});
 const brass=mat(0xa17840,.55,.70),bronze=mat(0x805334,.64,.67),iron=mat(0x4b4841,.77,.57),steel=mat(0x68645a,.67,.65),copper=mat(0x96623c,.59,.65),dark=mat(0x242421,.88,.3),wall=mat(0x343029,.95,.25),bolt=mat(0x786650,.59,.69),black=mat(0x181711,.85,.3);
 const colors=[brass,bronze,iron,steel],gcache=new Map(),chunks=new Map(),moving=[],lights=[];const activeLights=Array.from({length:3},()=>{const light=new T.PointLight(0xffad5b,0,560,2);scene.add(light);return light;});
 const cylGeo=new T.CylinderGeometry(1,1,1,20),sphereGeo=new T.SphereGeometry(1,16,10);
 function cylinder(parent,x,y,z,r,depth,material){const m=new T.Mesh(cylGeo,material);m.rotation.x=PI/2;m.scale.set(r,depth,r);m.position.set(x,y,z);parent.add(m);return m;}
 function box(parent,x,y,z,w,h,d,material){const m=new T.Mesh(new T.BoxGeometry(w,h,d),material);m.position.set(x,y,z);parent.add(m);return m;}
 function gearGeo(n,module,depth,style){const key=[n,module,depth,style].join(':');if(gcache.has(key))return gcache.get(key);const pitch=n*module/2,outer=pitch+module,root=pitch-1.16*module;const s=new T.Shape();
  // Tooth flank widths approximate a standard external spur tooth; matched pitch circles mesh.
  for(let i=0;i<n;i++){for(const [a,r] of [[-.50,root],[-.32,root],[-.22,outer],[.22,outer],[.32,root],[.50,root]]){const th=(i+a)*TAU/n,x=r*Math.cos(th),y=r*Math.sin(th);if(i===0&&a===-.50)s.moveTo(x,y);else s.lineTo(x,y);}}s.closePath();
  const hole=(x,y,r)=>{const p=new T.Path();p.absarc(x,y,r,0,TAU,true);s.holes.push(p);};
  hole(0,0,Math.max(3,pitch*.105));if(n>=24&&style!==2){const count=style===0?5:7,rr=pitch*.55,hr=pitch*(style===0?.25:.19);for(let i=0;i<count;i++)hole(rr*Math.cos(i*TAU/count),rr*Math.sin(i*TAU/count),hr);}
  const geo=new T.ExtrudeGeometry(s,{depth,steps:1,bevelEnabled:true,bevelThickness:Math.min(1.8,module*.37),bevelSize:Math.min(1.4,module*.29),bevelSegments:2,curveSegments:16});geo.translate(0,0,-depth/2);
  const uv=geo.attributes.uv,pos=geo.attributes.position;for(let i=0;i<uv.count;i++)uv.setXY(i,pos.getX(i)/(pitch*2)+.5,pos.getY(i)/(pitch*2)+.5);uv.needsUpdate=true;geo.computeVertexNormals();gcache.set(key,geo);return geo;}
 // Batch static geometry by material, preserving the individual moving assemblies.
 function batch(parent){const groups=new Map();for(const o of [...parent.children]){if(!o.isMesh||Array.isArray(o.material))continue;const key=o.material.uuid;if(!groups.has(key))groups.set(key,[]);groups.get(key).push(o);}
  for(const list of groups.values()){if(list.length<2)continue;const data=[];let count=0;for(const o of list){o.updateMatrix();let geo=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();geo.applyMatrix4(o.matrix);const p=geo.attributes.position,n=geo.attributes.normal,u=geo.attributes.uv;if(!p||!n||!u){geo.dispose();continue;}data.push({geo,p,n,u,o});count+=p.count;}if(data.length<2){data.forEach(d=>d.geo.dispose());continue;}const p=new Float32Array(count*3),n=new Float32Array(count*3),u=new Float32Array(count*2);let off=0;for(const d of data){p.set(d.p.array,off*3);n.set(d.n.array,off*3);u.set(d.u.array,off*2);off+=d.p.count;parent.remove(d.o);if(d.o.geometry!==cylGeo&&d.o.geometry!==sphereGeo&&![...gcache.values()].includes(d.o.geometry))d.o.geometry.dispose();d.geo.dispose();}const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(p,3));geo.setAttribute('normal',new T.BufferAttribute(n,3));geo.setAttribute('uv',new T.BufferAttribute(u,2));geo.computeBoundingSphere();parent.add(new T.Mesh(geo,list[0].material));}}
 // Reuse complete gear assemblies. Building and merging their geometry during a
 // scroll used to stall the main thread; clones share immutable GPU buffers.
 const gearTemplates=new Map(),sharedGearGeometry=new Set();
 function gear(parent,x,y,z,n,module,depth,material,style,phase,speed){
  const key=[n,module,depth,material.uuid,style].join(':');let template=gearTemplates.get(key);
  if(!template){template=new T.Group();const g=new T.Mesh(gearGeo(n,module,depth,style),material);template.add(g);const r=n*module/2;
   for(const [radius,tube,zz] of [[r*.83,Math.max(.7,module*.13),depth/2+1],[r*.19,module*.25,depth/2+3]]){const ring=new T.Mesh(new T.TorusGeometry(radius,tube,6,48),material);ring.position.z=zz;template.add(ring);}
   cylinder(template,0,0,depth/2+5,r*.135,10,bolt);cylinder(template,0,0,depth/2+12,r*.07,8,iron);batch(template);template.traverse(o=>{if(o.isMesh)sharedGearGeometry.add(o.geometry);});gearTemplates.set(key,template);
  }
  const group=template.clone(true);group.position.set(x,y,z);parent.add(group);moving.push({parent,group,phase,speed});return group;
 }
 function axle(parent,x,y,z,len,r){cylinder(parent,x,y,z-len/2,r,len,dark);cylinder(parent,x,y,z-6,r*1.6,9,iron);}
 function train(parent,x,y,z,ns,module,ang,phase,speed,matIndex){let px=x,py=y,oldN=ns[0],ph=phase,sp=speed;for(let k=0;k<ns.length;k++){const n=ns[k];if(k){const a=ang+(k-1)*(k%2?0:.95);const dist=module*(oldN+n)/2;px+=Math.cos(a)*dist;py+=Math.sin(a)*dist;ph=a+PI+(oldN/n)*a-PI/n-(oldN/n)*ph;sp=-sp*oldN/n;}axle(parent,px,py,z,100+20*k,module*1.2);gear(parent,px,py,z,n,module,Math.max(7,module*2),colors[(matIndex+k)%4],k%3,ph,sp);oldN=n;}}
 function tube(parent,points,r,material){const v=points.map(p=>new T.Vector3(...p));const path=new T.CurvePath();for(let i=0;i<v.length-1;i++){const start=i===0?v[i]:v[i].clone().lerp(v[i-1],.12),end=i===v.length-2?v[i+1]:v[i+1].clone().lerp(v[i+2],.12);if(i>0){const prev=v[i].clone().lerp(v[i-1],.12);path.add(new T.QuadraticBezierCurve3(prev,v[i],v[i].clone().lerp(v[i+1],.12)));}const actualStart=i===0?start:v[i].clone().lerp(v[i+1],.12),actualEnd=i===v.length-2?v[i+1]:v[i+1].clone().lerp(v[i],.12);path.add(new T.LineCurve3(actualStart,actualEnd));}
  const m=new T.Mesh(new T.TubeGeometry(path,Math.max(24,v.length*9),r,12,false),material);parent.add(m);
  // Thick unions and couplings at straight portions.
  for(let i=0;i<v.length-1;i++){if(v[i].distanceTo(v[i+1])<45)continue;const p=v[i].clone().lerp(v[i+1],.48),dir=v[i+1].clone().sub(v[i]).normalize();const collar=new T.Mesh(cylGeo,bronze);collar.scale.set(r*1.23,r*.85,r*1.23);collar.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),dir);collar.position.copy(p);parent.add(collar);for(const sign of [-1,1]){const ring=new T.Mesh(cylGeo,iron);ring.scale.set(r*1.35,r*.17,r*1.35);ring.quaternion.copy(collar.quaternion);ring.position.copy(p).addScaledVector(dir,sign*r*.42);parent.add(ring);}}}
 const faceCanvas=makeCanvas();faceCanvas.width=faceCanvas.height=512;const fc=faceCanvas.getContext('2d');fc.scale(4,4);const paper=fc.createRadialGradient(45,35,5,64,64,90);paper.addColorStop(0,'#e1d3ae');paper.addColorStop(1,'#9d8a65');fc.fillStyle=paper;fc.fillRect(0,0,128,128);fc.translate(64,64);for(let i=0;i<=50;i++){const a=.75*PI+i*1.5*PI/50,major=i%5===0;fc.strokeStyle='#352d20';fc.lineWidth=major?1.6:.55;fc.beginPath();fc.moveTo(Math.cos(a)*(major?43:49),Math.sin(a)*(major?43:49));fc.lineTo(Math.cos(a)*55,Math.sin(a)*55);fc.stroke();if(major){fc.font='7px Georgia';fc.textAlign='center';fc.textBaseline='middle';fc.fillStyle='#382c1e';fc.fillText(String(i/5),Math.cos(a)*35,Math.sin(a)*35);}}fc.font='6.5px Georgia';fc.textAlign='center';fc.fillStyle='#483a28';fc.fillText('PRESSURE',0,13);fc.fillText('bar',0,23);const faceTex=new T.CanvasTexture(faceCanvas);faceTex.colorSpace=T.SRGBColorSpace;faceTex.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());const faceMat=new T.MeshStandardMaterial({map:faceTex,roughness:.8});
 function gauge(parent,x,y,z,r,phase){cylinder(parent,x,y,z,r+5,13,bronze);cylinder(parent,x,y,z+8,r,2,iron);const face=new T.Mesh(new T.CircleGeometry(r-3,40),faceMat);face.position.set(x,y,z+10);parent.add(face);const needle=new T.Group();needle.position.set(x,y,z+12);parent.add(needle);box(needle,0,(r-5)/2,0,2,r-5,1,black);cylinder(needle,0,0,1,3,2,brass);moving.push({parent,group:needle,phase,speed:0,osc:true});}
 const lampMat=new T.MeshStandardMaterial({color:0xb77a30,emissive:0xffa64d,emissiveIntensity:1.6,roughness:.45});
 function lantern(parent,x,y,z){cylinder(parent,x,y,z,23,18,bronze);const glass=new T.Mesh(sphereGeo,lampMat);glass.scale.set(16,20,7);glass.position.set(x,y,z+14);parent.add(glass);for(const q of [-1,1])box(parent,x+q*8,y,z+21,2,33,3,iron);const rim=new T.Mesh(new T.TorusGeometry(20,2.6,8,32),brass);rim.scale.y=1.1;rim.position.set(x,y,z+19);parent.add(rim);lights.push({parent,position:new T.Vector3(x,y,z+65)});}
 // Soft volumetric-looking steam, procedural alpha map and low opacity.
 const steamCanvas=makeCanvas();steamCanvas.width=steamCanvas.height=64;const sc=steamCanvas.getContext('2d');const sg=sc.createRadialGradient(32,32,0,32,32,32);sg.addColorStop(0,'rgba(210,205,184,.42)');sg.addColorStop(.4,'rgba(170,168,150,.19)');sg.addColorStop(1,'rgba(130,130,120,0)');sc.fillStyle=sg;sc.fillRect(0,0,64,64);const steamMap=new T.CanvasTexture(steamCanvas);
 function vapor(parent,x,y,z,seed){for(let i=0;i<6;i++){const sprite=new T.Sprite(new T.SpriteMaterial({map:steamMap,transparent:true,depthWrite:false,opacity:.19}));parent.add(sprite);moving.push({parent,group:sprite,vapor:true,x,y,z,phase:(seed+i/6)%1});}}
 let width=0,height=0,range=0,previousScroll=0,prefetch=false;const span=720;
 // All risers use the same cross-section and location at each chunk boundary.
 // Local offsets return to their original lane before meeting the next chunk.
 function riserSpec(layer,i,W){const count=layer===2?3:4;return {x:(-.84+i*1.68/(count-1))*W+(layer-1)*37,z:[-790,-445,-225][layer]+(i%2)*24,r:[8,13,18][layer]+(i%2)*2};}
 function riserRoute(layer,i,W,offset,level){const {x,z,r}=riserSpec(layer,i,W),dx=(i%2===0?1:-1)*(layer===2?115:90)+Math.max(-28,Math.min(28,offset)),y1=-Math.max(75,Math.min(365,level)),y2=Math.max(-span+75,y1-185);return {x,z,r,branchX:x+dx,branchY:y1,points:[[x,0,z],[x,y1,z],[x+dx,y1,z],[x+dx,y2,z],[x,y2,z],[x,-span,z]]};}
 function seam(parent,x,y,z,r){for(const [offset,width,rad,mat] of [[0,r*.95,r*1.25,bronze],[-r*.48,r*.20,r*1.38,iron],[r*.48,r*.20,r*1.38,iron]]){const m=new T.Mesh(cylGeo,mat);m.scale.set(rad,width,rad);m.position.set(x,y+offset,z);parent.add(m);}}
 function plumb(parent,layer,i,W,offset,level,material){const p=riserRoute(layer,i,W,offset,level);tube(parent,p.points,p.r,material);seam(parent,p.x,0,p.z,p.r);return p;}
 function pressureTap(parent,p,r,phase){const x=p.branchX,y=p.branchY-70,z=p.z;const stem=Math.max(4,p.r*.43);tube(parent,[[x,y,z],[x,y,z+40]],stem,bronze);cylinder(parent,x,y,z+13,stem*1.5,8,iron);gauge(parent,x,y,z+43,r,phase);}
 function relief(parent,p,seed){const x=p.branchX,y=p.branchY-125,z=p.z,r=Math.max(4,p.r*.36),side=x>0?-1:1;const xx=x+side*46;
  tube(parent,[[x,y,z],[xx,y,z],[xx,y+33,z+18],[xx,y+63,z+18]],r,bronze);
  const valve=new T.Mesh(cylGeo,iron);valve.position.set(xx,y+51,z+18);valve.scale.set(r*1.7,r*1.4,r*1.7);parent.add(valve);
  const nozzle=new T.Mesh(new T.CylinderGeometry(r*1.2,r*.8,7,16,1,true),bronze);nozzle.position.set(xx,y+63,z+18);parent.add(nozzle);vapor(parent,xx,y+68,z+18,seed);
 }
 function buildChunk(index){const group=new T.Group();group.position.y=-index*span;scene.add(group);const R=random(7013+index*931),W=range;
  // Far riveted pressure-vessel lining. Some plates are recessed.
  for(let yy=-span;yy<40;yy+=238)for(let xx=-W;xx<W;xx+=310){const z=-940+R()*35;box(group,xx+153,yy+116,z,302,230,12,wall);for(const dx of [10,292])for(const dy of [10,222])cylinder(group,xx+dx,yy+dy,z+8,3.6,5,bolt);}
  for(let i=0;i<4;i++){const x=(-.72+i*.48)*W+(R()-.5)*100,y=-80-R()*510;train(group,x,y,-700-R()*80,[32,18,26],4.0,R()*2-1,R()*TAU,.00014,i);plumb(group,0,i,W,x*.1,-y,iron);}
  for(let i=0;i<4;i++){const x=(-.72+i*.43)*W+(R()-.5)*95,y=-110-R()*390,z=-415-R()*100;const ns=i%2?[38,22,16]:[46,26,18];train(group,x,y,z,ns,4.3+Math.floor(R()*2),i%2?-.8:.6,R()*TAU,.000095+R()*.000055,i);const px=x-80-R()*55,py=y-85;R();const p=plumb(group,1,i,W,px*.1,-py,copper);if(i%2===0)pressureTap(group,p,20+R()*5,R()*TAU);}
  for(let i=0;i<3;i++){const x=(-.74+i*.73)*W+(R()-.5)*85,y=-130-R()*390,z=-220-R()*60;train(group,x,y,z,[42,24],4.6,i%2?-.5:.7,R()*TAU,.000085+R()*.00004,i+1);const px=x-110,py=-50-R()*570;R();const p=plumb(group,2,i,W,px*.1,-py,i===1?iron:copper);if(i!==1){lantern(group,px+70,py+52,z+70);relief(group,p,R());}}
  batch(group);chunks.set(index,group);}
 function disposeChunk(index){const group=chunks.get(index);scene.remove(group);for(let i=lights.length-1;i>=0;i--)if(lights[i].parent===group)lights.splice(i,1);for(let i=moving.length-1;i>=0;i--)if(moving[i].parent===group)moving.splice(i,1);group.traverse(o=>{if(o.isMesh&&o.geometry!==cylGeo&&o.geometry!==sphereGeo&&!sharedGearGeometry.has(o.geometry)&&![...gcache.values()].includes(o.geometry))o.geometry.dispose();if(o.isSprite)o.material.dispose();});chunks.delete(index);}
 function render(w,h,scroll,now,rect,fast=false,baseHeight=h){const ratio=Math.min(worker?1.15:1.35,(worker?1800:2000)/Math.max(w,baseHeight),pixelRatio);if(w!==width||h!==height){width=w;height=h;range=Math.max(700,w*.76);for(const i of [...chunks.keys()])disposeChunk(i);camera.aspect=w/h;camera.updateProjectionMatrix();}const rw=Math.max(1,Math.round(w*ratio)),rh=Math.max(1,Math.round(h*ratio));if(renderer.domElement.width!==rw||renderer.domElement.height!==rh)renderer.setSize(rw,rh,false);
  const d=baseHeight/(2*Math.tan(37*PI/360));camera.fov=2*Math.atan(h/(2*d))*180/PI;camera.updateProjectionMatrix();camera.position.set(0,-scroll,d);camera.lookAt(0,-scroll,0);
  const lo=Math.floor((scroll-h*.5-420)/span),hi=Math.floor((scroll+h*.5+420)/span),center=Math.floor(scroll/span);for(let i=lo;i<=hi;i++)if(!chunks.has(i))buildChunk(i);for(const [i,group] of chunks){group.visible=i>=lo&&i<=hi;if(Math.abs(i-center)>6)disposeChunk(i);}if(!prefetch){const down=scroll>=previousScroll,lookahead=down?[hi+1,lo-1,hi+2,lo-2]:[lo-1,hi+1,lo-2,hi+2],next=lookahead.find(i=>!chunks.has(i));if(next!==undefined){prefetch=true;const build=()=>{prefetch=false;if(!chunks.has(next)&&Math.abs(next-Math.floor(previousScroll/span))<=5){buildChunk(next);chunks.get(next).visible=false;}};if(typeof requestIdleCallback==='function')requestIdleCallback(build);else if(!fast||worker)setTimeout(build,180);else prefetch=false;}}previousScroll=scroll;
  const nearest=lights.filter(o=>o.parent.visible).map(o=>({o,d:Math.abs(o.parent.position.y+o.position.y+scroll)})).sort((a,b)=>a.d-b.d);for(let i=0;i<activeLights.length;i++){const light=activeLights[i],src=nearest[i]?.o;if(src){light.position.copy(src.position).add(src.parent.position);light.intensity=125000;}else light.intensity=0;}for(const item of moving){if(!item.parent.visible)continue;if(item.vapor){const f=(now*.00015+item.phase)%1;item.group.position.set(item.x+Math.sin(f*4+item.phase*9)*22,item.y+f*90,item.z+f*20);item.group.scale.set(16+f*58,18+f*60,1);item.group.material.opacity=.16*Math.sin(PI*f);}else item.group.rotation.z=item.osc?item.phase*.25+Math.sin(now*.00035+item.phase)*.42:item.phase+now*item.speed;}
  // Render the actual aperture sub-frustum, not the entire viewport with
  // a mere pixel scissor. Three.js now culls gears outside the revealed area.
  renderer.setScissorTest(false);
  if(rect){const sx=rw/w,sy=rh/h,x=Math.max(0,Math.floor(rect.left*sx)),top=Math.max(0,Math.floor(rect.top*sy)),right=Math.min(rw,Math.ceil(rect.right*sx)+1),bottom=Math.min(rh,Math.ceil(rect.bottom*sy)+1),vw=Math.max(1,right-x),vh=Math.max(1,bottom-top),y=rh-top-vh;
    camera.setViewOffset(rw,rh,x,top,vw,vh);renderer.setViewport(x,y,vw,vh);renderer.setScissor(x,y,vw,vh);renderer.setScissorTest(true);
  }else{camera.clearViewOffset();renderer.setViewport(0,0,rw,rh);}
  renderer.render(scene,camera);renderer.setScissorTest(false);camera.clearViewOffset();renderer.setViewport(0,0,rw,rh);
  return renderer.domElement;}
 return {render,canvas:renderer.domElement};
}

// A separate module worker owns geometry construction, animation and WebGL.
// Only finished GPU-backed ImageBitmaps and their camera coordinates cross
// the thread boundary. The page can keep scrolling while a frame is built.
if(typeof WorkerGlobalScope!=='undefined'&&self instanceof WorkerGlobalScope){
 let world=null,failed=false;
 self.onmessage=e=>{
  const m=e.data;
  if(m.type==='init'){
   try{world=createClockwork({canvas:new OffscreenCanvas(1,1),pixelRatio:m.dpr,worker:true});self.postMessage({type:'ready'});}
   catch(error){failed=true;self.postMessage({type:'error',message:String(error)});}
   return;
  }
  if(m.type!=='frame'||!world||failed)return;
  try{
   const cv=world.render(m.w,m.h+2*m.pad,m.scroll,m.now,m.bounds,m.fast,m.h);
   const bitmap=cv.transferToImageBitmap();
   self.postMessage({type:'frame',bitmap,id:m.id,scroll:m.scroll,w:m.w,h:m.h,pad:m.pad},[bitmap]);
  }catch(error){failed=true;self.postMessage({type:'error',message:String(error)});}
 };
}
