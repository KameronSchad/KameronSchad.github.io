// The drive runs use the manual's opposite-handed threading. Coordinates share the CAD frame.
const subtract=(a,b)=>a.map((v,i)=>v-b[i]);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const unit=a=>a.map(v=>v/(Math.hypot(...a)||1));
function strings(spread,dx,dz){
  const runs=[];
  for(const side of [-1,1]){
    const guide=.84*side,level=side<0?.936:.918,beam=.076+dz,travel=.62*spread;
    const wheel=(.733+.52*spread)*side,tension=(.782+.2*spread)*side;
    const pulley=[];
    for(let i=0;i<=16;i++){
      const angle=i*Math.PI/16;
      pulley.push([wheel,-.665-.098*Math.sin(angle),.151+.098*Math.cos(angle)]);
    }
    runs.push([[.146+dx+.044*side,level+travel,beam+.04],[guide,level+travel,beam+.04],
      [guide,level,.80],[guide,level-.043,.832],[side*.812,level-.056,.813],[side*.812,-.64,.813],...pulley,[tension,-.795,-.238],
      [tension,-.795,-.43],[side*.813,-.70,-.814],[side*.813,level-.045,-.814],
      [guide,level,-.79],[-guide,level,-.74+side*.024],[-guide,level+travel,beam-.04],
      [.146+dx-.044*side,level+travel,beam-.04]]);
  }
  const drum=[.113+dx+.38*spread,.835+.85*spread,.171+dz+.16*spread];
  const shaft=[.113+dx,.535-.20*spread,.171+dz+.30*spread];
  runs.push([drum,shaft]);
  const port=[shaft[0]+.063,shaft[1]-.092,shaft[2]+.043];
  runs.push([port,[port[0]+.05,port[1]+.016,port[2]],[drum[0]+.08,drum[1]-.13,drum[2]+.075],
    [drum[0]+.16,drum[1]-.09,drum[2]+.11],[.59,.66,.46],[.844,.82,.82],[.844,-.68,.82],[.64,-.79,.9]]);
  return runs;
}
function tube(path,radius) {
  const sides=8,vertices=[],normals=[],indices=[];
  let axis=[1,0,0];
  for(let i=0;i<path.length;i++){
    const tangent=unit(subtract(path[Math.min(path.length-1,i+1)],path[Math.max(0,i-1)]));
    if(Math.abs(axis.reduce((s,v,k)=>s+v*tangent[k],0))>.94)axis=Math.abs(tangent[1])<.9?[0,1,0]:[0,0,1];
    const b=unit(cross(tangent,axis));axis=unit(cross(b,tangent));
    for(let j=0;j<sides;j++){
      const theta=2*Math.PI*j/sides,n=axis.map((v,k)=>v*Math.cos(theta)+b[k]*Math.sin(theta));
      normals.push(...n);vertices.push(...path[i].map((v,k)=>v+radius*n[k]));
      if(i){const u=i*sides+j,v=i*sides+(j+1)%sides;indices.push(u-sides,u,v,v,v-sides,u-sides);}
    }
  }
  return [new Float32Array(vertices),new Float32Array(normals),new Uint16Array(indices)];
}
export function createStrings(gl){
  const runs=[['cranks',[1,.39,.34],.0068],['cranks',[.24,.79,1],.0068],['winch',[.91,.88,.74],.004],['claw',[.59,.69,.67],.005]];
  const meshes=runs.map(([group,rgb])=>({group,rgb,flexible:true,alpha:1,offset:[0,0,0],
    position:{buffer:gl.createBuffer(),type:gl.FLOAT},normal:{buffer:gl.createBuffer(),type:gl.FLOAT},index:{buffer:gl.createBuffer(),type:gl.UNSIGNED_SHORT}}));
  let prev=[];
  return {meshes,update(spread,x,z){
    if(prev[0]===spread&&prev[1]===x&&prev[2]===z)return;
    prev=[spread,x,z];
    strings(spread,x,z).forEach((path,i)=>{
      const arrays=tube(path,runs[i][2]);
      ['position','normal','index'].forEach((key,j)=>{
        const target=j===2?gl.ELEMENT_ARRAY_BUFFER:gl.ARRAY_BUFFER;
        gl.bindBuffer(target,meshes[i][key].buffer);gl.bufferData(target,arrays[j],gl.DYNAMIC_DRAW);
      });
      meshes[i].index.count=arrays[2].length;
    });
  }};
}
