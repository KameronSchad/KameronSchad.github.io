/* Local visitor preferences: no cookies, tracking or network requests. */
(()=>{
 const key='portfolio.preferences.v1',root=document.documentElement;
 const dark=matchMedia('(prefers-color-scheme: dark)'),motion=matchMedia('(prefers-reduced-motion: reduce)');
 let saved={};try{saved=JSON.parse(localStorage.getItem(key)||'{}')||{}}catch{}
 let state={theme:['system','light','dark'].includes(saved.theme)?saved.theme:'system',motion:saved.motion==='reduce'?'reduce':'system',decorations:saved.decorationsVersion===2&&saved.decorations==='off'?'off':'on',decorationsVersion:2};
 const apply=()=>{root.dataset.theme=state.theme==='system'?(dark.matches?'dark':'light'):state.theme;root.dataset.motion=state.motion==='reduce'||motion.matches?'reduce':'system';root.dataset.decorations=state.decorations;};
 const sync=()=>{document.querySelectorAll('[data-preference]').forEach(input=>{input.checked=state[input.name]===input.value;});const s=document.querySelector('[data-preference-status]');if(s)s.textContent='Currently using '+root.dataset.theme+' appearance and '+(root.dataset.motion==='reduce'?'reduced':'standard')+' motion.';};
 const persist=()=>{let ok=true;try{localStorage.setItem(key,JSON.stringify(state));}catch{ok=false;}apply();sync();const s=document.querySelector('[data-preference-save]');if(s)s.textContent=ok?'Preferences saved on this browser.':'Browser storage unavailable; preferences apply to this page only.';};
 apply();for(const media of [dark,motion]){const change=()=>{apply();sync();};if(media.addEventListener)media.addEventListener('change',change);else media.addListener(change);}
 window.addEventListener('storage',e=>{if(e.key!==key&&e.key!==null)return;let next={};try{next=JSON.parse(e.newValue||'{}')||{}}catch{}state={theme:['system','light','dark'].includes(next.theme)?next.theme:'system',motion:next.motion==='reduce'?'reduce':'system',decorations:next.decorationsVersion===2&&next.decorations==='off'?'off':'on',decorationsVersion:2};apply();sync();});
 document.addEventListener('DOMContentLoaded',()=>{sync();document.querySelectorAll('[data-preference]').forEach(input=>input.addEventListener('change',()=>{if(input.checked){state[input.name]=input.value;persist();}}));document.querySelector('[data-preference-reset]')?.addEventListener('click',()=>{state={theme:'system',motion:'system',decorations:'on',decorationsVersion:2};persist();});});
})();
