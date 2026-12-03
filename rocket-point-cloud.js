/* Original STEP-derived meshes, independent native WebGL point renderer. */
(()=>{
'use strict';
const root=document.getElementById('rocket-morph');if(!root)return;
const canvas=root.querySelector('canvas'),fallback=root.querySelector('[data-morph-fallback]'),stage=root.querySelector('.point-stage'),title=root.querySelector('[data-profile-name]'),stats=root.querySelector('[data-profile-stats]'),status=root.querySelector('[data-point-status]'),toggle=root.querySelector('[data-auto]'),reset=root.querySelector('[data-reset]'),buttons=[...root.querySelectorAll('[data-profile]')];
const names=['blunt','hemisphere','biconic','conic','bowed','elliptical','parabolic','ogive'];
const cdM=[1.630013214977947,.6985770921334058,.7761967690371177,.7761967690371177,.6985770921334058,.6985770921334058,.620957415229694,.6985770921334058],cdC=[.8511438452256808,.45500125855716766,.30543783042798295,.3516602913617792,.3487214962932796,.35360322364701385,.330129324166046,.35621735035476376];
const reduced=()=>document.documentElement.dataset.motion==='reduce'||matchMedia('(prefers-reduced-motion: reduce)').matches;
const BODY=36000,NOSE=18000,COUNT=BODY+NOSE;
let current=7,target=7,auto=!reduced(),visible=true,ready=false,loading=false,started=0,hold=0,last=0,transition=0,angle=.24,pitch=-.18,drag=null,frame=0,version=0;
const meshes=new Map(),clouds=new Map();
const cap=s=>s.charAt(0).toUpperCase()+s.slice(1);
function show(i,j=i){title.textContent=i===j?cap(names[i]):cap(names[i])+' → '+cap(names[j]);stats.textContent=i===j?'Cᴅ '+cdM[i].toFixed(3)+' wind tunnel · '+cdC[i].toFixed(3)+' CFD · 120 mph':'Geometry transition · values shown at tested profiles only';buttons.forEach((b,k)=>b.setAttribute('aria-pressed',String(i===j&&i===k)));toggle.textContent=auto?'Pause autoplay':'Play autoplay';toggle.setAttribute('aria-pressed',String(auto));}
function readGLB(buffer){const d=new DataView(buffer);if(d.getUint32(0,true)!==0x46546c67||d.getUint32(4,true)!==2)throw Error('Not a GLB 2 asset');const len=d.getUint32(12,true);const j=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,20,len)));const bin=20+len+8;
function acc(i){const a=j.accessors[i],v=j.bufferViews[a.bufferView],n={SCALAR:1,VEC3:3}[a.type];if(!n)throw Error('Unsupported accessor');const step={5126:4,5125:4,5123:2,5121:1}[a.componentType];if(!step)throw Error('Unsupported component');const stride=v.byteStride||step*n,offset=bin+(v.byteOffset||0)+(a.byteOffset||0),out=new Float32Array(a.count*n);for(let k=0;k<a.count;k++)for(let x=0;x<n;x++){const p=offset+k*stride+x*step;out[k*n+x]=a.componentType===5126?d.getFloat32(p,true):a.componentType===5125?d.getUint32(p,true):a.componentType===5123?d.getUint16(p,true):d.getUint8(p);}return out;}
function mesh(name){const m=j.meshes.find(x=>x.name===name);if(!m)throw Error('Missing '+name);return m.primitives.map(p=>({pos:acc(p.attributes.POSITION),idx:acc(p.indices)}));}
return {body:mesh('Rocket body'),nose:mesh('Nose cone')};}
function load(i){if(!meshes.has(i)){const p=fetch('../assets/models/rocket/'+names[i]+'.glb?v=2').then(r=>{if(!r.ok)throw Error('Model '+r.status);return r.arrayBuffer();}).then(readGLB);meshes.set(i,p);p.catch(()=>meshes.delete(i));}return meshes.get(i);}
function rand(seed){return()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;};}
function sampleBody(prims,count){const ts=[],cdf=[];let area=0;for(const {pos,idx} of prims)for(let k=0;k<idx.length;k+=3){const a=3*idx[k],b=3*idx[k+1],c=3*idx[k+2];const ux=pos[b]-pos[a],uy=pos[b+1]-pos[a+1],uz=pos[b+2]-pos[a+2],vx=pos[c]-pos[a],vy=pos[c+1]-pos[a+1],vz=pos[c+2]-pos[a+2];const ar=.5*Math.hypot(uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx);if(ar>1e-14){area+=ar;ts.push([pos,a,b,c]);cdf.push(area);}}
if(!area)throw Error('Empty surface');const rng=rand(811),out=new Float32Array(count*3),order=[];let yMin=Infinity,yMax=-Infinity;for(let i=0;i<count;i++){const u=(i+rng())/count*area;let lo=0,hi=cdf.length-1;while(lo<hi){const mid=(lo+hi)>>1;if(cdf[mid]<u)lo=mid+1;else hi=mid;}const [p,a,b,c]=ts[lo],r=Math.sqrt(rng()),s=rng(),w0=1-r,w1=r*(1-s),w2=r*s;for(let q=0;q<3;q++)out[3*i+q]=p[a+q]*w0+p[b+q]*w1+p[c+q]*w2;yMin=Math.min(yMin,out[3*i+1]);yMax=Math.max(yMax,out[3*i+1]);}
return out;}
// Axisymmetric nose exterior: intersect a fixed set of meridian rays with
// the CAD-derived radial envelope. Every point keeps its azimuth and ray
// angle during morphing, rather than matching unrelated random samples.
function sample(prims,count,nose){
 if(!nose)return sampleBody(prims,count);
 const cx=-.0054032,base=.0889,rows=new Map();let top=base;
 for(const {pos} of prims)for(let i=0;i<pos.length;i+=3){const y=pos[i+1],rad=Math.hypot(pos[i]-cx,pos[i+2]);if(y<base-.00001)continue;const k=Math.round(y*1e6);rows.set(k,Math.max(rows.get(k)||0,rad));top=Math.max(top,y);}
 const profile=[[base,.0111125],...[...rows].sort((a,b)=>a[0]-b[0]).map(([y,r])=>[y/1e6,r]).filter(([y])=>y>base+.000001),[top,0]];
 const rng=rand(137),out=new Float32Array(count*3);
 for(let i=0;i<count;i++){
  const az=2*Math.PI*rng(),theta=(Math.PI/2)*Math.pow(rng(),.75),dy=Math.sin(theta),dr=Math.cos(theta);let far=0;
  for(let k=1;k<profile.length;k++){const [y1,r1]=profile[k-1],[y2,r2]=profile[k];const y=y1-base,ey=y2-y1,er=r2-r1,det=dr*ey-dy*er;if(Math.abs(det)<1e-12)continue;const t=(r1*ey-y*er)/det,u=(dy*r1-dr*y)/det;if(t>=0&&u>=-1e-5&&u<=1.00001)far=Math.max(far,t);}
  const rad=far*dr;out[i*3]=cx+rad*Math.cos(az);out[i*3+1]=base+far*dy;out[i*3+2]=rad*Math.sin(az);
 }
 return out;
}
async function getNose(i){if(!clouds.has(i)){const p=load(i).then(m=>sample(m.nose,NOSE,true));clouds.set(i,p);p.catch(()=>clouds.delete(i));}return clouds.get(i);}
const gl=canvas.getContext('webgl',{alpha:true,antialias:false,premultipliedAlpha:false});
let program,bufA,bufB,locA,locB,uniforms,body,from,to;
function shader(type,source){const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s;}
function initGL(){const vertex=shader(gl.VERTEX_SHADER,'attribute vec3 a; attribute vec3 b; uniform float mixT; uniform float yaw; uniform float pitch; uniform float aspect; uniform float pixelRatio; varying float glow; void main(){vec3 q=mix(a,b,mixT); vec3 p=vec3(0.0778-q.y,q.z,q.x+0.002); float c=cos(yaw),s=sin(yaw); p=vec3(c*p.x+s*p.z,p.y,-s*p.x+c*p.z); c=cos(pitch);s=sin(pitch);p=vec3(p.x,c*p.y-s*p.z,s*p.y+c*p.z); float fit=min(10.6,24.0/aspect); gl_Position=vec4(p.x*fit,p.y*fit*aspect,p.z*3.0,1.0); float rnd=fract(sin(dot(q,vec3(12345.3,38764.1,9581.1)))*43758.5453);glow=clamp(.54+p.z*7.0+rnd*.42,.22,1.0);gl_PointSize=pixelRatio*(.72+glow*.66); }');
const fragment=shader(gl.FRAGMENT_SHADER,'precision mediump float;varying float glow;void main(){vec2 d=gl_PointCoord-vec2(.5);float r=dot(d,d);if(r>.25)discard;float a=(1.0-smoothstep(.10,.25,r))*(.36+glow*.53);vec3 color=mix(vec3(.25,.65,.68),vec3(.85,1.,.97),glow);gl_FragColor=vec4(color,a);}');
program=gl.createProgram();gl.attachShader(program,vertex);gl.attachShader(program,fragment);gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));gl.useProgram(program);bufA=gl.createBuffer();bufB=gl.createBuffer();locA=gl.getAttribLocation(program,'a');locB=gl.getAttribLocation(program,'b');uniforms=Object.fromEntries(['mixT','yaw','pitch','aspect','pixelRatio'].map(n=>[n,gl.getUniformLocation(program,n)]));gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.disable(gl.DEPTH_TEST);gl.clearColor(0,0,0,0);}
function upload(a,b){for(const [buffer,loc,nose] of [[bufA,locA,a],[bufB,locB,b]]){const p=new Float32Array(COUNT*3);p.set(body);p.set(nose,BODY*3);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,p,gl.STATIC_DRAW);gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,3,gl.FLOAT,false,0,0);}}
function render(){if(!ready||!visible)return;const rect=stage.getBoundingClientRect(),dpr=Math.min(2,devicePixelRatio||1),w=Math.max(1,Math.round(rect.width*dpr)),h=Math.max(1,Math.round(rect.height*dpr));if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}gl.viewport(0,0,w,h);gl.clear(gl.COLOR_BUFFER_BIT);gl.useProgram(program);gl.uniform1f(uniforms.mixT,transition);gl.uniform1f(uniforms.yaw,angle);gl.uniform1f(uniforms.pitch,pitch);gl.uniform1f(uniforms.aspect,w/h);gl.uniform1f(uniforms.pixelRatio,dpr);gl.drawArrays(gl.POINTS,0,COUNT);}
function preload(i){getNose(i).catch(()=>{});}
async function choose(i){if(i===target&&(!ready||loading||current!==target))return;const v=++version;target=i;loading=true;status.textContent='Loading '+cap(names[i])+' mesh…';try{const cloud=await getNose(i);if(v!==version)return;if(!ready)return;if(current===i&&transition===0){loading=false;status.textContent=COUNT.toLocaleString()+' surface points · original CAD';return;}if(transition>0&&from&&to){const mid=new Float32Array(from.length);for(let k=0;k<mid.length;k++)mid[k]=from[k]+(to[k]-from[k])*transition;from=mid;}else from=to;to=cloud;upload(from,to);transition=0;started=performance.now();loading=false;show(current,i);status.textContent=COUNT.toLocaleString()+' surface points · original CAD';if(reduced()){transition=1;finish();render();}preload((i+1)%names.length);request();}catch{if(v===version){loading=false;target=current;status.textContent='Selected mesh unavailable; showing current profile.';hold=performance.now();}}}
function finish(){current=target;transition=0;from=to;upload(to,to);started=0;hold=performance.now();show(current);}
function tick(now){frame=0;if(!visible||document.hidden||!ready)return;const dt=Math.min(32,now-(last||now));last=now;if(auto&&!reduced()&&!drag)angle+=dt*.00013;if(started&&!loading){const t=Math.min(1,(now-started)/1450);transition=t*t*(3-2*t);if(t===1)finish();}if(auto&&!loading&&!started&&now-hold>1750)choose((current+1)%names.length);render();if(auto||started||drag||loading)request();}
function request(){if(!frame&&visible&&!document.hidden)frame=requestAnimationFrame(tick);}
function fallbackShow(i){current=target=i;fallback.src='../assets/rocket-static-'+names[i]+'.webp';show(i);status.textContent='3D renderer unavailable · original CAD preview';}
let fallbackTimer=0,failed=false;function fallbackRun(){clearInterval(fallbackTimer);if(failed&&auto&&!reduced()&&visible)fallbackTimer=setInterval(()=>fallbackShow((current+1)%names.length),2500);}
buttons.forEach((b,i)=>b.addEventListener('click',()=>{auto=false;toggle.textContent='Play autoplay';toggle.setAttribute('aria-pressed','false');if(ready){choose(i);request();}else{fallbackShow(i);fallbackRun();}}));
toggle.addEventListener('click',()=>{auto=!auto;toggle.textContent=auto?'Pause autoplay':'Play autoplay';toggle.setAttribute('aria-pressed',String(auto));hold=performance.now();if(ready)request();else fallbackRun();});
reset.addEventListener('click',()=>{angle=.24;pitch=-.18;render();});
canvas.addEventListener('pointerdown',e=>{drag={x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId);canvas.style.cursor='grabbing';request();});
canvas.addEventListener('pointermove',e=>{if(!drag)return;angle+=(e.clientX-drag.x)*.008;pitch=Math.max(-1.35,Math.min(1.35,pitch+(e.clientY-drag.y)*.007));drag={x:e.clientX,y:e.clientY};render();});
for(const event of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(event,()=>{drag=null;canvas.style.cursor='grab';});
canvas.addEventListener('keydown',e=>{const d={ArrowLeft:[-.1,0],ArrowRight:[.1,0],ArrowUp:[0,-.1],ArrowDown:[0,.1]}[e.key];if(!d)return;e.preventDefault();angle+=d[0];pitch=Math.max(-1.35,Math.min(1.35,pitch+d[1]));render();});
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();ready=false;failed=true;canvas.hidden=true;fallback.hidden=false;fallbackShow(current);fallbackRun();});
if('IntersectionObserver'in window)new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;if(visible){hold=performance.now();request();if(!ready)fallbackRun();}else{cancelAnimationFrame(frame);frame=0;clearInterval(fallbackTimer);}}, {rootMargin:'100px'}).observe(root);
new ResizeObserver(()=>{if(ready)render();}).observe(stage);
document.addEventListener('visibilitychange',()=>{if(document.hidden){cancelAnimationFrame(frame);frame=0;clearInterval(fallbackTimer);}else if(ready){hold=performance.now();request();}else fallbackRun();});
const motion=matchMedia('(prefers-reduced-motion: reduce)');motion.addEventListener('change',()=>{if(reduced()){auto=false;show(current,target);if(ready&&started){transition=1;finish();render();}else fallbackRun();}});
show(current);if(!gl){failed=true;fallbackShow(current);fallbackRun();return;}
(async()=>{try{initGL();const initial=current,model=await load(initial);body=sample(model.body,BODY,false);const selected=current;from=to=selected===initial?sample(model.nose,NOSE,true):await getNose(selected);clouds.set(selected,Promise.resolve(to));upload(to,to);ready=true;canvas.hidden=false;fallback.hidden=true;status.textContent=COUNT.toLocaleString()+' surface points · original CAD';hold=performance.now();show(current);render();preload((current+1)%names.length);request();}catch(e){console.warn('Rocket point cloud:',e);failed=true;fallbackShow(current);fallbackRun();}})();
})();