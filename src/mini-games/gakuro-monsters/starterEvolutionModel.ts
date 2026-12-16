/** Original procedural sculptures: facing +Z, Y-up, planted pivot at y=0. */
import * as T from 'three'
import {starterEvolutionForms,type StarterEvolutionId} from './starterEvolutionForms'
import type {Motion} from './monsterModels'
type V=[number,number,number]
const orb=new T.SphereGeometry(1,14,10)
const sides=[-1,1] as const

export function sculptStarterEvolution(id:StarterEvolutionId,variant=false){
 const {family,stage,color}=starterEvolutionForms[id], last=stage===4
 const parent=new T.Group(),pivot=(base:T.Group,x=0,y=0,z=0)=>{const g=new T.Group();g.position.set(x,y,z);base.add(g);return g}
 const torso=pivot(parent),head=pivot(torso),source=pivot(head,0,-.02,.47)
 const paint=new Map<string,T.MeshStandardMaterial>(),bodyParts:T.Group[]=[],ribbons:T.Group[]=[],legs:T.Group[]=[]
 const ivory=family==='fire'?'#fff3c4':family==='leaf'?'#ffe9b2':'#efffff',ink='#172536'
 const mat=(hex:string)=>{
  const existing=paint.get(hex);if(existing)return existing
  const m=new T.MeshStandardMaterial({color:hex,roughness:.63,metalness:.02,side:T.DoubleSide})
  paint.set(hex,m);return m
 }
 const oval=(g:T.Group,hex:string,p:V,s:V,rz=0)=>{
  const mesh=new T.Mesh(orb.clone(),mat(hex)); mesh.position.set(...p);mesh.scale.set(...s);mesh.rotation.z=rz;g.add(mesh);return mesh
 }
 const branch=(g:T.Group,hex:string,a:V,b:V,ra:number,rb:number)=>{
  const from=new T.Vector3(...a),to=new T.Vector3(...b),axis=to.clone().sub(from)
  const mesh=new T.Mesh(new T.CylinderGeometry(rb,ra,axis.length(),10,1,false),mat(hex))
  mesh.position.copy(from).add(to).multiplyScalar(.5);mesh.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),axis.normalize());g.add(mesh)
 }
 // Two curved flanks around a raised central ridge produce a true sculpted, feather/leaf-like edge.
 const blade=(g:T.Group,hex:string,a:V,k:V,b:V,w:number,thick=.06)=>{
  const [x,y,z]=k,ax=b[0]-a[0],ay=b[1]-a[1],n=Math.hypot(ax,ay)||1,nx=-ay/n,ny=ax/n
  const v=[...a,x+nx*w,y+ny*w,z-.023,...b,x-nx*w*.86,y-ny*w*.86,z-.033,x,y,z+thick,x,y,z-thick]
  const geo=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(v,3))
  geo.setIndex([0,1,4,1,2,4,2,3,4,3,0,4,0,5,1,1,5,2,2,5,3,3,5,0]);geo.computeVertexNormals()
  g.add(new T.Mesh(geo,mat(hex)))
 }
 const gem=(g:T.Group,hex:string,p:V,scale:number)=>{
  const m=new T.Mesh(new T.OctahedronGeometry(scale),mat(hex));m.position.set(...p);m.scale.y=1.26;g.add(m)
 }
 const gaze=(base:T.Group,spacing:number,fore:number,iris:string,focus:boolean,tilt:number)=>{
  for(const side of sides){
   const x=side*spacing
   const eye=pivot(base,x,.042,fore)
   eye.rotation.y=side*.34
   oval(eye,ink,[0,0,0],[.107,.134,.05],side*-.065)
   oval(eye,'#fff8ee',[0,.006,.027],[.086,.11,.031])
   oval(eye,iris,[-side*.006,-.008,.048],[.064,.087,.022])
   oval(eye,ink,[-side*.009,-.005,.064],[.036,.067,.011])
   oval(eye,'#ffffff',[-.023,.028,.074],[.020,.023,.007])
   oval(eye,'#fff7c8',[.022,-.042,.072],[.009,.01,.008])
   if(focus)oval(eye,ink,[.003,.105,.018],[.102,.019,.027],side*tilt)
  }
 }
 if(family==='fire'){
  const coat=last?'#a32038':'#c34232',outer=last?'#d34632':'#e8632e',ridge=last?'#ffba36':'#ff962f',shade=last?'#54233d':'#703348'
  oval(torso,shade,[0,.76,-.045],[.36,.51,.29],-.04)
  oval(torso,coat,[0,.91,.035],[.37,.55,.34])
  oval(torso,ivory,[0,.87,.292],[.26,.37,.139])
  blade(torso,ridge,[0,.52,.345],[-.018,.81,.459],[0,1.28,.242],.16)
  for(const s of sides){
   const wing=pivot(torso,s*.27,1.05,-.13);bodyParts.push(wing)
   oval(wing,outer,[s*.24,.025,-.035],[.38,.202,.16],s*.44)
   for(let i=0;i<(last?6:4);i++){
    const x=.40+i*.115,y=.06-i*.16,end=(last?1.10:.86)+i*.089
    blade(wing,i%2===0?coat:outer,[s*(.07+i*.013),-.04-i*.019,.013],[s*x,y,-.12-i*.027],[s*end,.71-i*.265,-.26-i*.075],.128+.006*i,.11)
    blade(wing,i%2?ridge:color,[s*(x-.18),y+.038,-.01],[s*(x+.22),y+.13,-.14],[s*(end-.025),.67-i*.262,-.23-i*.078],.035,.056)
   }
   const tail=pivot(torso,0,.71,-.23);ribbons.push(tail)
   blade(tail,outer,[0,0,0],[s*.33,-.21,-.47],[s*(last?.66:.57),last?.20:-.19,last?-1.39:-.98],last?.17:.095,.122)
   blade(tail,ridge,[0,.012,.06],[s*.31,-.139,-.43],[s*(last?.64:.53),last?.22:-.16,last?-1.34:-.93],.061)
   const foot=pivot(torso,s*.18,.44,.048);legs.push(foot)
   branch(foot,'#86422d',[0,0,0],[s*.037,-.364,-.061],.077,.057)
   oval(foot,'#d67d39',[s*.046,-.377,.036],[.102,.066,.17])
   for(let i=-1;i<=1;i++)branch(foot,'#ffdc8d',[i*.052,-.379,.125],[i*.064,-.417,.232],.025,.007)
  }
  if(last){
   const sweep=pivot(torso,0,.71,-.25);ribbons.push(sweep)
   blade(sweep,'#ffbf40',[0,0,0],[0,-.13,-.76],[0,.56,-1.67],.185,.085)
   const ring=new T.Mesh(new T.TorusGeometry(.56,.028,9,48,Math.PI*1.66),mat('#ffc44d'))
   ring.position.set(0,1.59,-.38);ring.rotation.z=-Math.PI*.32;torso.add(ring)
   gem(torso,'#ffeb8d',[0,2.185,-.375],.063)
  }
  head.position.set(0,1.47,.10)
  oval(head,coat,[0,0,0],[.307,.318,.263]);oval(head,ivory,[0,-.08,.167],[.264,.172,.144])
  for(const s of sides){
   blade(head,outer,[s*.11,-.03,.17],[s*.31,.070,.115],[s*.484,.27,-.24],.077,.084)
   blade(head,ridge,[s*.09,.218,.011],[s*.18,.36,-.10],[s*(last?.29:.36),last?.58:.40,-.23],.074,.093)
  }
  blade(head,ridge,[0,.19,.015],[0,.386,-.078],[0,last?.65:.48,-.29],.102,.114)
  blade(head,'#ed9d40',[0,-.117,.187],[0,-.059,.335],[0,-.137,.514],.114,.069)
  oval(head,'#563537',[0,-.133,.323],[.081,.024,.071])
  gaze(head,.165,.200,'#d98724',true,.185)
 }else if(family==='leaf'){
  const bark=last?'#365748':'#56735b',forest=last?'#25654e':'#34866a',light=last?'#79bf63':'#a4d88a',seed=last?'#f0c866':'#d6f091'
  oval(torso,bark,[0,.83,-.277],[.405,.355,.69])
  oval(torso,forest,[0,.864,-.063],[.419,.401,.582])
  oval(torso,ivory,[0,.888,.366],[.29,.32,.266]);oval(torso,seed,[0,1.03,.52],[.123,.231,.086])
  for(const s of sides){
   for(const z of [-.62,.262]){
    const leg=pivot(torso,s*.275,.742,z);legs.push(leg)
    branch(leg,forest,[0,0,0],[s*.05,-.35,.025],.125,.063)
    branch(leg,bark,[s*.05,-.35,.025],[s*.05,-.661,.055],.066,.076)
    oval(leg,'#33433a',[s*.051,-.654,.095],[.095,.085,.133])
    branch(leg,seed,[s*.112,-.316,.047],[s*.102,-.395,.063],.029,.021)
   }
   blade(torso,light,[s*.19,1.125,.40],[s*.46,1.082,.20],[s*.58,.854,-.20],.17,.16)
   blade(torso,last?'#61a765':'#8bcf8a',[s*.239,.932,.32],[s*.45,.84,.194],[s*.55,.655,-.181],.143,.12)
   for(let i=0;i<3;i++){
    const turn=i*.21
    blade(torso,i%2===0?forest:light,[s*.13,1.073,.20-turn],[s*(.36+turn*.28),1.20,-.02-turn],[s*(.61+turn*.18),.96,-.21-turn],.118,.074)
   }
  }
  const trail=pivot(torso,0,.92,-.79);ribbons.push(trail)
  blade(trail,light,[0,0,0],[0,.20,-.17],[0,last?.33:.25,-.51],.116,.10)
  head.position.set(0,1.35,.404)
  oval(head,forest,[0,0,0],[.32,.327,.278])
  oval(head,ivory,[0,-.125,.176],[.228,.157,.169])
  oval(head,bark,[0,-.092,.319],[.089,.051,.060])
  oval(head,'#ffd5b6',[0,-.08,.361],[.034,.016,.018])
  gaze(head,.177,.195,last?'#ba8c31':'#79b757',true,.16)
  gem(head,seed,[0,.153,.26],last?.048:.03)
  for(const s of sides){
   blade(head,forest,[s*.16,.096,-.052],[s*.342,.22,-.045],[s*.54,.30,-.105],.125,.095)
   blade(head,'#f9d3b8',[s*.23,.13,.048],[s*.342,.221,.057],[s*.496,.281,-.034],.074,.059)
   const horn=pivot(head,s*.177,.245,-.03)
   const a:V=[s*.24,.31,-.065], b:V=[s*(last?.47:.35),last?.66:.53,-.209], c:V=[s*(last?.53:.399),last?.97:.69,-.237]
   branch(horn,seed,[0,0,0],a,.084,.058);branch(horn,seed,a,b,.059,.037)
   branch(horn,seed,b,c,.037,.011)
   branch(horn,seed,a,[s*.142,last?.59:.44,.07],.047,.016)
   if(last){
    branch(horn,seed,b,[s*.648,.742,-.31],.035,.01)
    branch(horn,seed,b,[s*.355,.844,-.145],.036,.012)
   }
   for(let i=0;i<(last?5:2);i++){
    const q:V=[s*(.21+i*.08),.30+i*.125,-.109-i*.04]
    blade(horn,i%2?light:forest,q,[q[0]+s*.12,q[1]+.105,q[2]+.075],[q[0]+s*.245,q[1]+.16,q[2]+.08],.070,.086)
    if(last&&i%2===0){
     for(let j=0;j<5;j++){
      const angle=Math.PI*2*j/5
      oval(horn,'#ffd6a6',[q[0]+.053*Math.cos(angle),q[1]+.060*Math.sin(angle),q[2]+.12],[.033,.043,.028],angle)
     }
     gem(horn,'#eff7b0',[...q.slice(0,2),q[2]+.158] as V,.031)
    }
   }
  }
 }else{
  const blue=last?'#214e83':'#236c91',tide=last?'#168ca5':'#40a0ba',tip=last?'#93f6ef':'#7fe5ed',foam='#eefffb'
  oval(torso,blue,[0,.724,-.081],[.346,.52,.395]);oval(torso,tide,[0,.835,.015],[.37,.545,.327])
  oval(torso,foam,[0,.757,.253],[.27,.423,.166])
  blade(torso,tip,[0,.48,.35],[.057,.762,.427],[0,1.11,.29],.118,.062)
  head.position.set(0,1.279,.213)
  oval(head,blue,[0,.004,0],[.352,.315,.283]);oval(head,foam,[0,-.112,.17],[.264,.141,.164])
  oval(head,ink,[0,-.032,.306],[.066,.049,.050]);oval(head,'#f3ffff',[-.014,-.015,.343],[.025,.012,.012])
  gaze(head,.170,.202,last?'#59b9bd':'#5faad2',last,.13)
  for(const s of sides){
   blade(head,tide,[s*.20,.044,-.01],[s*.399,.168,-.037],[s*(last?.568:.454),last?.376:.277,-.261],.105,.077)
   blade(head,tip,[s*.248,.054,.065],[s*.405,.164,.012],[s*(last?.543:.432),last?.355:.258,-.219],.045,.037)
   oval(head,'#70cadb',[s*.241,-.095,.224],[.034,.026,.018])
   const fin=pivot(torso,s*.279,.883,.021);bodyParts.push(fin)
   branch(fin,blue,[0,0,0],[s*.226,-.157,.135],.134,.084)
   oval(fin,tide,[s*.228,-.168,.145],[.154,.086,.102],s*.38)
   for(let i=0;i<(last?4:3);i++){
    const d=i*.119
    blade(fin,i%2===0?tide:blue,[s*.08,-.08,-.03],[s*(.38+d),-.07-i*.153,-.17],[s*((last?.96:.65)+d*.53),.390-.29*i,-.52-.082*i],.126,.135)
    blade(fin,tip,[s*.20,-.092,-.002],[s*(.411+d),-.031-i*.15,-.116],[s*((last?.92:.61)+d*.53),.380-.29*i,-.48-.079*i],.055,.064)
   }
   const hind=pivot(torso,s*.197,.388,-.106);legs.push(hind)
   oval(hind,blue,[0,-.149,-.02],[.17,.195,.211],s*.16)
   oval(hind,tide,[s*.060,-.293,.049],[.142,.082,.207],s*.28)
   for(let i=-1;i<=1;i++)oval(hind,foam,[i*.055+s*.054,-.329,.189],[.027,.025,.063])
  }
  const tail=pivot(torso,0,.59,-.313);ribbons.push(tail)
  branch(tail,blue,[0,0,0],[0,-.162,-.34],.188,.119)
  branch(tail,tide,[0,-.162,-.34],[0,last?.091:-.102,-.747],.119,.070)
  for(const s of sides){
   blade(tail,last?tip:tide,[0,.005,-.52],[s*.254,.18,-.87],[s*(last?.558:.435),.39,last?-1.34:-1.04],.158,.111)
   blade(tail,foam,[0,-.017,-.57],[s*.224,.205,-.84],[s*(last?.521:.409),.378,last?-1.31:-1.03],.051,.074)
  }
  if(last){
   blade(torso,tide,[0,1.19,-.182],[0,1.63,-.277],[0,1.81,-.615],.154,.105)
   blade(torso,tip,[0,1.244,-.176],[0,1.60,-.271],[0,1.775,-.592],.072,.083)
  }
 }
 if(variant)for(const m of paint.values())m.color.offsetHSL(.08,.025,.033)
 parent.updateMatrixWorld(true)
 const size=new T.Box3().setFromObject(parent,true).getSize(new T.Vector3())
 const mark=new T.Color(color)
 function pose(t:number,motion:Motion,p=1){
  const hit=Math.sin(Math.PI*Math.min(1,Math.max(0,p)))
  const strike=(motion==='attack'||motion==='special'?1:0)*hit
  const hurt=(motion==='hit'?1:0)*hit, guard=(motion==='guard'?1:0)*hit
  const rise=(motion==='evolve'||motion==='win'||motion==='swap'?1:0)*hit
  const idle=Math.sin(t*4.1),walk=(motion==='walk'?1:0)
  torso.position.set(hurt*.09*Math.sin(t*21),.013*idle-.095*guard+.105*rise+.034*walk*Math.abs(Math.sin(t*10)),strike*.29-hurt*.13)
  torso.rotation.set(-.13*strike+.093*hurt,0,.105*hurt)
  head.rotation.set(.05*idle+.12*guard-.17*strike,.041*Math.sin(t*2.1),.051*idle*(1-strike))
  bodyParts.forEach((g,i)=>{const side=sides[i%2];g.rotation.z=side*(.17+.062*idle-.29*strike+.21*rise);g.rotation.y=side*(-.09-.34*strike+.08*guard)})
  legs.forEach((g,i)=>g.rotation.x=walk*Math.sin(t*11+i*Math.PI*.8)*.25+.155*guard)
  ribbons.forEach((g,i)=>{g.rotation.y=Math.sin(t*4.4+i*.5)*.081;g.rotation.x=.076*idle-.22*strike})
  for(const m of paint.values())m.emissive.copy(mark).multiplyScalar(.065*strike+.08*rise)
 }
 return {parent,pose,size,spinWidth:Math.hypot(size.x,size.z),mature:true,coilBody:family==='water',source,target:head,color,awaken:(_yes:boolean)=>{},displayField:(_open:number,_light:number)=>{}}
}
