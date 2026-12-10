import * as T from 'three';
import type {OriginalInsectId} from './insectCatalog';
type P = readonly [number,number,number];

export function buildOriginalInsect(id:OriginalInsectId,color:string,own:(g:T.BufferGeometry)=>T.BufferGeometry,paint:(c:string)=>T.Material){
 const root=new T.Group(),wings:T.Group[]=[],fronds:T.Group[]=[];
 const sphere=own(new T.SphereGeometry(1,12,8)),rod=own(new T.CylinderGeometry(.65,1,1,6)),ink='#40343c',cream='#fff1cd';
 const mesh=(geo:T.BufferGeometry,c:string,p:P,s:P,parent:T.Object3D=root)=>{
  const m=new T.Mesh(geo,paint(c));m.position.set(...p);m.scale.set(...s);parent.add(m);return m;
 };
 const ball=(c:string,p:P,s:P,parent:T.Object3D=root)=>mesh(sphere,c,p,s,parent);
 const beam=(c:string,a:P,b:P,r:number)=>{
  const start=new T.Vector3(...a),end=new T.Vector3(...b),vec=end.clone().sub(start),mid=start.clone().lerp(end,.5);
  const m=mesh(rod,c,[mid.x,mid.y,mid.z],[r,vec.length(),r]);
  m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),vec.normalize());
 };
 const chain=(c:string,r:number,...points:P[])=>{for(let i=1;i<points.length;i++)beam(c,points[i-1],points[i],r);};
 const head=(c:string,z:number,w=.042,y=.063)=>{
  ball(c,[0,y,z],[w,.028,.035]);
  for(const side of [-1,1])ball(ink,[side*w*.82,y+.012,z-.011],[.011,.013,.012]);
 };
 const wing=(side:number,baseZ:number,c:string,outline:readonly (readonly [number,number])[],mark?:P)=>{
  const group=new T.Group();group.position.set(0,.084,baseZ);root.add(group);wings.push(group);
  const shape=new T.Shape();outline.forEach(([x,y],i)=>i?shape.lineTo(side*x,y):shape.moveTo(side*x,y));shape.closePath();
  const m=mesh(own(new T.ExtrudeGeometry(shape,{depth:.003,steps:1,bevelEnabled:false})),c,[0,0,0],[1,1,1],group);
  m.rotation.x=-Math.PI/2;
  if(mark){const [x,z,r]=mark;ball('#835962',[side*x,.006,z],[r,.006,r*.83],group);ball(cream,[side*x,.01,z],[r*.42,.004,r*.37],group);}
 };
 const legs=(extent:number,y=.042)=>{
  for(const side of [-1,1])for(let l=0;l<3;l++){
   const z=(l-1)*.044;
   chain(ink,.0055,[side*.022,y,z],[side*extent*.75,y+.003,z+.012],[side*extent,.013,z+.036]);
  }
 };
 if(id==='islandGrasshopper'){
  ball(color,[0,.068,.044],[.03,.038,.113]);head('#788e47',-.067,.029);
  for(const side of [-1,1]){
   const thigh=ball('#c0c783',[side*.046,.073,.069],[.024,.026,.075]);thigh.rotation.x=.54;thigh.rotation.y=side*.25;
   chain(ink,.008,[side*.06,.111,.023],[side*.096,.019,.135],[side*.115,.013,.16]);
   chain('#7d8f4f',.006,[side*.018,.057,-.036],[side*.052,.028,-.069],[side*.066,.012,-.095]);
   chain('#7d8f4f',.005,[side*.019,.055,.011],[side*.047,.029,.006],[side*.072,.012,-.002]);
   chain(ink,.004,[side*.016,.080,-.091],[side*.028,.096,-.136],[side*.044,.10,-.163]);
  }
 }else if(id==='islandEarwig'){
  for(let i=0;i<5;i++)ball(i%2?'#ac6753':color,[0,.049,.017+i*.025],[.043-i*.003,.029-i*.002,.028]);
  head('#6b4340',-.059,.03);legs(.072);
  for(const side of [-1,1]){
   chain(ink,.012,[side*.018,.047,.124],[side*.046,.044,.169],[side*.047,.043,.195],[side*.018,.044,.219]);
   chain(ink,.004,[side*.017,.07,-.076],[side*.05,.07,-.122],[side*.064,.066,-.151]);
  }
 }else if(id==='islandHoneybee'){
  ball('#9d754d',[0,.066,-.04],[.051,.047,.052]);head('#504148',-.087,.036);
  for(let i=0;i<5;i++){const s=[.045,.062,.065,.055,.034][i];ball(i%2?ink:color,[0,.063,.014+i*.023],[s,s*.77,.034]);}
  legs(.085);
  for(const side of [-1,1]){
   ball('#ffbf53',[side*.084,.027,.062],[.023,.024,.02]);
   wing(side,-.018,'#d8ebf1',[[.008,.005],[.10,.045],[.137,.024],[.117,-.018],[.054,-.048],[.011,-.03]]);
   wing(side,.024,'#c3d9df',[[.009,.005],[.081,.018],[.116,-.013],[.087,-.057],[.047,-.067],[.015,-.037]]);
  }
 }else if(id==='islandHoverfly'){
  for(let i=0;i<5;i++)ball(i%2?color:ink,[0,.052,.005+i*.026],[.057-i*.005,.023,.032]);
  head('#71564b',-.052,.044,.071);for(const s of [-1,1]){
   ball('#883f50',[s*.041,.081,-.06],[.024,.021,.024]);
   wing(s,-.013,'#c5e3dd',[[.01,0],[.125,.006],[.16,-.018],[.174,-.052],[.14,-.066],[.025,-.035]]);
  }legs(.078);
 }else if(id==='islandDragonfly'){
  ball(color,[0,.071,.02],[.023,.025,.078]);head('#6f515a',-.06,.044,.083);
  for(let i=0;i<7;i++)ball(i%2?'#ed9b64':color,[0,.067,.039+i*.025],[.021-i*.00165,.019-i*.0011,.022]);
  for(const s of [-1,1]){
   wing(s,-.024,'#bee0e3',[[.01,.013],[.145,.025],[.204,.005],[.196,-.024],[.135,-.027],[.018,-.002]]);
   wing(s,.011,'#e1ece4',[[.014,.016],[.154,.014],[.182,-.008],[.166,-.032],[.100,-.038],[.015,-.010]]);
  }legs(.065);
 }else if(id==='islandStagBeetle'){
  ball(color,[0,.077,.061],[.078,.062,.105]);ball('#956655',[0,.082,-.04],[.061,.051,.053]);head(ink,-.091,.047,.08);legs(.11);
  for(const s of [-1,1]){
   chain(ink,.018,[s*.028,.081,-.105],[s*.06,.087,-.145],[s*.064,.087,-.181],[s*.040,.093,-.216]);
   beam(ink,[s*.06,.087,-.166],[s*.037,.093,-.173],.012);
  }
 }else if(id==='islandLonghorn'){
  for(const s of [-1,1]){
   ball(color,[s*.028,.061,.049],[.034,.04,.119]);
   for(let i=0;i<4;i++)ball(cream,[s*(i%2?.045:.027),.095,.007+i*.03],[.009,.008,.012]);
   chain(ink,.007,[s*.021,.088,-.063],[s*.074,.115,-.123],[s*.124,.12,-.164],[s*.168,.10,-.171]);
  }head(color,-.069,.034);legs(.093);
 }else if(id==='islandSilkMoth'){
  ball('#997353',[0,.065,.032],[.036,.035,.105]);head('#765448',-.073,.027);
  for(const s of [-1,1]){
   wing(s,-.026,color,[[.012,.016],[.111,.081],[.157,.073],[.187,.04],[.15,-.018],[.078,-.047],[.017,-.023]],[.104,-.012,.023]);
   wing(s,.047,'#d8a980',[[.014,.012],[.084,.024],[.132,-.009],[.15,-.046],[.114,-.087],[.052,-.091],[.017,-.067]],[.090,.057,.026]);
   chain('#79504f',.005,[s*.007,.080,-.09],[s*.033,.096,-.13],[s*.059,.096,-.149]);
  }legs(.063);
 }
 return {root,wings,tail:undefined,fronds};
}
