import * as T from 'three';
import type {HometownId} from './museumHometownData';

/** Deliberately schematic original models. No third-party images or scans. */
export function makeHometownDiorama(id:HometownId){
 const root=new T.Group(),materials=new Map<string,T.MeshStandardMaterial>();
 const box=new T.BoxGeometry(1,1,1),sphere=new T.SphereGeometry(1,14,9),cone=new T.ConeGeometry(1,1,4),tire=new T.TorusGeometry(1,.32,9,16);
 const mesh=(geometry:T.BufferGeometry,c:string,x:number,y:number,z:number,w:number,h:number,d:number)=>{
  let m=materials.get(c);if(!m){m=new T.MeshStandardMaterial({color:c,roughness:.82});materials.set(c,m);}
  const o=new T.Mesh(geometry,m);o.position.set(x,y,z);o.scale.set(w,h,d);root.add(o);return o;
 };
 const block=(c:string,x:number,y:number,z:number,w:number,h:number,d:number)=>mesh(box,c,x,y,z,w,h,d);
 block('#8a674b',0,.06,0,3.8,.12,2.55);block(id==='watermelon'?'#735540':'#a3b468',0,.14,0,3.64,.08,2.4);
 if(id==='watermelon'){
  for(const z of [-.78,0,.78]){
   block('#8f6748',0,.22,z,3.48,.1,.47);
   for(const x of [-1.24,-.44,.42,1.22]){
    mesh(sphere,'#53a365',x,.29,z+.13,.32,.045,.18);mesh(sphere,'#68a956',x,.43,z,.24,.21,.2);
    const band=mesh(tire,'#2a664d',x,.43,z,.205,.19,.014);band.rotation.y=Math.PI/2;
    mesh(sphere,'#df9364',x+.17,.31,z+.1,.036,.025,.036);
   }
  }
 }else if(id==='bank'){
  for(let i=0;i<8;i++){
   const x=(i-3.5)*.46,y=.34+.08*Math.sin(i*.63);
   block('#baa078',x,y-.14,0,.47,.28,1.1);
   block('#7e9a58',x,y,0,.47,.21,.8);
   block('#f8e2a8',x,.53,-.43,.05,.55,.08);
  }
  block('#8f6949',0,.66,-.43,3.28,.07,.08);block('#8f6949',0,.48,-.43,3.28,.07,.08);
  mesh(sphere,'#9a6343',.92,.51,.67,.42,.23,.15);
  mesh(sphere,'#a46b48',1.21,.64,.67,.15,.28,.13);
  mesh(sphere,'#a46b48',1.35,.82,.67,.19,.12,.14);
  for(const x of [.69,1.13])for(const z of [.58,.76])block('#794630',x,.32,z,.085,.34,.08);
  block('#683f30',.47,.46,.65,.09,.32,.11).rotation.z=-.5;
 }else{
  block('#d2b992',-1,.64,-.25,1.15,.94,1.18);
  mesh(cone,'#6c8378',-1,1.27,-.25,.87,.39,.88).rotation.y=Math.PI/4;
  block('#8b6046',-1,.47,.35,.25,.6,.035);
  for(const z of [-.31,.32]){
   mesh(tire,'#445257',.43,.38,z,.2,.2,.2);mesh(tire,'#445257',1.12,.29,z,.14,.14,.16);
   mesh(sphere,'#c69258',.43,.38,z,.11,.11,.1);mesh(sphere,'#c69258',1.12,.29,z,.075,.075,.073);
  }
  block('#b8643d',.77,.52,0,1,.22,.42);block('#b8643d',1.05,.69,0,.46,.25,.37);
  block('#d2ad79',.43,.68,0,.22,.13,.38);block('#475c56',1.05,.87,.12,.06,.27,.06);
  for(const x of [.04,.52,1])block('#7d6244',x,.2,.77,.33,.09,.35);
 }
 return {root,dispose(){box.dispose();sphere.dispose();cone.dispose();tire.dispose();for(const m of materials.values())m.dispose();}};
}
