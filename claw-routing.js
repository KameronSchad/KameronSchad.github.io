// Coordinates use the April 30 assembly frame. Z in CAD runs toward the front panel.
export const crankRadius=.076;
const add=(a,b)=>a.map((v,i)=>v+b[i]);
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
// Tangent fillets preserve straight free spans. Keep a fixed sample count for GPU buffer reuse.
function fair(points,radius){
  const out=[points[0]];
  for(let j=1;j<points.length-1;j++){
    const a=points[j-1],b=points[j],c=points[j+1],ab=distance(a,b),bc=distance(b,c);
    const r=Math.min(radius,.46*ab,.46*bc);
    const l=b.map((v,i)=>v+(a[i]-v)*r/(ab||1)),h=b.map((v,i)=>v+(c[i]-v)*r/(bc||1));
    for(let k=0;k<=8;k++){
      const t=k/8,u=1-t;
      out.push(b.map((v,i)=>u*u*l[i]+2*u*t*v+t*t*h[i]));
    }
  }
  out.push(points.at(-1));return out;
}
function driveRun(side,spread,dx,dz,slide){
  const beam=.0763+dz,beamRise=.62*spread,rail=.937+side*.0033;
  const spool=(.733+.52*spread)*side,tension=(.70972+.20*spread)*side;
  const near=side*.7835,far=side*.8105,rearZ=-.817,guideRadius=.0143;
  const level=(x,z)=>[x,rail,z];
  const top=(x,z)=>[x,rail+.62*spread,z];
  // Both ends tie to the front motor plate. Each has its own height and knot.
  const tie=(hand,upper)=>[.1453+dx+hand*.0722+.38*spread,
    (upper?.947:.900)+.85*spread,beam+(upper?.099:.085)+.16*spread];
  const quarter=(x,z,hand,start,stop,moving)=>Array.from({length:13},(_,i)=>{
    const a=start+(stop-start)*i/12;
    return (moving?top:level)(x+hand*guideRadius*Math.cos(a),z+guideRadius*Math.sin(a));
  });
  const tiedEnd=(hand,upper)=>{
    const [x,y,z]=tie(hand,upper);
    return [[x-hand*.006,y-.012,z+.004],[x+hand*.003,y-.005,z+.004],
      [x+hand*.004,y+.002,z],[x,y+.004,z-.003],[x-hand*.003,y,z-.003],[x,y-.001,z]];
  };
  // The two saved CAD guide seats on the crossbeam are offset from one another.
  const seat=side<0?-.83085:.8025;
  const turn=quarter(seat,beam,side,Math.PI/2,0,true).map(([x,,z])=>[x,.9255+beamRise,z]);
  const shoe=[tension,-.798+slide,-.334722],rear=[near,-.655,rearZ];
  const angleTo=([,y,z],bottom)=>Math.atan2(z-.151,y+.667)+(bottom?-1:1)*Math.acos(crankRadius/Math.hypot(y+.667,z-.151));
  const first=angleTo(rear,false),last=angleTo(shoe,true)+4*Math.PI;
  const route=[...tiedEnd(side,true),...turn.slice(0,-1),...fair([
    turn.at(-1),level(seat+side*guideRadius,-.67),[side*.832,.9267,-.685],[side*.832,.9267,-.715],
    [near,.903,rearZ],[near,.754,rearZ],rear],.028)];
  for(let i=0;i<=48;i++){
    const t=i/48,angle=first+t*(last-first);
    route.push([spool+side*.036*(t-.5),-.667+crankRadius*Math.cos(angle),.151+crankRadius*Math.sin(angle)]);
  }
  const contact=[tension,shoe[1],-.319];
  const front=quarter(side*.850,.776,side,0,Math.PI/2,false);
  const opposite=quarter(-side*.850,.776,-side,Math.PI/2,0,false);
  const endTurn=quarter(-side*.850,beam+.099,-side,0,-Math.PI/2,true);
  const tail=fair([route.at(-1),contact,[tension,shoe[1],-.350],
    [far,-.655,rearZ],[far,.754,rearZ],[far,.897,rearZ],
    level(side*(.850+guideRadius),-.781),[side*.8643,.9267,-.772],[side*.8643,.9267,-.742],front[0]],.025);
  route.push(...tail.slice(1),...front.slice(1),...opposite,...endTurn,
    ...tiedEnd(-side,false).reverse());
  return route;
}
// Approximate a service loop with a fixed cut length. At full extension it approaches a straight span.
function hoseSpan(a,b,length,bow){
  const delta=b.map((v,i)=>v-a[i]),chord=distance(a,b);
  const target=Math.max(chord,length),count=32;
  function at(t,sag){return a.map((v,i)=>v+t*delta[i]+4*t*(1-t)*bow[i]*sag);}
  let low=0,high=target;
  for(let n=0;n<10;n++){
    const sag=(low+high)/2;
    let size=0,last=a;
    for(let i=1;i<=8;i++){const point=at(i/8,sag);size+=distance(last,point);last=point;}
    if(size<target)low=sag;else high=sag;
  }
  return Array.from({length:count+1},(_,i)=>at(i/count,(low+high)/2));
}
function curve(a,b,c,d,count){
  return Array.from({length:count+1},(_,i)=>{
    const t=i/count,u=1-t;
    return a.map((v,j)=>u*u*u*v+3*u*u*t*b[j]+3*u*t*t*c[j]+t*t*t*d[j]);
  });
}
// The mount's machined seat slopes 40.5 degrees from the cabinet face.
export const mountAngle=40.5*Math.PI/180;
export const controlMounts={
  pump:[-.931,.954,-.931,.954],
  valve:[-.921,.971,-.9387,.9473]
};
function controlPoint(point,kind){
  const [py,pz,y,z]=controlMounts[kind],dy=point[1]-py,dz=point[2]-pz;
  const c=Math.cos(mountAngle),s=Math.sin(mountAngle);
  return [point[0],y+c*dy-s*dz,z+s*dy+c*dz];
}
const liftRadius=.019,layPitch=.0055;
const lengthPerRadian=Math.hypot(liftRadius,layPitch/(2*Math.PI));
export const liftRadiansPerUnit=1/lengthPerRadian;
function liftLine(winch,fairlead,shaft,drop){
  // Pay out one helical arc length for every unit of lift travel. Keep a reserve on the core.
  const center=add([.17726,.91976,.16671],winch);
  const dy=fairlead[1]-center[1],dz=fairlead[2]-center[2];
  const exit=Math.atan2(dy,dz)+Math.acos(liftRadius/Math.hypot(dy,dz));
  const winding=2*Math.PI*1.25+(.66-drop)*liftRadiansPerUnit;
  const coil=Array.from({length:145},(_,i)=>{
    const t=i/144,a=exit+(1-t)*winding;
    return [.1588+winch[0]+layPitch*t*winding/(2*Math.PI),
      center[1]+liftRadius*Math.sin(a),center[2]+liftRadius*Math.cos(a)];
  });
  return [...coil,...fair([coil.at(-1),fairlead,shaft],.005).slice(1)];
}
export function routingPaths(spread,dx,dz,drop,slide=0){
  const winch=[dx+.38*spread,.85*spread,dz+.16*spread];
  const claw=[dx+.06392,-drop-.20*spread,dz+.30*spread];
  const fairlead=add([.17726,.814,.174],winch),shaft=add([.11334,.535,.171],claw);
  // The short end exits horizontally from the cylinder nipple. Give excess hose
  // room beside the shaft as the claw rises, then take it up on the vertical stroke.
  const port=add([.07635,.419,.22353],claw),tie=add([.0956,.953,.185],winch),eye=[.814,.816,.815];
  const slack=Math.max(0,1-drop/.66);
  const reach=Math.min(.17+.09*slack,Math.max(.055,port[0]+.78));
  const out=[port[0]-reach,port[1],port[2]+.018];
  const riser=[out[0],tie[1]-.15,Math.min(.81,port[2]+.10+.065*slack)];
  const loop=curve(port,out,riser,[tie[0],tie[1]-.034,tie[2]+.024],32);
  // The IV line and electrical leads share the front-right eye. Separate them at the base.
  const hole=[.811,-.73,.811],end=controlPoint([.526,-.887,1.020],"valve"),
    elbow=controlPoint([.526,-.887,1.067],"valve");
  const mainHose=[...loop,tie,...hoseSpan(tie,eye,2.12,[.018,-1,.018]).slice(1),
    [.814,.719,.815],hole,...curve(hole,[.811,-.97,.811],[.796,-1.027,.868],[.575,-1.014,.96],16).slice(1),
    ...curve([.575,-1.014,.96],[.549,-1.040,1.051],elbow,end,24).slice(1)];
  const supply=curve(controlPoint([.4295,-.931,.999],'pump'),controlPoint([.4295,-.931,1.106],'pump'),
    controlPoint([.541,-.898,1.125],'valve'),controlPoint([.541,-.898,1.020],'valve'),32);
  const wiring=hoseSpan(add([.0816,.9096,.182],winch),[.835,.817,.806],2.13,[-.10,-1,0]);
  const leads=[-.004,.004].map((off,i)=>[...wiring.map(p=>[p[0]+off,p[1]+off,p[2]-.018]),
    [.84+off,-.69,.805],[.80,-.85+off,.849],[.45,-.91+off,.856],[.038+off,-.87+i*.018,.838]]);
  const battery=[-.025,.025].map((offset,i)=>[[.738,-.752,.514+offset],[.71,-.748,.57+offset],
    [.675,-.804,.694+offset],[.663,-.9,.814+offset],[.26,-.909,.826+offset],[.027,-.884+i*.024,.838]]);
  return [driveRun(-1,spread,dx,dz,slide),driveRun(1,spread,dx,dz,slide),liftLine(winch,fairlead,shaft,drop),mainHose,supply,...leads,...battery];
}
const sides=6;
const sin=Array.from({length:sides},(_,i)=>Math.sin(i*2*Math.PI/sides));
const cos=Array.from({length:sides},(_,i)=>Math.cos(i*2*Math.PI/sides));
function allocateTube(gl,m,count){
  m.coords=new Float32Array(count*sides*3);m.normals=new Float32Array(m.coords.length);
  if(m.strand){
    m.arc=new Float32Array(count*sides);
    gl.bindBuffer(gl.ARRAY_BUFFER,m.strand);gl.bufferData(gl.ARRAY_BUFFER,m.arc.byteLength,gl.DYNAMIC_DRAW);
  }
  const indices=new Uint16Array((count-1)*sides*6);let k=0;
  for(let i=1;i<count;i++)for(let j=0;j<sides;j++){
    const a=i*sides+j,b=i*sides+(j+1)%sides;indices.set([a-sides,a,b,b,b-sides,a-sides],k);k+=6;
  }
  for(const key of ['position','normal']){gl.bindBuffer(gl.ARRAY_BUFFER,m[key].buffer);gl.bufferData(gl.ARRAY_BUFFER,m.coords.byteLength,gl.DYNAMIC_DRAW);}
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,m.index.buffer);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices,gl.STATIC_DRAW);m.index.count=indices.length;
}
function updateTube(gl,m,path){
  if(!m.coords)allocateTube(gl,m,path.length);
  let ax=1,ay=0,az=0,k=0,arc=0;
  for(let i=0;i<path.length;i++){
    const prev=path[Math.max(0,i-1)],next=path[Math.min(path.length-1,i+1)],p=path[i];
    if(m.strand){
      arc+=distance(p,prev);
      m.arc.fill(arc/.074,i*sides,(i+1)*sides);
    }
    const len=distance(prev,next)||1,tx=(next[0]-prev[0])/len,ty=(next[1]-prev[1])/len,tz=(next[2]-prev[2])/len;
    if(Math.abs(tx*ax+ty*ay+tz*az)>.94){ax=0;ay=Math.abs(ty)<.85?1:0;az=1-ay;}
    let bx=ty*az-tz*ay,by=tz*ax-tx*az,bz=tx*ay-ty*ax;
    const bLen=Math.hypot(bx,by,bz)||1;bx/=bLen;by/=bLen;bz/=bLen;
    ax=by*tz-bz*ty;ay=bz*tx-bx*tz;az=bx*ty-by*tx;
    for(let j=0;j<sides;j++){
      const nx=ax*cos[j]+bx*sin[j],ny=ay*cos[j]+by*sin[j],nz=az*cos[j]+bz*sin[j];
      m.normals[k]=nx;m.coords[k++]=p[0]+nx*m.radius;
      m.normals[k]=ny;m.coords[k++]=p[1]+ny*m.radius;
      m.normals[k]=nz;m.coords[k++]=p[2]+nz*m.radius;
    }
  }
  if(m.strand){gl.bindBuffer(gl.ARRAY_BUFFER,m.strand);gl.bufferSubData(gl.ARRAY_BUFFER,0,m.arc);}
  gl.bindBuffer(gl.ARRAY_BUFFER,m.position.buffer);gl.bufferSubData(gl.ARRAY_BUFFER,0,m.coords);
  gl.bindBuffer(gl.ARRAY_BUFFER,m.normal.buffer);gl.bufferSubData(gl.ARRAY_BUFFER,0,m.normals);
}
export function createStrings(gl){
  const runs=[['cranks',[.41,.66,.94],.0027],['cranks',[.94,.49,.53],.0027],['winch',[.96,.91,.82],.0024],
    ['claw',[.54,.69,.72],.0053],['base',[.54,.69,.72],.0053],['winch',[.56,.18,.14],.0025],['winch',[.16,.17,.18],.0025],
    ['base',[.55,.13,.10],.003],['base',[.13,.14,.15],.003]];
  const meshes=runs.map(([group,rgb,radius])=>({group,rgb,radius,flexible:true,alpha:1,offset:[0,0,0],
    position:{buffer:gl.createBuffer(),type:gl.FLOAT},normal:{buffer:gl.createBuffer(),type:gl.FLOAT},index:{buffer:gl.createBuffer(),type:gl.UNSIGNED_SHORT}}));
  meshes[0].strand=gl.createBuffer();meshes[1].strand=gl.createBuffer();
  let previous=[];
  return {meshes,update(spread,x,z,drop,slide){
    if(previous[0]===spread&&previous[1]===x&&previous[2]===z&&previous[3]===drop&&previous[4]===slide)return;
    previous=[spread,x,z,drop,slide];
    routingPaths(spread,x,z,drop,slide).forEach((path,i)=>updateTube(gl,meshes[i],path));
  }};
}
