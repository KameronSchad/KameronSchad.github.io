/* Local visitor preferences: no cookies, tracking or network requests. */
(()=>{
  const key='portfolio.preferences.v1';
  const root=document.documentElement;
  const dark=matchMedia('(prefers-color-scheme: dark)');
  const deviceMotion=matchMedia('(prefers-reduced-motion: reduce)');

  function readPreferences(){
    let saved;
    try{saved=JSON.parse(localStorage.getItem(key));}catch{}
    return {
      theme:['system','light','dark'].includes(saved?.theme)?saved.theme:'system',
      motion:['system','full','reduce'].includes(saved?.motion)?saved.motion:'full'
    };
  }
  let state=readPreferences();

  function apply(){
    const theme=state.theme==='system'?(dark.matches?'dark':'light'):state.theme;
    const motion=state.motion==='system'?(deviceMotion.matches?'reduce':'full'):state.motion;
    if(root.dataset.theme!==theme)root.dataset.theme=theme;
    if(root.dataset.motion!==motion)root.dataset.motion=motion;
    document.querySelectorAll('[data-preference]').forEach(input=>{
      input.checked=state[input.name]===input.value;
    });
    const status=document.querySelector('[data-preference-status]');
    if(status)status.textContent='Currently using '+theme+' appearance and '+(motion==='reduce'?'reduced':'full')+' motion.';
  }

  function persist(){
    let ok=true;
    try{localStorage.setItem(key,JSON.stringify(state));}catch{ok=false;}
    apply();
    const message=document.querySelector('[data-preference-save]');
    if(message)message.textContent=ok?'Preferences saved on this browser.':'Browser storage unavailable. Preferences apply to this page only.';
  }

  apply();
  for(const media of [dark,deviceMotion]){
    if(media.addEventListener)media.addEventListener('change',apply);
    else media.addListener(apply);
  }
  function refresh(){
    state=readPreferences();
    apply();
  }
  window.addEventListener('storage',event=>{
    if(event.key===key||event.key===null)refresh();
  });
  window.addEventListener('pageshow',event=>{if(event.persisted)refresh();});
  document.addEventListener('DOMContentLoaded',()=>{
    apply();
    document.querySelectorAll('[data-preference]').forEach(input=>{
      input.addEventListener('change',()=>{
        if(input.checked){
          state[input.name]=input.value;
          persist();
        }
      });
    });
    document.querySelector('[data-preference-reset]')?.addEventListener('click',()=>{
      state={theme:'system',motion:'full'};
      persist();
    });
  });
})();
