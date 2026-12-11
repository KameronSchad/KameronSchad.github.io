import {createStrings, crankRadius, controlMounts, mountAngle, liftRadiansPerUnit} from './claw-routing.js?v=4';
// The model is baked from the April 30 SolidWorks assembly in its assembly frame. The gripper is posed to match the built machine.
const vertex = `
  attribute vec3 position, normal;
  attribute float strand;
  varying float along;
  uniform vec3 right, up, eye, center, travel, spinAxis, pivot;
  uniform vec2 spin,stretch,mountRotation;
  uniform vec4 mountSeat;
  uniform vec3 paneNormal;
  varying float cutEdge;
  uniform vec2 scale, pan;
  varying vec3 surface, localPoint, face;
  vec3 rotatePart(vec3 v) {
    return v*spin.x + cross(spinAxis,v)*spin.y + spinAxis*dot(spinAxis,v)*(1.-spin.x);
  }
  void main() {
    along = strand;localPoint = position;face = normal;
    cutEdge = length(cross(paneNormal,normal));
    vec3 posed=position;posed.y+=(position.y-stretch.x)*stretch.y;
    vec3 p = rotatePart(posed-pivot) + pivot;
    vec3 n = rotatePart(normal);
    mat2 tilt=mat2(mountRotation.x,mountRotation.y,-mountRotation.y,mountRotation.x);
    p.yz=tilt*(p.yz-mountSeat.xy)+mountSeat.zw;
    n.yz=tilt*n.yz;
    p+=travel-center;
    gl_Position = vec4(dot(p,right)*scale.x + pan.x, dot(p,up)*scale.y + pan.y, -dot(p,eye)*.12, 1.);
    surface = vec3(dot(n,right),dot(n,up),dot(n,eye));
  }`;
const fragment = `
  precision mediump float;
  varying vec3 surface, localPoint, face;
  uniform vec4 color;
  varying float cutEdge;
  varying float along;
  uniform float picking, wood;
  // Continuous long grain on the rails, with finer alternating plies on the sawn edges.
  float grain(vec3 p){
    bool side=abs(face.x)>.7;
    float alongBoard=side?p.z:p.x;
    float across=abs(face.y)>.7?p.z:p.y;
    vec2 knot=vec2((alongBoard-.31)*3.6,(across+.852)*19.);
    float swirl=1./(1.+dot(knot,knot));
    float arc=across*133.+1.35*sin(4.6*alongBoard+across*9.)+.32*sin(alongBoard*13.+across*18.)+4.5*swirl;
    arc+=.42*sin(arc*1.21+.52*sin(alongBoard*22.));
    float bands=sin(arc)+.34*sin(arc*2.03)+.16*sin(arc*5.7);
    float fibers=sin(3.1*arc+sin(8.*alongBoard)+.42*sin(20.*alongBoard+arc*.7));
    return 1.-.083*swirl+.034*bands+.023*fibers-.063*pow(max(0.,sin(arc+.4*bands)),8.);
  }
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
    if(wood>.5)finish*=grain(localPoint);
    // Light catches the narrow machined edges of the transparent sheets.
    gl_FragColor = vec4(mix(finish,vec3(.62,.84,.88),cutEdge),min(1.,color.a*(1.+5.*cutEdge)));
  }`;
const fixedSeat=[0,0,0,0];
const pumpJoint=new Set(['pump','pumpShell','spring']);
const seatRotation=[Math.cos(mountAngle),Math.sin(mountAngle)];
const groups = ['frame','cranks','gantry','winch','claw','enclosure','base','tension'];
// Offsets are in normalized model space. The side cranks move out along their shafts.
const separation={
  'tension-right':[.20,0,0],'tension-left':[-.20,0,0],base:[0,0,0],frame:[0,0,0],
  'cranks-right':[.52,0,0],'cranks-left':[-.52,0,0],gantry:[0,.62,0],truck:[0,.62,0],
  winch:[.38,.85,.16],claw:[0,-.20,.30],'plexiglass-1':[0,0,.42],'plexiglass-2':[.42,0,0],
  'plexiglass-3':[0,0,-.42],'plexiglass-4':[-.42,0,0],'plexiglass top-1':[0,1.26,0]
};
const home = {yaw:-.56, pitch:.29, zoom:1, center:[0,0,0]};
const views = {
  overview:home,frame:{yaw:.54,pitch:.23,zoom:1.06,center:[0,.12,0]},
  enclosure:{yaw:.58,pitch:.39,zoom:.97,center:[0,.15,0]},
  base:{yaw:.22,pitch:.28,zoom:4.13,center:[.334,-.85,.965]},
  tension:{yaw:-1.53,pitch:.43,zoom:5.25,center:[.73,-.808,-.33]},
  gantry:{yaw:.48,pitch:.7,zoom:1.34,center:[0,.63,.02]},
  cranks:{yaw:1.12,pitch:.26,zoom:1.95,center:[.92,-.6,.14]},
  winch:{yaw:.43,pitch:.32,zoom:5.1,center:[.145,.88,.16]},
  claw:{yaw:-.51,pitch:.105,zoom:4.02,center:[.17726,.213,.18]}
};
const blend=(a,b,t)=>a+(b-a)*t;

function between(a,b,t) {
  const arc=Math.atan2(Math.sin(b.yaw-a.yaw),Math.cos(b.yaw-a.yaw));
  return {yaw:a.yaw+arc*t,pitch:blend(a.pitch,b.pitch,t),zoom:Math.exp(blend(Math.log(a.zoom),Math.log(b.zoom),t)),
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
    const joint=p.extras?.joint;
    const mount=pumpJoint.has(joint)?controlMounts.pump:joint==='valve'||joint==='valveShell'?controlMounts.valve:null;
    return {group,joint,mount,wood:p.material===4,paneNormal,spin:p.extras?.drive?p.extras:null,offset:separation[mesh.name]||[0,0,0],truck:mesh.name==='truck',position:attr(p.attributes.POSITION),normal:attr(p.attributes.NORMAL),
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
    u=Object.fromEntries(['right','up','eye','center','scale','pan','color','picking','travel','spinAxis','pivot','spin','paneNormal','wood','stretch','mountSeat','mountRotation'].map(k=>[k,gl.getUniformLocation(program,k)]));
    attrs=['position','normal','strand'].map(k=>gl.getAttribLocation(program,k));
    attrs.slice(0,2).forEach(a=>gl.enableVertexAttribArray(a));
    routing=createStrings(gl);
    meshes=upload(gl,model).concat(routing.meshes);
    gl.enable(gl.DEPTH_TEST);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
    gl.clearColor(0,0,0,0);
  }
  setup();
  let current={...home},selection='overview',cut=0,tween=null,raf=0,drag=null,visible=true,gantryX=0,gantryZ=0,exploded=0;
  let xPosition=0,depthPosition=0,lowering=0;
  // Display-only offsets. Manual coordinates and the schematic never receive a demo pose.
  const rest={x:0,z:0,lift:0,jaw:0,shoe:0,pump:0,valve:0,glass:0};
  const demo={...rest};
  let playing=false,elapsed=0,returning=null,overview=null,hover='';
  function stopDemo(){
    playing=false;
    if(reduced()){Object.assign(demo,rest);returning=null;}
    else if(!returning&&Object.values(demo).some(Boolean))returning={start:performance.now(),pose:{...demo}};
    schedule();
  }
  function demonstrate(now,dt){
    if(reduced()){Object.assign(demo,rest);playing=false;returning=null;return;}
    if(returning){
      const u=Math.min(1,Math.max(0,(now-returning.start)/450)),k=1-u*u*(3-2*u);
      for(const key in demo)demo[key]=returning.pose[key]*k;
      if(u===1)returning=null;
      return;
    }
    if(!playing||cut)return;
    elapsed+=dt;
    const t=Math.max(0,elapsed-450)*.001,pulse=w=>.5-.5*Math.cos(w*t);
    switch(selection){
      case 'gantry': case 'cranks': case 'frame':
        demo.x=((xPosition>-.145?-.46:.46)-xPosition-.145)*pulse(1.36);
        demo.z=((depthPosition>-.076?-.4:.4)-depthPosition-.076)*pulse(1.04);
        break;
      case 'winch':demo.lift=((lowering>.33?.045:.56)-lowering)*pulse(1.75);break;
      case 'tension':demo.shoe=-.106*pulse(1.9);break;
      case 'claw':demo.jaw=.36*pulse(2.08);break;
      case 'base':
        demo.pump=.048*pulse(5.4);demo.valve=-.88*pulse(1.35);demo.jaw=.36*pulse(1.35);break;
      case 'enclosure':demo.glass=.30*(1-exploded)*pulse(1.6);break;
    }
  }
  let orbitGoal=null,lastFrame=0,pan=[0,0];
  function target(){
    const view=selection==='overview'&&overview?overview.view:views[selection], key={cranks:'cranks-right',tension:'tension-right',enclosure:'plexiglass top-1'}[selection]||selection;
    const offset=separation[key]||[0,.36,0];
    const follow=selection==='claw'?[xPosition+demo.x,-lowering-demo.lift,depthPosition+demo.z]:selection==='winch'?[xPosition+demo.x,0,depthPosition+demo.z]:
      selection==='gantry'?[0,0,depthPosition+demo.z]:[0,0,0];
    return {...view,center:view.center.map((v,i)=>v+offset[i]*exploded+follow[i])};
  }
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
    const dx=blend(xPosition+demo.x,gantryX,cut),dz=blend(depthPosition+demo.z,gantryZ,cut),drop=(lowering+demo.lift)*(1-cut);
    function travel(group){
      if(group==='claw')return [dx+.06392,-drop,dz];
      if(group==='winch'||group==='truck')return [dx,0,dz];
      if(group==='gantry')return [0,0,dz];
      return [0,0,0];
    }
    const center=camera.center;
    gl.uniform3fv(u.center,center);
    const fit=camera.zoom/(1+.50*spread);
    // At the end of the cut the top rails fill the same window as the schematic's rails.
    const scale=[blend(.49*fit,.95,cut),blend(.49*fit*w/h,.90,cut)];
    gl.uniform2fv(u.scale,scale);
    routing.update(spread,dx,dz,drop,demo.shoe*(1-cut));
    if(!pick&&onProject&&selection==='overview'&&cut===0){
      onProject((point,group)=>{
        const t=travel(group);
        const [x,y,z]=point.map((v,i)=>v+t[i]+(separation[group]?.[i]||0)*spread-center[i]);
        return [(1+pan[0]+(x*cy-z*sy)*scale[0])/2,(1-pan[1]-(-x*sy*sp+y*cp-z*cy*sp)*scale[1])/2];
      },tween!==null);
    }
    gl.uniform2f(u.pan,pan[0]*(1-cut),blend(pan[1],.073,cut));gl.uniform1f(u.picking,pick?1:0);
    const solid=meshes.filter(m=>m.alpha===1);
    const depth=m=>m.middle.reduce((sum,v,i)=>sum+v*eye[i],0);
    const panes=meshes.filter(m=>m.alpha<1).sort((a,b)=>depth(a)-depth(b));
    gl.disable(gl.BLEND);
    const angles={'cranks-left':-(dx+dz)/crankRadius,'cranks-right':(dx-dz)/crankRadius,
      rail:dz,carriage:-dx,lift:drop};
    // Solve each link from the finger angle and its invariant pin-to-pin length.
    const a=demo.jaw*(1-cut),c=Math.cos(a),sn=Math.sin(a);
    const reach=.04875+.07315*c-.1642*sn;
    const rise=Math.sqrt(.1219**2+.05945**2-reach**2);
    const head=.15305-rise+.07315*sn+.1642*c-.2578;
    const link=Math.atan2(rise,reach)-Math.atan2(.05945,.1219);
    const joints={
      jawL:[a,.00225,.2578,head],jawR:[-a,.22445,.2578,head],
      linkL:[link,.05085,.15305,0],linkR:[-link,.17585,.15305,0],
      head:[0,0,0,head],rod:[0,0,0,0,.293,-head/.026],
      band:[0,0,0,0,.4,-head/.142],shoe:[0,0,0,demo.shoe],
      pump:[0,0,0,-demo.pump],spring:[0,0,0,0,-.777,-demo.pump/.075],
      valve:[demo.valve,.543,-.864,0]
    };
    function part(m){
      const id=groups.indexOf(m.group);gl.uniform1f(u.wood,m.wood?1:0);
      const t=m.flexible?[0,0,0]:travel(m.truck?'truck':m.group);
      const j=joints[m.joint],apart=spread+(m.group==='enclosure'?demo.glass*(1-cut):0);
      const cosine=m.mount?seatRotation[0]:1,sine=m.mount?seatRotation[1]:0;
      gl.uniform2f(u.mountRotation,cosine,sine);
      gl.uniform4fv(u.mountSeat,m.mount||fixedSeat);
      gl.uniform3f(u.travel,m.offset[0]*apart+t[0],m.offset[1]*apart+t[1]+(j?cosine*j[3]*(1-cut):0),m.offset[2]*apart+t[2]+(j?sine*j[3]*(1-cut):0));
      gl.uniform2f(u.stretch,j?.[4]||0,(j?.[5]||0)*(1-cut));
      if(j){
        gl.uniform3f(u.spinAxis,0,0,1);gl.uniform3f(u.pivot,j[1],j[2],0);
        gl.uniform2f(u.spin,Math.cos(j[0]),Math.sin(j[0]));
      }else if(m.spin){
        const a=angles[m.spin.drive]*(m.spin.drive==='lift'?liftRadiansPerUnit:(m.spin.scale??1));
        gl.uniform3fv(u.spinAxis,m.spin.axis);gl.uniform3fv(u.pivot,m.spin.pivot);
        gl.uniform2f(u.spin,Math.cos(a),Math.sin(a));
      }else{
        gl.uniform3f(u.spinAxis,0,0,0);gl.uniform3f(u.pivot,0,0,0);gl.uniform2f(u.spin,1,0);
      }
      const shade=selection==='overview'?(hover===m.group?1.18:1):selection===m.group?1:.83;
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
    const dt=Math.min(60,Math.max(1,time-lastFrame));lastFrame=time;
    demonstrate(time,dt);
    const goal=target();
    if(tween){
      const t=reduced()?1:Math.max(0,Math.min(1,(time-tween.start)/tween.duration));
      const next=between(tween.from,goal,t*t*t*(10+t*(6*t-15)));
      if(tween.grabbed){next.yaw=current.yaw;next.pitch=current.pitch;}
      current=next;
      if(tween.pan)pan=tween.pan.map((v,i)=>blend(v,tween.endPan[i],t*t*(3-2*t)));
      if(t===1)tween=null;
    }else current.center=goal.center;
    if(orbitGoal){
      const k=reduced()?1:1-Math.exp(-dt/67);
      current.yaw=blend(current.yaw,orbitGoal.yaw,k);
      current.pitch=blend(current.pitch,orbitGoal.pitch,k);
      if(Math.hypot(current.yaw-orbitGoal.yaw,current.pitch-orbitGoal.pitch)<.0003)orbitGoal=null;
    }
    draw();if(tween||orbitGoal||returning||(playing&&!cut))schedule();
  }
  function schedule(){if(!raf&&visible&&!document.hidden)raf=requestAnimationFrame(frame);}
  const resize=new ResizeObserver(schedule);resize.observe(canvas);
  function focus(part){
    stopDemo();hover='';
    if(selection==='overview'&&part!=='overview')overview={view:{...current,center:home.center},pan:[...pan]};
    if(selection==='overview'&&part==='overview')overview=null;
    const endPan=part==='overview'&&overview?overview.pan:[0,0];
    playing=part!=='overview'&&!reduced();elapsed=0;
    const view=views[part];
    const changed=selection!==part||Math.abs(current.yaw-view.yaw)+Math.abs(current.pitch-view.pitch)+Math.hypot(...pan)>.0001;
    selection=part;orbitGoal=null;
    if(reduced()||!changed){current=target();tween=null;pan=[...endPan];}
    else tween={from:current,pan,endPan,start:performance.now(),duration:Math.min(1020,650+150*Math.abs(Math.log(views[part].zoom/current.zoom)))};
    schedule();
  }
  function orbit(x,y){
    const to=orbitGoal||current;
    orbitGoal={yaw:to.yaw+x,pitch:Math.min(1.53,Math.max(-.7,to.pitch+y))};
    // Keep the translation and zoom continuous when grabbing a camera in flight.
    if(tween&&!tween.grabbed){tween={from:current,start:performance.now(),duration:360,grabbed:true};}
    schedule();
  }
  canvas.addEventListener('keydown',e=>{
    const delta={ArrowLeft:[-.15,0],ArrowRight:[.15,0],ArrowUp:[0,.12],ArrowDown:[0,-.12]}[e.key];
    if(delta){e.preventDefault();orbit(...delta);}
    if(e.key==='Home'){e.preventDefault();onPick('overview');}
  });
  canvas.addEventListener('pointerdown',e=>{
    if(e.button!==0||!e.isPrimary)return;
    drag={pan:e.shiftKey,x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY,moved:false};
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove',e=>{
    if(!drag||!e.isPrimary)return;
    if(Math.hypot(e.clientX-drag.startX,e.clientY-drag.startY)>4)drag.moved=true;
    if(drag.moved){
      if(drag.pan){
        const limit=v=>Math.max(-.8,Math.min(.8,v));
        if(tween)tween.pan=null;
        pan=[limit(pan[0]+2*(e.clientX-drag.x)/canvas.clientWidth),limit(pan[1]+2*(drag.y-e.clientY)/canvas.clientHeight)];
        schedule();
      }else orbit((drag.x-e.clientX)*.008,(e.clientY-drag.y)*.007);
      drag.x=e.clientX;drag.y=e.clientY;
    }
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
  return {focus,stopDemo,pauseDemo(paused){playing=!paused&&!reduced();schedule();},highlight(key){hover=key;schedule();},redraw:schedule,setPose(x,y,height){
    // Native drawing axes are X across the beam, Z forward and Y vertically up.
    xPosition=x*.006-.145;depthPosition=-y*.006-.076;lowering=height*.0066;schedule();
  },setExploded(value){exploded=value;schedule();},registerCarriage(x,y){
    // Convert the saved schematic carriage (560 × 430) into the top camera's model units.
    gantryX=(x/280-1)/.95-(381.8-329.5)/360;
    gantryZ=(y/215-1+.073)/.90-(-304.7+332.16)/360;
  },setVisible(value){if(value===visible)return;visible=value;if(value)schedule();},setCut(value){if(value===cut)return;cut=value;schedule();}};
}
