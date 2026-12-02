import * as T from 'three';
import type {ExhibitId,MuseumRoom} from './museumHabitatLayouts';

export function buildSmallSpecimen(id:ExhibitId,room:MuseumRoom,color:string,own:(g:T.BufferGeometry)=>T.BufferGeometry,paint:(c:string)=>T.Material){
 const root=new T.Group(), wings:T.Group[]=[];
 const sphere=own(new T.SphereGeometry(1,10,7)),cone=own(new T.ConeGeometry(1,1,6)),rod=own(new T.CylinderGeometry(1,1,1,5));
 const blob=(c:string,x:number,y:number,z:number,sx:number,sy:number,sz:number,part:T.Object3D=root,geo:T.BufferGeometry=sphere)=>{
  const m=new T.Mesh(geo,paint(c));m.position.set(x,y,z);m.scale.set(sx,sy,sz);part.add(m);return m;
 };
 if(room==='fish'){
  const skinny=id==='dojo'?1.36:id==='medaka'?.81:1,h=id==='hirame'?.04:id==='dojo'?.045:.071;
  blob(color,0,0,0,.13*skinny,h,.06);
  const tail=blob(color,-.145*skinny,0,0,.064,.115,.035,root,cone);tail.rotation.z=-Math.PI/2;
  blob('#f6e0b4',.023,-h*.45,0,.092*skinny,h*.45,.056);
  blob('#263737',.085*skinny,.022,.047,.014,.014,.014);
  const fin=blob(color,-.015,h*.79,.006,.055,.073,.023,root,cone);fin.rotation.z=.35;
 }else if(room==='insect'){
  if(id==='butterfly'||id==='swallowtail'||id==='cicada'){
   blob('#4b4037',0,.022,0,.024,.027,.092);
   for(const side of [-1,1]){
    const w=new T.Group();w.position.set(0,.034,0);root.add(w);wings.push(w);
    blob(color,side*.079,0,-.022,.09,.021,.081,w);blob(id==='swallowtail'?'#a46647':color,side*.064,0,.054,.061,.018,.055,w);
   }
  }else{
   const squat=id==='pillbug'||id==='ladybird';blob(color,0,.035,0,squat?.073:.052,.05,.113);
   blob('#554437',0,.041,-.092,.042,.033,.05);
   for(const side of [-1,1])for(let l=0;l<3;l++){
    const limb=blob('#51483f',side*.071,.027,(l-1)*.069,.008,.074,.009,root,rod);limb.rotation.z=side*(id==='mantis'?-.70:1.28);
   }
   if(id==='ladybird')for(const [a,b] of [[-.036,-.047],[.032,-.034],[-.029,.041],[.035,.042]])blob('#463c37',a,.078,b,.016,.01,.019);
   if(id==='beetle'||id==='mantis')blob(color,0,.079,-.11,.02,.081,.017,root,cone).rotation.x=-.58;
  }
 }else if(id==='seaStar'){
  blob(color,0,.024,0,.073,.025,.073);
  for(let i=0;i<5;i++){const a=i*Math.PI*2/5;blob(color,.082*Math.sin(a),.022,.082*Math.cos(a),.033,.017,.083).rotation.y=a;}
 }else if(id==='octopus'){
  blob(color,0,.108,0,.075,.085,.071);
  for(let i=0;i<8;i++){const a=i*Math.PI/4;blob(color,.071*Math.sin(a),.028,.071*Math.cos(a),.029,.025,.07).rotation.y=a;}
  for(const x of [-.031,.031])blob('#4b3540',x,.115,.063,.014,.015,.012);
 }else if(id==='seaLettuce'){
  for(let i=0;i<4;i++)blob(color,(i-1.5)*.035,.07,(i%2)*.03,.043,.084,.019).rotation.z=(i-1.5)*.38;
 }else if(id==='seaUrchin'){
  blob(color,0,.054,0,.077,.059,.074);
  for(let i=0;i<9;i++){const a=i*Math.PI*2/9;const spike=blob(color,.072*Math.sin(a),.072,.072*Math.cos(a),.018,.087,.018,root,cone);spike.rotation.set(.67*Math.cos(a),0,-.67*Math.sin(a));}
 }else{
  const slug=id==='seaCucumber';
  blob(color,0,.046,0,slug?.13:.09,slug?.041:.065,slug?.046:.081);
  if(!slug)for(let i=0;i<4;i++)blob('#fcdfbb',(i-1.5)*.027,.093,.018,.013,.016,.045);
 }
 return {root,wings};
}
