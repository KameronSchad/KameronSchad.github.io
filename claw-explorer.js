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
function choose(value){
  selector.value=value;
  for(const card of root.querySelectorAll('[data-part-info]'))card.hidden=card.dataset.partInfo!==value;
  renderer?.focus(value);
}
const spread=root.querySelector('.assembly-spread');
spread.querySelector('input').addEventListener('input',e=>renderer?.setExploded(Number(e.target.value)/100));
selector.addEventListener('change',()=>choose(selector.value));
async function load(){
  if(loading||!near||destination!=='assembly')return;
  loading=true;
  try{
    const {createAssembly}=await import('./claw-assembly-renderer.js');
    renderer=await createAssembly(canvas,stage.dataset.model,choose,reduce);
    canvas.hidden=false;spread.hidden=false;renderer.focus(selector.value);paint();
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
  root.dataset.view=core?'transition':'assembly';
  root.dispatchEvent(new Event('machineviewchange'));
  const carriage=schematic.querySelector('#corexy-carriage').transform.baseVal.consolidate()?.matrix;
  if(carriage)renderer?.registerCarriage(carriage.e,carriage.f);
  const end=core?1:0,start=progress,begin=performance.now();
  function finish(){
    progress=end;paint();root.dataset.view=view;root.dispatchEvent(new Event('machineviewchange'));
  }
  function step(t){
    const f=Math.min(1,(t-begin)/(740*Math.abs(end-start)));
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
