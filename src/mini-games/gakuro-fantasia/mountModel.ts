import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

// A wind stag. Ground at y=0, saddle at 1.10, nose toward local -Z.
// All rigid parts share one material; releaseFantasiaGpu owns their lifetime.
export function createMountModel():T.Group {
 const root=new T.Group();
 root.name='fantasia-wind-stag';
 const material=new T.MeshLambertMaterial({vertexColors:true,flatShading:true});
 const parts:T.BufferGeometry[]=[];
 const coat='#ad5930',dark='#502d29',cream='#ffe4b0',mane='#72372a',gold='#efb54e',
       teal='#067376',ink='#241d28',mint='#65ece0';
 function part(g:T.BufferGeometry,tint:string){
  const geo=g.index?g.toNonIndexed():g;
  if(geo!==g)g.dispose();
  geo.deleteAttribute('uv');
  const color=new T.Color(tint),data=new Float32Array(geo.attributes.position.count*3);
  for(let i=0;i<data.length;i+=3)color.toArray(data,i);
  geo.setAttribute('color',new T.BufferAttribute(data,3));parts.push(geo);
 }
 function oval(c:string,x:number,y:number,z:number,w:number,h:number,d:number,rx=0,rz=0){
  part(new T.DodecahedronGeometry(1).scale(w,h,d).rotateX(rx).rotateZ(rz).translate(x,y,z),c);
 }
 function taper(c:string,a:number[],b:number[],bottom:number,top:number){
  const start=new T.Vector3(...a),end=new T.Vector3(...b),axis=end.clone().sub(start);
  const shaft=new T.CylinderGeometry(top,bottom,axis.length(),6);
  shaft.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),axis.normalize()));
  const mid=start.lerp(end,.5);part(shaft.translate(mid.x,mid.y,mid.z),c);
 }
 function assemble(name:string,x=0,y=0,z=0){
  const mesh=new T.Mesh(mergeGeometries(parts),material);
  for(const part of parts)part.dispose();
  parts.length=0;mesh.position.set(x,y,z);mesh.name=name;root.add(mesh);
 }
 // Haunches, mantle, saddle and the twin pennants visible from behind.
 oval(coat,0,.78,0,.33,.31,.78);
 oval(coat,0,.8,.42,.36,.34,.37);
 oval(cream,0,.74,-.43,.28,.25,.33);
 oval(coat,0,1.06,-.54,.27,.5,.26,-.43);
 oval(mane,0,1.24,-.43,.125,.39,.17,-.43);
 oval(teal,0,.9,.06,.365,.215,.48);
 oval(dark,0,1.045,.01,.305,.074,.32);
 oval(dark,0,1.1,.28,.29,.088,.09);
 for(const s of [-1,1]){
  const x=s*.319;
  taper(teal,[x,.945,.31],[x,.57,.34],.15,.042);
  oval(gold,x,.795,.463,.042,.082,.024);
  oval(mint,x,.795,.48,.022,.046,.013);
  oval(dark,s*.255,.935,.493,.148,.151,.203);
  oval(gold,s*.255,.942,.499,.035,.157,.205);
  for(let i=0;i<3;i++)oval(cream,s*(.11+.063*i),.87-i*.035,.727-i*.035,.033,.032,.032);
 }
 oval(mane,0,.68,.806,.126,.275,.11,-.3);
 oval(cream,0,.471,.87,.095,.143,.089,-.3);
 assemble('mantle');

 // Head pivots at the neck. Branching antlers frame the rider rather than crossing the face.
 oval(coat,0,.17,-.113,.253,.248,.31);
 oval(cream,0,.085,-.345,.173,.137,.19);
 oval(ink,0,.126,-.49,.123,.079,.074);
 oval(cream,0,.286,-.354,.061,.116,.042,-.52);
 oval(teal,0,-.025,.019,.274,.089,.234,-.37);
 oval(gold,0,-.1,-.215,.076,.099,.045);
 for(const s of [-1,1]){
  oval(dark,.212*s,.204,-.25,.05,.065,.055);
  oval(cream,.241*s,.227,-.276,.015,.016,.015);
  oval(mane,.266*s,.325,-.032,.09,.215,.075,.16,-s*.87);
  oval(cream,.287*s,.346,-.073,.044,.137,.038,.16,-s*.87);
  taper(gold,[s*.133,.319,-.124],[s*.34,.627,-.04],.058,.042);
  taper(cream,[s*.335,.61,-.048],[s*.533,.824,-.003],.047,.005);
  taper(cream,[s*.28,.54,-.066],[s*.239,.8,-.137],.036,.005);
  taper(cream,[s*.4,.68,-.033],[s*.613,.684,-.135],.029,.004);
 }
 assemble('crown',0,1.32,-.681);
 for(const side of [-1,1])for(const end of [-1,1]){
  const bend=end*.062;
  oval(coat,0,-.115,0,.129,.225,.153);
  taper(mane,[0,-.149,0],[0,-.397,bend],.111,.065);
  taper(dark,[0,-.373,bend],[0,-.677,0],.068,.049);
  taper(cream,[0,-.55,bend*.4],[0,-.657,0],.061,.056);
  oval(ink,0,-.683,-.032,.09,.078,.115);
  assemble('stride',side*.208,.755,end*.441);
 }
 return root;
}

export function animateMountModel(group:T.Group,elapsedSeconds:number,moving:boolean):void{
 const [body,head,...legs]=group.children;
 const phase=elapsedSeconds*(moving?11:2.3);
 const lift=moving?.03*Math.sin(phase)**2:0;
 body.position.y=lift;
 head.position.y=1.32+lift;
 head.rotation.x=(moving?.052:.025)*Math.sin(phase);
 legs.forEach((leg,i)=>{
  const swing=moving?Math.sin(phase)*(i===0||i===3?1:-1):0;
  leg.rotation.x=.48*swing;
  leg.position.y=.755+lift+.045*Math.max(0,swing);
 });
}
