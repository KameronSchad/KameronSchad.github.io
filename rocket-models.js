/* A single persistent camera and scene for all original STEP-derived meshes. */
const section = document.getElementById('rocket-model-section');
const select = document.getElementById('rocket-profile');
const download = document.getElementById('rocket-model-download');
const reset = document.getElementById('rocket-reset');
const viewport = document.getElementById('rocket-model');
const status = document.getElementById('rocket-model-status');
const staticToggle=document.getElementById('rocket-static-toggle');
const staticPreview=document.getElementById('rocket-static-preview');
const staticImage=document.getElementById('rocket-static-image');
let viewerReady=false, viewerResize=()=>{}, viewerStarting=false;
const touchFirst=matchMedia("(max-width:760px), (pointer:coarse)").matches || navigator.connection?.saveData === true;
function updateStatic(){staticImage.src='../assets/rocket-static-'+select.value+'.webp';staticImage.alt='Static CAD view of '+select.value+' rocket assembly';}
function showMode(){const useStatic=!viewerReady||staticToggle.checked;viewport.hidden=useStatic;staticPreview.hidden=!useStatic;viewport.style.display=useStatic?'none':'';staticPreview.style.display=useStatic?'':'none';reset.disabled=useStatic;if(!useStatic)requestAnimationFrame(viewerResize);}
staticToggle.addEventListener('change',()=>{if(!staticToggle.checked&&!viewerReady){startViewer();}else showMode();});
select.addEventListener('change',updateStatic);
updateStatic();showMode();
const modelDir = new URL('../assets/models/rocket/', location.href);
const allowed = new Set(['blunt','hemisphere','biconic','conic','bowed','elliptical','parabolic','ogive']);
function updateDownload(){
  if(allowed.has(select.value)) download.href = new URL(select.value+'.step', modelDir).href;
}
select.addEventListener('change',updateDownload);
updateDownload();
async function init(){
  const [THREE,{GLTFLoader},{OrbitControls}] = await Promise.all([
    import('three'), import('three/addons/loaders/GLTFLoader.js'), import('three/addons/controls/OrbitControls.js')
  ]);
  const scene=new THREE.Scene();
  const camera=new THREE.PerspectiveCamera(35,1,0.001,10);
  const renderer=new THREE.WebGLRenderer({alpha:true,antialias:true});
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));
  renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderer.toneMapping=THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.05;
  viewport.appendChild(renderer.domElement);
  renderer.domElement.setAttribute('aria-label','Drag to rotate, scroll or pinch to zoom, right-drag or two-finger drag to pan');
  const controls=new OrbitControls(camera,renderer.domElement);
  controls.enableDamping=false;controls.minDistance=0.07;controls.maxDistance=1.2;
  controls.target.set(0,0.0778,0);
  camera.position.set(0.18,0.15,0.27);
  controls.update();controls.saveState();
  scene.add(new THREE.HemisphereLight(0xffffff,0x828282,1.8));
  const key=new THREE.DirectionalLight(0xffffff,2.0);key.position.set(0.3,0.45,0.4);scene.add(key);
  const fill=new THREE.DirectionalLight(0xffffff,0.65);fill.position.set(-0.35,0.15,0.1);scene.add(fill);
  const rim=new THREE.DirectionalLight(0xffffff,1.0);rim.position.set(0.1,0.25,-0.4);scene.add(rim);
  const render=()=>renderer.render(scene,camera);
  const resize=()=>{const w=viewport.clientWidth,h=viewport.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();render();};
  viewerResize=resize;new ResizeObserver(resize).observe(viewport);
  controls.addEventListener('change',render);
  reset.addEventListener('click',()=>{controls.reset();render();});
  viewport.addEventListener('keydown',e=>{if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','+','-','='].includes(e.key))return;e.preventDefault();const offset=camera.position.clone().sub(controls.target);const sph=new THREE.Spherical().setFromVector3(offset);if(e.key==='ArrowLeft')sph.theta-=0.12;if(e.key==='ArrowRight')sph.theta+=0.12;if(e.key==='ArrowUp')sph.phi-=0.12;if(e.key==='ArrowDown')sph.phi+=0.12;if(e.key==='+'||e.key==='=')sph.radius*=0.9;if(e.key==='-')sph.radius*=1.1;sph.makeSafe();sph.radius=THREE.MathUtils.clamp(sph.radius,controls.minDistance,controls.maxDistance);camera.position.copy(controls.target).add(new THREE.Vector3().setFromSpherical(sph));controls.update();render();});
  const loader=new GLTFLoader(),cache=new Map();
  function getModel(name){
    if(!cache.has(name)){
      const promise=loader.loadAsync(new URL(name+'.glb?v=2',modelDir).href).then(gltf=>gltf.scene);
      cache.set(name,promise);promise.catch(()=>cache.delete(name));
    }
    return cache.get(name);
  }
  let displayed=null,request=0;
  async function switchProfile(){
    const name=select.value;if(!allowed.has(name))return;
    const seq=++request;
    status.textContent='Loading '+select.selectedOptions[0].textContent+' assembly…';
    try{
      const model=await getModel(name);
      if(seq!==request)return;
      // Do not fit, re-center, re-orient or modify the camera. Only swap geometry.
      if(displayed)scene.remove(displayed);
      scene.add(model);displayed=model;render();
      status.textContent='Rotate, pan or zoom. Your view is preserved when changing profiles.';
    }catch(e){if(seq===request){staticToggle.checked=true;showMode();status.textContent='Unable to load the selected model. Static preview and STEP download are available.';}}
  }
  select.addEventListener('change',switchProfile);
  viewerReady=true;staticToggle.disabled=false;showMode();resize();await switchProfile();
  // Cache models on demand only; avoid downloading seven unused assemblies.
}
function startViewer(){
  if(viewerReady||viewerStarting)return;
  viewerStarting=true;staticToggle.disabled=true;
  status.textContent='Loading interactive CAD viewer…';
  init().catch(()=>{
    status.textContent='The 3D viewer could not start. Static preview and STEP download remain available.';
    viewerReady=false;staticToggle.checked=true;showMode();reset.disabled=true;
  }).finally(()=>{viewerStarting=false;staticToggle.disabled= !viewerReady;});
}
if(touchFirst){staticToggle.checked=true;staticToggle.disabled=false;status.textContent='Static preview. Turn off Static preview to load interactive CAD.';showMode();}
else{
 const disclosure=section.closest('details');
 if(disclosure&&!disclosure.open){
  staticToggle.checked=true;staticToggle.disabled=false;showMode();
  status.textContent='Static preview. Open this section to load interactive CAD.';
  const onOpen=()=>{if(!disclosure.open)return;disclosure.removeEventListener('toggle',onOpen);staticToggle.checked=false;startViewer();};
  disclosure.addEventListener('toggle',onOpen);
 }else{staticToggle.checked=false;startViewer();}
}

