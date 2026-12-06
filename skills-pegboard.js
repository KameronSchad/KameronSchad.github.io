(() => {
  const root=document.querySelector('#skills');
  const select=root.querySelector('#peg-project');
  const evidence=JSON.parse(root.querySelector('#peg-evidence').textContent);
  const tools=[...root.querySelectorAll('[data-tool]')];
  // Contact points in the 160 × 94 artwork. Heavy tools sit on two supports.
  const contacts={
    cad:[[124,29],[57,69]], drawings:[[85,19]], print:[[76,45]],
    calipers:[[62,63],[119,37]], simulation:[[53,60],[103,55]],
    testing:[[64,56],[96,58]], matlab:[[59,82],[88,86]],
    shop:[[24,56],[108,46]], air:[[126,22],[51,74]], mill:[[65,72],[79,48]],
    scope:[[61,84],[94,84]], wind:[[43,68],[120,68]]
  };
  const board=root.querySelector('.peg-board');
  function mount(){
    const pitch=parseFloat(getComputedStyle(board).getPropertyValue('--pitch'));
    const snap=p=>8+pitch*Math.round((p-8)/pitch);
    const positions=tools.map(tool=>{
      const art=tool.querySelector('svg'), ratio=art.clientWidth/160;
      const x=tool.offsetLeft,y=tool.offsetTop;
      const plate=tool.querySelector('.tool-plate');
      const h=plate.offsetTop-parseFloat(getComputedStyle(plate).marginTop);
      const pins=contacts[tool.dataset.tool].map(([u,v])=>{
        // Use the untransformed layout box so a hover cannot move the peg.
        const dx=(tool.clientWidth-art.clientWidth)/2+u*ratio;
        const dy=Math.max(0,(h-art.clientHeight)/2)+v*ratio;
        return [dx,dy,snap(x+dx)-x,snap(y+dy+(v>=50?10:-20))-y];
      });
      return {tool,pins};
    });
    for(const {tool,pins} of positions){
      const rack=tool.querySelector('.peg-hanger');
      rack.replaceChildren();
      for(const [x,y,bx,by] of pins){
        const hook=document.createElement('i');
        hook.style.cssText=`left:${bx}px;top:${by}px;--length:${Math.hypot(x-bx,y-by)}px;--angle:${Math.atan2(bx-x,y-by)}rad`;
        const tip=document.createElement('b');
        tip.style.cssText=`left:${x}px;top:${y}px`;
        rack.append(hook,tip);
      }
      const [px,py]=contacts[tool.dataset.tool][0];
      tool.style.setProperty('--pivot',px/160*100+'% '+py/94*100+'%');
      tool.classList.toggle('cradled',pins.length>1);
    }
  }
  if(window.ResizeObserver){
    const size=new ResizeObserver(mount);size.observe(board);
    tools.forEach(tool=>size.observe(tool));
  }else window.addEventListener('resize',mount);
  mount();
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
