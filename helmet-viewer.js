/* Local WebGL viewer for the original STEP-derived helmet adapter mesh. */
(()=>{
'use strict';
const root=document.querySelector('[data-helmet-viewer]');if(!root)return;
const canvas=root.querySelector('canvas'),poster=root.querySelector('.helmet-poster'),load=root.querySelector('[data-helmet-load]'),reset=root.querySelector('[data-helmet-reset]'),minus=root.querySelector('[data-helmet-zoom-out]'),plus=root.querySelector('[data-helmet-zoom-in]'),status=root.querySelector('[data-helmet-status]');
let gl,program,mesh=[],uniform={},yaw=.65,pitch=-.34,zoom=1,ready=false,drag=null;
function readGLB(buffer){
 const d=new DataView(buffer);if(d.getUint32(0,true)!==0x46546c67||d.getUint32(4,true)!==2)throw Error('GLB version');
 const n=d.getUint32(12,true),j=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,20,n))),bin=28+n;
 function acc(i){const a=j.accessors[i],v=j.bufferViews[a.bufferView],size={SCALAR:1,VEC3:3}[a.type],step={5126:4,5125:4,5123:2,5121:1}[a.componentType],stride=v.byteStride||step*size,offset=bin+(v.byteOffset||0)+(a.byteOffset||0);if(!size||!step)throw Error('accessor');const out=new Float32Array(a.count*size);for(let k=0;k<a.count;k++)for(let x=0;x<size;x++){const pos=offset+k*stride+x*step;out[k*size+x]=a.componentType===5126?d.getFloat32(pos,true):a.componentType===5125?d.getUint32(pos,true):a.componentType===5123?d.getUint16(pos,true):d.getUint8(pos);}return out;}
 const all=[];for(const m of j.meshes)for(const p of m.primitives){const v=acc(p.attributes.POSITION),n=acc(p.attributes.NORMAL),i=acc(p.indices),data=new Float32Array(i.length*6);for(let k=0;k<i.length;k++){data.set(v.subarray(i[k]*3,i[k]*3+3),k*6);data.set(n.subarray(i[k]*3,i[k]*3+3),k*6+3);}all.push(data);}return all;
}
function shader(type,src){const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s}
function init(data){
 gl=canvas.getContext('webgl',{antialias:true,alpha:true,premultipliedAlpha:false});if(!gl)throw Error('WebGL unavailable');
 const vs=shader(gl.VERTEX_SHADER,'attribute vec3 position;attribute vec3 normal;uniform float yaw,pitch,zoom,aspect;varying vec3 n;vec3 rot(vec3 p){float c=cos(yaw),s=sin(yaw);p=vec3(c*p.x+s*p.z,p.y,-s*p.x+c*p.z);c=cos(pitch);s=sin(pitch);return vec3(p.x,c*p.y-s*p.z,s*p.y+c*p.z);}void main(){vec3 p=rot(position*28.0*zoom);float f=min(1.0,aspect);gl_Position=vec4(p.x*f/aspect,p.y*f,-p.z*.35,1.0);n=rot(normal);}');
 const fs=shader(gl.FRAGMENT_SHADER,'precision mediump float;varying vec3 n;uniform float lightTheme;void main(){vec3 nn=normalize(n);float key=max(dot(nn,normalize(vec3(-.4,.7,1.))),0.);float fill=max(dot(nn,normalize(vec3(.7,-.25,.6))),0.);float k=.32+.52*key+.16*fill;vec3 base=mix(vec3(.73,.79,.83),vec3(.39,.46,.51),lightTheme);gl_FragColor=vec4(base*k+vec3(.07),1.0);}');
 program=gl.createProgram();gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));gl.useProgram(program);
 for(const name of ['yaw','pitch','zoom','aspect','lightTheme'])uniform[name]=gl.getUniformLocation(program,name);
 const p=gl.getAttribLocation(program,'position'),n=gl.getAttribLocation(program,'normal');
 mesh=data.map(a=>{const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,a,gl.STATIC_DRAW);return {b,count:a.length/6,p,n}});
 gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.clearColor(0,0,0,0);
}
function render(){if(!ready)return;const rect=root.getBoundingClientRect(),dpr=Math.min(2,devicePixelRatio||1),w=Math.max(1,Math.round(rect.width*dpr)),h=Math.max(1,Math.round(rect.height*dpr));if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}gl.viewport(0,0,w,h);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.useProgram(program);gl.uniform1f(uniform.yaw,yaw);gl.uniform1f(uniform.pitch,pitch);gl.uniform1f(uniform.zoom,zoom);gl.uniform1f(uniform.aspect,w/h);gl.uniform1f(uniform.lightTheme,document.documentElement.dataset.theme==='light'?1:0);for(const m of mesh){gl.bindBuffer(gl.ARRAY_BUFFER,m.b);gl.enableVertexAttribArray(m.p);gl.vertexAttribPointer(m.p,3,gl.FLOAT,false,24,0);gl.enableVertexAttribArray(m.n);gl.vertexAttribPointer(m.n,3,gl.FLOAT,false,24,12);gl.drawArrays(gl.TRIANGLES,0,m.count);}}
function zoomBy(f){zoom=Math.max(.55,Math.min(2.6,zoom*f));render();}
load.addEventListener('click',async()=>{if(ready)return;load.disabled=true;status.textContent='Loading CAD…';try{const res=await fetch(root.dataset.src);if(!res.ok)throw Error('CAD file '+res.status);const data=readGLB(await res.arrayBuffer());init(data);ready=true;root.dataset.viewerReady='true';canvas.hidden=false;poster.hidden=true;load.hidden=true;reset.hidden=minus.hidden=plus.hidden=false;status.textContent='Drag to rotate · + / − to zoom';render();canvas.focus({preventScroll:true});}catch(e){status.textContent='Interactive model unavailable. The CAD image is shown instead.';load.disabled=false;console.warn('Helmet viewer:',e);}});
reset.addEventListener('click',()=>{yaw=.65;pitch=-.34;zoom=1;render();});minus.addEventListener('click',()=>zoomBy(1/1.15));plus.addEventListener('click',()=>zoomBy(1.15));
canvas.addEventListener('pointerdown',e=>{if(!ready)return;drag={x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId);});
canvas.addEventListener('pointermove',e=>{if(!drag)return;yaw+=(e.clientX-drag.x)*.009;pitch=Math.max(-1.45,Math.min(1.45,pitch+(e.clientY-drag.y)*.009));drag={x:e.clientX,y:e.clientY};render();});
for(const e of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(e,()=>drag=null);
canvas.addEventListener('keydown',e=>{const d={ArrowLeft:[-.1,0],ArrowRight:[.1,0],ArrowUp:[0,-.1],ArrowDown:[0,.1]}[e.key];if(d){e.preventDefault();yaw+=d[0];pitch=Math.max(-1.45,Math.min(1.45,pitch+d[1]));render();}else if(e.key==='+'||e.key==='='){e.preventDefault();zoomBy(1.15);}else if(e.key==='-'){e.preventDefault();zoomBy(1/1.15);}});
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();ready=false;root.dataset.viewerReady='false';canvas.hidden=true;poster.hidden=false;load.hidden=false;load.disabled=false;reset.hidden=minus.hidden=plus.hidden=true;status.textContent='Graphics context lost. Load the model again to retry.';});
new ResizeObserver(render).observe(root);new MutationObserver(render).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
})();
