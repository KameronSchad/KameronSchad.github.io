/* Lazy-loaded, perspective-rendered clockwork chamber. Original procedural geometry. */
import * as T from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';
import {beltVariantCount,chainRollers,mechanismPorts,mechanismSize,spurOutline} from './clockwork-mechanisms.js?v=5';
const PI=Math.PI,TAU=2*PI;
function random(seed){return()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;};}
// All distances in the bake layout are in tile-space pixels.
function distanceToSegment(x,y,ax,ay,bx,by){
 const dx=bx-ax,dy=by-ay;
 const t=Math.max(0,Math.min(1,((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy||1)));
 return Math.hypot(x-ax-dx*t,y-ay-dy*t);
}

function segmentClearance(a,b){
 const [x1,y1,x2,y2]=a,[u1,v1,u2,v2]=b;
 const dx=x2-x1,dy=y2-y1,ux=u2-u1,uy=v2-v1,det=dx*uy-dy*ux;
 if(det){
  const t=((u1-x1)*uy-(v1-y1)*ux)/det,s=((u1-x1)*dy-(v1-y1)*dx)/det;
  if(t>=0&&t<=1&&s>=0&&s<=1)return 0;
 }
 return Math.min(distanceToSegment(x1,y1,...b),distanceToSegment(x2,y2,...b),
  distanceToSegment(u1,v1,...a),distanceToSegment(u2,v2,...a));
}



export function createClockwork(options={}){
 const {canvas=null,pixelRatio=1,worker=false,bake=false,lightTheme=false,worldSeed=53801}=options,makeCanvas=()=>typeof document==='undefined'?new OffscreenCanvas(1,1):document.createElement('canvas');
 const renderer=new T.WebGLRenderer({...(canvas?{canvas}:{}),alpha:bake,antialias:bake||!worker,powerPreference:'high-performance',preserveDrawingBuffer:false});
 renderer.setPixelRatio(1);renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=lightTheme?1.42:1.28;renderer.setClearColor(0x080706,1);
 const scene=new T.Scene();scene.background=new T.Color(lightTheme?0x8a7e68:0x080706);scene.fog=new T.FogExp2(lightTheme?0x8e816a:0x100c08,.00029);
 const camera=new T.PerspectiveCamera(37,1,10,4200);
 scene.add(new T.AmbientLight(lightTheme?0xe5e0ce:0xaca292,lightTheme?1.0:.50));const hemi=new T.HemisphereLight(0xb8b1a4,lightTheme?0x8e7556:0x413020,lightTheme?.9:.55);scene.add(hemi);
 const key=new T.DirectionalLight(0xf1c195,1.55);key.position.set(-450,600,1100);scene.add(key);
 const fill=new T.DirectionalLight(0x929ba1,.40);fill.position.set(550,-240,400);scene.add(fill);
 const rng=random(18237),texCanvas=makeCanvas();texCanvas.width=texCanvas.height=256;const tc=texCanvas.getContext('2d'),im=tc.createImageData(256,256);
 // Fine machining scratches mixed with larger mottling; neutral map for metals.
 const coarse=Array.from({length:256},()=>rng());function noise(x,y){const fx=x/16,fy=y/16,ix=Math.floor(fx)%16,iy=Math.floor(fy)%16,tx=fx%1,ty=fy%1;const a=coarse[iy*16+ix],b=coarse[iy*16+(ix+1)%16],c=coarse[((iy+1)%16)*16+ix],d=coarse[((iy+1)%16)*16+(ix+1)%16];return a*(1-tx)*(1-ty)+b*tx*(1-ty)+c*(1-tx)*ty+d*tx*ty;}
 for(let y=0;y<256;y++)for(let x=0;x<256;x++){const v=Math.max(18,Math.min(247,179+noise(x,y)*37+(rng()-.5)*16+Math.sin(y*2.7)*2));const i=4*(y*256+x);im.data[i]=im.data[i+1]=im.data[i+2]=v;im.data[i+3]=255;}tc.putImageData(im,0,0);
 const tex=new T.CanvasTexture(texCanvas);tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());
 const bump=tex.clone();bump.colorSpace=T.NoColorSpace;bump.needsUpdate=true;
 const mat=(color,roughness=.43,metalness=.85)=>new T.MeshStandardMaterial({color,roughness,metalness,map:tex,bumpMap:bump,bumpScale:.09,envMapIntensity:1.08});
 const brass=mat(lightTheme?0xa28d68:0x96815f,.36,.79),bronze=mat(lightTheme?0x996c52:0x8e6048,.43,.76),iron=mat(lightTheme?0x686964:0x5e5f5a,.44,.73),steel=mat(lightTheme?0x818681:0x747872,.32,.86),copper=mat(lightTheme?0xa96f50:0x9e6245,.35,.82),dark=mat(0x34302a,.76,.38),wall=mat(lightTheme?0x71685e:0x665d54,.67,.48),bolt=mat(0x81766a,.36,.78),black=mat(0x211b16,.85,.25);
 // Pipe-specific surface: smooth drawn copper, soft reflection and nearly
 // imperceptible oxidation. Keep the wall's aged finish off pipe surfaces.
 const pipeCopper=copper.clone(),pipeIron=iron.clone(),pipeSteel=steel.clone();
 for(const m of [pipeCopper,pipeIron,pipeSteel]){m.bumpMap=null;m.bumpScale=0;m.roughness=.42;m.envMapIntensity=.92;}
 pipeCopper.color.set(lightTheme?0x955b40:0x8c4e34);pipeIron.color.set(0x575954);pipeSteel.color.set(0x686c69);
 // Oil, polished wear bands and machining marks belong to the gear faces,
 // not a heavy uniform bump texture. Separate albedo and roughness maps.
 const wearCanvas=makeCanvas(),roughCanvas=makeCanvas(),WPIX=512;
 wearCanvas.width=wearCanvas.height=roughCanvas.width=roughCanvas.height=WPIX;
 const wc=wearCanvas.getContext('2d'),rc=roughCanvas.getContext('2d'),wi=wc.createImageData(WPIX,WPIX),ri=rc.createImageData(WPIX,WPIX);
 const clamp01=x=>Math.max(0,Math.min(1,x)),gauss=(x,w)=>Math.exp(-x*x/(w*w));
 for(let y=0;y<WPIX;y++)for(let x=0;x<WPIX;x++){
  const u=(x+.5)/WPIX-.5,v=(y+.5)/WPIX-.5,r=Math.hypot(u,v),a=Math.atan2(v,u);
  const patch=noise(x*.39,y*.39),fine=noise(x*.91,y*.91),grain=rng()-.5;
  const oil=clamp01((patch-.42)*1.35)*(.65+.35*gauss(r-.16,.17));
  const hubGrime=.24*gauss(r-.13,.075),rootGrime=.19*gauss(r-.43,.037);
  const wear=.20*gauss(r-.488,.028)+.10*gauss(r-.31,.014);
  const scratches=(Math.pow(.5+.5*Math.sin(r*760+a*.3),15)-.12)*.035;
  const p=clamp01(.83-.37*oil-hubGrime-rootGrime+wear+scratches+(fine-.5)*.08+grain*.045);
  const rough=clamp01(.59+.28*oil+.12*hubGrime-.29*wear/.20);
  const k=4*(y*WPIX+x),val=Math.round(p*255),rv=Math.round(rough*255);
  wi.data[k]=wi.data[k+1]=wi.data[k+2]=val;wi.data[k+3]=255;
  ri.data[k]=ri.data[k+1]=ri.data[k+2]=rv;ri.data[k+3]=255;
 }
 wc.putImageData(wi,0,0);rc.putImageData(ri,0,0);
 const wearMap=new T.CanvasTexture(wearCanvas);wearMap.colorSpace=T.SRGBColorSpace;wearMap.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
 const gearRoughMap=new T.CanvasTexture(roughCanvas);gearRoughMap.colorSpace=T.NoColorSpace;
 const wornMaterials=new Map();
 function wornMetal(base){if(!wornMaterials.has(base.uuid)){const m=base.clone();m.map=wearMap;m.roughnessMap=gearRoughMap;m.roughness=.95;m.bumpMap=null;m.bumpScale=0;m.metalness=.82;m.envMapIntensity=1.18;wornMaterials.set(base.uuid,m);}return wornMaterials.get(base.uuid);}
 const colors=[copper,bronze,iron,steel],gcache=new Map(),chunks=new Map(),moving=[],lights=[];const activeLights=Array.from({length:3},()=>{const light=new T.PointLight(0xffad5b,0,560,2);scene.add(light);return light;});
 const cylGeo=new T.CylinderGeometry(1,1,1,20),sphereGeo=new T.SphereGeometry(1,16,10);
 function cylinder(parent,x,y,z,r,depth,material){const m=new T.Mesh(cylGeo,material);m.rotation.x=PI/2;m.scale.set(r,depth,r);m.position.set(x,y,z);parent.add(m);return m;}
 function box(parent,x,y,z,w,h,d,material){const m=new T.Mesh(new T.BoxGeometry(w,h,d),material);m.position.set(x,y,z);parent.add(m);return m;}
 function gearShape(n,module,style){
  const pitch=n*module/2,s=new T.Shape();
  const [[x,y],...outline]=spurOutline(n,module);
  s.moveTo(x,y);for(const [px,py] of outline)s.lineTo(px,py);s.closePath();
  const hole=(x,y,r)=>{const p=new T.Path();p.absarc(x,y,r,0,TAU,true);s.holes.push(p);};
  hole(0,0,Math.max(3,pitch*.105));
  // Keep the same spur teeth and pitch diameter. Only the load-bearing web changes.
  if(style===3||style===4){
   const count=style===3?6:4,inner=pitch*(style===3?.32:.40),outerWeb=pitch*.73;
   const gap=TAU/count*(style===3?.14:.19);
   for(let i=0;i<count;i++){
    const start=i*TAU/count+gap,end=(i+1)*TAU/count-gap;
    const opening=new T.Path();
    opening.absarc(0,0,outerWeb,end,start,true);
    opening.lineTo(inner*Math.cos(start),inner*Math.sin(start));
    opening.absarc(0,0,inner,start,end,false);
    opening.closePath();
    s.holes.push(opening);
   }
  }else if(n>=24&&style!==2){const count=style===0?5:7,rr=pitch*.53,hr=pitch*(style===0?.235:.175);for(let i=0;i<count;i++)hole(rr*Math.cos(i*TAU/count),rr*Math.sin(i*TAU/count),hr);}
  return s;
 }
 function gearGeo(n,module,depth,style){
  const key=[n,module,depth,style].join(':');if(gcache.has(key))return gcache.get(key);
  const pitch=n*module/2,s=gearShape(n,module,style);
  const geo=new T.ExtrudeGeometry(s,{depth,steps:1,bevelEnabled:true,bevelThickness:Math.min(2.0,module*.43),bevelSize:module*.16,bevelOffset:-module*.16,bevelSegments:2,curveSegments:16});geo.translate(0,0,-depth/2);
  const uv=geo.attributes.uv,pos=geo.attributes.position;for(let i=0;i<uv.count;i++)uv.setXY(i,pos.getX(i)/(pitch*2)+.5,pos.getY(i)/(pitch*2)+.5);uv.needsUpdate=true;geo.computeVertexNormals();gcache.set(key,geo);return geo;}
 // Batch static geometry by material, preserving the individual moving assemblies.
 function batch(parent){const groups=new Map();for(const o of [...parent.children]){if(!o.isMesh||Array.isArray(o.material))continue;const key=o.material.uuid;if(!groups.has(key))groups.set(key,[]);groups.get(key).push(o);}
  for(const list of groups.values()){if(list.length<2)continue;const data=[];let count=0;for(const o of list){o.updateMatrix();let geo=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();geo.applyMatrix4(o.matrix);const p=geo.attributes.position,n=geo.attributes.normal,u=geo.attributes.uv;if(!p||!n||!u){geo.dispose();continue;}data.push({geo,p,n,u,o});count+=p.count;}if(data.length<2){data.forEach(d=>d.geo.dispose());continue;}const p=new Float32Array(count*3),n=new Float32Array(count*3),u=new Float32Array(count*2);let off=0;for(const d of data){p.set(d.p.array,off*3);n.set(d.n.array,off*3);u.set(d.u.array,off*2);off+=d.p.count;parent.remove(d.o);if(d.o.geometry!==cylGeo&&d.o.geometry!==sphereGeo&&![...gcache.values()].includes(d.o.geometry))d.o.geometry.dispose();d.geo.dispose();}const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(p,3));geo.setAttribute('normal',new T.BufferAttribute(n,3));geo.setAttribute('uv',new T.BufferAttribute(u,2));geo.computeBoundingSphere();parent.add(new T.Mesh(geo,list[0].material));}}
 // Reuse complete gear assemblies. Building and merging their geometry during a
 // scroll used to stall the main thread; clones share immutable GPU buffers.
 const gearTemplates=new Map(),sharedGearGeometry=new Set();
 function gear(parent,x,y,z,n,module,depth,material,style,phase,speed){
  const key=[n,module,depth,material.uuid,style].join(':');let template=gearTemplates.get(key);
  if(!template){template=new T.Group();const g=new T.Mesh(gearGeo(n,module,depth,style),wornMetal(material));template.add(g);const r=n*module/2;
   // Raised machined rim, contrasting hub collar and radial bolt heads.
   const rim=new T.Mesh(new T.TorusGeometry(r*.875,Math.max(.8,module*.21),10,72),wornMetal(material));rim.position.z=depth/2+1.5;template.add(rim);
   const hub=cylinder(template,0,0,depth/2+2,r*.225,5,iron);cylinder(template,0,0,depth/2+5,r*.19,5,material);
   const bolts=n>=32?6:4;for(let k=0;k<bolts;k++){const a=k*TAU/bolts;const boltHead=new T.Mesh(new T.CylinderGeometry(module*.37,module*.37,2.4,6),bolt);boltHead.rotation.x=PI/2;boltHead.position.set(r*.17*Math.cos(a),r*.17*Math.sin(a),depth/2+9);template.add(boltHead);}
   for(const [radius,tube,zz] of [[r*.79,Math.max(.55,module*.10),depth/2+.6],[r*.235,module*.18,depth/2+3]]){const ring=new T.Mesh(new T.TorusGeometry(radius,tube,6,48),material);ring.position.z=zz;template.add(ring);}
   cylinder(template,0,0,depth/2+5,r*.135,10,bolt);cylinder(template,0,0,depth/2+12,r*.07,8,iron);batch(template);template.traverse(o=>{if(o.isMesh)sharedGearGeometry.add(o.geometry);});gearTemplates.set(key,template);
  }
  const group=template.clone(true);group.position.set(x,y,z);parent.add(group);moving.push({parent,group,phase,speed});return group;
 }
 function axle(parent,x,y,z,len,r){cylinder(parent,x,y,z-len/2,r,len,dark);cylinder(parent,x,y,z-6,r*1.6,9,iron);}
 function train(parent,x,y,z,ns,module,ang,phase,speed,matIndex){let px=x,py=y,oldN=ns[0],ph=phase,sp=speed;for(let k=0;k<ns.length;k++){const n=ns[k];if(k){const a=ang+(k-1)*(k%2?0:.95);const dist=module*(oldN+n)/2;px+=Math.cos(a)*dist;py+=Math.sin(a)*dist;ph=a+PI+(oldN/n)*a-PI/n-(oldN/n)*ph;sp=-sp*oldN/n;}axle(parent,px,py,z,100+20*k,module*1.2);gear(parent,px,py,z,n,module,Math.max(7,module*2),colors[(matIndex+k)%4],k%3,ph,sp);oldN=n;}}
 function tube(parent,points,r,material,unions=true){
  const v=points.map(p=>new T.Vector3(...p)),path=new T.CurvePath();let start=v[0];
  // Round each bend at a consistent physical radius, preserving straight
  // tangents and avoiding sharp, low-poly elbows.
  for(let i=1;i<v.length-1;i++){
   const p=v[i],prev=v[i-1],next=v[i+1],u=prev.clone().sub(p),w=next.clone().sub(p),lu=u.length(),lw=w.length();
   if(lu<1e-6||lw<1e-6)continue;u.normalize();w.normalize();
   const theta=Math.acos(T.MathUtils.clamp(u.dot(w),-1,1));
   if(theta>PI-.001){path.add(new T.LineCurve3(start,p));start=p;continue;}
   const trim=Math.min(lu*.36,lw*.36,2.8*r/Math.max(.15,Math.tan(theta/2)));
   const A=p.clone().addScaledVector(u,trim),B=p.clone().addScaledVector(w,trim);
   if(start.distanceTo(A)>1e-6)path.add(new T.LineCurve3(start,A));
   const radius=trim*Math.tan(theta/2),arc=PI-theta,handle=4/3*Math.tan(arc/4)*radius;
   path.add(new T.CubicBezierCurve3(A,A.clone().addScaledVector(u,-handle),B.clone().addScaledVector(w,-handle),B));start=B;
  }
  if(start.distanceTo(v.at(-1))>1e-6)path.add(new T.LineCurve3(start,v.at(-1)));
  const finish=material===copper?pipeCopper:material===iron?pipeIron:material===steel?pipeSteel:material;const m=new T.Mesh(new T.TubeGeometry(path,Math.max(64,Math.ceil(path.getLength()/3)),r,32,false),finish);parent.add(m);
  if(!unions)return;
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
 function relief(parent,p,seed,outletX){const x=p.branchX,y=p.branchY-125,z=p.z,r=Math.max(4,p.r*.36),side=x>0?-1:1;const xx=outletX??(x+side*46);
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

 // Static, perspective-inspired orthographic artwork for compositor layers.
 // The same machined meshes and physically based materials are used here;
 // no 3D rendering or bitmap copying is required during normal scrolling.
 const BAKE_SPAN=900,BAKE_MODULE=4.6;
 const bakeScene=new T.Scene(),bakeCamera=new T.OrthographicCamera(-1,1,1,-1,.1,4000);
 const ba=new T.AmbientLight(0xd7c7b1,lightTheme?1.0:.80);
 const bh=new T.HemisphereLight(0xd0c3ae,0x6e4b35,lightTheme?.95:.75);
 const bk=new T.DirectionalLight(0xf2c7a1,lightTheme?2.6:2.3);bk.position.set(-480,530,850);
 const bf=new T.DirectionalLight(0xc3c8c3,lightTheme?.95:.76);bf.position.set(500,-250,600);
 bakeScene.add(ba,bh,bk,bf);
 // Original procedural reflection environment: narrow bright workshop light strips
 // and dark surroundings produce true metallic specular response, not matte paper.
 const envCanvas=makeCanvas();envCanvas.width=512;envCanvas.height=256;const ec=envCanvas.getContext('2d');
 ec.fillStyle='#42372b';ec.fillRect(0,0,512,256);
 for(const [x,y,w,h,col] of [[65,15,38,110,'#db9b61'],[270,28,8,154,'#bba994'],[410,65,26,72,'#7c8b91'],[165,0,95,24,'#e4c29b'],[12,142,110,22,'#48382b']]){
  const gr=ec.createLinearGradient(x,0,x+w,0);gr.addColorStop(0,'#42372b');gr.addColorStop(.25,col);gr.addColorStop(.75,col);gr.addColorStop(1,'#42372b');ec.fillStyle=gr;ec.fillRect(x,y,w,h);
 }
 const envTex=new T.CanvasTexture(envCanvas);envTex.mapping=T.EquirectangularReflectionMapping;envTex.colorSpace=T.SRGBColorSpace;
 const pmrem=new T.PMREMGenerator(renderer),envTarget=pmrem.fromEquirectangular(envTex);bakeScene.environment=envTarget.texture;scene.environment=envTarget.texture;envTex.dispose();pmrem.dispose();
 function bakeView(group,w,h,centerY,opaque=false,dpr=1,maxPixels=2048){
  const limit=Math.min(maxPixels,renderer.capabilities.maxTextureSize);const scale=Math.min(dpr,limit/Math.max(w,h));renderer.setSize(Math.max(1,Math.round(w*scale)),Math.max(1,Math.round(h*scale)),false);
  renderer.setScissorTest(false);renderer.setViewport(0,0,renderer.domElement.width,renderer.domElement.height);
  renderer.setClearColor(lightTheme?0x29231d:0x100d0b,opaque?1:0);
  bakeCamera.left=-w/2;bakeCamera.right=w/2;bakeCamera.top=h/2;bakeCamera.bottom=-h/2;bakeCamera.position.set(0,centerY,1100);bakeCamera.lookAt(0,centerY,0);bakeCamera.updateProjectionMatrix();
  bakeScene.add(group);renderer.render(bakeScene,bakeCamera);bakeScene.remove(group);
  return renderer.domElement;
 }
 function disposeBaked(group){for(let i=lights.length-1;i>=0;i--)if(lights[i].parent===group)lights.splice(i,1);for(let i=moving.length-1;i>=0;i--)if(moving[i].parent===group)moving.splice(i,1);group.traverse(o=>{if(o.isMesh&&o.geometry!==cylGeo&&o.geometry!==sphereGeo&&!sharedGearGeometry.has(o.geometry)&&![...gcache.values()].includes(o.geometry))o.geometry.dispose();if(o.isSprite)o.material.dispose();});}
 function makeGearSprite(spec,dpr){
  const group=new T.Group(),n=spec.n,r=n*BAKE_MODULE/2,side=Math.ceil(2*(r+BAKE_MODULE+5));
  gear(group,0,0,0,n,BAKE_MODULE,Math.max(10,BAKE_MODULE*2.7),colors[spec.material],spec.style,0,0);
  // Render large wheels at their actual display scale, not a magnified 950px sprite.
  const giant=n===144||spec.large;const cv=bakeView(group,side,side,0,false,giant?Math.max(4.8,dpr):Math.max(1.4,dpr),giant?4096:2048);disposeBaked(group);return {canvas:cv,side,pitch:r};
 }
 // If the WebGL readback loses the wheel, use the same involute profile and
 // cutouts on a small 2D canvas. It still meshes and spins at the original size.
 function drawBackupGear(spec,side,pitch){
  const canvas=makeCanvas(),size=Math.min(512,Math.ceil(side*1.4));
  canvas.width=canvas.height=size;
  const ctx=canvas.getContext('2d');
  ctx.translate(size/2,size/2);ctx.scale(size/side,-size/side);
  const shape=gearShape(spec.n,BAKE_MODULE,spec.style),segments=shape.extractPoints(16);
  ctx.beginPath();
  for(const outline of [segments.shape,...segments.holes]){
   ctx.moveTo(outline[0].x,outline[0].y);
   for(const point of outline.slice(1))ctx.lineTo(point.x,point.y);
   ctx.closePath();
  }
  const color=[['#c37655','#6e4233'],['#b19670','#654a38'],['#8c8c78','#45463e'],['#959c98','#505751']][spec.material];
  const metal=ctx.createLinearGradient(-pitch,pitch,pitch,-pitch);
  metal.addColorStop(0,color[0]);metal.addColorStop(.48,color[1]);metal.addColorStop(.65,color[0]);metal.addColorStop(1,color[1]);
  ctx.fillStyle=metal;ctx.fill('evenodd');
  ctx.strokeStyle=color[1];ctx.lineWidth=1.2;ctx.stroke();
  for(const [radius,fill] of [[pitch*.24,color[1]],[pitch*.20,metal],[pitch*.11,'#857863']]){
   ctx.beginPath();ctx.arc(0,0,radius,0,TAU);ctx.fillStyle=fill;ctx.fill();
  }
  return canvas;
 }
 // Recessed axial exhaust fan. The fixed bellmouth and illuminated duct
 // are baked into the rear plate; only the impeller rotates at runtime.
 const fanGlowCanvas=makeCanvas();fanGlowCanvas.width=fanGlowCanvas.height=256;
 const fg=fanGlowCanvas.getContext('2d'),gradient=fg.createRadialGradient(100,83,8,128,128,128);
 gradient.addColorStop(0,'#9d7950');gradient.addColorStop(.35,'#66533e');gradient.addColorStop(.72,'#2c2923');gradient.addColorStop(1,'#10100f');fg.fillStyle=gradient;fg.fillRect(0,0,256,256);
 const fanGlowTex=new T.CanvasTexture(fanGlowCanvas);fanGlowTex.colorSpace=T.SRGBColorSpace;
 const ductLight=new T.MeshBasicMaterial({map:fanGlowTex}),ductMetal=iron.clone(),fanBladeMat=steel.clone();
 ductMetal.color.set(0x59564e);ductMetal.roughness=.57;
 fanBladeMat.color.set(0x77766c);fanBladeMat.roughness=.44;fanBladeMat.metalness=.72;
 function fanHousing(parent,f,w){
  const g=new T.Group(),r=f.radius;g.position.set(f.x-w/2,-f.y,0);parent.add(g);
  const disk=new T.Mesh(new T.CircleGeometry(r*.83,64),ductLight);disk.position.z=0;g.add(disk);
  // Wide flange, stepped intake ring and concentric dark interior lip.
  function annulus(ro,ri,z,depth,mat){const shape=new T.Shape();shape.absarc(0,0,ro,0,TAU,false);const hole=new T.Path();hole.absarc(0,0,ri,0,TAU,true);shape.holes.push(hole);const m=new T.Mesh(new T.ExtrudeGeometry(shape,{depth,bevelEnabled:true,bevelThickness:1.5,bevelSize:1.5,bevelSegments:2,curveSegments:48}),mat);m.position.z=z;g.add(m);}
  annulus(r,r*.78,1,8,ductMetal);annulus(r*.86,r*.76,9,5,dark);annulus(r*.98,r*.94,10,2,bronze);
  for(let k=0;k<12;k++){const a=k*TAU/12,b=new T.Mesh(new T.CylinderGeometry(r*.022,r*.022,4,6),bolt);b.rotation.x=PI/2;b.position.set(r*.915*Math.cos(a),r*.915*Math.sin(a),13);g.add(b);}
 }
 function makeFanSprite(dpr){
  const g=new T.Group(),r=100;
  const shape=new T.Shape();shape.moveTo(14,-7);shape.bezierCurveTo(39,-31,72,-38,92,-23);shape.bezierCurveTo(101,-14,98,5,84,16);shape.bezierCurveTo(58,18,32,15,14,7);shape.closePath();
  const geo=new T.ExtrudeGeometry(shape,{depth:3,bevelEnabled:true,bevelThickness:.7,bevelSize:.7,bevelSegments:2,curveSegments:16});
  const pos=geo.attributes.position;for(let i=0;i<pos.count;i++)pos.setZ(i,pos.getZ(i)+pos.getY(i)*.22+pos.getX(i)*.045);geo.computeVertexNormals();
  for(let k=0;k<5;k++){const b=new T.Mesh(geo,fanBladeMat);b.rotation.z=k*TAU/5;g.add(b);}
  cylinder(g,0,0,5,18,12,ductMetal);cylinder(g,0,0,13,11,6,bolt);
  const cap=new T.Mesh(sphereGeo,ductMetal);cap.scale.set(8,8,3);cap.position.z=18;g.add(cap);
  const cv=bakeView(g,216,216,0,false,Math.max(2.1,dpr));disposeBaked(g);return {canvas:cv,side:216,pitch:r};
 }
 function tileLayout(w,index,layer){
  const R=random((worldSeed^Math.imul(index+12345,971)^Math.imul(layer+7,13131))|0),G=[],steam=[],lamps=[],chains=[],sparks=[],fans=[];
  if(layer===-1){
   fans.push(...rearFans(w,index));
   return {gears:G,steam,lamps,chains,sparks,fans,random:R};
  }
  const module=BAKE_MODULE,scale=layer===-2?.49:[.68,.86,1.03][layer];
  const nOptions=[18,24,32,42,56];
  function addTrain(x,y,ns,ang,phase,speed,style=0,sc=scale){
   let oldN=ns[0],px=x,py=y,ph=phase,sp=speed;
   for(let k=0;k<ns.length;k++){const n=ns[k];if(k){const a=ang+(k-1)*(k%2?0:.95),dist=module*sc*(oldN+n)/2;px+=Math.cos(a)*dist;py+=Math.sin(a)*dist;ph=a+PI+(oldN/n)*a-PI/n-(oldN/n)*ph;sp=-sp*oldN/n;}
    const material=[0,0,1,0,2,0,1,3][(style+k*3)%8],form=layer===2&&k===0&&style%2===0?(n===56?3:n===42?4:0):k%3===2?2:k%2;G.push({x:px,y:py,n,material,style:form,scale:sc,phase:ph,speed:sp,large:false,bearing:layer>=0&&k===0});oldN=n;
   }
  }
  const footprint=g=>(g.n/2+1)*module*g.scale;
  const disjoint=(g,h)=>Math.hypot(g.x-h.x,g.y-h.y)>footprint(g)+footprint(h)+9;
  if(layer===-2){
   // The giant can extend outside its tile. Reserve its wheels in adjacent
   // tiles before filling the remaining space with smaller trains.
   const reserved=[];
   for(let owner=index-2;owner<=index+2;owner++){
    const giant=deepGiant(w,owner,module);
    if(!giant)continue;
    const start=G.length;
    addTrain(giant.x,giant.y, [144,24],giant.angle,giant.phase,TAU/600000,2,giant.scale);
    const wheels=G.splice(start),ducts=[];
    for(let j=owner-2;j<=owner+2;j++){
     ducts.push(...rearFans(w,j).map(f=>({...f,y:f.y+(j-owner)*BAKE_SPAN})));
    }
    if(wheels.some(g=>ducts.some(f=>Math.hypot(g.x-f.x,g.y-f.y)<=footprint(g)+f.radius+10)))continue;
    if(owner===index)G.push(...wheels.map(g=>({...g,large:true})));
    reserved.push(...wheels.map(g=>({...g,y:g.y+(owner-index)*BAKE_SPAN})));
   }
   const ducts=rearFans(w,index);
   const count=Math.max(2,Math.min(4,Math.floor(w/380)));
   for(let i=0;i<count;i++){
    const start=G.length;
    addTrain((i+.3+R()*.4)*w/count,160+R()*580,[42,18],R()*TAU,R()*TAU,.000037+R()*.00003,i,scale);
    const trial=G.splice(start);
    if(trial.every(g=>g.y-footprint(g)>6&&g.y+footprint(g)<BAKE_SPAN-6
     &&ducts.every(f=>Math.hypot(g.x-f.x,g.y-f.y)>footprint(g)+f.radius+10)
     &&G.every(h=>disjoint(g,h))&&reserved.every(h=>disjoint(g,h))))G.push(...trial);
   }
   return {gears:G,steam,lamps,chains,sparks,fans,random:R};
  }
  // Compose complete drive assemblies around staggered equipment bays.
  // Unrelated wheels on the same depth plane may not intersect. Meshing
  // wheels within a train share a module, pitch contact, phase and ratio.
  // One open-chain drive spans the middle seam of each two-tile block.
  // Both tiles reserve its footprint. The first owns the moving assembly.
  const plumbing=pipeLayout(w,index,layer),obstacles=plumbing.obstacles;
  const crossDrive=layer===1&&w>=360?seamDrive(w,Math.floor(index/2),module):null;
  const shift=index%2!==0?BAKE_SPAN:0;
  const driveSegment=crossDrive&&[crossDrive.chain.x,crossDrive.chain.y-shift,crossDrive.chain.x2,crossDrive.chain.y2-shift];
  const driveRadius=crossDrive&&Math.max(crossDrive.chain.r1,crossDrive.chain.r2)+26;
  function fits(gs){
   return gs.every(g=>{
    const r=footprint(g);
    return g.x>=-r*.15&&g.x<=w+r*.15&&g.y-r>=8&&g.y+r<=BAKE_SPAN-8
     &&(!driveSegment||distanceToSegment(g.x,g.y,...driveSegment)>r+driveRadius)
     &&obstacles.every(o=>distanceToSegment(g.x,g.y,...o.segment)>r+o.radius+8)
     &&chains.every(c=>distanceToSegment(g.x,g.y,c.x,c.y,c.x2,c.y2)>r+Math.max(c.r1,c.r2)+26)
     &&G.every(h=>disjoint(g,h));
   })&&gs.every((g,i)=>gs.every((h,j)=>Math.abs(i-j)<=1||disjoint(g,h)));
  }
  // Reserve a physically linked chain drive before filling the other bays.
  if(layer>0&&w>450&&R()<.87&&!crossDrive){
   for(let trial=0;trial<12;trial++){
    const sc=scale*(.58+R()*.16),n1=24,n2=42,r1=n1*module*sc/2,r2=n2*module*sc/2,angle=R()<.45?PI/2+(R()-.5)*.55:(R()-.5)*.60,dist=r1+r2+60+R()*70;
    const x=w*(.15+R()*.65),y=100+R()*590,x2=x+Math.cos(angle)*dist,y2=y+Math.sin(angle)*dist,speed=(R()<.5?-1:1)*(.00010+R()*.00008);
    const gs=[{x,y,n:n1,material:2,style:1,scale:sc,phase:R()*TAU,speed,bearing:true},{x:x2,y:y2,n:n2,material:1,style:0,scale:sc,phase:R()*TAU,speed:speed*n1/n2,bearing:true}];
    if(!fits(gs)||obstacles.some(o=>segmentClearance([x,y,x2,y2],o.segment)<=Math.max(r1,r2)+o.radius+26))continue;
    const chain={x,y,x2,y2,r1,r2,velocity:speed*r1};
    G.push(...gs);chains.push({...chain,rollers:chainRollers(chain,R)});break;
   }
  }
  const cols=Math.max(1,Math.min(5,Math.round(w/320))),rows=3,attempts=cols*rows*5;
  const target=Math.max(3,Math.round(w/180))+(layer===2?2:0);
  let trains=0;
  for(let i=0;i<attempts&&trains<target;i++){
   const col=i%cols,row=Math.floor(i/cols)%rows;
   const x=(col+.24+R()*.52)*w/cols,y=(row+.25+R()*.50)*BAKE_SPAN/rows;
   const sc=scale*(.69+R()*.40),ns=[nOptions[2+Math.floor(R()*3)],nOptions[Math.floor(R()*2)]];
   if(R()<.52)ns.push(nOptions[Math.floor(R()*3)]);
   const start=G.length,ang=(col%2?PI:0)+(R()-.5)*1.8;
   addTrain(x,y,ns,ang,R()*TAU,(R()<.5?-1:1)*(.000065+R()*.00010)*(layer===0?.65:1),Math.floor(R()*8),sc);
   const trial=G.splice(start);if(!fits(trial))continue;
   G.push(...trial);trains++;
   // Infrequent friction sparks originate at a real pitch-circle contact.
   if(layer>0&&sparks.length===0&&R()<.32){
    const [g,h]=trial,frac=g.n/(g.n+h.n);sparks.push({x:g.x+(h.x-g.x)*frac,y:g.y+(h.y-g.y)*frac,period:15+R()*18,phase:R()*18,dir:R()<.5?-1:1});
   }
  }
  if(crossDrive&&index%2===0){G.push(...crossDrive.gears);chains.push(crossDrive.chain);}
  const hardware=obstacles.concat(chains.map(c=>({segment:[c.x,c.y,c.x2,c.y2],radius:Math.max(c.r1,c.r2)+24})));
  if(driveSegment)hardware.push({segment:driveSegment,radius:driveRadius});
  const mechanism=fitMechanism(w,index,layer,G,hardware,footprint,plumbing.pipes);
  return {gears:G,steam,lamps,chains,sparks,fans,random:R,plumbing,mechanism};
 }

 function distanceToMechanism(g,{x,y,width,height}){
  return Math.hypot(Math.max(Math.abs(g.x-x)-width/2,0),Math.max(Math.abs(g.y-y)-height/2,0));
 }

 function rearFans(w,index){
  const R=random((worldSeed^Math.imul(index+8731,59243)^0x7b901d)|0);
  if(R()>=.16)return [];
  const radius=Math.min(235,w*.30,135+R()*105);
  const x=radius+15+R()*Math.max(0,w-2*radius-30),y=radius+30+R()*(BAKE_SPAN-2*radius-60);
  return [{x,y,radius,phase:R()*TAU,speed:(R()<.5?-1:1)*TAU/(2100+R()*3800)}];
 }

 function fitMechanism(w,index,layer,gears,hardware,footprint,pipes){
  const kind=['escapement','belt','cylinder'][layer];
  if(!kind||!gears.length)return null;
  const R=random((worldSeed^Math.imul(index+8561,88117)^Math.imul(layer+29,41863))|0);
  if(kind==='belt'&&R()>=.23)return null;
  // Special mechanisms share one sparse slot per eight document tiles.
  if(kind!=='belt'){
   const block=Math.floor(index/8),special=random((worldSeed^Math.imul(block+13921,59359)^0x5b1347)|0);
   const slot=block*8+Math.floor(special()*8),selected=special()<.5?'escapement':'cylinder';
   if(index!==slot||kind!==selected||special()>=.7)return null;
  }
  const nominalScale=Math.min(kind==='belt'?1.05:1.13,Math.max(.64,w/1170))*(.90+R()*.17);
  const [nominalWidth,nominalHeight]=mechanismSize[kind];
  const margin=9,firstVariant=Math.floor(R()*beltVariantCount),firstGear=Math.floor(R()*gears.length);
  const firstMirror=R()<.5,shape=Math.floor(R()*65536);
  const drives=kind==='cylinder'?[...gears].sort((a,b)=>Math.abs(b.speed)-Math.abs(a.speed)):gears;
  let unplumbed=null;
  for(const size of [1,.84,.72]){
   const scale=size*nominalScale,width=nominalWidth*scale,height=nominalHeight*scale;
   if(width+2*margin>=w)continue;
   for(let j=0;j<(kind==='belt'?beltVariantCount:1);j++){
    const variant=(firstVariant+j)%beltVariantCount,ports=mechanismPorts(kind,variant,shape);
    for(let k=0;k<gears.length;k++){
     const host=drives[kind==='cylinder'?k:(k+firstGear)%drives.length];
     if(host.n<(kind==='cylinder'?18:24)||host.y>BAKE_SPAN||host.large||host.mounted)continue;
     for(const mirrored of [firstMirror,!firstMirror])for(const port of ports){
      if(kind==='belt'&&port.r*scale>footprint(host)*.90)continue;
      const localX=mirrored?nominalWidth-port.x:port.x;
      const x=host.x+(nominalWidth/2-localX)*scale,y=host.y+(nominalHeight/2-port.y)*scale;
      const l=x-width/2,r=x+width/2,t=y-height/2,b=y+height/2;
      if(l<margin||r>w-margin||t<margin||b>BAKE_SPAN-margin)continue;
      if(gears.some(g=>g!==host&&distanceToMechanism(g,{x,y,width,height})<footprint(g)+5))continue;
      const sides=[[l,t,r,t],[r,t,r,b],[r,b,l,b],[l,b,l,t]];
      if(hardware.some(({segment,radius})=>{
       const [px,py]=segment;
       return (px>=l&&px<=r&&py>=t&&py<=b)||sides.some(side=>segmentClearance(side,segment)<radius+5);
      }))continue;
      const spec={kind,x,y,width,height,variant,shape,port:port.index,phase:host.phase*180/PI,speed:host.speed,hostX:host.x,hostY:host.y,mirrored};
      if(kind!=='cylinder')return spec;
      const inlet=l+(mirrored?nominalWidth-3:3)*scale,py=t+70*scale,direction=mirrored?1:-1;
      const endpoints=pipes.flatMap(pipe=>pipe.points.slice(1).flatMap(([px,by],i)=>{
       const [ax,ay]=pipe.points[i];
       return ax===px&&py>ay+26&&py<by-26&&(px-inlet)*direction>0?[[px,py]]:[];
      })).sort((a,b)=>Math.abs(a[0]-inlet)-Math.abs(b[0]-inlet));
      const portEnd=endpoints.find(([px,fy])=>Math.abs(px-inlet)<=Math.min(235,230*scale)
       &&gears.every(g=>distanceToSegment(g.x,g.y,inlet,py,px,fy)>footprint(g)+9)
       &&hardware.every(o=>distanceToSegment(px,fy,...o.segment)<1||
        segmentClearance([inlet,py,px,fy],o.segment)>o.radius+7));
      if(portEnd)return {...spec,feed:[inlet,py,...portEnd],pipeRadius:Math.max(3,4*scale)};
      unplumbed??=spec;
     }
    }
   }
  }
  return unplumbed;
 }

 function seamDrive(w,block,module){
  const R=random((worldSeed^Math.imul(block+2819,34537)^0x4d83cf)|0);
  const x=w*(.46+R()*.08),x2=x+(R()-.5)*Math.min(60,w*.08);
  const y=BAKE_SPAN-100-R()*62,y2=BAKE_SPAN+94+R()*62,scale=Math.min(.70+R()*.18,w/525);
  const n1=24,n2=42,r1=n1*module*scale/2,r2=n2*module*scale/2;
  const phase=R()*TAU,speed=(R()<.5?-1:1)*(.00016+R()*.00010);
  const gears=[
   {x,y,n:n1,material:2,style:1,scale,phase,speed,mounted:true},
   {x:x2,y:y2,n:n2,material:1,style:0,scale,phase,speed:speed*n1/n2,mounted:true}
  ];
  const chain={x,y,x2,y2,r1,r2,velocity:speed*r1};
  return {gears,chain:{...chain,rollers:chainRollers(chain,R)}};
 }

 function deepGiantCandidate(w,index,module){
  const block=Math.floor(index/5),R=random((worldSeed^Math.imul(block+719,19469)^0x4a19c3)|0);
  const slot=Math.floor(R()*5),chance=R();
  if(index!==block*5+slot||chance>=.48)return null;
  const diameter=Math.max(1900,Math.min(2800,w*1.60)),side=R()<.5?-1:1;
  const visible=Math.min(350,w*(.16+R()*.08));
  return {x:side<0?visible-diameter/2:w+diameter/2-visible,y:BAKE_SPAN*(.18+R()*.64),
   angle:(side<0?0:PI)+(R()-.5)*.4,phase:R()*TAU,scale:diameter/(144*module)};
 }

 function deepGiant(w,index,module){
  const candidate=deepGiantCandidate(w,index,module);
  if(!candidate)return null;
  // Leave at least three whole intervening tiles between giant rims.
  for(let earlier=index-3;earlier<index;earlier++){
   if(deepGiantCandidate(w,earlier,module))return null;
  }
  return candidate;
 }

 function pipeLayout(w,index,layer){
  const pipes=[],obstacles=[];
  const lane=random((worldSeed^Math.imul(layer+13,9137)^0x1fa571)|0);
  const count=layer===1||w<680?2:2+Math.floor(lane()*3);
  const reserve=(a,b,radius)=>obstacles.push({segment:[...a,...b],radius});
  for(let i=0;i<count;i++){
   const key=worldSeed^Math.imul(layer+7,13003)^Math.imul(i+31,71341);
   const stride=2+Math.floor(random(key)()*3),block=Math.floor(index/stride);
   const R=random((key^Math.imul(block+871,13729))|0);
   const jog=index===block*stride+Math.floor(R()*stride);
   // Give each pipe an exclusive lane. The middle lane on the transmission
   // plane stays free for its chain drive, including at the tile seam.
   const spacing=layer===1?w*.80:w*.83/(count-1);
   const x=(w-spacing*(count-1))/2+i*spacing+(lane()-.5)*Math.min(17,spacing*.08);
   const r=[7,10,14][layer]+i%2*2,extent=layer===1?w*.075:spacing*.44;
   const minX=Math.max(4,x-extent),maxX=Math.min(w-4,x+extent);
   const left=R()<.5?-1:1,lead=118+R()*220,tail=lead+175+R()*106;
   const offset=left*Math.min(layer===1?w*.027:spacing*.16,36+R()*40);
   const branchX=jog?Math.max(minX+r*1.5,Math.min(maxX-r*1.5,x+offset)):x;
   const bends=jog&&Math.abs(branchX-x)>Math.max(12,r*1.15);
   const points=bends?[[x,0],[x,lead],[branchX,lead],[branchX,tail],[x,tail],[x,BAKE_SPAN]]:[[x,0],[x,BAKE_SPAN]];
   const py=bends?(lead+tail)/2:245+R()*410;
   const pipeX=bends?branchX:x;
   const collar=(jog||R()<.32)?py:null;
   const pipe={i,r,points,pipeX,collar,fixture:null};
   pipes.push(pipe);
   for(let j=1;j<points.length;j++)reserve(points[j-1],points[j],r+3);
   if(collar!==null)reserve([pipeX,collar],[pipeX,collar],r*1.5+3);
   if(!jog||layer<1)continue;
   const kind=R();
   if(kind<.40){
    const radius=layer===2?24:19;
    if(pipeX-radius-5<minX||pipeX+radius+5>maxX)continue;
    pipe.fixture={kind:'gauge',x:pipeX,y:py,radius,phase:R()*TAU};
    reserve([pipeX,py],[pipeX,py],radius+7);
   }else if(layer===2){
    const lamp=kind<.77,reach=lamp?r+52:46;
    const sides=[left,-left];
    const side=sides.find(dir=>pipeX+dir*reach-(lamp?25:12)>minX&&pipeX+dir*reach+(lamp?25:12)<maxX);
    if(!side)continue;
    const x=pipeX+side*reach;
    pipe.fixture={kind:lamp?'lamp':'vent',x,y:py,phase:R()*8};
    reserve([pipeX,py],[x,py],lamp?12:10);
    if(lamp)reserve([x,py],[x,py],26);
    else reserve([x,py],[x,py-68],11);
   }
  }
  return {pipes,obstacles};
 }

 // Apply atmospheric depth once at bake time, not with layer opacity or
 // expensive live CSS filters. Preserve alpha exactly: solid metal remains
 // solid; only holes and the anti-aliased silhouette are transparent.
 function gradeDepth(source,layer,giant=false,isGear=false,fans=[]){
  const cv=makeCanvas();cv.width=source.width;cv.height=source.height;const ctx=cv.getContext('2d',{willReadFrequently:true});ctx.drawImage(source,0,0);
  const im=ctx.getImageData(0,0,cv.width,cv.height),d=im.data;
  const [exposure,sat]=giant?[.43,.35]:layer===-1?[.13,.22]:layer===-2?[.22,.27]:layer===0?[.38,.43]:layer===1?[.62,.57]:[.90,.72];
  const e=exposure*(lightTheme?1.13:1);
  let solidPixels=0;
  for(let i=0;i<d.length;i+=4){
   if(!d[i+3])continue;
   const y=.2126*d[i]+.7152*d[i+1]+.0722*d[i+2];
   if(isGear&&d[i+3]>127&&e*y>6)solidPixels++;
   for(let k=0;k<3;k++)d[i+k]=Math.min(255,e*(y+(d[i+k]-y)*sat));
  }
  // Browsers can successfully encode a blank or near-black WebGL readback.
  if(isGear&&solidPixels<cv.width*cv.height*.04)return null;
  // A small pool of reflected amber light reveals the inside of each duct,
  // not the entire rear wall. Impeller remains a dark, opaque silhouette.
  for(const f of fans){const scale=cv.height/BAKE_SPAN,cx=f.x*scale,cy=f.y*scale,rr=f.radius*scale;
   for(let y=Math.max(0,Math.floor(cy-rr));y<Math.min(cv.height,Math.ceil(cy+rr));y++)for(let x=Math.max(0,Math.floor(cx-rr));x<Math.min(cv.width,Math.ceil(cx+rr));x++){
    const radial=Math.hypot(x-cx,y-cy)/rr;if(radial>=1)continue;
    const boost=1+1.9*Math.max(0,1-radial*radial);const i=4*(y*cv.width+x);
    for(let k=0;k<3;k++)d[i+k]=Math.min(255,d[i+k]*boost);
   }
  }
  ctx.putImageData(im,0,0);
  // Bake soft cast shadows and slight distance defocus into the cached asset.
  // No runtime filters, and the metal's alpha is never reduced for distance.
  const out=makeCanvas();out.width=cv.width;out.height=cv.height;const oc=out.getContext('2d');
  const unit=isGear?cv.width/(giant?680:Math.max(100,cv.width/1.4)):Math.max(1,cv.height/900);
  if(layer!==-1){oc.shadowColor='rgba(0,0,0,.80)';oc.shadowBlur=(layer===2?5:layer===1?7:9)*unit;oc.shadowOffsetX=(layer===2?2:3)*unit;oc.shadowOffsetY=(layer===2?4:5)*unit;}
  if(!giant&&layer<=0&&'filter' in oc)oc.filter='blur('+(layer===-1?.8:layer===-2?1.15:.55)*unit+'px)';
  oc.drawImage(cv,0,0);return out;
 }
 function artworkBlob(cv,quality){return typeof cv.convertToBlob==='function'?cv.convertToBlob({type:'image/webp',quality}):new Promise((resolve,reject)=>cv.toBlob(b=>b?resolve(b):reject(Error('Image encoding failed')),'image/webp',quality));}
 async function bakeTile(w,index,layer,dpr){
  const layout=tileLayout(w,index,layer),R=layout.random,group=new T.Group(),W=w*.55,S=BAKE_SPAN;
  // Rear metal backing uses a fixed tile seam; other layers are transparent.
  if(layer===-1){
   // Staggered, overlapping boiler plates, with irregular rectangular seams
   // and individually domed rivets. Every tile meets the next at y=900.
   const plateMats=Array.from({length:7},(_,i)=>{const m=wall.clone();m.color.multiplyScalar(.70+i*.095);return m;});
   const rivetMat=bolt,edgeMat=dark,rows=[0,154,398,601,900];
   for(let row=0;row<rows.length-1;row++){
    const y=rows[row],height=rows[row+1]-y;let x=-W-80-(row%2)*105;
    while(x<W+30){
     const pw=160+Math.floor(R()*210),m=plateMats[Math.floor(R()*plateMats.length)],z=-25+Math.floor(R()*4)*1.3;
     box(group,x+pw/2,-y-height/2,z-4,pw-1,height-1,8,edgeMat);
     box(group,x+pw/2,-y-height/2,z,pw-3,height-3,5,m);
     for(const yy of [y+10,y+height-10])for(let xx=x+12;xx<=x+pw-10;xx+=35){
      const rivet=new T.Mesh(sphereGeo,rivetMat);rivet.position.set(xx,-yy,z+3);rivet.scale.set(3.8,3.8,2.4);group.add(rivet);
     }
     for(const xx of [x+11,x+pw-11])for(let yy=y+40;yy<y+height-25;yy+=37){
      const rivet=new T.Mesh(sphereGeo,rivetMat);rivet.position.set(xx,-yy,z+3);rivet.scale.set(3.8,3.8,2.4);group.add(rivet);
     }
     x+=pw;
    }
   }
   for(const f of layout.fans)fanHousing(group,f,w);
  }else if(layout.plumbing){
   for(const pipe of layout.plumbing.pipes){
    const {i,r,points,pipeX,collar,fixture}=pipe,x=pipeX-w/2;
    tube(group,points.map(([px,py])=>[px-w/2,-py,0]),r,
     layer===0?(i%2?iron:copper):i%4===3?steel:copper,false);
    if(collar!==null)seam(group,x,-collar,0,r);
    if(!fixture)continue;
    const y=-fixture.y,fx=fixture.x-w/2;
    if(fixture.kind==='gauge'){
     pressureTap(group,{branchX:x,branchY:y+70,z:0,r},fixture.radius,fixture.phase);
    }else if(fixture.kind==='lamp'){
     box(group,(x+fx)/2,y+15,3,Math.abs(fx-x),10,12,iron);
     box(group,fx,y+9,3,10,20,12,bronze);
     lantern(group,fx,y,9);
     layout.lamps.push({x:fixture.x,y:fixture.y,phase:fixture.phase});
    }else{
     relief(group,{branchX:x,branchY:y+125,z:0,r},fixture.phase,fx);
     layout.steam.push({x:fixture.x,y:fixture.y-68,phase:fixture.phase});
    }
   }
   if(layout.mechanism?.feed){
    const [x1,y1,x2,y2]=layout.mechanism.feed;
    tube(group,[[x1-w/2,-y1,0],[x2-w/2,-y2,0]],layout.mechanism.pipeRadius,copper,false);
   }
   for(const item of moving){if(item.parent!==group)continue;if(item.vapor){item.group.visible=false;}else if(item.osc)item.group.rotation.z=item.phase*.25;}
  }
  // Leave all animated gear surfaces out of the tile. They are shared sprites.
  const cv=bakeView(group,w,S,-S/2,layer===-1,dpr),blob=await artworkBlob(gradeDepth(cv,layer,false,false,layout.fans),.96);
  disposeBaked(group);if(layer===-1){for(const o of group.children){if(o.isMesh&&o.material!==wall&&o.material!==bolt&&o.material!==dark)o.material.dispose();}}return {blob,gears:layer===-1?[]:layout.gears,steam:layout.steam,lamps:layout.lamps,chains:layout.chains,sparks:layout.sparks,fans:layout.fans,mechanism:layout.mechanism};
 }
 async function bakeSprite(spec,dpr){
  if(spec.kind==='fan'){
   const {canvas,side,pitch}=makeFanSprite(dpr);
   const finished=gradeDepth(canvas,-2,false,true);
   if(!finished)throw Error('Clockwork fan rendered empty');
   return {blob:await artworkBlob(finished,.97),side,pitch};
  }
  const {canvas,side,pitch}=makeGearSprite(spec,dpr),layer=spec.layer??2,giant=spec.n===144;
  const finished=gradeDepth(canvas,layer,giant,true)
   ??gradeDepth(drawBackupGear(spec,side,pitch),layer,giant,true);
  if(!finished)throw Error('Clockwork gear rendered empty');
  return {blob:await artworkBlob(finished,.99),side,pitch};
 }

 return {render,canvas:renderer.domElement,bakeTile,bakeSprite};
}

// A separate module worker owns geometry construction, animation and WebGL.
// Only finished GPU-backed ImageBitmaps and their camera coordinates cross
// the thread boundary. The page can keep scrolling while a frame is built.
if(typeof WorkerGlobalScope!=='undefined'&&self instanceof WorkerGlobalScope){
 let world=null,failed=false,queue=Promise.resolve(),dpr=1;
 self.onmessage=e=>{
  const m=e.data;
  if(m.type==='bakeInit'){
   try{dpr=m.dpr||1;world=createClockwork({canvas:new OffscreenCanvas(1,1),pixelRatio:dpr,worker:true,bake:true,lightTheme:!!m.light,worldSeed:m.seed});self.postMessage({type:'bakeReady'});}
   catch(error){failed=true;self.postMessage({type:'error',message:String(error)});}
   return;
  }
  if(m.type==='init'){
   try{world=createClockwork({canvas:new OffscreenCanvas(1,1),pixelRatio:m.dpr,worker:true,lightTheme:!!m.light});self.postMessage({type:'ready'});}
   catch(error){failed=true;self.postMessage({type:'error',message:String(error)});}return;
  }
  if(!world||failed)return;
  if(m.type==='tile'||m.type==='sprite'){
   queue=queue.then(async()=>{try{const asset=m.type==='tile'?await world.bakeTile(m.w,m.index,m.layer,dpr):await world.bakeSprite(m.spec,dpr);self.postMessage({type:'asset',key:m.key,...asset});}catch(error){self.postMessage({type:'assetError',key:m.key,message:String(error)});}});return;
  }
  if(m.type!=='frame')return;
  try{const cv=world.render(m.w,m.h+2*m.pad,m.scroll,m.now,m.bounds,m.fast,m.h);const bitmap=cv.transferToImageBitmap();self.postMessage({type:'frame',bitmap,id:m.id,scroll:m.scroll,w:m.w,h:m.h,pad:m.pad},[bitmap]);}
  catch(error){failed=true;self.postMessage({type:'error',message:String(error)});}
 };
}
