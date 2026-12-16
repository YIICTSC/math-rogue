/** Hand-sculpted body and silhouette progression for dex #155–205. Separate from the older shared archetypes. */
import type {Part,Point,Traits} from './expansionPuppet'
type Role=Part['role']
const families=['cindergoat','sulfurspore','snowgrouse','iceringseal','frostmoth','pinecrystal','aurorapike','starcradle','prismhart','meteorbeetle','lunarspore','orbitwing','ruinwyrm','terracarapace','windnek','ancestralnewt','thunderspine'] as const
const customized=new Set<string>(families)
const shades=(c:number,k:number)=>[0,8,16].reduce((out,shift)=>out|(Math.round(Math.min(255,((c>>shift)&255)*k))<<shift),0)
const mix=(a:Point,b:Point):Point=>[(a[0]+b[0])*.5,(a[1]+b[1])*.5,(a[2]+b[2])*.5]
const zeros:Point=[0,0,0]
const sides=[-1,1] as const
export function lateExpansionSculpt(t:Traits,variant=false):{parts:Part[];head:Point;floating:boolean}|undefined{
 if(!customized.has(t.family))return
 const g=t.stage-1, parts:Part[]=[]
 const [base,mark,light]=variant?[t.palette[2],t.palette[1],t.palette[0]]:t.palette
 const dark=shades(base,.60), mid=shades(base,.82), warm=shades(mark,.75), ivory=0xfff4df, ink=0x151b30
 const add=(shape:Part['shape'],c:number,p:Point,r:Point,rotation:Point=zeros,role:Role='body')=>parts.push({shape,p,r,c,rotation,role})
 const oval=(c:number,p:Point,r:Point,rot:Point=zeros,role:Role='body')=>add('oval',c,p,r,rot,role)
 const stone=(c:number,p:Point,r:Point,rot:Point=zeros,role:Role='body')=>add('facet',c,p,r,rot,role)
 const box=(c:number,p:Point,r:Point,rot:Point=zeros,role:Role='body')=>add('box',c,p,r,rot,role)
 const ring=(c:number,p:Point,r:Point,rot:Point=zeros,role:Role='body')=>add('ring',c,p,r,rot,role)
 function link(c:number,a:Point,b:Point,w:number,d=w,shape:Part['shape']='oval',role:Role='body'){
  const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2]
  add(shape,c,mix(a,b),[w,Math.hypot(dx,dy,dz)*.58,d],[Math.atan2(dz,dy),0,-Math.atan2(dx,Math.hypot(dy,dz))],role)
 }
 function tendril(c:number,points:Point[],width:number,role:Role='body'){
  for(let i=0;i<points.length-1;i++)link(c,points[i],points[i+1],width*(1-i/(points.length*1.7)),undefined,i===points.length-2?'cone':'oval',role)
 }
 let head:Point=[0,.8,.5], floating=false
 function eyes(x:number,y:number,z:number,gap:number,size:number,squint=1){
  for(const s of sides){
   oval(ink,[x+s*gap,y,z],[size,size*squint,size*.60],zeros,'face')
   oval(ivory,[x+s*gap-size*.24,y+size*.35,z+size*.46],[size*.24,size*.27,size*.18],zeros,'face')
  }
 }
 function headOval(p:Point,r:Point,muzzle:Point=[.18,.10,.16],e=.048){
  head=p;oval(base,p,r,zeros,'face')
  oval(mark,[p[0],p[1]-r[1]*.28,p[2]+r[2]*.82],muzzle,zeros,'face')
  eyes(p[0],p[1]+r[1]*.17,p[2]+r[2]*.87,r[0]*.55,e)
 }
 switch(t.family){
 case 'cindergoat': {
  const y=.60+g*.067, z=.77+g*.10
  oval(base,[0,y,-.13],[.38+g*.06,.29+g*.026,.73+g*.13],[-.13,0,0])
  oval(mid,[0,y+.13,.34],[.36+g*.055,.25+g*.038,.43+g*.08],[-.27,0,0])
  headOval([0,.80+g*.07,z],[.28+g*.016,.24,.27],[.22,.12,.14])
  for(const s of sides){
   link(mark,[s*.18,.92+g*.08,z-.07],[s*(.42+g*.09),1.02+g*.11,z-.04],.078,.09,'oval','face')
   const root:Point=[s*.20,.96+g*.08,z-.16],points:Point[]=[root]
   for(let j=0;j<=6;j++){const a=j*(.55+g*.035),rad=.18+g*.11;points.push([s*(.30+rad*.67*(1-Math.cos(a))),.98+g*.075+rad*Math.sin(a),z-.20-.066*j])}
   tendril(warm,points,.077+g*.026,'face')
   for(const side of [-1,1]){
    const x=s*(.24+g*.03), zz=side*.49-.12
    link(dark,[x,y-.04,zz],[x+s*.055,.16,zz+(side<0?-.09:.08)],.100+g*.02,.102)
    for(const off of [-.04,.04])box(ink,[x+s*.055+off,.09,zz+.045],[.037,.084,.102],[0,s*.13,0])
   }
  }
  tendril(dark,[[0,.64,-.75],[0,.79,-.95],[0,.88,-1.02]],.082,'tail')
  if(g===2)for(const off of [-1,0,1])stone(light,[off*.19,.95,.28],[.041,.097,.06])
  break
 }
 case 'sulfurspore': {
  floating=g===0
  const trunk=.35+g*.13, crown=.80+g*.26
  oval(dark,[0,.26+g*.07,0],[.43+g*.04,trunk,.36+g*.08])
  oval(base,[0,crown-.13,-.02],[.62+g*.15,.24+g*.018,.53+g*.14])
  oval(mark,[0,crown+.01,-.04],[.54+g*.11,.31+g*.02,.49+g*.09],[-.12,0,0])
  oval(light,[0,crown-.245,.05],[.59+g*.13,.035,.45+g*.1])
  head=[0,.33+g*.16,.36+g*.03]
  oval(mid,head,[.23,.18,.17],zeros,'face');eyes(0,head[1]+.018,head[2]+.15,.106,.044)
  for(let j=0;j<2+g;j++){
   const theta=j*2.1+.28, x=Math.cos(theta)*(.30+g*.105), z=Math.sin(theta)*(.24+g*.07)
   const h=crown+.23+(j%2)*(.15+g*.08)
   link(warm,[x,crown,z],[x*.91,h,z],.095+g*.018,undefined,'oval')
   ring(light,[x*.91,h,z],[.086,.086,.056],[Math.PI/2,0,0])
   stone(ivory,[x*.93,h+.16+.03*j,z],[.053,.08,.042])
  }
  for(const s of sides)oval(dark,[s*(.30+g*.09),.12+g*.02,.11],[.23,.087,.35],[-.16,s*.4,0],s<0?'left':'right')
  break
 }
 case 'snowgrouse': {
  const y=.54+g*.093
  oval(base,[0,y,-.16],[.47-g*.014,.45+g*.017,.54+g*.065],[-.18,0,0])
  oval(ivory,[0,y+.02,.21],[.38,.37,.29])
  headOval([0,y+.39+g*.11,.39],[.31-g*.02,.28,.23],[.11,.06,.13],.048)
  link(warm,[0,head[1]-.04,.55],[0,head[1]-.07,.77],.077,.065,'cone','face')
  for(const s of sides){
   const w=.37+g*.24
   for(let j=0;j<3+g;j++)link(j%2?base:ivory,[s*.31,y+.05,-.13],[s*(w-.065*j),y+.17+g*.18-.10*j,-.18-.093*j],.11,.118,'oval',s<0?'left':'right')
   oval(dark,[s*.22,.13,.32],[.18,.094,.23],[0,s*.21,0])
   for(let j=0;j<2;j++)link(warm,[s*.22,.109,.32],[s*.22+(j-.5)*.14,.073,.53],.041,.052)
  }
  for(let j=-2-g;j<=2+g;j++)link(j%2?base:ivory,[0,y-.09,-.46],[j*(.081+g*.04),y+.28+g*.075-Math.abs(j)*.052,-.79-g*.16],.077+g*.014,.079,'oval','tail')
  break
 }
 case 'iceringseal': {
  const z=.58+g*.125
  oval(base,[0,.38+g*.025,-.05],[.44+g*.078,.335+g*.04,.67+g*.16],[-.26,0,0])
  oval(ivory,[0,.26,.32],[.36+g*.055,.19,.49+g*.09])
  headOval([0,.57+g*.047,z],[.32+g*.015,.29,.25],[.23,.115,.18],.056)
  oval(ink,[0,head[1]-.057,z+.33],[.077,.054,.042],zeros,'face')
  for(const s of sides){
   link(mid,[s*.25,.31,.35],[s*(.70+g*.13),.13+g*.02,.03-g*.16],.145+g*.025,.132,'oval',s<0?'left':'right')
   link(warm,[s*.06,.32,-.61-g*.10],[s*(.39+g*.12),.22+g*.02,-.94-g*.16],.155,.103,'oval','tail')
   for(const h of [-1,0,1])link(ink,[s*.19,head[1]-.13,z+.23],[s*.35,head[1]-.14+h*.04,z+.32],.012,undefined,'oval','face')
  }
  ring(light,[0,.60+g*.09,-.15],[.74+g*.13,.51+g*.085,.23+g*.02],[1.27+g*.12,.11,.04])
  if(g===2)ring(mark,[0,.45,-.19],[.56,.45,.13],[1.40,-.08,0])
  break
 }
 case 'frostmoth': {
  floating=true
  const y=.80+g*.16
  oval(mid,[0,y-.17,.07],[.16,.39,.18],[.30,0,0])
  oval(ivory,[0,y+.087,.08],[.29,.265,.25])
  headOval([0,y+.14,.29],[.225,.208,.20],[.13,.065,.09],.046)
  for(const h of sides){
   const role=h<0?'left':'right'
   const plume=.72+g*.23
   link(base,[h*.12,y-.12,-.07],[h*(plume+.09),y+.49+g*.11,-.17],.24+g*.032,.083,'facet',role)
   link(mark,[h*.22,y-.06,.05],[h*plume,y+.40+g*.10,-.09],.16+g*.031,.058,'cone',role)
   link(shades(base,1.12),[h*.12,y-.17,-.08],[h*(plume-.09),y-.45-g*.04,-.18],.20+g*.029,.075,'facet',role)
   link(light,[h*.21,y-.17,.02],[h*(plume-.11),y-.38-g*.05,-.09],.09+g*.04,.037,'cone',role)
   for(let j=0;j<1+g;j++){
    stone(ivory,[h*(.41+.13*j+g*.06),y+.10+j*.09,.025],[.037+g*.013,.082,.027],[0,0,h*.58],role)
    if(g===2)link(base,[h*(.44+.14*j),y-.35,-.11],[h*(.52+.14*j),y-.65-j*.045,-.15],.040,.027,'cone',role)
   }
   tendril(dark,[[h*.12,y+.29,.29],[h*.21,y+.49,.30],[h*(.31+g*.03),y+.56+g*.08,.27]],.041,'face')
  }
  break
 }
 case 'pinecrystal': {
  const height=1.25+g*.43
  link(dark,[0,.08,0],[0,height-.07,0],.17,.15,'cone')
  for(let j=0;j<2+g;j++){
   const y=.45+j*(.32+g*.026), w=.48+g*.085-j*.068
   add('cone',j%2?base:mid,[0,y+.02,-.015],[w,.37+g*.012,w*.80],[0,j*.37,0])
   add('cone',mark,[0,y+.13,-.023],[w*.67,.28,w*.52],[0,j*.37,0])
   for(const s of sides)link(base,[0,y+.06,0],[s*w,y-.14,-.18],.095,.10,'cone',s<0?'left':'right')
  }
  head=[0,.38+g*.025,.38+g*.024]
  oval(base,head,[.23,.17,.19],zeros,'face')
  eyes(0,head[1]+.025,head[2]+.16,.114,.046)
  for(const s of sides)link(dark,[s*.05,.22,-.08],[s*(.39+g*.081),.067,.27],.116,.092,'oval')
  stone(light,[0,height-.06,0],[.106+g*.034,.20,.091])
  if(g>0)for(const s of sides)stone(ivory,[s*.29,.89+g*.24,-.02],[.081,.15,.067],[0,0,s*.31])
  break
 }
 case 'aurorapike': {
  floating=true
  const y=.74+g*.07,z=.72+g*.16
  oval(base,[0,y,-.08],[.24+g*.019,.24+g*.023,.88+g*.12],[-.055,0,0])
  oval(mark,[0,y-.10,-.05],[.204,.14,.76+g*.10])
  head=[0,y,z]
  oval(base,head,[.24,.196,.36],zeros,'face')
  oval(light,[0,y-.071,z+.23],[.237,.084,.219],zeros,'face')
  eyes(0,y+.079,z+.22,.159,.053)
  box(dark,[0,y-.073,z+.427],[.133,.012,.019],zeros,'face')
  for(let j=0;j<4+g;j++){
   const zz=.40-j*.238
   link(j%2?mark:light,[0,y+.125,zz],[0,y+.28+g*.15+Math.sin(j*.6)*.15,zz-.13],.064,.108,'cone')
  }
  for(const s of sides){
   link(mark,[s*.15,y-.06,.34],[s*(.53+g*.075),y-.18,-.07],.113,.059,'cone',s<0?'left':'right')
   link(base,[0,y,-.71-g*.04],[s*.11,y+s*(.37+g*.09),-1.06-g*.11],.132,.106,'cone','tail')
   link(light,[0,y,-.78-g*.04],[s*.07,y+s*(.31+g*.09),-1.02-g*.11],.055,.079,'cone','tail')
  }
  break
 }
 case 'starcradle': {
  floating=true
  const y=.83+g*.16,rx=.48+g*.13,ry=.49+g*.12
  for(let j=0;j<8+g;j++){
   const a=-2.28+j*(4.56/(7+g)), b=a+.48
   link(j%2?mark:base,[Math.sin(a)*rx,y-Math.cos(a)*ry,.05],[Math.sin(b)*rx,y-Math.cos(b)*ry,.02],.145+g*.025,.104,'oval')
  }
  head=[0,y+.09,.15]
  stone(light,head,[.25-g*.012,.31+g*.035,.25], [0,.45,.22],'face')
  eyes(0,y+.09,.37,.093,.041,.91)
  for(const s of sides){
   const role=s<0?'left':'right'
   stone(warm,[s*(rx+.03),y+.27,-.02],[.105,.20,.115],[0,.30,s*.49],role)
   for(let j=0;j<=g;j++)stone(light,[s*(rx+.18+j*.13),y+.02+j*.24,-.20+.12*j],[.071,.094,.065],[0,.33,.47],role)
  }
  if(g>0)ring(shades(base,1.10),[0,y-.08,-.12],[rx+.19,ry+.11,.10],[.27,-.30,.34],'tail')
  if(g===2)ring(mark,[0,y-.08,-.03],[rx+.22,ry+.16,.07],[-.68,.23,-.15],'tail')
  break
 }
 case 'prismhart': {
  const y=.73+g*.13,h=1.15+g*.18
  oval(base,[0,y,-.23],[.285+g*.018,.254+g*.032,.53+g*.083])
  link(mid,[0,y,.13],[0,h-.12,.46],.16+g*.012,.16)
  headOval([0,h,.52],[.21+g*.018,.205,.218],[.165,.075,.138],.045)
  for(const s of sides){
   link(mark,[s*.13,h+.028,.48],[s*(.32+g*.04),h+.23,.38],.062,.048,'cone','face')
   const points:Point[]=[[s*.103,h+.145,.50],[s*(.22+g*.045),h+.37+g*.035,.39],[s*(.25+g*.09),h+.46+g*.085,.35]]
   tendril(light,points,.060+g*.015,'face')
   for(let j=0;j<=g;j++){
    const x=s*(.22+g*.036+.069*j), yy=h+.36+j*.091
    link(j%2?mark:light,[s*(.16+j*.042),yy,.38],[x+s*.12,yy+.19+g*.045,.46-.15*j],.095+g*.012,.079,'facet','face')
   }
   for(const side of [-1,1]){
    const x=s*(.17+g*.028),z=side*.44-.15
    const knee:Point=[x,.30+g*.064,z+(side===1?.15:-.10)]
    link(mid,[x,y-.075,z],knee,.071+g*.006,.073)
    link(dark,knee,[x+s*.036,.102,z+.045*side],.049+g*.006,.055)
    box(warm,[x+s*.035,.069,z+.045*side],[.063,.063,.090])
   }
  }
  link(mark,[0,y,-.62],[0,y+.15,-.77-g*.12],.10,.07,'cone','tail')
  break
 }
 case 'meteorbeetle': {
  const y=.47+g*.055
  oval(dark,[0,y,-.22],[.46+g*.098,.36+g*.071,.59+g*.10])
  for(const s of sides){
   oval(s<0?base:mid,[s*(.17+g*.036),y+.13,-.27],[.34+g*.069,.33+g*.055,.56+g*.09],[0,s*.10,s*.21],s<0?'left':'right')
   for(let j=0;j<3;j++){
    const z=.23-.32*j
    tendril(warm,[[s*.30,y-.08,z],[s*(.51+g*.064),.285+g*.015,z+.08],[s*(.62+g*.065),.105,z+.14]],.074)
   }
  }
  headOval([0,y-.03,.43+g*.05],[.31,.24,.22],[.19,.086,.12],.051)
  tendril(light,[[0,y+.02,.56],[0,y+.08,.83+g*.07],[0,y+.22+g*.11,.95+g*.095]],.143,'face')
  const orb:Point=[g===2?-.48:.42+g*.09,.29+g*.085,.72+g*.12]
  stone(warm,orb,[.224+g*.094,.25+g*.074,.22+g*.077],[g*.2,.31,.4])
  stone(mark,[orb[0]+.07,orb[1]+.141,orb[2]+.08],[.122+g*.055,.108,.065],[.38,.21,.18])
  break
 }
 case 'lunarspore': {
  floating=g===0
  const y=.49+g*.085
  oval(dark,[0,.205+g*.03,-.06],[.46+g*.12,.21,.40+g*.12])
  const positions:Point[]=[[0,y+.48,-.03],[-.36-g*.04,y+.14,.12],[.39+g*.04,y+.24,-.11],[-.38-g*.07,y+.43,-.29],[.33+g*.055,y+.14,.31],[.38+g*.065,y+.69,-.25],[0,y+.12,-.51],[.62,y+.45,-.31]]
  for(let j=0;j<3+g*2;j++){
   const p=positions[j],w=j===0?.45+g*.055:.25+(j%3)*.038
   link(j%2?dark:base,[p[0]*.72,.265,p[2]*.65],p,.078+g*.016,.066,'oval')
   oval(j%2?mark:base,p,[w,.13+g*.008,w*.69],[-.21+j*.074,0,j%2?.29:-.23])
   oval(light,[p[0]+w*.10,p[1]-.07,p[2]+.09],[w*.71,.048,w*.54],[-.21+j*.069,0,j%2?.29:-.23])
  }
  head=[0,y-.018,.33+g*.03]
  oval(mid,head,[.24,.182,.166],zeros,'face')
  eyes(0,head[1]+.018,head[2]+.143,.112,.041)
  if(g===2)for(const s of sides)stone(ivory,[s*.60,.49,.31],[.049,.083,.045])
  break
 }
 case 'orbitwing': {
  floating=true
  const y=.81+g*.12
  oval(base,[0,y,-.07],[.26,.245,.54+g*.105],[-.21,0,0])
  headOval([0,y+.16,.43],[.226,.234,.23],[.126,.063,.11],.044)
  link(warm,[0,y+.11,.59],[0,y+.08,.84],.085,.071,'cone','face')
  for(const s of sides){
   const role=s<0?'left':'right'
   for(let j=0;j<3+g;j++){
    const reach=.78+g*.20-j*.066
    link(j%2?mark:base,[s*.15,y-.034,.15-j*.10],[s*reach,y+.25+g*.045-j*.082,-.24-j*.092],.129,.098,'cone',role)
    if(j===0||j===g+1)link(light,[s*.39,y+.012,.01-j*.12],[s*(reach-.052),y+.24-j*.09,-.23-j*.10],.039,.048,'cone',role)
   }
   link(mark,[s*.07,y-.03,-.53],[s*(.29+g*.13),y-.14+g*.14,-.92-g*.105],.123,.082,'cone','tail')
  }
  ring(light,[0,y+.21,-.19],[.70+g*.18,.38+g*.073,.11],[.49,.26,.14],'tail')
  if(g>0)ring(warm,[0,y-.14,-.39],[.57+g*.14,.35,.085],[1.29,-.17,-.21],'tail')
  break
 }
 case 'ruinwyrm': {
  floating=g>0
  const rx=.52+g*.16, top=.87+g*.29
  const curve:Point[]=[[-rx,.20,-.32],[-rx-.07,.39+g*.05,-.25],[-rx+.03,.71+g*.13,-.23],[-rx*.58,top,-.14],[0,top+.16,-.03],[rx*.55,top+.02,.12],[rx+.04,top-.24,.27],[rx+.09,.45+g*.10,.48]]
  for(let j=0;j<curve.length-1;j++){
   link(j%2?mid:base,curve[j],curve[j+1],.164+g*.022,.16,'oval',j<3?'tail':'body')
   if(j<6)box(warm,[curve[j+1][0],curve[j+1][1]+.12,curve[j+1][2]],[.116,.13+g*.028,.104],[.12,.27,j<3?.48:-.29])
  }
  headOval([rx+.09,.48+g*.12,.64],[.246,.225+g*.02,.225],[.175,.08,.16],.049)
  for(const s of sides)link(light,[head[0]+s*.127,head[1]+.12,.56],[head[0]+s*(.21+g*.043),head[1]+.31+g*.08,.45],.07,.064,'facet','face')
  if(g===2)stone(mark,[0,top+.26,-.04],[.169,.234,.115],[0,.42,.12])
  break
 }
 case 'terracarapace': {
  const spread=.56+g*.07, back=.58+g*.09, low=.29+g*.035
  oval(dark,[0,low-.03,-.04],[spread,.22,back])
  for(let j=0;j<2+g;j++){
   const r=1-j*.18;const cy=low+.12+j*(.127+g*.011)
   box(j%2?base:mid,[0,cy,-.16-j*.045],[spread*r,.076,back*r],[0,.12-j*.072,0])
   oval(j%2?warm:mark,[0,cy+.084,-.15-j*.044],[spread*r*.94,.057,back*r*.91])
   if(g>0)for(const side of sides)box(light,[side*spread*r*.79,cy+.109,-.14-j*.05],[.055,.028,.22*r],[0,side*.04,0])
  }
  headOval([0,.32+g*.046,.51+g*.083],[.24,.183,.224],[.19,.082,.14],.046)
  for(const s of sides)for(const v of [-.28,.34]){
   const role=s<0?'left':'right';link(dark,[s*.26,.248,v],[s*(.68+g*.079),.105,v+.093],.135,.092,'oval',role)
   link(warm,[s*(.57+g*.077),.15,v+.078],[s*(.76+g*.077),.092,v+.174],.076,.083,'facet',role)
  }
  link(mid,[0,.26,-.57],[0,.16,-.91-g*.07],.115,.10,'cone','tail')
  break
 }
 case 'windnek': {
  const y=.46+g*.094, h=.82+g*.15, z=.48+g*.085
  oval(base,[0,y,-.16],[.27+g*.033,.245,.55+g*.073])
  link(mid,[0,y+.08,.16],[0,h-.03,z-.17],.16+g*.023,.16)
  headOval([0,h,z],[.227,.207,.232],[.17,.083,.14],.044)
  for(let j=0;j<9+g*2;j++){
   const a=-2.02+j*(4.04/(8+g*2)),w=.38+g*.132;const role=j<(9+g*2)/2?'left':'right'
   const feet:Point=[Math.sin(a)*.167,h+.013+Math.cos(a)*.12,z-.19]
   const tip:Point=[Math.sin(a)*w,h+.022+Math.cos(a)*w*.72,z-.26-g*.075]
   link(j%2?mark:base,feet,tip,.111+g*.023,.064,'cone',role)
   link(light,feet,[tip[0]*.87,tip[1],tip[2]+.04],.027,.033,'cone',role)
  }
  for(const s of sides){
   tendril(mid,[[s*.18,y-.03,.29],[s*(.37+g*.053),.25,.39],[s*.42,.107,.53]],.083)
   tendril(dark,[[s*.15,y-.02,-.39],[s*(.38+g*.069),.26,-.33],[s*.41,.11,-.22]],.106)
  }
  tendril(base,[[0,y,-.56],[-.12,y+.026,-.84],[.13,y+.146,-1.10],[.32+g*.049,y+.178,-1.22-g*.068]],.148,'tail')
  break
 }
 case 'ancestralnewt': {
  const y=.35+g*.049,z=.52+g*.09
  oval(base,[0,y,-.18],[.35+g*.051,.222+g*.018,.65+g*.075])
  headOval([0,.41+g*.055,z],[.376+g*.026,.225,.233],[.27,.061,.142],.058)
  for(const s of sides){
   const role=s<0?'left':'right'
   for(let j=0;j<3+g;j++){
    const yy=head[1]+.13+j*.05,x=.41+.074*j
    tendril(mark,[[s*.27,head[1]+.075,z-.06],[s*x,yy,z-.11-.05*j],[s*(x+.09+g*.04),yy+.13,z-.15-j*.058]],.055+g*.014,role)
    if(j%2===0)link(light,[s*x,yy,z-.13],[s*(x+.10),yy+.045,z-.10],.034,.031,'cone',role)
   }
   for(const q of [-.35,.32]){
    const leg:Point=[s*(.51+g*.06),.117,q+.15]
    link(mid,[s*.21,y-.08,q],leg,.108,.083,'oval',role)
    for(const h of [-1,0,1])link(base,leg,[leg[0]+s*.122+h*.048,.078,leg[2]+.135],.038,.031)
   }
  }
  tendril(base,[[0,y,-.61],[.08,y+.13,-.86],[.35+g*.10,y+.16,-1.08],[.52+g*.12,y+.23,-1.18]],.203,'tail')
  link(mark,[.12,y+.086,-.75],[.53+g*.10,y+.38,-1.17],.15,.09,'facet','tail')
  break
 }
 case 'thunderspine': {
  floating=g===2
  const y=.47+g*.13
  const curve:Point[]=[[-.53-g*.115,y+.22,-.86],[-.30-g*.081,y+.062,-.79],[.07,y-.018,-.47],[.31+g*.061,y+.061,-.22],[.24+g*.044,y+.14,.11],[-.06,y+.28,.36],[-.26-g*.067,y+.45,.61]]
  for(let j=0;j<curve.length-1;j++){
   link(j%2?mid:base,curve[j],curve[j+1],.14+j*.017+g*.014,.138+j*.017,'oval',j<2?'tail':'body')
   const q=curve[j+1]
   link(j%2?light:mark,[q[0],q[1]+.11,q[2]],[q[0]+(j%2?.103:-.081),q[1]+.28+g*.12,q[2]-.125],.112,.089,'cone',j<2?'tail':'body')
  }
  headOval([-.26-g*.067,y+.45,.65],[.246+g*.035,.204,.28],[.18,.081,.14],.048)
  for(const s of sides){
   const x=head[0]+s*.15
   link(light,[x,head[1]+.10,.59],[x+s*.106,head[1]+.26+g*.10,.43],.071,.070,'cone','face')
   tendril(dark,[[s*.12,y-.045,-.21],[s*(.39+g*.045),.199+g*.031,-.33],[s*(.41+g*.055),.131,.011]],.083,s<0?'left':'right')
  }
  if(g>0)tendril(light,[curve[0],[-.75-g*.13,y+.39,-.97],[-.84-g*.12,y+.18,-1.14],[-.91-g*.12,y+.57,-1.13]],.071,'tail')
  break
 }
 }
 return {parts,head,floating}
}
