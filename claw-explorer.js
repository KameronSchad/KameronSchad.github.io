const root=document.querySelector('.machine-explorer');
const stage=root.querySelector('.explorer-stage');
const canvas=stage.querySelector('canvas');
const assembly=stage.querySelector('.assembly-plane');
const schematic=stage.querySelector('.corexy-plane');
const line=stage.querySelector('.cut-line');
const selector=root.querySelector('#machine-part');
const tabs=[...root.querySelectorAll('[data-machine-view]')];
const reduce=()=>document.documentElement.dataset.motion==='reduce';
let renderer,loading=false,near=false,visible=false,animation=0,progress=0,destination='assembly';
const labels=stage.querySelector('.assembly-labels');
const back=stage.querySelector('.whole-machine');
const demoButton=stage.querySelector('.part-demo');
function dismissDemo(){
  renderer?.stopDemo();demoButton.hidden=true;
}
demoButton.addEventListener('click',()=>{
  const paused=demoButton.textContent==='Pause demo';
  renderer?.pauseDemo(paused);
  demoButton.textContent=paused?'Resume demo':'Pause demo';
});
const spread=root.querySelector('.assembly-spread');
const slider=spread.querySelector('input');
const explode=spread.querySelector('button');
const motionPanel=root.querySelector('.machine-motion');
const play=motionPanel.querySelector('button');
const axes=[...motionPanel.querySelectorAll('input')];
const pose={x:0,y:0,z:0};
let poseChanged=false,cycle=null,motionFrame=0;
function applyPose(){
  for(const input of axes){
    const value=pose[input.dataset.axis];input.value=String(Math.round(value));
    input.setAttribute('aria-valuetext',Math.round(value)+' percent');
  }
  renderer?.setPose(pose.x,pose.y,pose.z);
}
function stopCycle(){
  cycle=null;cancelAnimationFrame(motionFrame);motionFrame=0;
  play.textContent='Run motion cycle';play.setAttribute('aria-pressed','false');
}
function runFrame(time){
  motionFrame=0;
  if(!cycle||!visible||document.hidden||root.dataset.view!=='assembly')return;
  if(cycle.last&&time-cycle.last<15){motionFrame=requestAnimationFrame(runFrame);return;}
  cycle.time+=cycle.last?Math.min(100,time-cycle.last):0;cycle.last=time;
  const idx=Math.min(cycle.points.length-2,Math.floor(cycle.time/2300));
  const a=cycle.points[idx],b=cycle.points[idx+1],t=Math.min(1,cycle.time/2300-idx),ease=t*t*(3-2*t);
  for(const key of ['x','y','z'])pose[key]=a[key]+(b[key]-a[key])*ease;
  poseChanged=true;applyPose();
  if(idx===cycle.points.length-2&&t===1)stopCycle();else motionFrame=requestAnimationFrame(runFrame);
}
function resumeCycle(){
  if(cycle&&!cycle.paused&&!motionFrame&&visible&&!document.hidden&&root.dataset.view==='assembly'){
    cycle.last=0;motionFrame=requestAnimationFrame(runFrame);
  }
}
play.addEventListener('click',()=>{
  dismissDemo();
  if(cycle){
    cycle.paused=!cycle.paused;
    play.textContent=cycle.paused?'Resume motion':'Pause motion';
    play.setAttribute('aria-pressed',String(!cycle.paused));
    if(cycle.paused){cancelAnimationFrame(motionFrame);motionFrame=0;}else resumeCycle();
    return;
  }
  const start={...pose};
  cycle={time:0,last:0,points:[start,{x:64,y:54,z:0},{x:64,y:54,z:90},
    {x:64,y:54,z:0},{x:-92,y:-83,z:0},{x:-92,y:-83,z:46},{x:-92,y:-83,z:0},start]};
  play.textContent='Pause motion';play.setAttribute('aria-pressed','true');resumeCycle();
});
for(const input of axes)input.addEventListener('input',()=>{
  dismissDemo();stopCycle();pose[input.dataset.axis]=Number(input.value);poseChanged=true;applyPose();
});
document.addEventListener('visibilitychange',resumeCycle);
const anchors={
  enclosure:[[0,1,.14],'plexiglass top-1'],gantry:[[-.58,.91,.08],'gantry'],
  claw:[[.113,.258,.224],'claw'],cranks:[[-1,-.66,.15],'cranks-left'],
  winch:[[.177,.92,.19],'winch'],frame:[[.85,.05,-.85],'frame'],
  tension:[[.687,-.779944,-.3347],'tension-right'],base:[[.541,-.893,.996],'base']
};
const pins=[...labels.querySelectorAll('button')].map((button,index)=>{
  const key=button.dataset.label;
  const leader=labels.querySelector('[data-leader="'+key+'"]');
  function emphasize(active){
    leader.classList.toggle('active',active);
    renderer?.highlight(active?key:'');
  }
  button.addEventListener('pointerenter',()=>emphasize(true));
  button.addEventListener('pointerleave',()=>emphasize(false));
  button.addEventListener('focus',()=>emphasize(true));
  button.addEventListener('blur',()=>emphasize(false));
  button.addEventListener('click',()=>{choose(key);back.focus({preventScroll:true});});
  return {button,index,anchor:anchors[key],line:leader.querySelector('path'),dot:leader.querySelector('circle'),left:button.classList.contains('callout-left')};
});
// Keep a stable rail order, even when projected anchors cross during orbit.
const rails=[['enclosure','gantry','claw','cranks'],['winch','frame','tension','base']]
  .map(keys=>keys.map(key=>pins.find(p=>p.button.dataset.label===key)));
function project(projectPoint,returning){
  if(labels.hidden||stage.clientWidth<530)return;
  const width=stage.clientWidth,gap=Math.max(37/stage.clientHeight,.10);
  labels.classList.toggle('returning',returning);
  const edges=pins.map(pin=>1000*(10+pin.button.offsetWidth)/width);
  for(const side of rails){
    const points=side.map(pin=>projectPoint(...pin.anchor));
    const rows=points.map(([,y],i)=>Math.max(.08+i*gap,Math.min(.92-(side.length-1-i)*gap,y)));
    for(let i=1;i<rows.length;i++){
      if(rows[i]-rows[i-1]>=gap)continue;
      // Pool colliding labels at their mean, leaving the leader dots on the real components.
      let first=i,mean=rows[i]-i*gap;
      while(first>0&&rows[first-1]-(first-1)*gap>mean){
        first--;mean+=((rows[first]-first*gap)-mean)/(i-first+1);
      }
      for(let j=first;j<=i;j++)rows[j]=mean+j*gap;
    }
    side.forEach((pin,i)=>{
      const [x,y]=points[i],row=rows[i],edge=edges[pin.index],start=pin.left?edge:1000-edge;
      const end=x*1000,dy=y*1000,cy=row*1000,mid=start+(end-start)*.16;
      pin.button.style.top=(row*100)+'%';
      pin.line.setAttribute('d',`M${start} ${cy} L${mid} ${cy} L${end} ${dy}`);
      pin.dot.setAttribute('cx',end);pin.dot.setAttribute('cy',dy);
    });
  }
}
function controls(){
  const ready=renderer&&root.dataset.view==='assembly';
  motionPanel.hidden=!ready;labels.hidden=!ready||selector.value!=='overview';back.hidden=!ready||selector.value==='overview';spread.hidden=!ready;
}
function choose(value){
  if(cycle)stopCycle();
  selector.value=value;
  demoButton.hidden=value==='overview'||reduce();
  demoButton.textContent='Pause demo';
  labels.classList.toggle('returning',value==='overview'&&!reduce());
  for(const card of root.querySelectorAll('[data-part-info]'))card.hidden=card.dataset.partInfo!==value;
  controls();renderer?.focus(value);
}
back.addEventListener('click',()=>{choose('overview');selector.focus({preventScroll:true});});
let explosionAnimation=0,spreadTarget=null;
function setSpread(number){
  slider.value=String(number);renderer?.setExploded(Number(slider.value)/100);
  explode.textContent=(spreadTarget??number)>0?'Put together':'Take apart';
}
slider.addEventListener('input',()=>{cancelAnimationFrame(explosionAnimation);spreadTarget=null;setSpread(Number(slider.value));});
explode.addEventListener('click',()=>{
  cancelAnimationFrame(explosionAnimation);
  const start=Number(slider.value),end=(spreadTarget??start)>0?0:100,begin=performance.now();
  spreadTarget=end;
  function tick(now){
    const t=reduce()?1:Math.min(1,(now-begin)/Math.max(1,9*Math.abs(end-start)));
    setSpread(start+(end-start)*t*t*(3-2*t));
    if(t<1)explosionAnimation=requestAnimationFrame(tick);else spreadTarget=null;
  }
  tick(begin);
});
selector.addEventListener('change',()=>choose(selector.value));
new MutationObserver(()=>{
  if(reduce()){
    stopCycle();
    dismissDemo();
  }else if(root.dataset.view==='assembly'&&selector.value!=='overview'){
    demoButton.hidden=false;
    demoButton.textContent='Resume demo';
  }
}).observe(document.documentElement,{attributeFilter:['data-motion']});
async function load(){
  if(loading||!near||destination!=='assembly')return;
  loading=true;
  try{
    const {createAssembly}=await import('./claw-assembly-renderer.js?v=4');
    renderer=await createAssembly(canvas,stage.dataset.model,choose,reduce,project);
    canvas.hidden=false;applyPose();controls();renderer.focus(selector.value);paint();
  }catch{
    root.querySelector('.assembly-hint').textContent='CAD preview · Use the component menu to explore the build.';
  }
}
function paint(){
  // The first third aligns the camera. The remainder uncovers the schematic.
  const cut=Math.min(1,progress/.36);
  const wipe=Math.max(0,(progress-.36)/.64);
  schematic.style.clipPath='inset(0 '+(100*(1-wipe))+'% 0 0)';
  line.style.left=wipe*100+'%';
  line.style.visibility=wipe>0&&wipe<1?'visible':'hidden';
  assembly.style.visibility=wipe===1?'hidden':'visible';
  renderer?.setVisible(visible&&wipe<1);
  renderer?.setCut(cut);
}
function toggle(view,instant=false){
  const leaving=destination;
  if(view!==leaving){
    dismissDemo();stopCycle();
    if(view==='corexy'&&poseChanged)root.dispatchEvent(new CustomEvent('assemblyposition',{detail:{...pose}}));
    if(leaving==='corexy'){
      const a=Number(root.querySelector('[data-crank=left]').value),b=Number(root.querySelector('[data-crank=right]').value);
      pose.x=(a+b)/2;pose.y=(a-b)/2;applyPose();
    }
  }
  destination=view;
  root.dataset.view=view;
  tabs.forEach(tab=>tab.setAttribute('aria-pressed',String(tab.dataset.machineView===view)));
  const core=view==='corexy';
  for(const [node,inactive] of [[assembly,core],[schematic,!core],[root.querySelector('#assembly-controls'),core],[root.querySelector('#corexy-controls'),!core]]){
    node.inert=inactive;node.setAttribute('aria-hidden',String(inactive));
  }
  for(const note of root.querySelectorAll('[data-view-note]'))note.hidden=note.dataset.viewNote!==view;
  cancelAnimationFrame(animation);animation=0;
  // Pause the schematic during the sweep so the carriage is still at the reveal.
  root.dataset.view='transition';controls();
  root.dispatchEvent(new Event('machineviewchange'));
  const carriage=schematic.querySelector('#corexy-carriage').transform.baseVal.consolidate()?.matrix;
  if(carriage)renderer?.registerCarriage(carriage.e,carriage.f);
  const end=core?1:0,start=progress,begin=performance.now();
  function finish(){
    progress=end;root.dataset.view=view;controls();paint();renderer?.redraw();root.dispatchEvent(new Event('machineviewchange'));
  }
  function step(t){
    const f=Math.min(1,(t-begin)/(2100*Math.abs(end-start)));
    progress=start+(end-start)*f*f*(3-2*f);paint();
    if(f<1&&!reduce())animation=requestAnimationFrame(step);else finish();
  }
  if(instant||reduce()||!visible||start===end)finish();else animation=requestAnimationFrame(step);
  load();
}
for(const tab of tabs)tab.addEventListener('click',()=>{
  const view=tab.dataset.machineView;
  if(view!==destination)toggle(view);
  if(['#corexy-view','#interactive-gantry'].includes(location.hash))history.replaceState(null,'',view==='corexy'?'#corexy-view':'#interactive-gantry');
});
function visitHash(){
  if(location.hash==='#corexy-view')toggle('corexy',true);
  else if(location.hash==='#interactive-gantry')toggle('assembly',true);
}
document.addEventListener('click',e=>{
  const link=e.target.closest('a[href="#corexy-view"],a[href="#interactive-gantry"]');
  if(link&&root.contains(link)&&link.hash==='#corexy-view'){
    e.preventDefault();tabs[1].focus({preventScroll:true});tabs[1].click();
  }else if(link&&link.hash===location.hash)visitHash();
});
window.addEventListener('hashchange',visitHash);
if('IntersectionObserver' in window){
  new IntersectionObserver(([entry],obs)=>{if(entry.isIntersecting){near=true;load();obs.disconnect();}},{rootMargin:'240px'}).observe(stage);
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;if(!visible&&cycle)cycle.last=0;paint();resumeCycle();}).observe(stage);
}else{near=visible=true;}
visitHash();paint();load();
