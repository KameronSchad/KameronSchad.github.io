const root=document.querySelector('.machine-explorer');
const stage=root.querySelector('.explorer-stage');
const canvas=stage.querySelector('canvas');
const assembly=stage.querySelector('.assembly-plane');
const schematic=stage.querySelector('.corexy-plane');
const line=stage.querySelector('.cut-line');
const selector=root.querySelector('#machine-part');
const tabs=[...root.querySelectorAll('[data-machine-view]')];
const reduce=()=>document.documentElement.dataset.motion==='reduce'||matchMedia('(prefers-reduced-motion: reduce)').matches;
let renderer,loading=false,near=false,visible=false,animation=0,progress=0,destination='assembly';
const labels=stage.querySelector('.assembly-labels');
const back=stage.querySelector('.whole-machine');
const spread=root.querySelector('.assembly-spread');
const slider=spread.querySelector('input');
const explode=spread.querySelector('button');
const anchors={
  enclosure:[[0,1,.14],'plexiglass top-1'],gantry:[[-.58,.91,.08],'gantry'],
  claw:[[.11,.19,.17],'claw'],cranks:[[-1,-.66,.15],'cranks-left'],
  winch:[[.15,.86,.14],'winch'],frame:[[.85,.05,-.85],'frame'],
  tension:[[.78,-.8,-.34],'tension-right'],base:[[.53,-.89,.92],'base']
};
const pins=[...labels.querySelectorAll('button')].map(button=>{
  const key=button.dataset.label;
  const leader=labels.querySelector('[data-leader="'+key+'"]');
  button.addEventListener('click',()=>{choose(key);back.focus({preventScroll:true});});
  return {button,anchor:anchors[key],line:leader.querySelector('path'),dot:leader.querySelector('circle'),left:button.classList.contains('callout-left')};
});
function project(projectPoint){
  if(labels.hidden||stage.clientWidth<530)return;
  const width=stage.clientWidth,gap=Math.max(36/stage.clientHeight,.105);
  for(const left of [true,false]){
    const side=pins.filter(pin=>pin.left===left).map(pin=>({...pin,point:projectPoint(...pin.anchor)})).sort((a,b)=>a.point[1]-b.point[1]);
    let last=.08-gap;
    side.forEach((pin,i)=>{
      const [x,y]=pin.point;
      const row=Math.min(.91-(side.length-i-1)*gap,Math.max(last+gap,y));
      const edge=1000*(10+pin.button.offsetWidth)/width,start=left?edge:1000-edge;
      pin.button.style.top=(row*100)+'%';last=row;
      pin.line.setAttribute('d',`M${start} ${row*1000}L${x*1000} ${y*1000}`);
      pin.dot.setAttribute('cx',x*1000);pin.dot.setAttribute('cy',y*1000);
    });
  }
}
function controls(){
  const ready=renderer&&root.dataset.view==='assembly';
  labels.hidden=!ready||selector.value!=='overview';back.hidden=!ready||selector.value==='overview';spread.hidden=!ready;
}
function choose(value){
  selector.value=value;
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
async function load(){
  if(loading||!near||destination!=='assembly')return;
  loading=true;
  try{
    const {createAssembly}=await import('./claw-assembly-renderer.js');
    renderer=await createAssembly(canvas,stage.dataset.model,choose,reduce,project);
    canvas.hidden=false;controls();renderer.focus(selector.value);paint();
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
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;paint();}).observe(stage);
}else{near=visible=true;}
visitHash();paint();load();
