import type {Part,Point} from './expansionPuppet'

export const legendVisualIds=['legend-dawnkite','legend-tidewhale','legend-rootcolossus','legend-aurorastag','legend-stardragon'] as const
export type LegendVisualId=typeof legendVisualIds[number]
export const isLegendVisual=(id:string):id is LegendVisualId=>(legendVisualIds as readonly string[]).includes(id)
export type LegendBlueprint={parts:Part[];head:Point;floating:boolean;tone:number;pose:'wing'|'swim'|'weight'|'step'|'serpent'}
type R=Part['role']
const ink=0x181e32, glow=0xfff6de
export function legendBlueprint(id:LegendVisualId,variant=false):LegendBlueprint{
 const parts:Part[]=[]
 const add=(shape:Part['shape'],c:number,p:Point,r:Point,rotation:Point=[0,0,0],role:R='body')=>parts.push({shape,p,r,c,rotation,role})
 const oval=(c:number,p:Point,r:Point,rotation?:Point,role?:R)=>add('oval',c,p,r,rotation,role)
 const facet=(c:number,p:Point,r:Point,rotation?:Point,role?:R)=>add('facet',c,p,r,rotation,role)
 const branch=(c:number,a:Point,b:Point,width:number,role:R='body',taper=false)=>{
  const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],len=Math.hypot(dx,dy,dz)
  add(taper?'cone':'oval',c,[(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2],[width,len*.59,width],[Math.asin(dz/len),0,-Math.atan2(dx,dy)],role)
 }
 const bead=(p:Point,scale=1)=>{oval(ink,p,[.065*scale,.048*scale,.043*scale],undefined,'face');oval(glow,[p[0]-.015*scale,p[1]+.013*scale,p[2]+.036*scale],[.020*scale,.017*scale,.013*scale],undefined,'face')}
 if(id==='legend-dawnkite'){
  const red=variant?0xa459de:0xc63d49, orange=0xff8354, amber=0xffce71, aubergine=0x583047
  oval(red,[0,1.09,0],[.35,.49,.53],[-.37,0,0]);oval(amber,[0,1.03,.31],[.24,.28,.23])
  const head:Point=[0,1.54,.43]
  oval(red,head,[.25,.26,.26],undefined,'face');facet(amber,[0,1.48,.69],[.13,.076,.26],undefined,'face')
  for(const side of [-1,1]){
   const role:R=side<0?'left':'right'
   bead([side*.139,1.62,.64])
   branch(amber,[side*.12,1.70,.40],[side*.24,2.00,.14],.092,'face',true)
   branch(red,[side*.18,1.22,.04],[side*1.42,1.64,-.28],.32,role)
   for(let i=0;i<6;i++){
    const q=i/5
    branch(i%2===0?orange:red,[side*(.42+q*.88),1.38+q*.24,-.08],[side*(.70+q*1.12),1.15+q*.40,-.51-q*.38],.135-q*.043,role,true)
   }
   branch(amber,[side*.18,.82,.12],[side*.24,.56,.31],.060)
   oval(aubergine,[side*.24,.55,.35],[.086,.047,.18])
  }
  for(let i=-1;i<=1;i++){
   branch(i===0?red:aubergine,[i*.089,1.01,-.43],[i*.23,.91,-1.32],.123,'tail')
   branch(i===0?orange:amber,[i*.23,.92,-1.24],[i*.55,.45,-2.00-Math.abs(i)*.20],.135,'tail',true)
  }
  return {parts,head,floating:true,tone:orange,pose:'wing'}
 }
 if(id==='legend-tidewhale'){
  const back=variant?0x716bbc:0x285682, cyan=0x59c8c3, sand=0xbce9d9
  const head:Point=[0,1.15,.91]
  oval(back,[0,1.10,.21],[.69,.46,1.03]);oval(sand,[0,.97,.38],[.61,.26,.83])
  oval(back,head,[.59,.32,.48],undefined,'face');oval(sand,[0,1.02,1.16],[.53,.15,.25],undefined,'face')
  for(const side of [-1,1]){
   const role:R=side<0?'left':'right'
   bead([side*.42,1.15,1.205],.84)
   branch(back,[side*.52,1.03,.35],[side*1.17,.68,-.31],.20,role,true)
   branch(cyan,[side*.68,.98,.29],[side*1.14,.72,-.27],.075,role,true)
   for(let i=0;i<4;i++)oval(cyan,[side*(.65-.015*i),1.20+.03*i,.45-.22*i],[.055,.056+.015*i,.048])
  }
  branch(back,[0,1,-.57],[0,1.26,-1.28],.28,'tail')
  for(const s of [-1,1])branch(back,[0,1.25,-1.23],[s*.85,1.37,-1.67],.235,'tail',true)
  for(let i=0;i<3;i++)oval(cyan,[(i-1)*.17,1.45,.52],[.082,.035,.14])
  return {parts,head,floating:true,tone:cyan,pose:'swim'}
 }
 if(id==='legend-rootcolossus'){
  const bark=variant?0x594b64:0x6a573d, root=0x91704d, moss=0x486e47, fern=0x87a755, honey=0xf9c26a
  const head:Point=[0,.77,.75]
  oval(bark,[0,.83,.01],[.64,.55,.82]);oval(moss,[0,1.12,-.08],[.62,.28,.73])
  facet(root,head,[.44,.27,.39],undefined,'face');oval(bark,[0,.57,.98],[.33,.15,.24],undefined,'face')
  for(const s of [-1,1]){
   const role:R=s<0?'left':'right'
   bead([s*.232,.81,1.022],1.2)
   for(const z of [-.47,.48]){
    branch(root,[s*.47,.92,z],[s*.74,.16,z+.06],.23,role)
    oval(bark,[s*.77,.15,z+.25],[.28,.16,.36],undefined,role)
    for(let i=0;i<3;i++)facet(root,[s*.77+(i-1)*.13,.11,z+.47],[.065,.085,.159],undefined,role)
   }
   branch(root,[s*.52,.62,-.50],[s*.97,.25,-.70],.13)
   branch(moss,[s*.45,1.08,.38],[s*.66,1.42,.52],.146,'body',true)
  }
  branch(bark,[0,1.04,-.17],[-.17,2.48,-.30],.28)
  branch(root,[-.06,1.28,-.16],[-.23,2.12,-.22],.115)
  for(const s of [-1,1]){
   branch(bark,[0,1.72,-.26],[s*.70,2.16,-.36],.139,'tail')
   branch(root,[s*.38,1.99,-.34],[s*.93,2.48,-.25],.095,'tail',true)
   oval(moss,[s*.73,2.37,-.34],[.50,.25,.54],undefined,'tail')
   oval(fern,[s*.77,2.54,-.26],[.34,.13,.36],undefined,'tail')
   facet(honey,[s*.62,2.09,.008],[.086,.137,.075],undefined,'tail')
  }
  oval(moss,[-.19,2.65,-.39],[.60,.28,.56],undefined,'tail');oval(fern,[-.17,2.82,-.41],[.41,.17,.39],undefined,'tail')
  return {parts,head,floating:false,tone:honey,pose:'weight'}
 }
 if(id==='legend-aurorastag'){
  const white=variant?0xdee8ff:0xecf6f1, polar=0x7eb6c7, violet=0x8b8cbb, ice=0xa4e2df
  const head:Point=[0,1.63,.69]
  oval(white,[0,1.00,-.17],[.33,.34,.66]);oval(polar,[0,.94,-.31],[.25,.24,.41])
  branch(white,[0,1.02,.29],[0,1.58,.64],.215)
  oval(white,head,[.225,.22,.27],undefined,'face')
  oval(polar,[0,1.52,.90],[.126,.104,.141],undefined,'face')
  for(const s of [-1,1]){
   const role:R=s<0?'left':'right'
   bead([s*.13,1.67,.884],.66)
   branch(white,[s*.15,1.67,.64],[s*.50,1.82,.58],.115,'face',true)
   for(const z of [-.53,.28]){
    branch(white,[s*.21,1.04,z],[s*.23,.55,z-.09],.10,role)
    branch(polar,[s*.23,.55,z-.09],[s*.24,.17,z+.03],.058,role)
    oval(ink,[s*.24,.13,z+.07],[.071,.071,.116],undefined,role)
   }
   const arc:Point[]=[[s*.10,1.79,.61],[s*.26,1.99,.48],[s*.48,2.15,.39],[s*.56,2.40,.32],[s*.46,2.61,.36],[s*.32,2.72,.43]]
   arc.slice(1).forEach((b,i)=>branch(i<3?polar:ice,arc[i],b,.08-i*.009,'face',i>=3))
   branch(ice,[s*.44,2.12,.40],[s*.72,2.23,.45],.057,'face',true)
   facet(violet,[s*.58,2.41,.34],[.035,.084,.036],undefined,'face')
  }
  facet(ice,[0,1.78,.85],[.086,.128,.051],undefined,'face')
  branch(white,[0,1.11,-.65],[0,1.18,-1.05],.141,'tail',true)
  return {parts,head,floating:false,tone:ice,pose:'step'}
 }
 const teal=variant?0x9d63be:0x43649f, sky=0x8eb5da, gold=0xffdb80
 const head:Point=[.49,1.54,.82]
 const curve:Point[]=[[.49,1.53,.80],[.15,1.26,.57],[-.32,1.05,.18],[-.60,.99,-.16],[-.46,1.12,-.53],[-.03,1.29,-.79],[.42,1.34,-1.01],[.63,1.18,-1.28],[.51,.88,-1.53],[.12,.69,-1.71],[-.33,.77,-1.88],[-.50,1.12,-2.03]]
 for(let i=0;i<curve.length-1;i++){
  const a=curve[i],b=curve[i+1],w=.269-i*.018,role:R=i>3?'tail':'body'
  branch(teal,a,b,w,role);oval(teal,a,[w,w,w],undefined,role)
  facet(gold,[a[0],a[1]+w*.85,a[2]],[.071,.113-i*.006,.097],undefined,role)
  oval(sky,[a[0],a[1]-w*.53,a[2]+.012],[w*.68,w*.49,w*.81],undefined,role)
 }
 oval(teal,head,[.28,.235,.31],undefined,'face');facet(sky,[.49,1.45,1.05],[.224,.136,.29],undefined,'face')
 for(const s of [-1,1]){
  bead([.49+s*.148,1.58,1.063],.83)
  branch(gold,[.49+s*.13,1.67,.75],[.49+s*.27,1.93,.48],.081,'face',true)
  const barb:Point=[.49+s*.37,1.29,1.29]
  branch(sky,[.49+s*.16,1.46,1.08],barb,.025,'face')
  branch(sky,barb,[.49+s*.55,1.34,1.18],.019,'face',true)
  branch(teal,[-.28+s*.11,1.09,.18],[-.28+s*.60,1.32,-.24],.116,s<0?'left':'right',true)
  branch(gold,[-.28+s*.21,1.15,.04],[-.28+s*.60,1.32,-.25],.049,s<0?'left':'right',true)
 }
 branch(gold,curve[10],[-.79,1.37,-2.20],.108,'tail',true)
 return {parts,head,floating:true,tone:gold,pose:'serpent'}
}
