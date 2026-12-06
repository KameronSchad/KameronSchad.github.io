/* First film plays once when visible. Project selection is deliberate; continuous
   rotation is opt-in. Offscreen and background-tab playback always stops. */
(()=>{const root=document.getElementById('engineering-showcase');if(!root)return;
const slides=[...root.querySelectorAll('[data-showcase-slide]')],tabs=[...root.querySelectorAll('[data-showcase-select]')],videos=slides.map(s=>s.querySelector('video')),toggle=root.querySelector('[data-showcase-toggle]');
const motionQuery=matchMedia('(prefers-reduced-motion: reduce)'),reduced=()=>document.documentElement.dataset.motion==='reduce'||motionQuery.matches,saveData=navigator.connection?.saveData===true;
const hoverCapable=matchMedia('(hover:hover) and (pointer:fine)').matches;
let index=Math.max(0,slides.findIndex(s=>!s.hidden)),auto=false,manual=!reduced()&&!saveData,visible=false,hover=false,focused=false,timer=0,epoch=0,failed=false;
const current=()=>videos[index],clear=()=>{clearTimeout(timer);timer=0;};
function updateToggle(){toggle.textContent=auto?'Pause slideshow':manual?'Pause animation':'Play slideshow';toggle.setAttribute('aria-pressed',String(auto||manual));}
function canPlay(){return visible&&!document.hidden&&(auto||manual);}
function canAdvance(){return auto&&visible&&!hover&&!focused&&!document.hidden;}
function schedule(){clear();if(!canAdvance())return;const e=epoch;timer=setTimeout(()=>{if(e===epoch&&canAdvance()&&(current().ended||failed))show(index+1,false);},750);}
function play(){const v=current(),e=epoch;if(!canPlay())return;if(v.ended||failed){schedule();return;}if(!v.paused)return;v.play().then(()=>{if(e!==epoch||!canPlay())v.pause();}).catch(()=>{if(e!==epoch)return;auto=false;manual=false;updateToggle();});}
function sync(){clear();if(!canPlay()){current().pause();return;}if(current().ended||failed)schedule();else play();}
function show(next,user){clear();epoch++;current().pause();index=(next+slides.length)%slides.length;failed=false;
if(user){auto=false;manual=!reduced()&&!saveData;}
slides.forEach((s,i)=>{s.hidden=i!==index;s.classList.toggle('is-active',i===index);tabs[i].setAttribute('aria-pressed',String(i===index));});
hover=hoverCapable&&current().matches(':hover');
const v=current();if(v.readyState>0)v.currentTime=0;updateToggle();sync();}
videos.forEach((v,i)=>{v.addEventListener('ended',()=>{if(i!==index)return;manual=false;updateToggle();schedule();});v.addEventListener('error',()=>{if(i!==index)return;failed=true;manual=false;updateToggle();schedule();});slides[i].querySelector('[data-showcase-replay]').addEventListener('click',()=>{clear();epoch++;failed=false;auto=false;manual=true;if(v.error)v.load();else v.currentTime=0;updateToggle();sync();});});
tabs.forEach((b,i)=>b.addEventListener('click',()=>show(i,true)));
root.querySelector('[data-showcase-prev]').addEventListener('click',()=>show(index-1,true));root.querySelector('[data-showcase-next]').addEventListener('click',()=>show(index+1,true));
toggle.addEventListener('click',()=>{if(auto||manual){auto=false;manual=false;}else{auto=true;manual=false;failed=false;if(current().ended)current().currentTime=0;if(current().error)current().load();}updateToggle();sync();});
if(hoverCapable){videos.forEach((v,i)=>{v.addEventListener('pointerenter',()=>{if(i!==index)return;hover=true;clear();});v.addEventListener('pointerleave',()=>{if(i!==index)return;hover=false;if(current().ended||failed)schedule();});});}
root.addEventListener('focusin',e=>{if(e.target.matches(':focus-visible')){focused=true;clear();}});root.addEventListener('focusout',e=>{if(!root.contains(e.relatedTarget)){focused=false;if(current().ended||failed)schedule();}});
document.addEventListener('visibilitychange',sync);
const stopReduced=()=>{if(reduced()){auto=false;manual=false;updateToggle();sync();}};motionQuery.addEventListener?.('change',stopReduced);new MutationObserver(stopReduced).observe(document.documentElement,{attributes:true,attributeFilter:['data-motion']});
if('IntersectionObserver'in window){const observer=new IntersectionObserver(entries=>{visible=entries.some(e=>e.isIntersecting);if(hoverCapable)hover=current().matches(':hover');sync();},{threshold:.2});observer.observe(root);}else{visible=true;sync();}
updateToggle();
})();
