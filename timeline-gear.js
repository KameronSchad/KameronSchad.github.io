/* Static rack + composited rolling pinion. Mouse wheel easing changes the actual
   scroll position, never the pinion phase relative to the rack. */
(()=>{'use strict';
const axis=document.querySelector('.milestone-axis'),lane=axis?.querySelector('.timeline-gear-lane'),svg=lane?.querySelector('.timeline-gear');
if(!svg||!window.requestAnimationFrame)return;
const rows=[...axis.querySelectorAll('[data-gear-year]')];
if(!rows.length)return;
const N=24,alpha=20*Math.PI/180,inv=a=>Math.tan(a)-a;
const narrow=matchMedia('(max-width:760px),(hover:none),(pointer:coarse)');
const motion=matchMedia('(prefers-reduced-motion:reduce)');
const reduced=()=>motion.matches||document.documentElement.dataset.motion==='reduce';
const rack=svg.querySelector('.timeline-rack'),carriage=lane.querySelector('.timeline-pinion-carriage'),pinion=lane.querySelector('.timeline-pinion'),wheel=lane.querySelector('.timeline-wheel'),teeth=wheel.querySelector('.timeline-teeth'),ring=wheel.querySelector('.timeline-wheel-ring'),holes=wheel.querySelector('.timeline-wheel-holes'),hub=pinion.querySelector('.timeline-hub'),month=pinion.querySelector('.timeline-gear-month'),year=pinion.querySelector('.timeline-gear-year');
const fmt=n=>Number(n.toFixed(4));
const path=pts=>pts.map(([x,y],i)=>(i?'L':'M')+fmt(x)+' '+fmt(y)).join(' ')+' Z';
let geom=null,frame=0,dirty=true,active=true,anchors=[],lastY=NaN,lastAnchor=null;
let wheelTarget=null,wheelPosition=0,wheelTime=0,ownScroll=null;
function build(){
 const w=svg.clientWidth,h=svg.clientHeight;if(!w||!h)return;
 const scale=narrow.matches?.75:1.5,m=3.5*scale,r=N*m/2,p=Math.PI*m,rb=r*Math.cos(alpha),ra=r+m,rr=r-1.25*m,back=.12*m;
 const pitchX=narrow.matches?15:23,cx=pitchX+r,half=(p/2-back/2)/(2*r);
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
 svg.setAttribute('viewBox','0 0 '+w+' '+h);
 const pad=ra+2,side=2*pad,viewBox=[-pad,-pad,side,side].map(fmt).join(' ');
 carriage.style.width=side+'px';carriage.style.height=side+'px';
 wheel.setAttribute('viewBox',viewBox);pinion.setAttribute('viewBox',viewBox);
 const top=svg.getBoundingClientRect().top;geom={h,cx,r,ra,p,pad,docTop:top+scrollY};svg.dataset.pitch=String(p);svg.dataset.pitchRadius=String(r);svg.dataset.teeth=String(N);lastY=NaN;lastAnchor=null;
 anchors=rows.map(row=>{const dot=row.querySelector('.milestone-dot').getBoundingClientRect();return {y:dot.top+dot.height/2-top,month:row.dataset.gearMonth,year:row.dataset.gearYear};});
 dirty=false;
}
// Use cached document coordinates, so ordinary scroll frames do not measure
// the rack, markers or any other layout boxes.
function paint(scroll){
 if(!geom)return;
 const {h,cx,r,ra,pad,docTop}=geom,margin=ra+2;
 const desired=reduced()?margin:innerHeight*.48+scroll-docTop;
 const y=Math.max(margin,Math.min(Math.max(margin,h-margin),desired));
 if(y===lastY)return;
 lastY=y;
 const degrees=180+180/N+y/r*180/Math.PI;
 carriage.style.transform='translate3d('+fmt(cx-pad)+'px,'+fmt(y-pad)+'px,0)';
 wheel.style.transform='rotate('+fmt(degrees%360)+'deg)';
 svg.dataset.travel=String(y);svg.dataset.rotation=String(degrees);
 const a=anchors.reduce((best,x)=>Math.abs(x.y-y)<Math.abs(best.y-y)?x:best,anchors[0]);
 if(a&&a!==lastAnchor){lastAnchor=a;if(month.textContent!==a.month)month.textContent=a.month;if(year.textContent!==a.year)year.textContent=a.year;}
}
function stopWheel(){wheelTarget=null;wheelTime=0;ownScroll=null;}
function draw(now){
 frame=0;if(dirty)build();if(!geom)return;
 if(wheelTarget!==null){
  if(reduced()||document.hidden){stopWheel();}
  else{
   const dt=wheelTime?Math.min(40,now-wheelTime):16.67;wheelTime=now;
   const delta=wheelTarget-wheelPosition;
   wheelPosition=Math.abs(delta)<.5?wheelTarget:wheelPosition+delta*(1-Math.exp(-dt/76));
   ownScroll=Math.round(wheelPosition);
   window.scrollTo({top:wheelPosition,behavior:'instant'});
   // The gear follows the actual scroll position, including pixel rounding.
   if(Math.abs(wheelTarget-wheelPosition)<.5)stopWheel();
  }
 }
 paint(scrollY);
 if(wheelTarget!==null)schedule();
}
function schedule(){if(!frame&&!document.hidden&&(active||dirty||wheelTarget!==null))frame=requestAnimationFrame(draw);}
function resize(){dirty=true;schedule();}
axis.classList.add('gear-timeline-ready');lane.removeAttribute('hidden');resize();
window.addEventListener('scroll',()=>{
 if(wheelTarget!==null&&ownScroll!==null&&Math.abs(scrollY-ownScroll)>2)stopWheel();
 if(!reduced())schedule();
},{passive:true});
// Smooth only conventional wheel notches over the vertical milestone section.
// Native touch, trackpad pixel gestures, keyboard, scrollbar and zoom remain
// untouched. Never intercept a horizontal or nested scrollable surface.
axis.addEventListener('wheel',e=>{
 if(reduced()||narrow.matches||e.defaultPrevented||!e.cancelable||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||Math.abs(e.deltaX)>0||!e.deltaY){if(wheelTarget!==null)stopWheel();return;}
 const d=Math.abs(e.deltaY);
 const notch=e.deltaMode!==0||(Number.isInteger(d)&&d>=50&&(d%100===0||d%120===0||d%53===0));
 if(!notch){if(wheelTarget!==null)stopWheel();return;}
 for(let el=e.target;el&&el!==axis;el=el.parentElement){if(el.scrollHeight>el.clientHeight+2&&/auto|scroll/.test(getComputedStyle(el).overflowY)){stopWheel();return;}}
 const distance=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?innerHeight:1);
 const max=document.documentElement.scrollHeight-innerHeight;
 const from=wheelTarget===null?scrollY:wheelTarget;
 const target=Math.max(0,Math.min(max,from+distance));
 if(Math.abs(target-from)<.5){stopWheel();return;}
 e.preventDefault();
 if(wheelTarget===null||Math.sign(distance)!==Math.sign(wheelTarget-scrollY)){wheelPosition=scrollY;wheelTime=0;ownScroll=null;}
 wheelTarget=Math.max(0,Math.min(max,(wheelTarget===null||Math.sign(distance)!==Math.sign(wheelTarget-scrollY)?scrollY:from)+distance));
 schedule();
},{passive:false});
for(const event of ['pointerdown','touchstart','keydown'])window.addEventListener(event,stopWheel,{passive:true});
window.addEventListener('resize',resize,{passive:true});
narrow.addEventListener?.('change',()=>{stopWheel();resize();});motion.addEventListener?.('change',()=>{stopWheel();resize();});
document.addEventListener('visibilitychange',()=>{if(document.hidden){stopWheel();if(frame){cancelAnimationFrame(frame);frame=0;}}else resize();});
new MutationObserver(()=>{stopWheel();resize();}).observe(document.documentElement,{attributes:true,attributeFilter:['data-motion']});
if('ResizeObserver'in window){const observer=new ResizeObserver(resize);observer.observe(axis);const main=axis.closest('main');if(main)observer.observe(main);}
document.fonts?.ready.then(resize);
window.addEventListener('load',resize,{once:true});
if('IntersectionObserver'in window)new IntersectionObserver(([entry])=>{active=entry.isIntersecting;if(active)resize();},{rootMargin:'100px'}).observe(axis);
})();
