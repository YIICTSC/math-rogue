import * as T from 'three';
import type {SeaWave8Id} from './seaCatalog';

type P=readonly [number,number,number];
const tau=Math.PI*2;
const outline=(points:readonly (readonly [number,number])[])=>{
 const s=new T.Shape();points.forEach(([x,y],i)=>i===0?s.moveTo(x,y):s.lineTo(x,y));s.closePath();return s;
};
/** Original compact museum miniatures, shared with the bag and inspection preview. */
export function buildSeaWave8Specimen(id:SeaWave8Id,color:string,own:(g:T.BufferGeometry)=>T.BufferGeometry,paint:(c:string)=>T.Material){
 const root=new T.Group(),wings:T.Group[]=[],fronds:T.Group[]=[];
 const mesh=(g:T.BufferGeometry,ink:string,p:P,scale:P=[1,1,1])=>{
  const m=new T.Mesh(g,paint(ink));m.position.set(...p);m.scale.set(...scale);root.add(m);return m;
 };
 let sphere:T.SphereGeometry|undefined;
 const ball=(ink:string,p:P,s:P)=>mesh(sphere??=own(new T.SphereGeometry(1,9,6)),ink,p,s);
 const tube=(ink:string,r:number,points:readonly P[],segments=7)=>mesh(own(new T.TubeGeometry(
  new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p))),segments,r,5,false)),ink,[0,0,0]);
 const plate=(ink:string,shape:T.Shape,depth:number,p:P)=>{
  const m=mesh(own(new T.ExtrudeGeometry(shape,{depth,bevelEnabled:false,steps:1,curveSegments:9})),ink,p);
  m.rotation.x=-Math.PI/2;return m;
 };
 if(id==='islandLimpet'){
  // Off-center apex, radially fluted surface, wide flattened elliptical lip.
  const n=36,pos:number[]=[],tri:number[]=[];
  for(const [r,y,ox] of [[1,.013,0],[.97,.026,0],[.57,.067,-.014],[.12,.105,-.033],[0,.111,-.036]])
   for(let i=0;i<n;i++){const a=i*tau/n,k=r*(1+.035*Math.cos(a*12));pos.push(ox+Math.cos(a)*.134*k,y+Math.cos(a*12)*.003*r,Math.sin(a)*.096*k);}
  for(let j=0;j<4;j++)for(let i=0;i<n;i++){const a=j*n+i,b=j*n+(i+1)%n;tri.push(a,a+n,b,b,a+n,b+n);}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(tri);g.computeVertexNormals();
  ball('#8a6c59',[0,.017,0],[.137,.016,.098]);mesh(own(g),color,[0,0,0]);
  for(let i=0;i<12;i++){const a=i*tau/12,c=Math.cos(a),s=Math.sin(a);
   tube(i%2?'#887253':'#ddc3a1',.0029,[[.13*c,.029,.092*s],[.077*c-.013,.069,.055*s],[.018*c-.031,.103,.013*s]],4);}
 }else if(id==='islandRockBarnacle'){
  ball('#807e78',[0,.021,0],[.144,.032,.099]);
  for(const [x,z,k] of [[-.063,-.014,1],[.056,.022,.80],[.045,-.055,.62]]){
   const profile=[[.074,0],[.053,.028],[.041,.079],[.032,.089],[.025,.083],[.031,.031]].map(([r,y])=>new T.Vector2(r*k,y*k));
   mesh(own(new T.LatheGeometry(profile,8)),color,[x,.037,z]);
   ball('#524748',[x,.037+.051*k,z],[.029*k,.006,.027*k]);
   for(const side of [-1,1])ball('#b7967a',[x+side*.012*k,.037+.078*k,z],[.010*k,.010*k,.020*k]).rotation.z=side*.37;
   for(let i=0;i<6;i++){const a=i*tau/6,c=Math.cos(a),s=Math.sin(a);
    tube('#b7a188',.0028,[[x+.071*k*c,.041,z+.071*k*s],[x+.054*k*c,.037+.028*k,z+.054*k*s],[x+.038*k*c,.037+.081*k,z+.038*k*s]],4);}
  }
 }else if(id==='islandRazorClam'){
  const s=new T.Shape();s.moveTo(-.138,-.030);s.quadraticCurveTo(-.155,0,-.136,.032);
  s.bezierCurveTo(-.075,.044,.074,.047,.144,.030);s.quadraticCurveTo(.149,0,.139,-.025);
  s.bezierCurveTo(.073,-.037,-.065,-.044,-.138,-.030);
  plate(color,s,.019,[0,.038,0]);plate('#8d6a48',s,.016,[0,.018,0]);
  for(const z of [-.025,-.007,.014])tube('#e9cba1',.0029,[[-.122,.058,z],[-.004,.058,z-.003],[.123,.058,z]],8);
  for(let i=0;i<5;i++){const x=-.108+i*.051;tube('#aa825d',.002,[[x,.058,-.028],[x+.01,.060,0],[x-.003,.058,.027]],4);}
 }else if(id==='islandSandDollar'){
  const disc=outline(Array.from({length:36},(_,i)=>{const a=i*tau/36,r=1-.095*Math.cos(a*5);return [.139*r*Math.cos(a),.113*r*Math.sin(a)];}));
  // Narrow slots are holes in the geometry, not black decorations.
  for(const side of [-1,1])for(const z of [-.050,.039]){
   const h=new T.Path();h.absellipse(side*.081,z,.009,.015,0,tau,true,side*.3);disc.holes.push(h);
  }
  plate(color,disc,.024,[0,.018,0]);
  for(let i=0;i<5;i++){const a=i*tau/5,c=Math.cos(a),s=Math.sin(a);
   ball('#ab845e',[c*.036,.046,s*.036],[.028,.004,.011]).rotation.y=-a;
   ball('#f4dcad',[c*.036,.050,s*.036],[.017,.0025,.006]).rotation.y=-a;}
 }else if(id==='islandKelp'){
  ball('#847b64',[0,.018,0],[.079,.024,.083]);
  for(let i=0;i<5;i++){const a=i*tau/5,c=Math.cos(a),s=Math.sin(a);tube('#76512e',.008,[[0,.034,0],[c*.042,.040,s*.040],[c*.068,.019,s*.066]],4);}
  for(let blade=0;blade<4;blade++){
   const a=blade*tau/4+.3,c=Math.cos(a),s=Math.sin(a),h=.208+(blade%3)*.035,len=.098+.019*(blade%2);
   const pos:number[]=[],tri:number[]=[];
   for(let j=0;j<=12;j++){const t=j/12,r=len*t*t,w=.008+.035*Math.sin(t*Math.PI);
    for(const k of [-1,0,1]){
     const off=k*w,tip=.038+h*t+(k?Math.sin(j*1.9+blade)*.009*Math.sin(t*Math.PI):0);
     pos.push(c*r-s*off,tip,s*r+c*off);
    }
   }
   for(let j=0;j<12;j++)for(let k=0;k<2;k++){
    const n=j*3+k;tri.push(n,n+1,n+3,n+1,n+4,n+3,n,n+3,n+1,n+1,n+3,n+4);
   }
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(tri);
   const bothSides=g.toNonIndexed();g.dispose();bothSides.computeVertexNormals();
   mesh(own(bothSides),blade%2===0?color:'#a08551',[0,0,0]);
   tube('#65512e',.0028,Array.from({length:7},(_,i)=>{const t=i/6;return [c*len*t*t,.040+h*t,s*len*t*t] as const;}));
  }
 }else if(id==='islandSeaGrapes'){
  ball('#778b56',[0,.021,0],[.111,.026,.065]);
  for(const [x,z,h] of [[-.076,-.008,.181],[-.015,.028,.263],[.060,-.022,.225]]){
   tube('#527950',.005,[[x*.71,.030,z],[x,.083,z],[x-.016,h*.7,z-.009],[x+.006,h,z]],10);
   for(let i=0;i<6;i++){const y=.089+i*(h-.089)/5,a=i*2.4,rad=.018+(1-i/7)*.012,r=.013+(1-i/8)*.008;
    ball(i%2?'#90b949':color,[x+Math.cos(a)*rad,y,z+Math.sin(a)*rad],[r,r*1.08,r*.91]);
    ball('#84aa4c',[x+Math.cos(a+2)*rad*.79,y+.008,z+Math.sin(a+2)*rad*.79],[r*.88,r*.93,r*.88]);}
  }
 }else if(id==='islandSeaSlug'){
  ball('#344d80',[0,.030,0],[.074,.025,.138]);ball(color,[0,.062,0],[.067,.038,.128]);
  for(const s of [-1,1]){
   for(let i=0;i<4;i++)ball('#e6a153',[s*(.044+i%2*.006),.081,-.074+i*.046],[.015,.008,.014]);
   tube('#e3a348',.007,[[s*.022,.088,-.077],[s*.027,.113,-.090],[s*.033,.137,-.098]],6);
   for(let i=0;i<3;i++)ball('#f3c25e',[s*(.029+i*.002),.113+i*.008,-.091-i*.003],[.009,.005,.008]);
  }
  for(let i=0;i<6;i++){const a=i*tau/6,c=Math.cos(a),s=Math.sin(a);
   tube('#e09f50',.004,[[c*.010,.090,.065+s*.01],[c*.024,.116,.065+s*.025],[c*.032,.134,.065+s*.034]],6);}
 }else{
  // Sea fan: narrow from the side, a branched fan face-on.
  ball('#8b746c',[0,.014,0],[.055,.021,.037]);
  tube('#874e51',.009,[[0,.025,0],[0,.070,0],[-.005,.125,0],[.008,.183,0]],10);
  for(let b=0;b<5;b++){
   const dx=(b-2)*.063,y=.285-Math.abs(b-2)*.032;
   tube(color,.006,[[0,.063,0],[dx*.44,.130,.011],[dx*.81,.193,-.007],[dx,y,0]],9);
   for(const [side,row] of [[-1,0],[1,1],[-1,2],[1,3]]){
    const x=dx*(.49+row*.12),start=.132+row*.022;if(start+.026>y)continue;
    tube(row%2?'#f19d8e':'#b86369',.003,[[x,start,.001],[x+side*.026,start+.022,.004],[x+side*.039,start+.053,0]],5);
   }
  }
  for(const [x,y] of [[-.09,.155],[-.06,.195],[.03,.211],[.066,.17],[.099,.158]])
   tube('#ee9389',.0028,[[x-.028,y-.008,0],[x,y,.004],[x+.031,y+.011,0]],5);
 }
 return {root,wings,tail:undefined,fronds};
}
