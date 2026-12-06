// Coordinates use the April 30 assembly frame. Z in CAD runs toward the front panel.
export const crankRadius=.076;
const add=(a,b)=>a.map((v,i)=>v+b[i]);
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
function driveRun(side,spread,dx,dz){
  const beam=.076+dz,beamRise=.62*spread,rail=.936+side*.008;
  const spool=(.733+.52*spread)*side,tension=(.736+.20*spread)*side;
  const post=.798*side,guide=.812*side,level=(x,z)=>[x,rail,z];
  const top=(x,z)=>[x,rail+beamRise,z];
  const tie=(hand,z)=>[.145+dx+hand*.080+.38*spread,.849+.85*spread,z+.16*spread];
  // Both strands go down the divided rear eye on the crank's own side.
  // The second strand crosses the front rail and approaches the opposite end of the moving beam.
  // Quarter-turns around the two moving fairleads. Separate lanes clear the crossbeam.
  const turn=[];
  for(let i=0;i<=5;i++){
    const angle=i*Math.PI/10;
    turn.push(top(guide+side*.024*Math.sin(angle),beam+.027+.024*Math.cos(angle)));
  }
  const route=[tie(side,beam+.070),...turn,
    level(side*.836,-.698),level(post,-.757),[post,.754,-.802],[post,-.655,-.802],
    [tension,-.73,-.427],[tension,-.73,-.245],[spool-side*.018,-.667+crankRadius,-.06]];
  // Helical contact, with both free ends tangential and pointing back toward the rear guides.
  const turns=1.5,steps=36;
  for(let i=0;i<=steps;i++){
    const t=i/steps,angle=t*turns*2*Math.PI;
    route.push([spool+side*.036*(t-.5),-.667+crankRadius*Math.cos(angle),.151+crankRadius*Math.sin(angle)]);
  }
  route.push([spool+side*.018,-.667-crankRadius,-.06],[tension+side*.025,-.79,-.245],
    [tension+side*.025,-.79,-.427],[post,-.655,-.832],[post,.754,-.832],
    level(side*.844,-.762),level(side*.854,-.71),level(side*.854,.758),
    level(side*.842,.775),level(-side*.839,.775+side*.032),level(-side*.850,.758+side*.032),
    top(-guide-side*.024,beam-.026));
  for(let i=1;i<=5;i++){
    const angle=i*Math.PI/10;
    route.push(top(-guide-side*.024*Math.cos(angle),beam-.026-.024*Math.sin(angle)));
  }
  route.push(top(.145+dx-side*.091,beam-.05),tie(-side,beam+.043));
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
export function routingPaths(spread,dx,dz,drop){
  const winch=[dx+.38*spread,.85*spread,dz+.16*spread];
  const claw=[dx,-drop-.20*spread,dz+.30*spread];
  const drum=add([.113,.856,.185],winch),fairlead=add([.114,.800,.170],winch),shaft=add([.113,.535,.171],claw);
  const port=add([.175,.440,.213],claw),tie=add([.195,.854,.198],winch),eye=[.814,.816,.815];
  // The zip tie fixes the short service loop. Keep its bend inside the two clear walls.
  const bend=[Math.min(.38,Math.max(.05,.70-port[0])),-.72,Math.min(.42,Math.max(.03,.78-port[2]))];
  const mainHose=[...hoseSpan(port,tie,1.09,bend),...hoseSpan(tie,eye,2.12,[-.13,-1,.018]).slice(1),
    [.815,.71,.823],[.814,-.63,.823],[.82,-.754,.852],[.76,-.91,.875],[.592,-.927,.95],[.58,-.900,1.045],[.580,-.874,1.027]];
  const supply=[[.416,-.911,1.017],[.423,-.931,1.032],[.457,-.950,1.046],[.504,-.951,1.050],[.539,-.93,1.048],[.549,-.901,1.039],[.550,-.874,1.027]];
  const wiring=hoseSpan(add([.209,.866,.182],winch),[.835,.817,.806],2.13,[-.10,-1,0]);
  const leads=[-.004,.004].map((off,i)=>[...wiring.map(p=>[p[0]+off,p[1]+off,p[2]-.018]),
    [.84+off,-.69,.805],[.80,-.85+off,.849],[.45,-.91+off,.856],[.038+off,-.87+i*.018,.838]]);
  const battery=[-.025,.025].map((offset,i)=>[[.738,-.752,.514+offset],[.71,-.748,.57+offset],
    [.675,-.804,.694+offset],[.663,-.9,.814+offset],[.26,-.909,.826+offset],[.027,-.884+i*.024,.838]]);
  return [driveRun(-1,spread,dx,dz),driveRun(1,spread,dx,dz),[drum,fairlead,shaft],mainHose,supply,...leads,...battery];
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
  const runs=[['cranks',[.41,.66,.94],.0047],['cranks',[.94,.49,.53],.0047],['winch',[.9,.86,.77],.0038],
    ['claw',[.66,.79,.80],.0063],['base',[.66,.79,.80],.0063],['winch',[.56,.18,.14],.0025],['winch',[.16,.17,.18],.0025],
    ['base',[.55,.13,.10],.003],['base',[.13,.14,.15],.003]];
  const meshes=runs.map(([group,rgb,radius])=>({group,rgb,radius,flexible:true,alpha:1,offset:[0,0,0],
    position:{buffer:gl.createBuffer(),type:gl.FLOAT},normal:{buffer:gl.createBuffer(),type:gl.FLOAT},index:{buffer:gl.createBuffer(),type:gl.UNSIGNED_SHORT}}));
  meshes[0].strand=gl.createBuffer();meshes[1].strand=gl.createBuffer();
  let previous=[];
  return {meshes,update(spread,x,z,drop){
    if(previous[0]===spread&&previous[1]===x&&previous[2]===z&&previous[3]===drop)return;
    previous=[spread,x,z,drop];
    routingPaths(spread,x,z,drop).forEach((path,i)=>updateTube(gl,meshes[i],path));
  }};
}
