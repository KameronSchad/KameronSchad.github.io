/* Compact planar mechanisms for the procedural cutaway. All moving parts
   share the compositor's clock and are paused together offscreen. */
export const mechanismSize={
 belt:[262,218],
 cylinder:[244,148],
 escapement:[184,206]
};
const TAU=2*Math.PI;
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
  iron:metal('iron',[[0,'#625b50'],[.38,'#363430'],[.64,'#272624'],[1,'#181613']]),
  brass:metal('brass',[[0,light?'#ac8a5d':'#927146'],[.32,'#695338'],[.49,'#a18151'],[.64,'#624831'],[1,'#37281d']]),
  shaft:metal('shaft',[[0,'#4c4941'],[.38,'#b1a890'],[.57,'#777367'],[1,'#363530']])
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

export const beltPulleys=[
 {x:49,y:50,r:28,side:1},{x:207,y:53,r:34,side:1},
 {x:195,y:155,r:30,side:1},{x:118,y:125,r:18,side:-1},
 {x:48,y:166,r:25,side:1}
];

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

function belt(svg,paint,phase){
 const pulleys=beltPulleys;
 const route=beltRoute(pulleys);
 const velocity=.048; // CSS pixels per millisecond in the unscaled artwork.
 const animations=[];
 path(svg,'M49 50L207 53L195 155L48 166M118 125L72 59','none','#201d18',15);
 path(svg,'M49 50L207 53L195 155L48 166M118 125L72 59','none','#4e4131',5);
 for(const p of pulleys)support(svg,p.x,p.y,p.r*.63,paint,8);
 for(const p of pulleys){
  const g=wheel(svg,p.x,p.y,p.r-2,paint,p.side<0?'idler':'drive');
  animations.push(motion(g,[{transform:turn(phase)},{transform:turn(phase+360*p.side)}],TAU*p.r/velocity));
 }
 path(svg,route.d,'none','#18110d',12);
 path(svg,route.d,'none','#523b26',8);
 path(svg,route.d,'none','#a27b445e',5);
 // One flush pitch around the complete loop keeps the seam from jumping.
 const pitch=route.length/Math.round(route.length/8);
 const treads=path(svg,route.d,'none','#d1a37380',2);
 treads.setAttribute('stroke-dasharray',`${pitch*.30} ${pitch*.70}`);
 if(treads.animate){
  const travel=treads.animate([{strokeDashoffset:'0px'},{strokeDashoffset:`${-pitch}px`}],{duration:pitch/velocity,iterations:Infinity});
  travel.pause();travel.currentTime=0;animations.push(travel);
 }
 return animations;
}

export function cylinderPose(angle){
 const pin=[171+23*Math.cos(angle),73+23*Math.sin(angle)];
 return {pin,angle:Math.atan2(pin[1]-78,pin[0]-39),length:Math.hypot(pin[0]-39,pin[1]-78)};
}

function cylinder(svg,paint,phase){
 const w=[171,73],pivot=[39,78],period=6400;
 block(svg,26,111,171,16,paint.iron,'#504438',4);
 path(svg,'M39 78L52 116M171 73L155 116','none',paint.iron,17);
 path(svg,'M5 47H25Q39 47 39 61V78','none','#251914',12);
 path(svg,'M5 47H25Q39 47 39 61V78','none','#896148',6);
 block(svg,2,39,9,16,paint.brass,'#39271c',2);
 support(svg,...w,26,paint);
 const flywheel=wheel(svg,...w,53,paint,'drive');
 const crank=rotatePart(draw(svg,'g'),w);
 path(crank,'M171 73H194','none',paint.brass,15);
 circle(crank,171,73,9,paint.shaft);
 const oscillating=rotatePart(draw(svg,'g'),pivot);
 const rod=draw(oscillating,'g');
 path(rod,'M43 78H126','none','#25211c',10);
 path(rod,'M43 78H126','none',paint.shaft,6);
 circle(rod,126,78,6.4,paint.shaft);
 block(oscillating,40,63,87,30,paint.brass,'#38291f',8);
 block(oscillating,49,65,63,7,'#c19c5b63','none',3);
 block(oscillating,116,61,10,34,paint.iron,'#44372a',3);
 circle(svg,...pivot,10,paint.iron,'#847056',2);
 bolt(svg,...pivot,4);
 const angles=[],strokes=[];
 for(let i=0;i<=48;i++){
  const pose=cylinderPose((phase+i*360/48)*Math.PI/180);
  angles.push({transform:turn(degrees(pose.angle))});
  strokes.push({transform:translate(pivot[0]+pose.length-126)});
 }
 const spinning=[{transform:turn(phase)},{transform:turn(phase+360)}];
 return [motion(flywheel,spinning,period),motion(crank,spinning,period),
  motion(oscillating,angles,period),motion(rod,strokes,period)];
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

function escapement(svg,paint){
 const x=91,y=98,r=46,pivot=[91,33],palletX=37,palletY=30;
 path(svg,'M35 37H147M47 98H137M43 37V110M139 37V110','none','#211d18',13);
 path(svg,'M43 37V110M139 37V110','none','#595045',3);
 bolt(svg,43,39);bolt(svg,139,39);
 support(svg,x,y,22,paint);
 const pendulum=rotatePart(draw(svg,'g'),pivot);
 path(pendulum,'M91 34V174','none','#655440',4);
 circle(pendulum,91,170,17,paint.brass,'#29211a',2);
 circle(pendulum,91,170,13,'none','#a684574c',1);
 bolt(pendulum,91,170,3);
 const escapeWheel=rotatePart(draw(svg,'g'),[x,y]);
 path(escapeWheel,toothRing(x,y,ESCAPE_TEETH,38,r),paint.brass,'#2c2118',1.2);
 circle(escapeWheel,x,y,33,'#201b16','#8a6d48',1);
 for(const a of [0,TAU/3,TAU*2/3])
  path(escapeWheel,`M${x} ${y}L${x+33*Math.cos(a)} ${y+33*Math.sin(a)}`,'none',paint.brass,7);
 circle(escapeWheel,x,y,10,paint.shaft);bolt(escapeWheel,x,y,3.5);
 const anchor=rotatePart(draw(svg,'g'),pivot);
 const bow='M54 63Q68 48 91 33Q114 48 128 63';
 path(anchor,bow,'none','#261f17',10);
 path(anchor,bow,'none',paint.iron,7);
 path(anchor,'M54 63L51 67M128 63L131 67','none',paint.shaft,4);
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
 const steps=[],half=1/(ESCAPE_TEETH*2);
 for(let i=0;i<ESCAPE_TEETH*2;i++){
  const start=i*half,base=initial+Math.floor(i/2)*ESCAPE_PITCH;
  const from=base+(i%2?leftAdvance:0),to=base+(i%2?ESCAPE_PITCH:leftAdvance);
  steps.push({offset:start,transform:turn(from)},
   {offset:start+.39*half,transform:turn(from)},
   {offset:start+.61*half,transform:turn(to)},
   {offset:(i+1)*half,transform:turn(to)});
 }
 return [motion(pendulum,bob,beat),motion(anchor,bob,beat),motion(escapeWheel,steps,beat*ESCAPE_TEETH)];
}

const builders={belt,cylinder,escapement};

export function mountMechanism(parent,spec,light,id){
 const [w,h]=mechanismSize[spec.kind];
 const svg=draw(parent,'svg',{class:'clockwork-mechanism clockwork-'+spec.kind,viewBox:`0 0 ${w} ${h}`,
  'aria-hidden':'true',focusable:'false'});
 Object.assign(svg.style,{position:'absolute',zIndex:'2',pointerEvents:'none',
  left:`${spec.x-spec.width/2}px`,top:`${spec.y-spec.height/2}px`,width:`${spec.width}px`,
  height:`${spec.height}px`,overflow:'hidden',transform:spec.mirrored?'scaleX(-1)':''});
 return builders[spec.kind](svg,palette(svg,id,light),spec.phase).filter(Boolean);
}
