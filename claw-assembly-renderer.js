import {createStrings, crankRadius} from './claw-routing.js';
// The model is baked from the April 30 SolidWorks assembly in its assembly frame. The gripper is posed to match the built machine.
const vertex = `
  attribute vec3 position, normal;
  attribute float strand;
  varying float along;
  uniform vec3 right, up, eye, center, travel, spinAxis, pivot;
  uniform vec2 spin;
  uniform vec3 paneNormal;
  varying float cutEdge;
  uniform vec2 scale, pan;
  varying vec3 surface;
  vec3 rotatePart(vec3 v) {
    return v*spin.x + cross(spinAxis,v)*spin.y + spinAxis*dot(spinAxis,v)*(1.-spin.x);
  }
  void main() {
    along = strand;
    cutEdge = length(cross(paneNormal,normal));
    vec3 p = rotatePart(position-pivot) + pivot + travel - center;
    vec3 n = rotatePart(normal);
    gl_Position = vec4(dot(p,right)*scale.x + pan.x, dot(p,up)*scale.y + pan.y, -dot(p,eye)*.12, 1.);
    surface = vec3(dot(n,right),dot(n,up),dot(n,eye));
  }`;
const fragment = `
  precision mediump float;
  varying vec3 surface;
  uniform vec4 color;
  varying float cutEdge;
  varying float along;
  uniform float picking;
  void main() {
    if (picking > .5) { gl_FragColor = color; return; }
    vec3 n = normalize(surface);
    if (n.z < 0.) n = -n;
    float key = max(dot(n,normalize(vec3(-.45,.72,.7))),0.);
    float rim = pow(1.-abs(n.z),3.);
    float highlight = pow(max(dot(n,normalize(vec3(-.28,.46,.84))),0.),28.);
    // A light tracer in the braid travels with the line as the crank takes it up.
    float braid = smoothstep(.76,.88,fract(along));
    vec3 finish = mix(color.rgb,vec3(.96,.94,.83),.72*braid)*(.57+.55*key)
      +vec3(.11,.14,.16)*rim+vec3(.102)*highlight;
    // Light catches the narrow machined edges of the transparent sheets.
    gl_FragColor = vec4(mix(finish,vec3(.62,.84,.88),cutEdge),min(1.,color.a*(1.+5.*cutEdge)));
  }`;
const groups = ['frame','cranks','gantry','winch','claw','enclosure','base','tension'];
// Offsets are in normalized model space. The side cranks move out along their shafts.
const separation={
  'tension-right':[.20,0,0],'tension-left':[-.20,0,0],base:[0,0,0],frame:[0,0,0],
  'cranks-right':[.52,0,0],'cranks-left':[-.52,0,0],gantry:[0,.62,0],truck:[0,.62,0],
  winch:[.38,.85,.16],claw:[0,-.20,.30],'plexiglass-1':[0,0,.42],'plexiglass-2':[.42,0,0],
  'plexiglass-3':[0,0,-.42],'plexiglass-4':[-.42,0,0],'plexiglass top-1':[0,1.26,0]
};
const home = {yaw:.62, pitch:.31, zoom:1, center:[0,0,0]};
const views = {
  overview:home,frame:{yaw:.54,pitch:.23,zoom:1.06,center:[0,.12,0]},
  enclosure:{yaw:.58,pitch:.39,zoom:.97,center:[0,.15,0]},
  base:{yaw:.41,pitch:.50,zoom:1.35,center:[0,-.72,.13]},
  tension:{yaw:1.46,pitch:.86,zoom:2.25,center:[.78,-.8,-.33]},
  gantry:{yaw:.48,pitch:.7,zoom:1.34,center:[0,.63,.02]},
  cranks:{yaw:1.12,pitch:.26,zoom:1.95,center:[.92,-.6,.14]},
  winch:{yaw:.74,pitch:.38,zoom:3.0,center:[.12,.78,.12]},
  claw:{yaw:.29,pitch:.11,zoom:3.40,center:[.11,.17,.17]}
};
const blend=(a,b,t)=>a+(b-a)*t;
const smooth=t=>t*t*(3-2*t);
function between(a,b,t) {
  const arc=Math.atan2(Math.sin(b.yaw-a.yaw),Math.cos(b.yaw-a.yaw));
  return {yaw:a.yaw+arc*t,pitch:blend(a.pitch,b.pitch,t),zoom:blend(a.zoom,b.zoom,t),
    center:a.center.map((x,i)=>blend(x,b.center[i],t))};
}

function upload(gl,buffer) {
  const data=new DataView(buffer);
  if(data.getUint32(0,true)!==0x46546c67) throw Error('Invalid model');
  const jsonSize=data.getUint32(12,true);
  const doc=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,20,jsonSize)));
  const bin=28+jsonSize;
  const buffers=doc.bufferViews.map(v=>{
    const b=gl.createBuffer(); gl.bindBuffer(v.target,b);
    gl.bufferData(v.target,new Uint8Array(buffer,bin+v.byteOffset,v.byteLength),gl.STATIC_DRAW);
    return b;
  });
  return doc.meshes.flatMap(mesh=>mesh.primitives.map(p=>{
    const attr=id=>{const a=doc.accessors[id];return {buffer:buffers[a.bufferView],count:a.count,type:a.componentType,normalized:!!a.normalized,stride:doc.bufferViews[a.bufferView].byteStride||0};};
    const pos=doc.accessors[p.attributes.POSITION];
    const mat=doc.materials[p.material].pbrMetallicRoughness.baseColorFactor;
    const group=mesh.name.startsWith('plexiglass')?'enclosure':mesh.name.startsWith('tension-')?'tension':mesh.name.startsWith('cranks-')?'cranks':mesh.name==='truck'?'gantry':mesh.name;
    const paneNormal=[0,0,0];
    if(mat[3]<1){
      const extent=pos.max.map((v,i)=>v-pos.min[i]);
      paneNormal[extent.indexOf(Math.min(...extent))]=1;
    }
    return {group,paneNormal,spin:p.extras?.drive?p.extras:null,offset:separation[mesh.name]||[0,0,0],truck:mesh.name==='truck',position:attr(p.attributes.POSITION),normal:attr(p.attributes.NORMAL),
      index:attr(p.indices),rgb:mat.slice(0,3).map(v=>Math.pow(v,1/2.2)),alpha:mat[3],
      middle:pos.min.map((v,i)=>(v+pos.max[i])/2)};
  }));
}

export async function createAssembly(canvas,url,onPick,reduced,onProject) {
  const response=await fetch(url);
  if(!response.ok) throw Error('Assembly download failed');
  const bytes=await response.arrayBuffer();
  // Also accept hosts that transparently serve an already-decoded gzip resource.
  const packed=new Uint8Array(bytes)[0]===0x1f;
  const model=packed?await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer():bytes;
  const gl=canvas.getContext('webgl',{alpha:true,antialias:true,premultipliedAlpha:false});
  if(!gl) throw Error('WebGL unavailable');
  let meshes,program,u,attrs,routing;
  function setup(){
    program=gl.createProgram();
    for(const [type,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
      const s=gl.createShader(type); gl.shaderSource(s,source); gl.compileShader(s);
      if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)) throw Error('Viewer shader failed');
      gl.attachShader(program,s); gl.deleteShader(s);
    }
    gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error('Viewer program failed');
    gl.useProgram(program);
    u=Object.fromEntries(['right','up','eye','center','scale','pan','color','picking','travel','spinAxis','pivot','spin','paneNormal'].map(k=>[k,gl.getUniformLocation(program,k)]));
    attrs=['position','normal','strand'].map(k=>gl.getAttribLocation(program,k));
    attrs.slice(0,2).forEach(a=>gl.enableVertexAttribArray(a));
    routing=createStrings(gl);
    meshes=upload(gl,model).concat(routing.meshes);
    gl.enable(gl.DEPTH_TEST);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
    gl.clearColor(0,0,0,0);
  }
  setup();
  let current=home,selection='overview',cut=0,tween=null,raf=0,drag=null,visible=true,gantryX=0,gantryZ=0,exploded=0;
  let xPosition=0,depthPosition=0,lowering=0;
  function draw(pick=false){
    if(gl.isContextLost()||!canvas.clientWidth)return;
    const dpr=Math.min(window.devicePixelRatio||1,1.75);
    const w=Math.round(canvas.clientWidth*dpr),h=Math.round(canvas.clientHeight*dpr);
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
    gl.viewport(0,0,w,h);gl.depthMask(true);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    const camera=between(current,{yaw:0,pitch:Math.PI/2,zoom:1,center:[0,0,0]},cut);
    const cp=Math.cos(camera.pitch),sp=Math.sin(camera.pitch),cy=Math.cos(camera.yaw),sy=Math.sin(camera.yaw);
    const eye=[sy*cp,sp,cy*cp];
    gl.uniform3fv(u.right,[cy,0,-sy]);gl.uniform3fv(u.up,[-sy*sp,cp,-cy*sp]);gl.uniform3fv(u.eye,eye);
    const spread=exploded*(1-cut);
    const focusOffset=separation[{cranks:'cranks-right',tension:'tension-right',enclosure:'plexiglass top-1'}[selection]||selection]||[0,.36,0];
    const dx=blend(xPosition,gantryX,cut),dz=blend(depthPosition,gantryZ,cut),drop=lowering*(1-cut);
    function travel(group){
      if(group==='claw')return [dx,-drop,dz];
      if(group==='winch'||group==='truck')return [dx,0,dz];
      if(group==='gantry')return [0,0,dz];
      return [0,0,0];
    }
    const follow=travel(selection);
    const center=camera.center.map((v,i)=>v+focusOffset[i]*spread+follow[i]*(1-cut));
    gl.uniform3fv(u.center,center);
    const fit=camera.zoom/(1+.50*spread);
    // At the end of the cut the top rails fill the same window as the schematic's rails.
    const scale=[blend(.49*fit,.95,cut),blend(.49*fit*w/h,.90,cut)];
    gl.uniform2fv(u.scale,scale);
    routing.update(spread,dx,dz,drop);
    if(!pick&&onProject&&selection==='overview'&&cut===0){
      onProject((point,group)=>{
        const t=travel(group);
        const [x,y,z]=point.map((v,i)=>v+t[i]+(separation[group]?.[i]||0)*spread-center[i]);
        return [(1+(x*cy-z*sy)*scale[0])/2,(1-(-x*sy*sp+y*cp-z*cy*sp)*scale[1])/2];
      });
    }
    gl.uniform2f(u.pan,0,blend(0,.073,cut));gl.uniform1f(u.picking,pick?1:0);
    const solid=meshes.filter(m=>m.alpha===1);
    const depth=m=>m.middle.reduce((sum,v,i)=>sum+v*eye[i],0);
    const panes=meshes.filter(m=>m.alpha<1).sort((a,b)=>depth(a)-depth(b));
    gl.disable(gl.BLEND);
    const angles={'cranks-left':-(dx+dz)/crankRadius,'cranks-right':(dx-dz)/crankRadius,
      rail:dz,carriage:-dx,lift:drop};
    function part(m){
      const id=groups.indexOf(m.group);
      const t=m.flexible?[0,0,0]:travel(m.truck?'truck':m.group);
      gl.uniform3f(u.travel,m.offset[0]*spread+t[0],m.offset[1]*spread+t[1],m.offset[2]*spread+t[2]);
      if(m.spin){
        const a=angles[m.spin.drive]*(m.spin.scale??1);
        gl.uniform3fv(u.spinAxis,m.spin.axis);gl.uniform3fv(u.pivot,m.spin.pivot);
        gl.uniform2f(u.spin,Math.cos(a),Math.sin(a));
      }else{
        gl.uniform3f(u.spinAxis,0,0,0);gl.uniform3f(u.pivot,0,0,0);gl.uniform2f(u.spin,1,0);
      }
      const shade=selection==='overview'||selection===m.group?1:.83;
      if(pick)gl.uniform4f(u.color,(id+1)/255,0,0,1);
      else{
        const glassOpacity=selection==='enclosure'?.92:selection==='overview'?.52:.12;
        const alpha=m.alpha===1?1:m.alpha*glassOpacity*(1-cut);
        gl.uniform4f(u.color,...m.rgb.map(c=>c*shade),alpha);
      }
      for(const [i,key] of ['position','normal'].entries()){
        const a=m[key];gl.bindBuffer(gl.ARRAY_BUFFER,a.buffer);gl.vertexAttribPointer(attrs[i],3,a.type,a.normalized,a.stride,0);
      }
      if(m.strand){
        gl.enableVertexAttribArray(attrs[2]);
        gl.bindBuffer(gl.ARRAY_BUFFER,m.strand);
        gl.vertexAttribPointer(attrs[2],1,gl.FLOAT,false,0,0);
      }
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,m.index.buffer);gl.drawElements(gl.TRIANGLES,m.index.count,m.index.type,0);
      if(m.strand)gl.disableVertexAttribArray(attrs[2]);
    }
    gl.uniform3f(u.paneNormal,0,0,0);
    solid.forEach(part);
    if(!pick && cut<1){gl.enable(gl.BLEND);gl.depthMask(false);panes.forEach(m=>{gl.uniform3fv(u.paneNormal,m.paneNormal);part(m);});gl.depthMask(true);gl.disable(gl.BLEND);}
  }
  function frame(time){
    raf=0;if(!visible||document.hidden)return;
    if(tween){
      const t=Math.min(1,(time-tween.start)/330);
      current=between(tween.from,tween.to,smooth(t));
      if(t===1)tween=null;
    }
    draw();if(tween)schedule();
  }
  function schedule(){if(!raf&&visible&&!document.hidden)raf=requestAnimationFrame(frame);}
  const resize=new ResizeObserver(schedule);resize.observe(canvas);
  function focus(part){
    selection=part;
    if(reduced()){current=views[part];tween=null;}
    else tween={from:current,to:views[part],start:performance.now()};
    schedule();
  }
  function orbit(x,y){tween=null;current={...current,yaw:current.yaw+x,pitch:Math.min(1.53,Math.max(-.7,current.pitch+y))};schedule();}
  canvas.addEventListener('keydown',e=>{
    const delta={ArrowLeft:[-.15,0],ArrowRight:[.15,0],ArrowUp:[0,.12],ArrowDown:[0,-.12]}[e.key];
    if(delta){e.preventDefault();orbit(...delta);}
    if(e.key==='Home'){e.preventDefault();onPick('overview');}
  });
  canvas.addEventListener('pointerdown',e=>{
    if(e.button!==0||!e.isPrimary)return;
    drag={x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY,moved:false};
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove',e=>{
    if(!drag||!e.isPrimary)return;
    if(Math.hypot(e.clientX-drag.startX,e.clientY-drag.startY)>4)drag.moved=true;
    if(drag.moved){orbit((drag.x-e.clientX)*.009,(e.clientY-drag.y)*.008);drag.x=e.clientX;drag.y=e.clientY;}
  });
  canvas.addEventListener('pointerup',e=>{
    if(!drag||!e.isPrimary)return;
    if(!drag.moved){
      draw(true);const box=canvas.getBoundingClientRect(),pixel=new Uint8Array(4);
      gl.readPixels(Math.floor((e.clientX-box.left)*canvas.width/box.width),canvas.height-1-Math.floor((e.clientY-box.top)*canvas.height/box.height),1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);
      draw();if(groups[pixel[0]-1])onPick(groups[pixel[0]-1]);
    }
    drag=null;
  });
  for(const event of ['pointercancel','lostpointercapture'])canvas.addEventListener(event,()=>{drag=null;});
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();canvas.hidden=true;});
  canvas.addEventListener('webglcontextrestored',()=>{setup();canvas.hidden=false;schedule();});
  document.addEventListener('visibilitychange',schedule);
  return {focus,redraw:schedule,setPose(x,y,height){
    // Native drawing axes are X across the beam, Z forward and Y vertically up.
    xPosition=x*.006-.145;depthPosition=-y*.006-.076;lowering=height*.0066;schedule();
  },setExploded(value){exploded=value;schedule();},registerCarriage(x,y){
    // Convert the saved schematic carriage (560 × 430) into the top camera's model units.
    gantryX=(x/280-1)/.95-(381.8-329.5)/360;
    gantryZ=(y/215-1+.073)/.90-(-304.7+332.16)/360;
  },setVisible(value){if(value===visible)return;visible=value;if(value)schedule();},setCut(value){if(value===cut)return;cut=value;schedule();}};
}
