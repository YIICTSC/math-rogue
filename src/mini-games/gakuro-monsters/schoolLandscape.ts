import type * as Three from 'three'
import type {FieldGrid,FieldSite} from './mikagamiLandscape'
import {schoolDoorOffsetY} from './schoolDoorways'
import {rivalHall} from './fieldFacilities'

type Engine=typeof Three
type Prop=[number,number,number,number,number,number,number,number]
/** Campus facilities match the walkable thresholds in Meadow. */
export function installSchoolLandscape(T:Engine,scene:Three.Scene,g:FieldGrid,trees:readonly(readonly number[])[],sites:{
  rival:FieldSite;lab:FieldSite;school:FieldSite;shop:FieldSite;silk:FieldSite;herbs:FieldSite;leaf:FieldSite
}){
  const campus=new T.Group(),dummy=new T.Object3D(),color=new T.Color()
  scene.add(campus)
  const cubes:Prop[]=[],crowns:Prop[]=[],threads:Prop[]=[]
  const structures:Prop[][]=[]
  const pitch=g.zOf(1)-g.zOf(0)
  const part=(x:number,y:number,e:number,w:number,h:number,l:number,hex:number,angle=0,batch=cubes)=>{
    batch.push([g.xOf(x),g.hill(y)+e,g.zOf(y),w,h,l,hex,angle])
  }
  for(let x=0;x<15;x++)for(let y=0;y<10;y++){
    const path=(y===5||y===6)&&x>=2&&x<=12||
      (x===2||x===6)&&y>=2&&y<=5||x===2&&y>=6&&y<=8
    part(x,y,-.085,1.003,.16,pitch+.004,path?0xd5bc96:[0x65a571,0x66a673,0x61a171][(x+2*y)%3])
  }
  for(let y=0;y<10;y++)if(y!==5&&y!==6){
    part(9,y,.49,.14,.99,.15,0x735749)
    for(const h of [.32,.65])part(9,y,h,.073,.098,pitch+.049,0xc4aa82)
  }
  for(const y of [4.49,6.51])part(9,y,.58,.192,1.16,.192,0x735749)
  for(const [x,y] of trees){
    part(x,y,.34,.156,.7,.156,0x684a32)
    part(x,y,.91,.95,.68,.79,0x267052,.42,crowns)
    part(x-.17,y+.13,1.08,.63,.52,.6,0x559951,-.74,crowns)
  }
  for(const [x,y,w,wall,roof] of [[...sites.lab,2.39,0xeddbb6,0x677c9a],[...sites.shop,1.47,0xf3c799,0x9b685b],[...sites.school,2.5,0xe8d9aa,0x488485]] as const){
    // Front is set behind the map marker so interaction remains on its doorstep.
    const structure:Prop[]=[]
    structures.push(structure)
    part(x,y-.67,.53,w,1.07,.98,wall,0,structure)
    part(x,y-.67,1.14,w+.19,.16,1.12,roof,0,structure)
    part(x,y-.67,1.25,w-.09,.08,.87,roof,0,structure)
    part(x,y+schoolDoorOffsetY,.27,.33,.54,.10,0x345b68,0,structure)
    if(x===sites.lab[0]||x===sites.shop[0]){
      // A clear south-facing threshold doubles as the physical entry cue.
      part(x,y+schoolDoorOffsetY+.074,.021,.63,.05,.31,0xe5c889)
      part(x,y+schoolDoorOffsetY+.183,.027,.48,.051,.18,0x658b71)
    }
    for(const s of [-1,1]){
      part(x+s*w*.324,y-.227,.6,.33,.30,.08,0xf7efd5,0,structure)
      part(x+s*w*.324,y-.187,.6,.267,.231,.045,0x6cabbf,0,structure)
    }
    part(x,y-.148,.74,.51,.14,.06,0x41857a,0,structure)
  }
  // Rival research hall faces the path to its north. The lavender facade,
  // sign and gold threshold distinguish it from the lab and school.
  const [rx,ry]=sites.rival,mid=ry+rivalHall.offset,front=mid-rivalHall.depth/(2*pitch)
  const rivalStructure:Prop[]=[]
  structures.push(rivalStructure)
  part(rx,mid,.44,rivalHall.width,.88,rivalHall.depth,0xe7cbbc,0,rivalStructure)
  part(rx,mid,.944,rivalHall.width+.16,.16,rivalHall.depth+.14,0x725673,0,rivalStructure)
  part(rx,mid,1.045,rivalHall.width-.31,.092,rivalHall.depth-.04,0x9b6489,0,rivalStructure)
  part(rx,front-.034,.29,.36,.56,.09,0x35535a,0,rivalStructure)
  part(rx,front-.062,.041,.58,.063,.27,0xf4d19a)
  part(rx,front-.14,.018,.66,.035,.24,0xcfab93)
  part(rx,front-.048,.71,.50,.132,.069,0x583e66,0,rivalStructure)
  part(rx-.105,front-.089,.714,.16,.063,.021,0xeac684,-.45,rivalStructure)
  part(rx+.105,front-.089,.714,.16,.063,.021,0xeac684,.45,rivalStructure)
  for(const side of [-1,1]){
    part(rx+side*.51,front-.028,.46,.27,.314,.063,0x986e86,0,rivalStructure)
    part(rx+side*.51,front-.062,.46,.197,.219,.027,0x97d6da,0,rivalStructure)
  }
  const [hx,hy]=sites.herbs,[lx,ly]=sites.leaf
  for(const [x,y] of [[hx,hy],[lx,ly]]){
    part(x,y-.45,.045,1.28,.12,.39,0x927055)
    for(let i=0;i<7;i++){
      part(x+(i-3)*.158,y-.46,.14,.128,.19,.127,0x508746,i,crowns)
      part(x+(i-3)*.158,y-.46,.26,.115,.119,.119,[0xf2dd78,0xeeb68c,0xe999a0][i%3],i,crowns)
    }
  }
  const [sx,sy]=sites.silk
  // Filaments/dew are small habitat cues, not an extra collectible.
  for(let i=0;i<7;i++){
    part(sx+.26*Math.cos(i*.93),sy-.32+.11*Math.sin(i*.93),.24,.258,.015,.021,0xb7e9db,i*.79,threads)
    part(sx+.24*Math.cos(i*.91),sy-.32+.11*Math.sin(i*.91),.25,.075,.063,.068,0x9deada,i,crowns)
  }
  function mesh(p:Prop[],geo:Three.BufferGeometry){
    const m=new T.InstancedMesh(geo,new T.MeshLambertMaterial({flatShading:true}),p.length)
    for(let i=0;i<p.length;i++){
      const [x,y,z,w,h,l,c,a]=p[i]
      dummy.position.set(x,y,z);dummy.rotation.set(0,a,0);dummy.scale.set(w,h,l);dummy.updateMatrix()
      m.setMatrixAt(i,dummy.matrix);m.setColorAt(i,color.setHex(c))
    }
    campus.add(m)
    return m
  }
  mesh([...cubes,...threads],new T.BoxGeometry())
  mesh(crowns,new T.DodecahedronGeometry(.73))
  const roofGeometry=new T.BoxGeometry(),extent=new T.Vector3(),center=new T.Vector3()
  const structures3d=structures.map(parts=>({
    mesh:mesh(parts,roofGeometry),
    // The first three parts are the wall and two roof slabs. Trim follows
    // their opacity without independently triggering a cutaway.
    blockers:parts.slice(0,3).map(([x,y,z,w,h,l])=>{
      center.set(x,y,z)
      extent.set(w/2,h/2,l/2)
      return new T.Box3(center.clone().sub(extent),center.clone().add(extent))
    })
  }))
  const feet=new T.Vector3(),direction=new T.Vector3(),entry=new T.Vector3(),exit=new T.Vector3()
  const towardPlayer=new T.Ray(),towardEye=new T.Ray()
  return (x:number,y:number,_battleBlend:number,eye?:Three.Vector3)=>{
    let occluded=false
    // A sightline to the lower body catches a roof that would otherwise cut
    // off the legs or doorway. Only the obstructing building shell fades.
    feet.set(g.xOf(x),g.hill(y)+.23,g.zOf(y))
    const length=eye?direction.subVectors(feet,eye).length():0
    if(eye&&length>0){
      direction.multiplyScalar(1/length)
      towardPlayer.set(eye,direction)
      towardEye.set(feet,direction.negate())
    }
    for(const {mesh:building,blockers} of structures3d){
      let obstruction=0
      if(length>0){
        for(const bounds of blockers){
          const a=bounds.containsPoint(towardPlayer.origin)?towardPlayer.origin:towardPlayer.intersectBox(bounds,entry)
          const b=bounds.containsPoint(feet)?feet:towardEye.intersectBox(bounds,exit)
          if(!a||!b)continue
          const overlap=length-a.distanceTo(towardPlayer.origin)-b.distanceTo(feet)
          obstruction=Math.max(obstruction,overlap)
        }
      }
      const fraction=Math.max(0,Math.min(1,obstruction/.25))
      const opacity=1-.89*fraction*fraction*(3-2*fraction)
      const fading=opacity<.999
      occluded||=fading
      building.material.opacity=opacity
      if(building.material.transparent!==fading){
        building.material.transparent=fading
        building.material.depthWrite=!fading
        building.material.needsUpdate=true
      }
    }
    return occluded
  }
}
