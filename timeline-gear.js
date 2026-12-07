/* A stationary 20-degree rack and a rolling involute pinion. Geometry and
   animation use the same pitch radius; scroll displacement is never eased. */
(()=>{'use strict';
const axis=document.querySelector('.milestone-axis'),svg=axis?.querySelector('.timeline-gear');
if(!svg||!window.requestAnimationFrame)return;
const rows=[...axis.querySelectorAll('[data-gear-year]')];
if(!rows.length)return;
const N=24,alpha=20*Math.PI/180,inv=a=>Math.tan(a)-a;
const narrow=matchMedia('(max-width:760px),(hover:none),(pointer:coarse)');
const motion=matchMedia('(prefers-reduced-motion:reduce)');
const reduced=()=>motion.matches||document.documentElement.dataset.motion==='reduce';
const rack=svg.querySelector('.timeline-rack'),pinion=svg.querySelector('.timeline-pinion'),wheel=svg.querySelector('.timeline-wheel'),teeth=svg.querySelector('.timeline-teeth'),ring=svg.querySelector('.timeline-wheel-ring'),holes=svg.querySelector('.timeline-wheel-holes'),hub=svg.querySelector('.timeline-hub'),month=svg.querySelector('.timeline-gear-month'),year=svg.querySelector('.timeline-gear-year');
const fmt=n=>Number(n.toFixed(4));
const path=pts=>pts.map(([x,y],i)=>(i?'L':'M')+fmt(x)+' '+fmt(y)).join(' ')+' Z';
let geom=null,frame=0,dirty=true,active=true,anchors=[];
function build(){
 const w=svg.clientWidth,h=svg.clientHeight;if(!w||!h)return;
 const scale=narrow.matches?.62:1.25,m=3.5*scale,r=N*m/2,p=Math.PI*m,rb=r*Math.cos(alpha),ra=r+m,rr=r-1.25*m,back=.12*m;
 const pitchX=narrow.matches?14:18,cx=pitchX+r,half=(p/2-back/2)/(2*r);
 const angle=rad=>half+inv(alpha)-inv(Math.acos(Math.min(1,rb/rad)));
 const pts=[];
 for(let i=0;i<N;i++){
  const c=2*Math.PI*i/N,point=(rad,a)=>[rad*Math.cos(c+a),rad*Math.sin(c+a)];
  pts.push(point(rr,-angle(rb)));
  for(let j=0;j<=12;j++){const rad=rb+(ra-rb)*j/12;pts.push(point(rad,-angle(rad)));}
  for(let j=1;j<=6;j++)pts.push(point(ra,-angle(ra)+2*angle(ra)*j/6));
  for(let j=11;j>=0;j--){const rad=rb+(ra-rb)*j/12;pts.push(point(rad,angle(rad)));}
  pts.push(point(rr,angle(rb)));
  for(let j=1;j<=6;j++)pts.push(point(rr,angle(rb)+(2*Math.PI/N-2*angle(rb))*j/6));
 }
 teeth.setAttribute('d',path(pts));
 const root=-1.25*m,tip=m,halfWidth=(p/2-back/2)/2,rootW=halfWidth-root*Math.tan(alpha),tipW=halfWidth-tip*Math.tan(alpha),left=pitchX-4*m;
 const rp=[[left,-2*p],[pitchX+root,-2*p]];
 for(let i=-1;i<=Math.ceil(h/p)+1;i++){const y=i*p;rp.push([pitchX+root,y-rootW],[pitchX+tip,y-tipW],[pitchX+tip,y+tipW],[pitchX+root,y+rootW]);}
 rp.push([pitchX+root,h+3*p],[left,h+3*p]);rack.setAttribute('d',path(rp));
 ring.setAttribute('r',fmt(rr*.91));hub.setAttribute('r',fmt(r*.59));
 holes.replaceChildren();
 for(let i=0;i<8;i++){const a=i*Math.PI/4,c=document.createElementNS('http://www.w3.org/2000/svg','circle');c.setAttribute('cx',fmt(r*.75*Math.cos(a)));c.setAttribute('cy',fmt(r*.75*Math.sin(a)));c.setAttribute('r',fmt(m*.8));holes.append(c);}
 month.style.fontSize=(10*scale)+'px';year.style.fontSize=(20*scale)+'px';month.setAttribute('y',-3*scale);year.setAttribute('y',15*scale);
 svg.setAttribute('viewBox','0 0 '+w+' '+h);geom={h,cx,r,ra,p};svg.dataset.pitch=String(p);svg.dataset.pitchRadius=String(r);svg.dataset.teeth=String(N);
 const top=svg.getBoundingClientRect().top;
 anchors=rows.map(row=>{const dot=row.querySelector('.milestone-dot').getBoundingClientRect();return {y:dot.top+dot.height/2-top,month:row.dataset.gearMonth,year:row.dataset.gearYear};});
 dirty=false;
}
function draw(){
 frame=0;if(dirty)build();if(!geom)return;
 const {h,cx,r,ra}=geom,top=svg.getBoundingClientRect().top,margin=ra+2;
 const desired=reduced()?margin:innerHeight*.48-top;
 const y=Math.max(margin,Math.min(Math.max(margin,h-margin),desired));
 // Screen coordinates have positive Y downward. For a rack to the left,
 // positive (clockwise) rotation cancels downward pitch-point velocity.
 const degrees=180+180/N+y/r*180/Math.PI;
 pinion.setAttribute('transform','translate('+fmt(cx)+' '+fmt(y)+')');
 wheel.setAttribute('transform','rotate('+fmt(degrees)+')');
 svg.dataset.travel=String(y);svg.dataset.rotation=String(degrees);
 const a=anchors.reduce((best,x)=>Math.abs(x.y-y)<Math.abs(best.y-y)?x:best,anchors[0]);
 if(a){if(month.textContent!==a.month)month.textContent=a.month;if(year.textContent!==a.year)year.textContent=a.year;}
}
function schedule(){if(!frame&&!document.hidden&&(active||dirty))frame=requestAnimationFrame(draw);}
function resize(){dirty=true;schedule();}
axis.classList.add('gear-timeline-ready');svg.removeAttribute('hidden');resize();
window.addEventListener('scroll',()=>{if(!reduced())schedule();},{passive:true});
window.addEventListener('resize',resize,{passive:true});
narrow.addEventListener?.('change',resize);motion.addEventListener?.('change',resize);
document.addEventListener('visibilitychange',()=>{if(document.hidden&&frame){cancelAnimationFrame(frame);frame=0;}else if(!document.hidden)resize();});
new MutationObserver(resize).observe(document.documentElement,{attributes:true,attributeFilter:['data-motion']});
if('ResizeObserver'in window)new ResizeObserver(resize).observe(axis);
if('IntersectionObserver'in window)new IntersectionObserver(([entry])=>{active=entry.isIntersecting;if(active)resize();},{rootMargin:'100px'}).observe(axis);
})();
