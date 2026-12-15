import type * as Three from 'three'
import type {FieldGrid} from './mikagamiLandscape'
import {ridgeBlocked,ridgeWalkable} from './forestAnnex'

type Engine=typeof Three
const step=.25
/** The same triangle interpolation as the rendered mesh, in Meadow cells. */
function corner(x:number,row:number){
 const fade=Math.min(1,Math.max(0,(x-.45)/3))
 const rise=Math.max(0,1-Math.abs(row-3.35)/3.75)
 const bed=Math.max(0,1-Math.abs(row-(7.8+Math.sin(x*.55)*.34))/.84)
 return fade*(1.22*rise+.31*rise*Math.sin(x*.37)-.23*bed)+(4.5-row)*.011
}
export function ridgeHeight(x:number,row:number){
 const u=(x+.5)/step,v=(row+.5)/step
 const i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j
 const xx=i*step-.5,yy=j*step-.5,p=corner(xx,yy),q=corner(xx+step,yy),r=corner(xx,yy+step)
 return a+b<=1?p+(q-p)*a+(r-p)*b:corner(xx+step,yy+step)*(a+b-1)+q*(1-b)+r*(1-a)
}
/** Keep the marked river and overlook on walkable board cells, no new quests. */
export function installRidgeLandscape(T:Engine,scene:Three.Scene,g:FieldGrid,trees:readonly(readonly number[])[]){
 const cols=60,rows=40,verts:number[]=[],colors:number[]=[],idx:number[]=[],tint=new T.Color()
 for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
  const x=i*step-.5,y=j*step-.5,w=7.8+Math.sin(x*.55)*.34
  verts.push(g.xOf(x),corner(x,y),g.zOf(y))
  const track=(Math.abs(y-5)<.44&&x<=8)||(Math.abs(x-7)<.41&&y>=2&&y<5.2)||
   (Math.abs(x-9)<.40&&y>=5&&y<=8.2)
  const base=track?0xb9a475:Math.abs(y-w)<.33&&x>3?0x519da1:y>=6.7?0x4b8b74:0x82a564
  const sunGap=Math.max(0,1-Math.hypot((x-7)*1.35,(y-5)*2.4))
  tint.setHex(base).multiplyScalar(.94+.055*Math.sin(x*2.5+y*2.2)+.02*Math.cos(x*7-y*2.3)+.35*sunGap)
  colors.push(tint.r,tint.g,tint.b)
  if(i<cols&&j<rows){
   const p=j*(cols+1)+i
   idx.push(p,p+cols+1,p+1,p+1,p+cols+1,p+cols+2)
  }
 }
 const geometry=new T.BufferGeometry()
 geometry.setIndex(idx);geometry.setAttribute('position',new T.Float32BufferAttribute(verts,3))
 geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));geometry.computeVertexNormals()
 const terrain=new T.Mesh(geometry,new T.MeshLambertMaterial({vertexColors:true}))
 const root=new T.Group();scene.add(root);root.add(terrain)
 const d=new T.Object3D(),trunks=new T.InstancedMesh(new T.CylinderGeometry(.08,.11,1,7),new T.MeshLambertMaterial({color:0x715649}),trees.length)
 const crowns=new T.InstancedMesh(new T.DodecahedronGeometry(.58),new T.MeshLambertMaterial(),trees.length*2)
 root.add(trunks,crowns)
 function crownsAt(eye?:Three.Vector3,px=0,py=0){
  const ax=g.xOf(px),az=g.zOf(py),ay=ridgeHeight(px,py)+.48,vx=(eye?.x??ax)-ax,vz=(eye?.z??az)-az,len=vx*vx+vz*vz
  trees.forEach(([x,y],i)=>{
   const wx=g.xOf(x),wz=g.zOf(y),base=ridgeHeight(x,y),h=.94+((x+3*y)%4)*.12
   const tx=wx-ax,tz=wz-az,t=len?(tx*vx+tz*vz)/len:0
   const blocked=eye&&t>.06&&t<1.12&&Math.hypot(tx-t*vx,tz-t*vz)<.81&&ay+(eye.y-ay)*Math.min(t,1)<base+h+.39
   const scale=blocked?.24:1
   for(let k=0;k<2;k++){
    d.position.set(wx+k*.18,base+(h+.24*k)*scale,wz-.12*k);d.scale.set(1-.19*k,scale*(1-.17*k),1-.13*k)
    d.rotation.set(i*.2,i*.8+k,0);d.updateMatrix();crowns.setMatrixAt(i*2+k,d.matrix)
   }
  })
  crowns.instanceMatrix.needsUpdate=true
 }
 trees.forEach(([x,y],i)=>{
  d.position.set(g.xOf(x),ridgeHeight(x,y)+.41,g.zOf(y));d.scale.set(1,.82,1)
  d.rotation.set(0,0,0);d.updateMatrix();trunks.setMatrixAt(i,d.matrix)
  crowns.setColorAt(i*2,tint.setHex(y>=6?0x246352:0x426e4b))
  crowns.setColorAt(i*2+1,tint.setHex(y>=6?0x347a61:0x69945a))
 });crownsAt()
 // Solid brush, cliff edges and boulders make the collision mask readable.
 const treeCells=new Set(trees.map(([x,y])=>x+','+y))
 const rims=ridgeBlocked.filter(([x,y])=>!treeCells.has(x+','+y)&&[[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dy])=>ridgeWalkable({x:x+dx,y:y+dy})))
 const stones=new T.InstancedMesh(new T.DodecahedronGeometry(.50),new T.MeshLambertMaterial(),36+rims.length*2)
 root.add(stones)
 for(let i=0;i<36;i++){
  const lower=i>=16,k=lower?i-16:i,ang=k*2.398,rr=.15+k*.044
  const x=(lower?9:7)+Math.sin(ang)*rr,y=(lower?8:5)+Math.cos(ang)*rr*.73
  d.position.set(g.xOf(x),ridgeHeight(x,y)+.043+k%3*.03,g.zOf(y));d.scale.set(.18+(k%5)*.024,.16+(k%3)*.06,.17+(k%3)*.05);d.rotation.set(0,ang,0)
  d.updateMatrix();stones.setMatrixAt(i,d.matrix);stones.setColorAt(i,tint.setHex(lower?[0x518c89,0x84a79b,0x3a756b][k%3]:[0x9b9178,0xaf9e89,0xd0b889][k%3]))
 }
 rims.forEach(([x,y],i)=>{
  const seed=(x*37+y*83)%13, marsh=y>=6, base=ridgeHeight(x,y)
  for(let layer=0;layer<2;layer++){
   const sign=layer?1:-1, w=.75+seed*.035, h=marsh?.48:.72+(seed%4)*.06
   d.position.set(g.xOf(x)+sign*.12,base+h*.27,g.zOf(y)+sign*.11)
   d.scale.set(w,h,.78+seed*.018);d.rotation.set(layer*.2,seed*.47+layer*.9,layer*.16);d.updateMatrix()
   const j=36+i*2+layer
   stones.setMatrixAt(j,d.matrix)
   stones.setColorAt(j,tint.setHex(marsh?(layer?0x587e67:0x456851):(layer?0x8a8d6d:0x6b7160)))
  }
 })
 stones.computeBoundingSphere()
 return {terrain,clearView:(x:number,y:number,_blend=0,eye?:Three.Vector3)=>crownsAt(eye,x,y)}
}
