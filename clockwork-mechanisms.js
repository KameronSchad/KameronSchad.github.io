/* Compact planar mechanisms for the procedural cutaway. All moving parts
   share the compositor's clock and are paused together offscreen. */
export const mechanismSize={
 belt:[262,218],
 cylinder:[312,148],
 escapement:[198,206]
};
const PI=Math.PI,TAU=2*PI;
export function spurOutline(n,module){
 const pitch=n*module/2,root=pitch-1.25*module,tip=pitch+module;
 const pressure=PI/9,base=pitch*Math.cos(pressure);
 const involute=a=>Math.tan(a)-a;
 // Standard 20° involute flanks with a little clearance at the pitch circle.
 const pitchHalf=(PI/2-.06)/n+involute(pressure);
 const start=Math.max(base,root);
 const flank=Array.from({length:6},(_,i)=>{
  const r=start+(tip-start)*i/5;
  return [r,pitchHalf-involute(Math.acos(Math.min(1,base/r)))];
 });
 const points=[];
 for(let i=0;i<n;i++){
  const a=i*TAU/n;
  const vertex=(r,t)=>points.push([r*Math.cos(a+t),r*Math.sin(a+t)]);
  if(root<start)vertex(root,-flank[0][1]);
  for(const [r,t] of flank)vertex(r,-t);
  for(let j=flank.length-1;j>=0;j--)vertex(...flank[j]);
  if(root<start)vertex(root,flank[0][1]);
  const gap=(TAU/n-2*flank[0][1])/3;
  for(let j=1;j<=2;j++)vertex(root,flank[0][1]+j*gap);
 }
 return points;
}
const NS='http://www.w3.org/2000/svg';
const degrees=radians=>radians*180/Math.PI;
const turn=(angle)=>`rotate(${angle}deg)`;
const translate=(x,y=0)=>`translate(${x}px,${y}px)`;

function draw(parent,tag,attrs={}){
 const element=document.createElementNS(NS,tag);
 for(const [key,value] of Object.entries(attrs))element.setAttribute(key,value);
 parent.append(element);
 return element;
}
const circle=(parent,cx,cy,r,fill,stroke='#110e0b',width=1)=>
 draw(parent,'circle',{cx,cy,r,fill,stroke,'stroke-width':width});
const path=(parent,d,fill,stroke,width=1)=>
 draw(parent,'path',{d,fill,stroke,'stroke-width':width,'stroke-linejoin':'round','stroke-linecap':'round'});
const block=(parent,x,y,width,height,fill,stroke='#14110e',rx=3)=>
 draw(parent,'rect',{x,y,width,height,fill,stroke,rx});

function palette(svg,id,light){
 const defs=draw(svg,'defs');
 function metal(name,stops){
  const key=id+'-'+name;
  const gradient=draw(defs,'linearGradient',{id:key,x2:'.82',y2:'1'});
  stops.forEach(([offset,color])=>draw(gradient,'stop',{offset,'stop-color':color}));
  return `url(#${key})`;
 }
 return {
  iron:metal('iron',[[0,'#49423a'],[.38,'#2a2521'],[.64,'#1d1a18'],[1,'#141210']]),
  brass:metal('brass',[[0,light?'#765941':'#654b36'],[.32,'#483326'],[.49,'#704f37'],[.64,'#49331f'],[1,'#292018']]),
  shaft:metal('shaft',[[0,'#423b33'],[.38,'#756958'],[.57,'#574f43'],[1,'#28231e']])
 };
}

function rotatePart(el,origin){
 el.style.transformBox='view-box';
 el.style.transformOrigin=`${origin[0]}px ${origin[1]}px`;
 return el;
}

function motion(el,transforms,period){
 if(!el.animate){el.style.transform=transforms[0].transform;return null;}
 const animation=el.animate(transforms,{duration:period,iterations:Infinity,easing:'linear',fill:'both'});
 animation.pause();animation.currentTime=0;
 return animation;
}

function bolt(parent,x,y,r=3){
 circle(parent,x,y,r,'#5d5547','#252018');
 path(parent,`M${x-r*.43} ${y+r*.28}l${r*.86} ${-r*.56}`,'none','#24201b',.9);
}

function support(parent,x,y,r,paint,depth=10){
 block(parent,x-r-depth,y-r*.72,r*2+depth*2,r*1.44,paint.iron,'#2a241c',5);
 circle(parent,x,y,r,paint.iron,'#625241',2);
 bolt(parent,x-r-depth*.55,y,3.4);bolt(parent,x+r+depth*.55,y,3.4);
}

function wheel(parent,x,y,r,paint,type){
 const group=rotatePart(draw(parent,'g'),[x,y]);
 const oil=type==='idler';
 circle(group,x,y,r,oil?paint.iron:paint.brass,'#262018',2);
 if(oil){
  circle(group,x,y,r*.80,'none','#756353',1.1);
  circle(group,x,y,r*.52,paint.iron,'#24201c',2);
 }else{
  circle(group,x,y,r*.82,'#171512','#776046',1.1);
  for(let i=0;i<5;i++){
   const a=i*TAU/5;
   path(group,`M${x+Math.cos(a)*r*.26} ${y+Math.sin(a)*r*.26}L${x+Math.cos(a)*r*.83} ${y+Math.sin(a)*r*.83}`,'none',paint.iron,r*.21);
  }
  for(let i=0;i<Math.round(r/2.35);i++){
   const a=i*TAU/Math.round(r/2.35),sx=Math.cos(a),sy=Math.sin(a);
   path(group,`M${x+sx*r*.91} ${y+sy*r*.91}L${x+sx*r*.985} ${y+sy*r*.985}`,'none','#9d785050',1.1);
  }
 }
 circle(group,x,y,r*.27,paint.shaft,'#2b241d',1.5);
 bolt(group,x,y,r*.12);
 return group;
}

const beltLayouts=[
 [[49,50,28,1],[207,53,34,1],[195,155,30,1],[118,125,18,-1],[48,166,25,1]],
 [[45,53,26,1],[211,51,32,1],[185,172,24,1],[96,110,18,-1]],
 [[48,48,27,1],[207,43,28,1],[178,101,16,-1],[210,161,26,1],[61,170,27,1],[82,108,17,-1]],
 [[47,54,24,1],[161,37,25,1],[216,111,25,1],[162,110,15,-1],[163,176,23,1],[45,151,26,1]]
];

export const beltVariantCount=7;
function seeded(seed){
 let state=seed>>>0;
 return ()=>{
  state=(Math.imul(state,1664525)+1013904223)>>>0;
  return state/4294967296;
 };
}

export function beltPulleys(variant,shape=0){
 const R=seeded((shape+1)^Math.imul(variant+9,1597334677));
 for(let attempt=0;attempt<45;attempt++){
  const count=4+(variant+Math.floor(R()*6))%6;
  const tall=variant%3===0,wide=variant%3===1;
  const rx=tall?47+R()*21:77+R()*18,ry=wide?36+R()*19:66+R()*12;
  const diagonal=(R()-.5)*(tall?58:38),tilt=(R()-.5)*.9;
  const first=R()*TAU,inward=1+Math.floor(R()*Math.min(3,count-3));
  const innerSlots=new Set();
  while(innerSlots.size<inward)innerSlots.add(Math.floor(R()*count));
  const wheels=Array.from({length:count},(_,i)=>{
   const a=first+TAU/count*(i+(R()-.5)*.34);
   const reverse=innerSlots.has(i),depth=reverse?.62+R()*.21:.88+R()*.15;
   const ax=(rx*Math.cos(a)+diagonal*Math.sin(a))*depth,ay=ry*Math.sin(a)*depth;
   const r=reverse?9+R()*6:14+R()*(count<7?16:12);
   return {x:131+ax*Math.cos(tilt)-ay*Math.sin(tilt),y:109+ax*Math.sin(tilt)+ay*Math.cos(tilt),r,side:reverse?-1:1};
  });
  if(wheels.some(p=>p.x-p.r<10||p.x+p.r>252||p.y-p.r<10||p.y+p.r>208))continue;
  if(validRoute(wheels))return wheels;
 }
 const horizontal=.91+(shape&255)/255*.13,vertical=.90+((shape>>>8)&255)/255*.14;
 return beltLayouts[variant%beltLayouts.length].map(([x,y,r,side])=>({
  x:131+(x-131)*horizontal,y:109+(y-109)*vertical,r,side
 }));
}

export function mechanismPorts(kind,variant,shape=0){
 if(kind==='belt')return beltPulleys(variant,shape).map((p,i)=>({...p,index:i})).filter(p=>p.side===1);
 if(kind==='cylinder')return [{x:239,y:73,index:0}];
 return [{x:41,y:105,index:0}];
}

// Signed common tangents. The idler contacts the back of the same belt.
export function beltRoute(pulleys){
 const tangents=pulleys.map((a,i)=>{
  const b=pulleys[(i+1)%pulleys.length];
  const dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy);
  const c=(a.side*a.r-b.side*b.r)/d,s=Math.sqrt(1-c*c);
  const nx=(dx*c+dy*s)/d,ny=(dy*c-dx*s)/d;
  return [[a.x+nx*a.side*a.r,a.y+ny*a.side*a.r],[b.x+nx*b.side*b.r,b.y+ny*b.side*b.r]];
 });
 const arcs=pulleys.map((p,i)=>{
  const a=tangents[(i+pulleys.length-1)%pulleys.length][1],b=tangents[i][0];
  const start=Math.atan2(a[1]-p.y,a[0]-p.x),end=Math.atan2(b[1]-p.y,b[0]-p.x);
  return {a,b,start,sweep:((p.side*(end-start)+TAU)%TAU)*p.side};
 });
 const d=tangents.map(([a,b],i)=>{
  const next=(i+1)%pulleys.length,p=pulleys[next],arc=arcs[next];
  return (i===0?`M${a.join(' ')} `:'')+
   `L${b.join(' ')} A${p.r} ${p.r} 0 ${Math.abs(arc.sweep)>Math.PI?1:0} ${p.side>0?1:0} ${arc.b.join(' ')}`;
 }).join(' ')+' Z';
 const length=tangents.reduce((total,[a,b],i)=>total+Math.hypot(b[0]-a[0],b[1]-a[1])+Math.abs(arcs[i].sweep)*pulleys[i].r,0);
 return {d,length,tangents,arcs};
}

function distanceToRun(x,y,a,b){
 const dx=b[0]-a[0],dy=b[1]-a[1],d=dx*dx+dy*dy;
 const t=Math.max(0,Math.min(1,((x-a[0])*dx+(y-a[1])*dy)/(d||1)));
 return Math.hypot(x-a[0]-t*dx,y-a[1]-t*dy);
}

function crossing(a,b,c,d){
 const orient=(p,q,r)=>(q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0]);
 return orient(a,b,c)*orient(a,b,d)<0&&orient(c,d,a)*orient(c,d,b)<0;
}

export function validRoute(pulleys){
 if(pulleys.some((p,i)=>pulleys.slice(i+1).some(q=>Math.hypot(p.x-q.x,p.y-q.y)<p.r+q.r+4)))return false;
 const {tangents,arcs}=beltRoute(pulleys);
 if(arcs.some(a=>!Number.isFinite(a.sweep)||Math.abs(a.sweep)<.19||Math.abs(a.sweep)>4.7))return false;
 return tangents.every(([a,b],i)=>{
  return tangents.slice(i+1).every(([c,d])=>!crossing(a,b,c,d))
   &&pulleys.every((p,j)=>j===i||j===(i+1)%pulleys.length||distanceToRun(p.x,p.y,a,b)>p.r+3);
 });
}

export function chainRollers(g,R){
 const dx=g.x2-g.x,dy=g.y2-g.y,d=Math.hypot(dx,dy),nx=dy/d,ny=-dx/d;
 const a={x:g.x,y:g.y,r:g.r1,side:1},b={x:g.x2,y:g.y2,r:g.r2,side:1};
 const style=R();
 if(style<.27)return [a,b];
 const guide=(t,side)=>{
  const radius=8+R()*6,reach=g.r1+(g.r2-g.r1)*t+radius-(8+R()*12);
  return {x:g.x+dx*t+nx*side*reach,y:g.y+dy*t+ny*side*reach,r:radius,side:-1};
 };
 const right=style<.79?guide(.32+R()*.33,1):null;
 const left=style>.47?guide(.29+R()*.38,-1):null;
 const candidate=[a,...(right?[right]:[]),b,...(left?[left]:[])];
 return validRoute(candidate)?candidate:[a,b];
}

function belt(svg,paint,spec){
 const pulleys=beltPulleys(spec.variant,spec.shape),drive=pulleys[spec.port],route=beltRoute(pulleys);
 const axisSign=spec.mirrored?-1:1,dir=Math.sign(spec.speed)*axisSign;
 const velocity=Math.abs(spec.speed)*drive.r;
 const animations=[];
 const fixed=pulleys.map(p=>`${p.x} ${p.y}`).join(' L');
 path(svg,'M'+fixed+' Z','none','#1e1916',12);
 path(svg,'M'+fixed+' Z','none','#3b3026',3);
 for(const p of pulleys){
  if(p===drive)circle(svg,p.x,p.y,p.r*.69,paint.iron,'#42342a',2);
  else support(svg,p.x,p.y,p.r*.63,paint,8);
 }
 for(const p of pulleys){
  const g=wheel(svg,p.x,p.y,p.r-2,paint,p.side<0?'idler':'drive');
  const phase=p===drive?spec.phase*axisSign:0;
  animations.push(motion(g,[{transform:turn(phase)},{transform:turn(phase+dir*360*p.side)}],TAU*p.r/velocity));
 }
 path(svg,route.d,'none','#130e0a',12);
 path(svg,route.d,'none','#3b291e',8);
 path(svg,route.d,'none','#73543761',5);
 const pitch=route.length/Math.round(route.length/8);
 const treads=path(svg,route.d,'none','#ad83596f',2);
 treads.setAttribute('stroke-dasharray',`${pitch*.30} ${pitch*.70}`);
 if(treads.animate){
  const travel=treads.animate([{strokeDashoffset:'0px'},{strokeDashoffset:`${-pitch*dir}px`}],{duration:pitch/velocity,iterations:Infinity});
  travel.pause();travel.currentTime=0;animations.push(travel);
 }
 return animations;
}

export function cylinderPose(angle){
 const pin=[171+23*Math.cos(angle),73+23*Math.sin(angle)];
 return {pin,angle:Math.atan2(pin[1]-78,pin[0]-39),length:Math.hypot(pin[0]-39,pin[1]-78)};
}

function cylinder(svg,paint,spec){
 const w=[171,73],pivot=[39,78],axisSign=spec.mirrored?-1:1;
 const phase=spec.phase*axisSign,dir=Math.sign(spec.speed)*axisSign,period=TAU/Math.abs(spec.speed);
 const spinning=[{transform:turn(phase)},{transform:turn(phase+dir*360)}];
 const bed=draw(svg,'g');
 block(bed,8,117,263,13,paint.iron,'#393029',4);
 block(bed,13,125,249,9,'#211a16','#30241c',2);
 path(bed,'M30 96H53L69 127H18Z',paint.iron,'#3b3027',1.8);
 path(bed,'M100 123L118 85L132 123Z',paint.iron,'#352a22',1.8);
 for(const x of [23,69,120,224,254])bolt(bed,x,123,3.4);
 // Two 4:1 meshes share a compound shaft. The rear pinion and front wheel
 // turn together, giving the output cam sixteen turns per crank revolution.
 const driverTeeth=72,pinionTeeth=18,ratio=driverTeeth/pinionTeeth;
 const rearModule=.70,frontModule=.60,pumpX=36,driveY=27,driverY=29;
 const compoundX=pumpX+(driverTeeth+pinionTeeth)*frontModule/2;
 const rearCenters=(driverTeeth+pinionTeeth)*rearModule/2;
 const driverX=compoundX+Math.sqrt(rearCenters**2-(driverY-driveY)**2);
 const sprockets=[{x:239,y:73,r:10,side:1},{x:driverX,y:driverY,r:10,side:1}];
 const {d,length}=beltRoute(sprockets);
 const gearboxMount=`M${driverX} ${driverY}L${compoundX} ${driveY}L57 55L62 114`;
 path(bed,gearboxMount,'none','#191613',13);
 path(bed,gearboxMount,'none',paint.iron,8);
 support(bed,driverX,driverY,11,paint,5);
 for(const {x,y,r} of sprockets)circle(svg,x,y,r,paint.iron);
 path(svg,d,'none','#15110e',6);
 path(svg,d,'none','#493e31',3);
 const links=path(svg,d,'none','#695b48',2);
 const pitch=length/Math.round(length/4);
 links.setAttribute('stroke-dasharray',`${pitch*.42} ${pitch*.58}`);
 const chain=links.animate?.([{strokeDashoffset:'0px'},{strokeDashoffset:`${-pitch*dir}px`}],
  {duration:period*pitch/(TAU*sprockets[0].r),iterations:Infinity});
 if(chain){chain.pause();chain.currentTime=0;}
 const assembly=draw(svg,'g',{transform:'translate(68 0)'});

 // The mounted feed pump is plumbed into the cylinder's fixed trunnion.
 block(svg,9,96,59,21,paint.iron,'#382a21',4);
 block(svg,17,55,38,47,paint.brass,'#2c211a',5);
 block(svg,13,84,46,12,paint.iron);
 const inlet=spec.feed?'M3 70H20':'M19 101H14Q8 101 8 94V77Q8 70 15 70H20';
 const pipe=inlet+'M55 70H61Q70 70 70 61V47H77';
 path(svg,pipe,'none','#4e3024',9);
 path(svg,pipe,'none','#70432f',4);
 if(!spec.feed)block(svg,12,96,13,10,paint.brass);
 const camLongRadius=14,camShortRadius=6;
 const followerTop=driveY+camShortRadius;
 const plunger=draw(svg,'g');
 block(svg,28,47,16,16,paint.iron);
 path(plunger,`M${pumpX} 67V${followerTop+4}`,'none',paint.shaft,6);
 block(plunger,25,followerTop,22,5,paint.iron,'#4a3c31',2);
 block(svg,12,62,48,21,paint.iron,'#443327',3);
 bolt(svg,21,74);bolt(svg,50,74);
 const steel={...paint,brass:paint.shaft};
 const driver=spur(svg,driverX,driverY,driverTeeth,rearModule,steel);
 const compound=rotatePart(draw(svg,'g'),[compoundX,driveY]);
 spur(compound,compoundX,driveY,pinionTeeth,rearModule,steel);
 const secondary=spur(compound,compoundX,driveY,driverTeeth,frontModule,paint);
 // Angle the rear mesh slightly so the two stages read as separate planes.
 const rearAngle=degrees(Math.atan2(driveY-driverY,compoundX-driverX));
 const compoundPhase=(1+ratio)*rearAngle+180-180/pinionTeeth-phase*ratio;
 const compoundPeriod=period/ratio;
 const compoundSpin=[{transform:turn(compoundPhase)},{transform:turn(compoundPhase-dir*360)}];
 circle(secondary,compoundX,driveY,5.5,paint.shaft,'#342a20',1.1);
 bolt(secondary,compoundX,driveY,2.5);
 const pinion=spur(svg,pumpX,driveY,pinionTeeth,frontModule,steel);
 draw(pinion,'ellipse',{cx:pumpX,cy:driveY,rx:camLongRadius,ry:camShortRadius,
  fill:paint.iron,stroke:'#584638','stroke-width':1.2});
 bolt(pinion,pumpX,driveY,2.4);
 const meshPhase=(2+ratio)*180-180/pinionTeeth-compoundPhase*ratio;
 const camPeriod=compoundPeriod/ratio;
 const camSpin=[{transform:turn(meshPhase)},{transform:turn(meshPhase+dir*360)}];
 svg=assembly;
 block(svg,26,111,171,16,paint.iron,'#504438',4);
 path(svg,'M39 78L52 116M171 73L155 116','none',paint.iron,17);
 path(svg,'M5 47H25Q39 47 39 61V78','none','#251914',12);
 path(svg,'M5 47H25Q39 47 39 61V78','none','#896148',6);
 block(svg,2,39,9,16,paint.brass,'#39271c',2);
 // A shallow collar joins the crank to the existing gear beneath it.
 circle(svg,...w,13,paint.shaft,'#28211a',2);
 const crank=rotatePart(draw(svg,'g'),w);
 path(crank,'M171 73H194','none',paint.brass,15);
 circle(crank,171,73,9,paint.shaft);
 const oscillating=rotatePart(draw(svg,'g'),pivot);
 const rod=draw(oscillating,'g');
 path(rod,'M43 78H126','none','#25211c',10);
 path(rod,'M43 78H126','none',paint.shaft,6);
 circle(rod,126,78,6.4,paint.shaft);
 block(oscillating,40,63,87,30,paint.brass,'#38291f',8);
 block(oscillating,49,65,63,7,'#936c4d54','none',3);
 block(oscillating,116,61,10,34,paint.iron,'#44372a',3);
 circle(svg,...pivot,10,paint.iron,'#847056',2);
 bolt(svg,...pivot,4);
 const angles=[],strokes=[];
 for(let i=0;i<=48;i++){
  const pose=cylinderPose((phase+dir*i*360/48)*Math.PI/180);
  angles.push({transform:turn(degrees(pose.angle))});
  strokes.push({transform:translate(pivot[0]+pose.length-126)});
 }
 // The oval cam gives two strokes per turn. Its lowest point stays on the
 // flat follower, so the visible motion follows the actual cam profile.
 const pump=Array.from({length:49},(_,i)=>{
  const angle=(meshPhase+dir*i*180/48)*PI/180;
  const reach=Math.hypot(camLongRadius*Math.sin(angle),camShortRadius*Math.cos(angle));
  return {transform:translate(0,reach-camShortRadius)};
 });
 return [motion(crank,spinning,period),motion(oscillating,angles,period),
  motion(rod,strokes,period),motion(driver,spinning,period),motion(compound,compoundSpin,compoundPeriod),motion(pinion,camSpin,camPeriod),
  motion(plunger,pump,camPeriod/2),chain];
}

const ESCAPE_TEETH=24,ESCAPE_PITCH=360/ESCAPE_TEETH,ESCAPE_SWING=6.5;
function toothRing(x,y,n,root,tip){
 const points=[];
 for(let i=0;i<n;i++)for(const [t,r] of [[-.5,root],[-.25,root],[.09,tip],[.21,tip*.97],[.34,root]]){
  const a=(i+t)*TAU/n;
  points.push(`${x+Math.cos(a)*r},${y+Math.sin(a)*r}`);
 }
 return 'M'+points.join(' L')+' Z';
}

function spur(parent,x,y,n,module,paint){
 const g=rotatePart(draw(parent,'g'),[x,y]),r=n*module/2;
 const vertices=spurOutline(n,module).map(([px,py])=>`${x+px},${y+py}`);
 path(g,'M'+vertices.join(' L')+' Z',paint.brass,'#2e241c',.8);
 circle(g,x,y,r*.74,'#211b17','#685441',.9);
 for(let i=0;i<6;i++){
  const a=i*TAU/6;
  path(g,`M${x} ${y}L${x+Math.cos(a)*r*.75} ${y+Math.sin(a)*r*.75}`,'none',paint.iron,r*.17);
 }
 circle(g,x,y,r*.23,paint.shaft,'#382c23',1);
 return g;
}

function escapement(svg,paint,spec){
 const x=106,y=98,r=38,pivot=[106,46],palletX=30,palletY=24;
 const winder=rotatePart(draw(svg,'g'),[41,105]);
 circle(winder,41,105,15,paint.iron,'#63513e',2);
 path(winder,'M41 105L51 105','none',paint.brass,3);
 circle(winder,41,105,5,paint.shaft);
 // The winding shaft feeds the spring barrel behind the escape wheel.
 block(svg,52,97,38,10,paint.iron,'#4a3a2d',2);
 circle(svg,86,102,13,paint.brass);
 const shaftPhase=spec.phase*(spec.mirrored?-1:1);
 const shaftDir=Math.sign(spec.speed)*(spec.mirrored?-1:1);
 path(svg,'M35 37H147M47 98H175M43 37V136H175M139 37V110','none','#211d18',13);
 path(svg,'M43 37V110M139 37V110','none','#595045',3);
 bolt(svg,43,39);bolt(svg,139,39);
 support(svg,x,y,22,paint);
 const pendulum=rotatePart(draw(svg,'g'),pivot);
 path(pendulum,'M106 46V174','none','#655440',4);
 circle(pendulum,106,170,17,paint.brass,'#29211a',2);
 circle(pendulum,106,170,13,'none','#a684574c',1);
 bolt(pendulum,106,170,3);
 const gearModule=1.55,pinionTeeth=24,followerTeeth=36;
 const followerX=x+(pinionTeeth+followerTeeth)*gearModule/2;
 support(svg,followerX,y,12,paint,4);
 const follower=spur(svg,followerX,y,followerTeeth,gearModule,paint);
 const escapeWheel=rotatePart(draw(svg,'g'),[x,y]);
 path(escapeWheel,toothRing(x,y,ESCAPE_TEETH,31,r),paint.brass,'#2c2118',1.2);
 circle(escapeWheel,x,y,27,'#201b16','#8a6d48',1);
 for(const a of [0,TAU/3,TAU*2/3])
  path(escapeWheel,`M${x} ${y}L${x+27*Math.cos(a)} ${y+27*Math.sin(a)}`,'none',paint.brass,7);
 circle(escapeWheel,x,y,10,paint.shaft);bolt(escapeWheel,x,y,3.5);
 const pinion=spur(svg,x,y,pinionTeeth,gearModule,paint);
 const anchor=rotatePart(draw(svg,'g'),pivot);
 const bow='M76 70Q88 58 106 46Q124 58 136 70';
 path(anchor,bow,'none','#261f17',10);
 path(anchor,bow,'none',paint.iron,7);
 path(anchor,'M76 70L73 73M136 70L139 73','none',paint.shaft,4);
 circle(svg,...pivot,8,paint.iron,'#9a7951',1.5);bolt(svg,...pivot,3);
 const beat=2700,bob=[];
 // The pendulum and pallets move together. The wheel advances one tooth
 // per full swing, with a short release at either side.
 for(let i=0;i<=32;i++)bob.push({transform:turn(ESCAPE_SWING*Math.cos(i*TAU/32))});
 // Index the wheel to the engaged pallet at each swing extreme. Its two
 // releases together advance exactly one tooth.
 const swing=ESCAPE_SWING*Math.PI/180;
 const lockAngle=degrees(Math.atan2(
  pivot[1]-y+palletX*Math.sin(swing)+palletY*Math.cos(swing),
  palletX*Math.cos(swing)-palletY*Math.sin(swing)));
 const initial=lockAngle-ESCAPE_PITCH*.09;
 const leftAdvance=((-180-2*lockAngle)%ESCAPE_PITCH+ESCAPE_PITCH)%ESCAPE_PITCH;
 const steps=[],output=[],half=1/(ESCAPE_TEETH*2);
 for(let i=0;i<ESCAPE_TEETH*2;i++){
  const start=i*half,base=initial+Math.floor(i/2)*ESCAPE_PITCH;
  const from=base+(i%2?leftAdvance:0),to=base+(i%2?ESCAPE_PITCH:leftAdvance);
  for(const [offset,angle] of [[start,from],[start+.39*half,from],[start+.61*half,to],[(i+1)*half,to]]){
   steps.push({offset,transform:turn(angle)});
   const followerAngle=180-180/followerTeeth-angle*pinionTeeth/followerTeeth;
   output.push({offset,transform:turn(followerAngle)});
  }
 }
 const period=beat*ESCAPE_TEETH;
 return [motion(pendulum,bob,beat),motion(anchor,bob,beat),motion(escapeWheel,steps,period),
  motion(pinion,steps,period),motion(follower,output,period),
  motion(winder,[{transform:turn(shaftPhase)},{transform:turn(shaftPhase+shaftDir*360)}],TAU/Math.abs(spec.speed))];
}

const builders={belt,cylinder,escapement};

export function mountMechanism(parent,spec,light,id){
 const [w,h]=mechanismSize[spec.kind];
 const svg=draw(parent,'svg',{class:'clockwork-mechanism clockwork-'+spec.kind,viewBox:`0 0 ${w} ${h}`,
  'aria-hidden':'true',focusable:'false'});
 Object.assign(svg.style,{position:'absolute',zIndex:'2',pointerEvents:'none',
  left:`${spec.x-spec.width/2}px`,top:`${spec.y-spec.height/2}px`,width:`${spec.width}px`,
  height:`${spec.height}px`,overflow:'hidden',transform:spec.mirrored?'scaleX(-1)':''});
 const animations=builders[spec.kind](svg,palette(svg,id,light),spec).filter(Boolean);
 const exposure={cylinder:.79,belt:.73,escapement:.70}[spec.kind]+(light?.04:0);
 for(const element of svg.querySelectorAll('[fill],[stroke],[stop-color]'))for(const attr of ['fill','stroke','stop-color']){
  const value=element.getAttribute(attr);
  if(!value||!/^#[\da-f]{6}(?:[\da-f]{2})?$/i.test(value))continue;
  const rgb=value.slice(1,7).match(/../g).map(channel=>
   Math.round(parseInt(channel,16)*exposure).toString(16).padStart(2,'0')).join('');
  element.setAttribute(attr,'#'+rgb+value.slice(7));
 }
 return animations;
}
