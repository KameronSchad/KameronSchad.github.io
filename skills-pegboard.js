(() => {
  const root=document.querySelector('#skills');
  const select=root.querySelector('#peg-project');
  const evidence=JSON.parse(root.querySelector('#peg-evidence').textContent);
  const tools=[...root.querySelectorAll('[data-tool]')];
  function filter(){
    const project=select.value;
    let count=0;
    for(const tool of tools){
      const routes=evidence[tool.dataset.tool];
      const route=project==='all'?Object.values(routes)[0]:routes[project];
      tool.classList.toggle('off-project',!route);
      if(route){
        count++;tool.href=route[0];tool.querySelector('.tool-proof').textContent=route[1]+' ↗︎';
      }else{
        tool.removeAttribute('href');tool.querySelector('.tool-proof').textContent='';
      }
    }
    root.querySelector('.peg-result').textContent=project==='all'?'':count+' '+(count===1?'tool':'tools')+' used in '+select.selectedOptions[0].textContent+'.';
  }
  root.querySelector('.peg-filter').hidden=false;
  select.addEventListener('change',filter);
  filter();
})();
