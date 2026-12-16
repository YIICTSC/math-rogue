/**
 * Original starter-line sculptures for the debug pilot. Y-up, facing +Z.
 * A row is [x,y,z,horizontal radius,depth radius]. Ring coordinates are
 * interpolated down the spine. Tint + bloom bands are baked as vertex colours.
 * Each moving joint owns one indexed mesh, no per-feature draw calls.
 */
import {chalkActor} from './chalkActor'
import {isStarterEvolution,starterEvolutionForms,type StarterEvolutionId} from './starterEvolutionForms'
import {sculptStarterEvolution} from './starterEvolutionModel'
import {expansionTraits,type ExpansionId} from './expansionSpecies'
import {sculptExpansion} from './expansionModel'
import {isLegendVisual,type LegendVisualId} from './legendCreature'
import {sculptLegend} from './legendModel'
import * as T from 'three'

type V = [number,number,number]
type Row = [number,number,number,number,number]
const sides = [-1,1]
const ink = '#34213c', milk = '#fff2d5', amber = '#ffbc40'

class Sculpt {
  private pos:number[] = []
  private rgb:number[] = []
  private indices:number[] = []

  loft(col:string, rows:Row[], tip=col, n=16, detail=3) {
    const a=new T.Color(col), b=new T.Color(tip), steps=(rows.length-1)*detail
    const count=this.pos.length/3
    for(let j=0;j<=steps;j++) {
      const i=Math.min(rows.length-2,Math.floor(j/detail)), t=j/detail-i
      // Smooth side profiles, with clamped ends for crisp points.
      const [x,y,z,w,d] = rows[i].map((p,k)=>{
        const q=rows[i+1][k],start=rows[Math.max(i-1,0)][k],end=rows[Math.min(i+2,rows.length-1)][k]
        return p + .5*t*((q-start)+t*((2*start-5*p+4*q-end)+t*(3*p-start-3*q+end)))
      })
      const v=j/steps, tint=a.clone().lerp(b,v).multiplyScalar(.8+.2*Math.sin(Math.PI*v))
      for(let h=0;h<n;h++){
        const angle=h*2*Math.PI/n, current=count+j*n+h, next=count+j*n+(h+1)%n
        this.pos.push(x+Math.max(.0001,w)*Math.cos(angle),y,z+Math.max(.0001,d)*Math.sin(angle))
        this.rgb.push(tint.r,tint.g,tint.b)
        if(j)this.indices.push(current-n,current,next,next,next-n,current-n)
      }
    }
  }

  oval(col:string, [x,y,z]:V, [w,h,d]:V, tip=col, n=14) {
    const rows:Row[]=[]
    for(let i=0;i<=8;i++){
      const a=Math.PI*i/8
      rows.push([x,y-h*Math.cos(a),z,w*Math.sin(a),d*Math.sin(a)])
    }
    this.loft(col,rows,tip,n,1)
  }

  // Bent thorns, whiskers, flippers, wing feathers. Parallel-transport
  // frames prevent jumps when a curled tip passes through vertical.
  blade(col:string, from:V, bend:V, to:V, w:number, d:number, tip=col, flat=false) {
    const line=new T.QuadraticBezierCurve3(...[from,bend,to].map(v=>new T.Vector3(...v)))
    const n=10, count=this.pos.length/3
    let ref=new T.Vector3(0,0,1)
    if(Math.abs(line.getTangent(0).z)>.92) ref.set(0,1,0)
    for(let j=0;j<=9;j++){
      const t=j/9, center=line.getPoint(t),dir=line.getTangent(t)
      const across=new T.Vector3().crossVectors(dir,ref).normalize()
      ref=new T.Vector3().crossVectors(across,dir).normalize()
      const factor=flat ? (j===0||j===9 ? .001 : 1-.36*t) : .001+Math.sin(Math.PI*Math.pow(t,.9))**.67
      const c=new T.Color(col).lerp(new T.Color(tip),t)
      for(let k=0;k<n;k++){
        const a=k*2*Math.PI/n, v=center.clone().addScaledVector(across,w*factor*Math.cos(a)).addScaledVector(ref,d*factor*Math.sin(a))
        const current=count+j*n+k,next=count+j*n+(k+1)%n
        this.pos.push(v.x,v.y,v.z);this.rgb.push(c.r,c.g,c.b)
        if(j)this.indices.push(current-n,current,next,next,next-n,current-n)
      }
    }
  }

  // Give each mineral facet its own vertices; adjacent faces keep crisp normals.
  strata(rows:Row[], bands:string[], n=8) {
    const point=([x,y,z,r,d]:Row,i:number):V=>{
      const a=(i+.5)*Math.PI*2/n
      return [x+Math.cos(a)*r,y,z+Math.sin(a)*d]
    }
    for(let j=1;j<rows.length;j++)for(let k=0;k<n;k++){
      const idx=this.pos.length/3, c=new T.Color(bands[j-1]).multiplyScalar(.8+.1*((k+j)%4))
      this.pos.push(...point(rows[j-1],k),...point(rows[j],k),...point(rows[j],k+1),...point(rows[j-1],k+1))
      for(let v=0;v<4;v++)this.rgb.push(c.r,c.g,c.b)
      this.indices.push(idx,idx+1,idx+2,idx+2,idx+3,idx)
    }
  }

  // Tapered blue keratin, pale spiral seams; +Z is the digging direction.
  auger([x,y,z]:V,r:number,length:number) {
    const count=this.pos.length/3, n=10
    for(let j=0;j<=40;j++)for(let i=0;i<n;i++){
      const t=j/40, a=(i/n+t*1.43)*2*Math.PI
      const w=Math.pow(1-t,.74)*r*(i%5===0?1.22:1)
      const c=new T.Color(i%5===0?'#cefeff':i%5===1?'#60d9fa':i%5===4?'#18437e':'#137ace')
      this.pos.push(x+w*Math.cos(a),y+w*Math.sin(a),z+t*length)
      this.rgb.push(c.r,c.g,c.b)
      const prev=count+n*(j-1),b=(i+1)%n
      if(j)this.indices.push(prev+i,prev+b,prev+n+b,prev+n+b,prev+n+i,prev+i)
    }
  }

  // A continuous winding built into the indexed surface, not one draw per turn.
  wire(col:string, points:V[], r:number, tip=col) {
    const path=points.map(p=>new T.Vector3(...p)),count=this.pos.length/3,n=7
    let ref=new T.Vector3(1,0,0)
    for(let j=0;j<path.length;j++){
      const dir=path[Math.min(j+1,path.length-1)].clone().sub(path[Math.max(0,j-1)]).normalize()
      if(Math.abs(ref.dot(dir))>.993)ref.set(0,0,1)
      const u=new T.Vector3().crossVectors(dir,ref).normalize()
      ref=new T.Vector3().crossVectors(u,dir).normalize()
      const c=new T.Color(col).lerp(new T.Color(tip),j/(path.length-1))
      for(let i=0;i<n;i++){
        const a=i*2*Math.PI/n,v=path[j].clone().addScaledVector(u,r*Math.cos(a)).addScaledVector(ref,r*Math.sin(a))
        this.pos.push(v.x,v.y,v.z)
        this.rgb.push(c.r,c.g,c.b)
        const prev=count+n*(j-1),b=(i+1)%n
        if(j)this.indices.push(prev+i,prev+n+b,prev+b,prev+n+b,prev+i,prev+n+i)
      }
    }
  }

  // Flat facets for inlaid shell markings, packed in the body's one mesh.
  inlay(a:V,b:V,c:V,tint:string) {
    const index=this.pos.length/3, color=new T.Color(tint)
    this.pos.push(...a,...b,...c)
    for(let i=0;i<3;i++)this.rgb.push(color.r,color.g,color.b)
    this.indices.push(index,index+1,index+2)
  }

  finish(parent:T.Group, material:T.Material) {
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(this.pos,3))
    geo.setAttribute('color',new T.Float32BufferAttribute(this.rgb,3))
    geo.setIndex(this.indices)
    geo.computeVertexNormals()
    parent.add(new T.Mesh(geo,material))
  }
}

export type Motion='idle'|'attack'|'hit'|'win'|'capture'|'evolve'|'guard'|'walk'|'special'|'swap'
export const forms = {
  glidlet: ['#80dfd0','skysail'], skysail: ['#f4c978','glidlet'],
  starroller: ['#8ce6dd','skybeetle'], skybeetle: ['#f8bf72','starroller'],
  earbat: ['#5ff8ee','sonarwing'], sonarwing: ['#ffe573','earbat'],
  conelet: ['#b9eb49','skycone'], skycone: ['#50edb2','conelet'],
  crab:['#87e5ff','crab'], pincer:['#ff663c','crab'], bulwark:['#69f1ed','crab'],
  gremlin:['#66cc66','gremlin'],
  hornet:['#ffcc00','hornet'], goldfish:['#ff7733','goldfish'],
  stray:['#cb8148','stray'], crow:['#e0b000','crow'],
  schoolwyrm:['#81d7ff','schoolwyrm'],
  oak:['#ffbf29','oak'],
  chalk: ['#b4fff1','golem'], golem: ['#4dffc3','chalk'],
  scale: ['#eabd59','shell'], shell: ['#ce905b','scale'],
  fang: ['#51ccff','wyrm'], wyrm: ['#448cff','fang'],
  wisp: ['#79ffe2','bloom'], bloom: ['#50ffcc','wisp'],
  veil: ['#db98ff','eclipse'], eclipse: ['#a47aff','veil'],
  fluff: ['#69d4ea','drift'], drift: ['#41bcf4','fluff'],
  floe: ['#78ffe6','berg'], berg: ['#1bd3eb','floe'],
  spring: ['#ff8cab','geyser'], geyser: ['#ff6d9a','spring'],
  cinder: ['#ff8c26','caldera'], caldera: ['#ff4e26','cinder'],
  sledbug: ['#ffc144','fanfoot'], fanfoot: ['#63daca','sledbug'],
  twinfin: ['#ff8e93','layerbee'], layerbee: ['#e472a3','twinfin'],
  pendhorn: ['#92e9e3','tiltguard'], tiltguard: ['#ec975b','pendhorn'],
  spark: ['#ffd441','volt'], volt: ['#61eeff','spark'],
  coil: ['#ffc548','dynamo'], dynamo: ['#f98339','coil'],
  geode: ['#ffbe43','basalt'], basalt: ['#ff9c25','geode'],
  mole: ['#2598ce','miner'], miner: ['#1676c9','mole'],
  caddis: ['#ffcd82','weaver'], weaver: ['#67efe2','caddis'],
  rootlet: ['#d9ed63','reedveil'], reedveil: ['#57dcad','rootlet'],
  ripple: ['#669fff','chime'], chime: ['#996dea','ripple'],
  reed: ['#57d3bb','crane'], crane: ['#ffb950','reed'],
  ember: ['#ff8b30', 'blaze'], blaze: ['#ff5151','ember'],
  leaf: ['#91d54b','grove'], grove: ['#39c780','leaf'],
  aqua: ['#35cfee','tide'], tide: ['#5596fc','aqua'],
  glint: ['#f3db36','lantern'], lantern: ['#63fbc5','glint'],
  spore: ['#ff7253','cap'], cap: ['#ffbb4f','spore'],
  silk: ['#ffcf57','wing'], wing: ['#ff8eb5','silk'],
} as const
type VisualId=keyof typeof forms | ExpansionId | StarterEvolutionId | LegendVisualId
export function isSpecies(id:string):id is VisualId {
  return isStarterEvolution(id)||Object.prototype.hasOwnProperty.call(forms,id)||!!expansionTraits(id)||isLegendVisual(id)
}
export function previousMonsterForm(id:VisualId):VisualId {
  if(isLegendVisual(id))return id
  if(isStarterEvolution(id))return starterEvolutionForms[id].previous
  const body=expansionTraits(id)
  if(body)return body.stage>1?(expansionTraits(`ex-${body.family}-${body.stage-1}`)?.id??id):id
  return forms[id as keyof typeof forms][1]
}

// Tide-clock lineage: a small beach scavenger, a crescent-claw striker,
// and a mobile breakwater. Their joint anchors also drive the hit effects.
function shoreCrab(id:'crab'|'pincer'|'bulwark'){
  const striking=id==='pincer', sheltered=id==='bulwark'
  const parent=new T.Group(), material=new T.MeshStandardMaterial({vertexColors:true,roughness:.62})
  function pivot(base:T.Group,x=0,y=0,z=0){
    const child=new T.Group()
    base.add(child);child.position.set(x,y,z)
    return child
  }
  const rig=pivot(parent,0,.495),gaze=pivot(rig,0,.18,.396)
  const shell=new Sculpt(), eyes=new Sculpt(), ivory='#fff8d8', indigo='#293675', sand='#ffb74d'
  const cyan='#46e6fc', sea='#0670ad'
  shell.loft('#172959',[[0,-.246,0,0,0],[0,-.195,0,.361,.311],[0,-.11,0,.528,.432],
    [0,.105,0,.597,.486],[0,.286,0,.453,.397],[0,.383,0,.214,.195],[0,.402,0,0,0]],'#525798',24)
  shell.oval('#ffd891',[0,-.103,.294],[.387,.129,.168],ivory)
  shell.oval(ivory,[0,.308,.329],[.121,.126,.071])
  shell.oval('#136add',[0,.31,.367],[.097,.098,.061],cyan)
  shell.oval('#fff',[-.029,.342,.421],[.027,.028,.018],ivory,8)
  // Continue the lunar mark down the curved back of the carapace.
  shell.wire(ivory,Array.from({length:23},(_,i)=>{
    const a=i*Math.PI/22,h=Math.sin(a)
    return [.43*Math.cos(a),.073+.354*h,-.329+.266*h*h]
  }),.032)
  shell.blade(ink,[-.086,.012,.479],[0,-.071,.495],[.086,.012,.479],.012,.018)
  for(const s of sides){
    shell.blade(indigo,[s*.264,.136,.143],[s*.342,.191,.321],[s*.267,.188,.422],.154,.119,'#445dac')
    shell.oval(ivory,[s*.271,.176,.394],[.133,.151,.083])
    eyes.oval(ink,[s*.264,0,.051],[.087,.116,.052])
    eyes.oval('#3b78bd',[s*.264,-.05,.077],[.068,.052,.024],ink)
    eyes.oval('#fcfffe',[s*.264-.029,.039,.096],[.031,.032,.011])
    shell.oval('#f78a8c',[s*.355,.026,.399],[.062,.025,.019])
    shell.blade(indigo,[s*.385,.032,-.018],[s*.573,.141,-.107],[s*.659,.247,-.11],.103,.09,cyan)
    for(let i=0;i<3;i++)shell.oval(ivory,[s*(.295-.086*i),.151-.037*i,-.397-.033*i],[.033,.031,.028],ivory,7)
  }
  shell.finish(rig,material);eyes.finish(gaze,material)
  // The six walking legs move in opposite tripods. Only two rigid batches.
  const legs=sides.map(s=>{
    const base=pivot(parent,0,.411,0),step=new Sculpt()
    for(const j of [-1,0,1]){
      const sign=j?s:-s, x=sign*(j?.71:.793), z=j*.35
      step.blade(indigo,[sign*.271,-.036,j*.175],[x,.273,z],[x,-.052,z],.083,.086,'#5a69b1')
      step.oval('#3657a0',[x,.031,z],[.081,.089,.085],cyan,8)
      step.blade('#263a77',[x,.095,z],[x*1.21,-.167,z*1.33],[x*1.095,-.407,z*1.416],.066,.079,sand)
    }
    step.finish(base,material)
    return base
  })
  const claws=sides.map(s=>{
    const hand=pivot(rig,s*.461,-.042,.178), arm=new Sculpt()
    arm.blade(indigo,[0,0,0],[s*.32,-.091,.172],[s*.254,.171,.392],.105,.091,sea)
    if(striking&&s===1){
      arm.oval('#b21532',[.294,.192,.358],[.22,.186,.169],'#ef493c')
      // Strong asymmetry and a long hooked outer jaw are visible in profile.
      arm.blade('#941c36',[.207,.13,.371],[.968,.432,.37],[.285,1.007,.407],.193,.142,'#ff5c3a')
      arm.blade('#e73935',[.293,.105,.402],[.019,.438,.346],[.183,.734,.41],.128,.121,'#ffc153')
      arm.blade('#ff9943',[.389,.196,.47],[.766,.461,.538],[.367,.918,.445],.036,.034,ivory)
      arm.oval(ivory,[.287,.215,.514],[.066,.065,.031],sand,9)
    }else{
      arm.oval('#d96942',[s*.282,.121,.353],[.182,.152,.146],sand)
      arm.blade(sand,[s*.289,.117,.357],[s*.555,.27,.42],[s*.262,.444,.455],.093,.101,ivory)
      arm.blade('#e98b47',[s*.293,.064,.347],[s*.096,.191,.404],[s*.165,.386,.445],.077,.089,ivory)
    }
    arm.finish(hand,material);return hand
  })
  const plate=pivot(rig,0,.287,-.099)
  if(sheltered){
    const cap=new Sculpt()
    cap.loft('#073862',[[0,-.051,0,0,0],[0,-.017,0,.676,.641],[0,.011,0,.854,.785],
      [0,.089,0,.855,.797],[0,.246,0,.596,.578],[0,.351,0,.283,.258],[0,.362,0,0,0]],'#1fc7bc',32,2)
    cap.oval('#107894',[0,.349,0],[.196,.109,.193],cyan)
    for(const k of [0,1]){
      cap.wire(k?ivory:'#ffd45b',Array.from({length:65},(_,j)=>{
        const a=j*Math.PI/32,y=k?.157+.046*Math.cos(a*8):.053
        return [(.867-1.52*Math.max(0,y-.09))*Math.sin(a),y,(.803-1.33*Math.max(0,y-.09))*Math.cos(a)]
      }),k?.028:.027)
    }
    cap.finish(plate,material)
  }
  const size=new T.Box3().setFromObject(parent,true).getSize(new T.Vector3())
  const source=striking?pivot(claws[1],.381,.638,.452):sheltered?pivot(plate,0,.256,.641):pivot(claws[1],.289,.236,.442)
  function pose(t:number,motion:Motion,p:number){
    const ease=Math.sin(p*Math.PI)
    const jab=motion==='attack'||motion==='special'?ease:0
    const cover=motion==='guard'?ease:0
    const hurt=motion==='hit'?ease:0
    const breathe=Math.sin(t*3.5),pace=motion==='walk'?1:jab
    rig.position.y=.495+.023*breathe+.066*jab-.051*cover+(motion==='win'?.147*ease:0)
    rig.rotation.x=.115*jab-.113*hurt
    rig.rotation.z=.026*breathe-.096*hurt
    gaze.scale.y=1-.915*Math.max(hurt,Math.max(0,1-Math.abs((t%3.8)-1.3)*14))
    plate.position.z=-.099+.344*cover
    plate.position.y=.313+.121*cover
    plate.rotation.x=-.245+.833*cover
    legs.forEach((g,i)=>{
      g.rotation.y=(i?1:-1)*.197*pace*Math.cos(8*t)
      g.position.y=.411+.081*pace*Math.max(0,(i?1:-1)*Math.sin(8*t))
    })
    claws.forEach((g,i)=>{
      const s=i?1:-1
      g.rotation.z=s*(.119*Math.sin(t*3+i)+(sheltered?-.53:.56)*cover+.23*jab)
      g.rotation.y=-s*(i&&striking?1.274:.79)*jab
      g.position.z=.178+.211*jab
    })
    material.emissive.set('#ff6845').multiplyScalar(.415*hurt)
  }
  return {parent,pose,size,spinWidth:striking?2.83:2.33,awaken:(_v:boolean)=>{},coilBody:true,mature:id!=='crab',
    source,target:rig,color:forms[id][0]}
}

// Guren's winged pine seed. Scales share one expandable mantle rather than
// allocating a joint per scale. Pose time comes exclusively from the stage.
function mountainPine(id:'conelet'|'skycone'){
  const mature=id==='skycone',parent=new T.Group()
  const bark='#783527',honey='#ffbd53',jade='#00775e',leaf='#8ee441'
  const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.59})
  function joint(base:T.Group,x=0,y=0,z=0){
    const g=new T.Group()
    base.add(g);g.position.set(x,y,z)
    return g
  }
  const rig=joint(parent,0,.79),mantle=joint(rig),gaze=joint(rig,0,.1,.421)
  const crown=joint(rig,0,.444),seeds=joint(rig,0,-.28)
  const core=new Sculpt(),eyes=new Sculpt(),scales=new Sculpt(),tuft=new Sculpt()
  core.oval(bark,[0,-.058,0],[.448,.528,.4],'#bc6633')
  core.oval('#db7845',[0,.112,.1],[.454,.37,.367],honey)
  for(const s of sides){
    core.oval('#ffe59a',[s*.127,.084,.336],[.222,.187,.125],milk)
    core.oval('#ef8055',[s*.254,.024,.443],[.053,.025,.018])
    eyes.oval(ink,[s*.163,0,.04],[.068,.09,.028])
    eyes.oval(jade,[s*.163,-.006,.054],[.055,.074,.026],'#62ffe0')
    eyes.oval('#103448',[s*.163,.012,.071],[.037,.05,.017])
    eyes.oval('#ffffff',[s*.163-.016,.043,.086],[.021,.022,.009],milk,8)
    core.blade(bark,[0,.018,.472],[s*.043,-.023,.486],[s*.074,.02,.466],.01,.012)
    core.oval('#432033',[s*.157,-.511,.054],[.121,.089,.155],'#9e532f')
    core.blade(jade,[s*.245,.281,.221],[s*.612,.35,.053],[s*.479,.521,-.03],.114,.096,leaf)
  }
  core.finish(rig,material)
  eyes.finish(gaze,material)
  for(let row=0;row<3;row++){
    const count=8+row*2,radius=[.274,.387,.41][row]
    for(let i=0;i<count;i++){
      const a=(i+(row%2)*.5)*2*Math.PI/count,x=radius*Math.sin(a),z=radius*Math.cos(a),y=-.404+row*.126
      scales.loft(row===1?'#91411b':'#66233a',[
        [x*.73,y-.131,z*.73,0,0],[x,y-.037,z,.156,.154],
        [x*1.11,y+.043,z*1.11,.133,.12],[x*1.23,y+.148,z*1.23,0,0]
      ],row===1?'#ffe68e':'#ffae47',9,2)
    }
  }
  scales.finish(mantle,material)
  if(mature){
    tuft.loft(bark,[[0,-.103,0,.111,.111],[0,.11,0,.085,.085],[0,.236,0,.12,.12]],honey)
    // Wind-shaped umbrella canopy, with a stepped second tier.
    for(let i=0;i<9;i++){
      const a=i*2*Math.PI/9,x=Math.sin(a),z=Math.cos(a)
      tuft.blade('#00514e',[0,.282,0],[x*.41,.286,z*.41],[x*.811,.038,z*.811],.216,.143,'#58db69')
      tuft.blade('#028a69',[0,.434,0],[x*.275,.416,z*.275],[x*.544,.237,z*.544],.144,.103,'#c6f549')
    }
    const fruit=new Sculpt()
    for(const s of sides){
      fruit.oval(bark,[s*.796,0,0],[.062,.089,.057],honey,10)
      fruit.blade(honey,[s*.796,.064,0],[s*.974,.134,.04],[s*.956,.304,.138],.063,.027,milk)
      fruit.blade(leaf,[s*.796,.064,0],[s*.737,.151,-.043],[s*.843,.223,-.15],.049,.019,milk)
    }
    fruit.finish(seeds,material)
  }
  const h=mature?.395:0
  tuft.blade(jade,[0,h-.061,0],[-.011,h+.201,.048],[.15,h+.341,.02],.087,.074,leaf)
  tuft.blade('#69bc40',[0,h,0],[-.127,h+.196,0],[-.24,h+.16,-.057],.082,.051,'#fbf669')
  tuft.finish(crown,material)
  const wings=sides.map(s=>{
    const g=joint(rig,s*.383,.021,-.055),wing=new Sculpt()
    for(let i=0;i<3;i++){
      const w=(mature?.739:.486)-i*.08,y=(mature?.369:.293)-i*.229
      wing.blade(jade,[0,0,0],[s*w*.637,y*.19-.078,-.172],[s*w,y,-.209],.122,.094,i===0?'#dfff51':leaf)
      wing.blade('#dfff8c',[0,0,.078],[s*w*.537,y*.21-.06,-.029],[s*w*.899,y*.8,-.126],.013,.016)
    }
    wing.finish(g,material)
    return g
  })
  function pose(t:number,motion:Motion,p:number){
    const q=Math.sin(Math.PI*p),strike=motion==='attack'||motion==='special'?q:0
    const hurt=motion==='hit'?q:0,close=motion==='guard'||motion==='capture'?q:0
    const lift=motion==='win'||motion==='evolve'?q:0
    const sway=Math.sin(2.4*t),beat=Math.sin((motion==='walk'?9:5)*t)
    rig.position.y=.79+.048*sway+.104*lift-.051*close+.037*strike
    rig.rotation.set(.193*strike-.089*hurt,.108*Math.sin(t*1.2),.051*sway-.092*hurt)
    gaze.scale.y=1-.918*Math.max(hurt,Math.max(0,1-15*Math.abs(t%3.7-1.54)))
    const spread=1+.038*sway+.127*strike-.18*close
    mantle.scale.set(spread,1-.114*close,spread)
    crown.rotation.z=-.053*sway-.084*hurt
    seeds.rotation.y=t*.91+.68*strike
    seeds.position.y=-.28+.045*beat+.213*lift
    wings.forEach((g,i)=>{
      const side=i?1:-1
      g.rotation.z=side*(.168*beat+.325*lift-.713*close)
      g.rotation.y=side*(.09*sway-.566*strike-.94*close)
    })
  }
  pose(0,'idle',0)
  const size=new T.Box3().setFromObject(parent,true).getSize(new T.Vector3())
  return {parent,pose,size,spinWidth:mature?2.56:2.10,awaken:(_v:boolean)=>{},
    mature,coilBody:false,source:joint(crown,0,h+.251,.038),target:gaze,color:forms[id][0]}
}

// Crystalline echo bats of the Mine. A single indexed membrane per side
// stretches between finger rays; the jewel ears listen on independent pivots.
function mountainVisitor(id:'earbat'|'sonarwing'){
  const mature=id==='sonarwing',parent=new T.Group()
  const navy='#152144',blue='#45559e',cyan='#52ffff',gold='#ffb436'
  const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.65})
  const jewel=new T.MeshStandardMaterial({vertexColors:true,roughness:.21,
    transparent:true,opacity:.84,depthWrite:false})
  function joint(base:T.Group,x=0,y=0,z=0){
    const g=new T.Group()
    base.add(g);g.position.set(x,y,z)
    return g
  }
  const rig=joint(parent,0,.819),gaze=joint(rig,0,.014,.396)
  const fur=new Sculpt(),eyes=new Sculpt()
  fur.oval(navy,[0,-.144,-.051],[.374,.422,.319],blue)
  fur.oval('#5177ac',[0,-.317,.132],[.236,.202,.193],'#90f2ff')
  fur.oval(navy,[0,.059,0],[.474,.393,.407],blue)
  for(const s of sides){
    fur.oval('#907dc5',[s*.146,-.094,.333],[.159,.079,.072],'#eadcff')
    fur.oval('#87577a',[s*.14,-.537,.025],[.081,.081,.092],'#fe9a5e')
    fur.strata([[s*.092,-.208,.392,0,0],[s*.098,-.112,.413,.038,.029],[s*.101,-.1,.391,0,0]],['#b5ebff',milk],7)
    for(let j=0;j<2;j++)fur.blade(navy,[s*.265,-.124-j*.081,.146],
      [s*.428,-.121-j*.091,.198],[s*(.512-.058*j),-.064-j*.124,.17],.074,.047,blue)
    eyes.oval('#0d0f2a',[s*.191,0,-.027],[.088,.111,.049])
    eyes.oval('#29648d',[s*.192,-.009,-.011],[.067,.086,.046],cyan)
    eyes.oval('#121335',[s*.186,.011,.006],[.047,.063,.04])
    eyes.oval('#ffffff',[s*.185-.019,.047,.038],[.023,.026,.013],milk,9)
    eyes.oval(cyan,[s*.191+.025,-.042,.029],[.014,.011,.009],cyan,8)
    fur.blade(mature?gold:'#6cccea',[s*.099,.123,.371],[s*.228,.23,.321],
      [s*.312,.207,.19],.026,.027,milk)
    fur.blade(ink,[0,-.113,.422],[s*.026,-.146,.424],[s*.103,-.099,.418],.01,.012)
  }
  fur.oval('#f54d26',[0,-.075,.424],[.071,.049,.043],'#ffc431')
  if(mature)fur.blade(gold,[-.149,.35,.292],[0,.084,.504],[.149,.35,.292],.045,.03,milk)
  fur.finish(rig,material)
  eyes.finish(gaze,material)
  const ears=sides.map(s=>{
    const ear=joint(rig,s*.222,.271,-.06),crystal=new Sculpt(),rim=new Sculpt()
    const h=mature?.702:.598
    crystal.strata([[0,-.076,0,0,0],[s*.109,.121,0,.19,.111],
      [s*.243,h*.661,0,.155,.079],[s*.292,h,0,0,0]],['#124f97','#00c3cd','#c2ffff'],7)
    crystal.strata([[s*.073,.018,.079,0,0],[s*.139,.176,.089,.081,.05],
      [s*.255,h*.81,.042,0,0]],['#633acf',cyan],5)
    rim.blade(mature?gold:blue,[0,-.048,.013],[s*.405,.128,.014],[s*.292,h,.001],.058,.049,mature?'#ffdf83':cyan)
    if(mature){
      crystal.strata([[s*.166,.018,-.057,0,0],[s*.343,.165,-.063,.083,.076],
        [s*.545,.405,-.074,0,0]],['#a281ff','#ffc3fc'],5)
      rim.oval(gold,[s*.287,.166,.043],[.051,.069,.042],milk,9)
    }
    rim.finish(ear,material)
    crystal.finish(ear,jewel)
    return ear
  })
  const wings=sides.map(s=>{
    const g=joint(rig,s*.313,-.154,-.083),wing=new Sculpt()
    const w=mature?.767:.412,h=mature?.473:.277
    const bands=mature?['#658eff','#ef82e0','#71f4e4']:['#6638b4','#9f4bdd','#9b69e8']
    const wrist:V=[s*w*.54,h,-.071]
    for(let i=0;i<3;i++){
      const x=w*(.264+.368*i),y=h*(-.57+.374*i)
      const tip:V=[s*x,y,-.134+.039*i]
      wing.blade(bands[i],wrist,[s*x*.91,y*.38,-.091],tip,w*.233,.041,mature?'#83d9ff':'#ae99ff')
      wing.blade(navy,wrist,[s*x*.91,y*.38,-.031],[s*x,y,.002],.019,.022,mature?gold:blue)
    }
    wing.blade(blue,[0,0,0],[s*w*.337,h*.97,.033],wrist,.059,.046,mature?gold:'#9475e2')
    wing.blade(mature?gold:blue,wrist,[s*w,h*.923,.062],[s*w,h*.178,.011],.036,.041,mature?milk:'#a896ff')
    wing.finish(g,material)
    return g
  })
  function pose(t:number,motion:Motion,p:number){
    const q=Math.sin(Math.PI*p),call=motion==='attack'||motion==='special'?q:0
    const hurt=motion==='hit'?q:0,fold=motion==='guard'||motion==='capture'?q:0
    const lift=motion==='win'||motion==='evolve'?q:0
    const sway=Math.sin(2.42*t),beat=Math.sin((motion==='walk'?9:6)*t)
    rig.position.y=.819+.054*sway+.104*lift-.063*fold+.037*call
    rig.rotation.set(.16*call-.12*hurt,.105*sway,.061*sway-.109*hurt)
    gaze.scale.y=1-.918*Math.max(hurt,Math.max(0,1-15*Math.abs(t%3.7-1.54)))
    wings.forEach((g,i)=>{
      const side=i?1:-1
      g.rotation.z=side*(.256*beat+.096*lift-.645*fold-.177*call)
      g.rotation.y=side*(.135*sway-.478*call-1.22*fold)
      ears[i].rotation.z=side*(.084*side*sway-.271*hurt+.163*call-.179*fold)
      ears[i].rotation.x=.087*beat+.277*call
    })
  }
  pose(0,'idle',0)
  const size=new T.Box3().setFromObject(parent,true).getSize(new T.Vector3())
  return {parent,pose,size,spinWidth:mature?2.42:1.96,awaken:(_v:boolean)=>{},
    mature,coilBody:false,source:joint(rig,0,-.115,.483),target:gaze,color:forms[id][0]}
}


/** Two moss rollers, their limbs, shell and cargo built from original vertex-coloured shapes. */
function skyRoller(id:'starroller'|'skybeetle',variant=false){
  const mature=id==='skybeetle',parent=new T.Group()
  const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.58})
  const shell=variant?'#512968':mature?'#24244f':'#2c325e'
  const edge=variant?'#ec9d89':mature?'#464578':'#555c91'
  const accent=mature?'#f8bf72':'#8ce6dd'
  const dark='#191a39'
  function joint(base:T.Group,x=0,y=0,z=0){
    const g=new T.Group();base.add(g);g.position.set(x,y,z);return g
  }
  const rig=joint(parent,0,.52), face=joint(rig,0,-.02,.48)
  const body=new Sculpt(),width=mature?.59:.43,dome=mature?.44:.34,depth=mature?.63:.45
  body.oval(dark,[0,-.133,-.045],[width*.86,.244,depth*.91],'#294463')
  for(const side of sides){
    const x=width*.4*side
    body.oval(shell,[x,.109,-.1],[width*.666,dome,depth],edge,28)
    // Trace each curved half-shell, rather than cutting through it with a straight chord.
    // a: angle from the outer flank toward the seam, z: normalized longitudinal offset.
    function point(a:number,z:number,lift=.006):V{
      const r=Math.sqrt(Math.max(0,1-z*z))
      return [x+side*(width*.666+lift)*Math.cos(a)*r,.109+(dome+lift)*Math.sin(a)*r,depth*z-.1]
    }
    function facet(a:V,b:V,c:V,color:string){
      if(side>0)body.inlay(a,b,c,color)
      else body.inlay(a,c,b,color)
    }
    const gold=mature?'#faa65a':'#54dcd9'
    // Bands taper at the front and back; both are curved around the same shell.
    for(const offset of (mature?[0]:[.03,.31])){
      const stripe=(z:number,d:number)=>point(.52+offset-.43*z*z+.14*z+d,z)
      for(let i=0;i<36;i++){
        const a=-.9+i*.05,b=a+.05
        const span=(z:number)=>(mature?.134:.084)*Math.sqrt(Math.max(0,1-(z/.91)**2))
        const p=stripe(a,-span(a)),q=stripe(b,-span(b)),r=stripe(b,span(b)),u=stripe(a,span(a))
        facet(p,u,r,gold);facet(p,r,q,gold)
      }
    }
    if(mature){
      const tip=(i:number,height:number)=>{
        const angle=Math.PI*i/4,radius=i%2?.17:.41
        return point(.54+Math.cos(angle)*radius,Math.sin(angle)*radius*dome/depth,height)
      }
      for(let i=0;i<8;i++){
        const a=tip(i,.016),b=tip(i+1,.016),c=tip(i,-.028),d=tip(i+1,-.028)
        facet(point(.54,0,.066),a,b,i%2?'#ffb65f':'#ffdd96')
        facet(c,d,b,gold);facet(c,b,a,gold)
      }
      for(const z of [-.48,-.32,.29,.47]){
        body.oval(gold,point(z>0?.84:.14,z,.004),[.021,.021,.021],'#ffdd96',7)
      }
    }
  }
  body.blade(dark,[0,dome+.08,depth*.68],[0,dome+.147,-.067],[0,dome*.86,-depth*.99],.031,.012,shell)
  body.finish(rig,material)
  const eyes=new Sculpt()
  eyes.oval(shell,[0,-.011,0],[mature?.327:.25,mature?.224:.198,.236],edge)
  for(const s of sides){
    eyes.oval(dark,[s*.127,.03,.184],[.068,.088,.053])
    eyes.oval('#32c5cc',[s*.127,.03,.192],[.058,.078,.059],'#98fff6',12)
    eyes.oval('#f8fff9',[s*.127-.011,.065,.244],[.014,.018,.009])
    if(!mature){
      const tip:V=[s*.212,.307,.215]
      eyes.blade('#248e9c',[s*.09,.06,.084],[s*.144,.236,.14],tip,.028,.026,accent,true)
      eyes.oval(accent,tip,[.063,.078,.059],'#c9fff2')
    }else{
      eyes.blade('#be7036',[0,.143,.21],[s*.279,.148,.266],[s*.194,.331,.292],.044,.042,'#ffbe70',true)
    }
    eyes.blade(dark,[0,-.094,.221],[s*.068,-.093,.212],[s*.122,-.068,.195],.01,.01,dark,true)
  }
  if(mature)eyes.blade('#c67939',[0,.03,.202],[0,.264,.298],[0,.452,.315],.079,.052,'#ffbf74')
  eyes.finish(face,material)
  const legs=sides.flatMap(side=>[0,1,2].map(i=>{
    const g=joint(rig,side*(width*.74),-.20,.29-i*.309),leg=new Sculpt()
    const rear=i===2
    // Tuck the back feet inward around the equator of the rolling moss.
    const knee:V=[side*(rear?.044:.198),-.086,rear?-.274:.045-i*.064]
    const tip:V=[side*(rear?-.122:.281),rear?-.157:-.263,rear?-.53:.123-i*.16]
    leg.oval(dark,[-side*.047,.032,rear?.046:0],[.128,.102,.117],edge,10)
    leg.blade(shell,[-side*.024,.01,.018],[side*.152,.035,rear?-.107:.017],knee,.092,.087,edge,true)
    leg.oval(dark,knee,[.078,.076,.074],edge,9)
    leg.blade(shell,knee,[knee[0]+side*.046,-.125,(tip[2]+knee[2])*.5],tip,.087,.085,edge,true)
    leg.oval(dark,tip,[.064,.058,.069],shell,10)
    leg.finish(g,material)
    return {g,i,side}
  }))
  const radius=mature?.317:.225
  const roll=joint(parent,0,radius+.015,mature?-.995:-.854)
  const moss=new Sculpt()
  moss.oval('#355422',[0,0,0],[radius,radius,radius],'#9ebe3c',18)
  for(let i=0;i<42;i++){
    const y=(i+.5)/21-1,p=i*2.39996,r=Math.sqrt(1-y*y),dot:V=[r*Math.cos(p)*radius,y*radius,r*Math.sin(p)*radius]
    moss.oval(i%2?'#526d22':'#638325',dot,[radius*.15,radius*.12,radius*.14],i%3?'#95b935':'#85ad35',6)
  }
  moss.finish(roll,material)
  function pose(t:number,motion:Motion,p:number){
    const pulse=Math.sin(Math.PI*p),walk=motion==='walk',attack=motion==='attack'||motion==='special'?pulse:0
    const hurt=motion==='hit'?pulse:0,guard=motion==='guard'?pulse:0,celebrate=motion==='win'||motion==='evolve'?pulse:0
    const swing=Math.sin(t*(walk?9:3))
    rig.position.set(.026*swing,.52+.027*swing-.076*guard+.119*celebrate,.18*attack-.055*hurt)
    rig.rotation.set(.037*swing+.14*guard,.085*swing,-.157*hurt)
    face.rotation.x=.085*swing-.23*guard+.152*celebrate
    roll.rotation.x=t*(walk?1.65:.32)+.87*attack
    roll.position.z=(mature?-.995:-.854)-.071*(walk?swing:0)-.19*attack
    for(const {g,i,side} of legs){
      g.rotation.x=.15*Math.sin(t*(walk?10:4)+i*1.87+side)+.19*guard
      g.rotation.z=side*(.035*swing+.1*attack)
    }
  }
  pose(0,'idle',0)
  const size=new T.Box3().setFromObject(parent,true).getSize(new T.Vector3())
  return {parent,pose,size,spinWidth:Math.hypot(size.x,size.z),awaken:(_v:boolean)=>{},
    mature,coilBody:false,source:joint(face,0,-.022,.205),target:face,color:forms[id][0]}
}


/** Rib-supported gliding lizards: four legs, two thoracic membranes, no back wings. */
function cliffGlider(id:'glidlet'|'skysail',variant=false){
  const adult=id==='skysail',parent=new T.Group(),sz=adult?1.15:1
  const back=variant?'#673f6d':adult?'#306350':'#b88a57'
  const chest=variant?'#f8cfaa':adult?'#efd698':'#ffe4aa'
  const deep=variant?'#412952':adult?'#1d4b52':'#4c777e'
  const highlight=adult?'#fbd985':'#bdf3de'
  const gold='#deae65', bodyM=new T.MeshStandardMaterial({vertexColors:true,roughness:.63})
  const skinM=new T.MeshStandardMaterial({vertexColors:true,roughness:.66,side:T.DoubleSide})
  function link(to:T.Group,x=0,y=0,z=0){
    const node=new T.Group();node.position.set(x,y,z);to.add(node);return node
  }
  const mount=link(parent,0,.576),rig=link(mount)
  rig.scale.setScalar(sz)
  const torso=new Sculpt(),headG=link(rig,0,adult?.218:.141,.667),eye=new Sculpt(),tail=link(rig,0,-.024,-.525),tailPart=new Sculpt()
  torso.oval(back,[0,-.025,-.057],[.369,.373,.684],adult?'#629071':'#eed191')
  torso.oval(chest,[0,-.145,.064],[.289,.277,.578],'#ffe8be')
  torso.blade(back,[0,-.065,.343],[0,adult?.112:.054,.552],[0,adult?.242:.15,.764],.268,.252,adult?'#699e73':'#c2ae7e')
  torso.oval(chest,[0,adult?-.029:-.074,.482],[.187,adult?.234:.198,.338],'#ffebb7')
  for(const s of sides){
    for(let k=0;k<5;k++){
      const z=.325-k*.19,y=.29-(k===4?.072:0)
      torso.blade(k%2?highlight:chest,[s*.063,y+.035,z+.035],[s*.195,y+.063,z-.042],
        [s*.303,y-.142,z-.077],.039+(adult?.011:0),.015,adult?'#a5b67e':'#85e2cb',true)
    }
  }
  torso.finish(rig,bodyM)
  eye.oval(back,[0,.079,.003],[adult?.295:.312,adult?.24:.282,.365],adult?'#7aa280':'#eacb89')
  eye.oval(back,[0,.027,.198],[.25,.173,.297],gold)
  eye.oval(chest,[0,-.041,.204],[.241,.099,.274],'#fff0cb')
  eye.blade(deep,[-.184,-.031,.315],[0,-.045,.474],[.184,-.031,.315],.013,.009,'#495d57')
  for(const s of sides){
    eye.oval('#192d45',[s*.2,.11,.204],[.109,.121,.069])
    eye.oval(adult?'#b58c34':'#36a4ac',[s*.234,.105,.232],[.077,.096,.058],adult?'#f5de74':'#80f4e7')
    eye.oval('#101f35',[s*.246,.112,.258],[.045,.071,.027])
    eye.oval('#fff8d8',[s*.243-.019,.145,.278],[.022,.022,.014])
    eye.oval(deep,[s*.09,.03,.455],[.019,.016,.016],back,7)
    eye.blade(chest,[s*.085,.237,.234],[s*.173,.276,.07],[s*.273,.141,-.13],.035,.015,highlight,true)
    if(adult)eye.blade(deep,[s*.089,.226,.152],[s*.228,.251,-.104],[s*.309,.152,-.345],.081,.026,highlight,true)
  }
  eye.finish(headG,bodyM)
  const tailRoot:V=[0,.016,0],tailCurve:V=[.20,.073,-.70],tailTip:V=[.41,.198,adult?-1.64:-1.28]
  tailPart.blade(back,tailRoot,tailCurve,tailTip,.125,.132,deep)
  const curve=new T.QuadraticBezierCurve3(...[tailRoot,tailCurve,tailTip].map(v=>new T.Vector3(...v)))
  for(let k=0;k<7;k++){
    const t=.095+k*.112,c=curve.getPoint(t)
    const r=.107*Math.sin(Math.PI*t)**.68
    tailPart.oval(k%2?highlight:chest,[c.x,c.y+r*.62,c.z],[r*.82,r*.42,.053-k*.003],gold,9)
  }
  tailPart.finish(tail,bodyM)

  const fins=sides.map(side=>{
    const wing=link(rig,side*.201,-.005,.061)
    // Different rib roots along the flank. Ends scallop between ribs rather than
    // forming a separate wing blade. The first forefoot reaches the leading rib.
    const roots:V[]=[ [0,.015,.418],[0,.013,.291],[0,-.008,.163],[0,-.019,-.014],
      [0,-.035,-.174],[0,-.073,-.357],[0,-.112,-.498] ]
    const ends:V[]=[ [side*.44,.097,.443],[side*.98,.019,.312],[side*1.177,-.063,.083],
      [side*1.074,-.106,-.272],[side*.872,-.142,-.535],[side*.634,-.134,-.7],[side*.342,-.129,-.735] ]
    if(!adult){roots.splice(2,1);ends.splice(2,1);roots.splice(3,1);ends.splice(3,1)}
    const pos:number[]=[],rgb:number[]=[],faces:number[]=[],span=12,around=8,ribs=new Sculpt()
    const base=new T.Color(variant?'#a079c0':adult?'#f0bd66':'#7bcfc6')
    const rim=new T.Color(variant?'#f7c087':adult?'#49b6ad':'#3daba8')
    for(let k=0;k<ends.length-1;k++){
      const offset=pos.length/3
      for(let j=0;j<=around;j++){
        const h=j/around, scallop=Math.sin(Math.PI*h)*(.109+(adult?.018:0))
        for(let i=0;i<=span;i++){
          const n=i/span,mid=Math.sin(Math.PI*n),a=roots[k],b=roots[k+1],c=ends[k],d=ends[k+1]
          const e=adult?1:.84
          const rootZ=a[2]+(b[2]-a[2])*h,outZ=c[2]+(d[2]-c[2])*h+.21*scallop
          const x=e*n*(c[0]+(d[0]-c[0])*h-side*scallop),z=rootZ+(outZ-rootZ)*n
          const y=(a[1]+(b[1]-a[1])*h)*(1-n)+(c[1]+(d[1]-c[1])*h)*n+.079*mid-.023*scallop*n
          pos.push(x,y,z)
          const stripe=Math.sin(3.3*Math.PI*n+k*.16)*.045
          const color=base.clone().lerp(rim,Math.min(1,Math.pow(n,2)*.93+stripe)).multiplyScalar(.82+.18*Math.sin(Math.PI*n))
          rgb.push(color.r,color.g,color.b)
          const point=offset+j*(span+1)+i
          if(i>0&&j>0){const u=point-1,v=point-span-1,w=v-1;if(side>0)faces.push(w,v,point,w,point,u);else faces.push(w,point,v,w,u,point)}
        }
      }
    }
    const geom=new T.BufferGeometry()
    geom.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    geom.setAttribute('color',new T.Float32BufferAttribute(rgb,3));geom.setIndex(faces);geom.computeVertexNormals()
    wing.add(new T.Mesh(geom,skinM))
    for(let k=0;k<ends.length;k++){
      const [x,y,z]=ends[k],x0=roots[k][0],z0=roots[k][2],e=adult?1:.84
      ribs.blade(chest,[x0,roots[k][1]+.028,z0],[x*e*.55,y*.4+.141,(z+z0)*.5],
        [x*e*.984,y+.006,z],k===0?.03:.019,.013,adult?'#fee8a6':'#c7efce',true)
    }
    ribs.finish(wing,bodyM)
    return {wing,side}
  })

  const legs=sides.flatMap(side=>[0,1].map(front=>{
    const limb=link(rig,side*(front?.237:.249),front?-.068:-.131,front?.441:-.432)
    const calf=new Sculpt()
    const knee:V=front?[side*.24,.013,.038]:[side*.245,-.209,-.116]
    const toe:V=front?[side*(adult?.43:.384),.095,.050]:[side*.337,-.409,.091]
    calf.oval(back,[0,0,0],[.133,.128,.141],deep)
    calf.blade(back,[0,.003,0],knee,toe,front?.080:.105,.086,chest)
    calf.oval(chest,toe,[front?.093:.106,.048,.077],gold)
    for(let j=0;j<3;j++){
      const p0:V=[toe[0]+side*(j-1)*.048,toe[1]+.010,toe[2]+.024]
      const p1:V=[p0[0]+side*.045,p0[1]+.018,p0[2]+.06]
      const p2:V=[p1[0]+side*.022,p1[1]-.034,p1[2]+.052]
      calf.blade(chest,p0,p1,p2,.021,.020,highlight)
    }
    calf.finish(limb,bodyM)
    return {limb,side,front:!!front}
  }))
  function pose(t:number,motion:Motion,p:number){
    const q=Math.sin(Math.PI*p),step=Math.sin(t*4.2),walk=motion==='walk'
    const glide=motion==='special'||motion==='attack'?q:0,guard=motion==='guard'?q:0
    const joy=motion==='win'||motion==='evolve'?q:0,hurt=motion==='hit'?q:0
    rig.rotation.set(.04*step-.16*glide+.13*guard,.09*Math.sin(t*2.1),.14*hurt)
    rig.position.set(0,.025*step+.17*glide+.114*joy,.162*glide-.05*hurt)
    headG.rotation.set(.052*step+.071*guard-.22*joy,.116*Math.sin(1.84*t),-.066*hurt)
    tail.rotation.y=.20*Math.sin(t*2.67)+.223*glide
    for(const {wing,side} of fins)wing.rotation.set(.03*step,side*(.084*guard-.035*glide),
      side*(-.041*step+.18*guard-.082*glide))
    for(const {limb,side,front} of legs){
      limb.rotation.x=front?-.052*step-.1*glide+.11*joy:.078*step+.183*glide+(walk?.34*step:0)
      limb.rotation.y=side*(front?.056*glide:.067*step)
    }
  }
  pose(0,'idle',0)
  const size=new T.Box3().setFromObject(parent,true).getSize(new T.Vector3())
  return {parent,pose,size,spinWidth:Math.hypot(size.x,size.z),mature:adult,coilBody:false,
    awaken:(_v:boolean)=>{},source:link(headG,0,-.028,.466),target:headG,color:forms[id][0]}
}

export function sculptMonster(requested:VisualId, request?:()=>()=>void, fail:()=>void=()=>{}, variant=false) {
  if(isLegendVisual(requested))return sculptLegend(requested,variant)
  if(isStarterEvolution(requested))return sculptStarterEvolution(requested,variant)
  const proposed=expansionTraits(requested)
  if(proposed)return sculptExpansion(proposed,variant)
  const id=requested as keyof typeof forms
  if(id==='glidlet'||id==='skysail')return cliffGlider(id,variant)
  if(id==='starroller'||id==='skybeetle')return skyRoller(id,variant)
  if(id==='earbat'||id==='sonarwing')return mountainVisitor(id)
  if(id==='conelet'||id==='skycone')return mountainPine(id)
  if(id==='crab'||id==='pincer'||id==='bulwark')return shoreCrab(id)
  if(id==='sledbug'||id==='fanfoot'||id==='twinfin'||id==='layerbee'||id==='pendhorn'||id==='tiltguard'||
     id==='caddis'||id==='weaver'||id==='rootlet'||id==='reedveil'||
     id==='gremlin'||id==='hornet'||id==='goldfish'||id==='stray'||id==='crow'||id==='schoolwyrm'||id==='oak'||id==='chalk'||id==='golem')return chalkActor(id,request?.()??(()=>{}),fail)
  const fire = id==='ember'||id==='blaze', forest=id==='leaf'||id==='grove'
  const water = id==='aqua'||id==='tide', flying=id==='wing'
  const glow=id==='glint'||id==='lantern',fungus=id==='spore'||id==='cap'
  const jelly=id==='ripple'||id==='chime',bird=id==='reed'||id==='crane'
  const lantern=glow?new T.MeshStandardMaterial({vertexColors:true,roughness:.4,emissive:'#ffbf2c'}):null
  const stone=id==='geode'||id==='basalt',burrow=id==='mole'||id==='miner'
  const glider=id==='spark'||id==='volt',snail=id==='coil'||id==='dynamo'
  const seal=id==='spring'||id==='geyser',newt=id==='cinder'||id==='caldera'
  const hare=id==='fluff'||id==='drift',otter=id==='floe'||id==='berg'
  const sprite=id==='wisp'||id==='bloom',owl=id==='veil'||id==='eclipse'
  const relic=id==='scale'||id==='shell',drake=id==='fang'||id==='wyrm'
  const mature=['shell','wyrm','bloom','eclipse','drift','berg','caldera','geyser','volt','dynamo','basalt','miner','chime','crane','lantern','cap','blaze','grove','tide','wing'].includes(id)
  const parent=new T.Group(), material=new T.MeshStandardMaterial({vertexColors:true,roughness:.75})
  function pivot(base:T.Group,x=0,y=0,z=0) {
    const g=new T.Group(); g.position.set(x,y,z);base.add(g);return g
  }
  const rig=pivot(parent),torso=pivot(rig)
  const head=pivot(torso,0,drake?(mature?1.452:1.154):relic?.58:sprite?.941:owl?1.095:hare?1.035:otter?1.13:seal?(mature?1.039:.933):newt?.522:glider?1.103:snail?.67:stone?(mature?1.557:.66):burrow?(mature?1.208:.807):bird?(mature?1.99:1.184):jelly?1.189:fire?(mature?1.46:1.25):forest?(mature?1.56:1.22):water?.96:fungus?.678:flying?1.22:1,
    drake?.212:relic?(mature?.597:.453):sprite?.061:owl?.067:hare?.077:otter?.019:seal?.113:newt?.438:glider?.241:snail?.551:stone?.037:burrow?.224:bird?.226:jelly?0:fire?.2:forest?.58:water?.37:fungus?.197:.11)
  const tail=pivot(torso,0,drake?.422:hare?.346:otter?.163:seal?.217:newt?.364:snail?(mature?.885:.804):jelly?.704:bird?(mature?1.051:.727):water?.94:.7,drake?-.297:hare?-.512:otter?-.359:seal?-.516:newt?-.508:snail?-.365:jelly?0:water?-.51:-.38)
  const eyes=pivot(head,0,.002,0)
  const wings=sides.map(s=>drake?pivot(torso,s*.316,.919,-.089):relic?pivot(torso,s*.453,.333,.189):sprite?pivot(torso,s*.201,.736,-.085):owl?pivot(torso,s*.374,.813,-.008):hare?pivot(torso,s*.411,.617,.137):otter?pivot(torso,s*.367,.663,.131):seal?pivot(torso,s*.398,.473,.044):newt?pivot(torso,s*.466,.226,.233):glider?pivot(torso,s*.25,.733,0):snail?pivot(torso,s*.46,mature?.885:.804,-.365):stone?pivot(torso,s*(mature?.74:.556),mature?1.21:.532,.027):burrow?pivot(torso,s*(mature?.536:.399),mature?.84:.564,.106):jelly?pivot(torso,s*.35,.919,.146):bird?pivot(torso,s*.279,mature?1.083:.717,-.089):fungus?pivot(torso,s*.706,.498,.361):pivot(torso,s*(fire?.29:water?.38:.18),flying?1.05:water?.87:1.02,water?.14:-.13))
  const legs:T.Group[]=[]
  const moonOrbit=id==='eclipse'?pivot(head,0,.785,-.07):null
  const body=new Sculpt(),face=new Sculpt(),gaze=new Sculpt(), plume=new Sculpt()
  const leafy='#2f9f53', pine='#195752', mint='#c2ef70', red='#d73146', peach='#ff8b30'
  const lake='#1764af', foam='#89ffff', sea='#2bcad4', plum='#482466'
  function foot(x:number,y:number,z:number,skin:string,boot:string) {
    const g=pivot(rig,x,y,z), limb=new Sculpt()
    limb.loft(boot,[[0,-y,.04,0,0],[0,-y+.035,.06,.123,.165],[0,-y+.14,.01,.099,.11],[0,-y*.5,-.04,.085,.085],[0,-.08,0,.144,.143],[0,.095,0,0,0]],skin)
    if(fire)for(const s of sides)limb.blade(milk,[s*.048,-y+.105,.15],[s*.056,-y+.115,.226],[s*.061,-y+.028,.26],.036,.036)
    limb.finish(g,material);legs.push(g)
  }
  const resonance=drake&&mature?pivot(torso):null
  const highlights:T.Group[]=resonance?[resonance]:[]
  if(drake){
    const sky=mature?'#1985ce':'#44b9f1',blue=mature?'#123f9f':'#1a70bc',white='#f6fff9'
    const gold=mature?'#ffc130':'#ff751f',pearl='#fff5d7'
    const halo=new Sculpt(),flare=resonance?new T.MeshBasicMaterial({vertexColors:true}):null
    body.loft(blue,[[0,.213,-.123,0,0],[0,.354,-.093,.393,.422],[0,.61,-.077,.465,.492],
      [0,.945,.019,.297,.307],[0,mature?1.367:1.107,.139,.189,.21],[0,mature?1.461:1.131,.146,0,0]],sky)
    body.loft('#bee4ff',[[0,.234,.022,0,0],[0,.447,.268,.271,.165],[0,.651,.334,.256,.132],
      [0,.897,.289,.192,.104],[0,mature?1.256:1.002,.277,.159,.104],[0,mature?1.298:1.053,.269,0,0]],white)
    face.oval(blue,[0,.019,0],[.521,.424,.467],sky)
    face.oval('#b7dcff',[0,-.147,.376],[.275,.157,.279],white)
    face.blade(ink,[-.155,-.166,.566],[0,-.25,.71],[.155,-.166,.566],.014,.011)
    plume.blade(blue,[0,.137,.198],[.079,-.43,-.497],[.24,.16,-.896],.183,.151,sky)
    plume.blade(gold,[.159,-.059,-.721],[.284,.127,-.998],[.326,.401,-.939],.084,.058,pearl)
    for(const s of sides){
      face.oval(blue,[s*.085,-.068,.604],[.022,.017,.021])
      face.strata([[s*.174,-.306,.583,0,0],[s*.16,-.154,.58,.043,.046]], [white],6)
      face.blade(blue,[s*.332,.072,0],[s*.646,.19,-.151],[s*.711,.392,-.26],.139,.067,sky)
      face.blade(sky,[s*.366,.015,0],[s*.601,-.006,-.097],[s*.656,.1,-.236],.087,.057,white)
      if(mature){
        face.blade(gold,[s*.217,.245,-.029],[s*.303,.44,-.12],[s*.378,.714,-.373],.085,.072,pearl)
        face.blade(gold,[s*.048,.207,.417],[s*.226,.178,.37],[s*.462,.258,.127],.048,.031)
      }
      const arm=new Sculpt()
      arm.blade(blue,[0,0,.07],[s*.19,-.244,.232],[s*.052,-.321,.381],.109,.116,sky)
      arm.oval(sky,[s*.049,-.305,.361],[.103,.095,.137],white)
      arm.finish(pivot(torso,s*.323,.869,.044),material)
      foot(s*.242,.456,-.036,sky,blue)
      const wing=new Sculpt(),mantle=new Sculpt(),span=mature?1.069:.527
      for(let k=0;k<4;k++){
        const h=(mature?.951:.441)-k*(mature?.323:.159)
        const tip:V=[s*span*(1-.038*k),h,-.36-k*.047]
        wing.blade(blue,[0,.038,-.071],[s*span*.501,h*.42+.219,-.283],tip,
          mature?.199:.124,.068,k===0?sky:white)
        if(resonance)mantle.blade('#ffbc2d',[s*span*.433,h*.273+.208,-.152],
          [s*span*.753,h*.572+.163,-.343],tip,.06,.044,'#fffbe1')
      }
      wing.finish(wings[s===1?1:0],material)
      if(flare){
        const stripe=pivot(wings[s===1?1:0])
        mantle.finish(stripe,flare);stripe.visible=false;highlights.push(stripe)
      }
      if(resonance)for(let i=0;i<4;i++){
        const y=.459+i*.172
        halo.strata([[s*.258,y,.204,0,0],[s*.316,y+.048,.203,.061,.069],
          [s*.383,y+.192,.187,0,0]],['#ffad1a','#fff4b6'],6)
      }
    }
    const starY=mature?.406:.359, r=mature?.237:.164
    face.oval(gold,[0,starY,.301],[r*.512,r*.512,.056],pearl)
    for(let i=0;i<5;i++){
      const a=i*Math.PI*2/5,x=r*Math.sin(a),y=r*Math.cos(a)
      face.blade(gold,[0,starY,.313],[x*.476,starY+y*.476,.33],[x,starY+y,.306],r*.294,.046,mature?pearl:'#ffa432')
    }
    const y=mature?1.021:.803
    for(let i=0;i<16;i++){
      const a=i*Math.PI/8
      body.oval(mature?gold:pearl,[.3*Math.sin(a),y-.064*Math.cos(a),.052+.311*Math.cos(a)],
        [.083,.08,.082],mature?'#ffdd77':white,8)
    }
    body.oval('#b6eaff',[0,y-.069,.443],[.113,.112,.097],white)
    if(resonance&&flare){
      halo.oval('#ffce45',[0,y-.069,.442],[.122,.124,.113],white)
      const ring:V[]=Array.from({length:49},(_,i)=>[Math.sin(i*Math.PI/24)*.882,1.276+.886*Math.cos(i*Math.PI/24),-.487])
      halo.wire('#fff6a1',ring,.021,'#fffdeb')
      for(let i=0;i<12;i++){
        const [x,z,d]=ring[i*4]
        halo.strata([[x,z-.103,d,0,0],[x,z,d,.059,.059],[x,z+.103,d,0,0]],['#ffd044',white],5)
      }
      halo.finish(resonance,flare)
      // These stripes move with their wings. The aura is switched at runtime
      // without constructing new materials, resetting the camera or reloading.
      resonance.visible=false
    }
  }else if(relic){
    const sandstone=mature?'#b87b56':'#e4984e',umber=mature?'#694358':'#8f5031',amberstone='#ffa831'
    const moss='#477878',beige='#ffe5b6'
    body.oval(umber,[0,.407,-.103],[.544,.314,.64],sandstone)
    if(mature){
      for(let j=0;j<3;j++){
        const y=.427+j*.212,r=.837-.139*j
        body.strata([[0,y,-.181,r-.121,r-.115],[0,y+.07,-.181,r,r],
          [0,y+.158,-.181,r*.97,r*.971],[0,y+.251,-.181,r-.13,r-.13]],
          [umber,j===2?moss:sandstone,j===2?'#91ba78':'#ebbd76'],10)
      }
      body.strata([[0,1.099,-.181,.429,.429],[0,1.137,-.181,.395,.395],[0,1.146,-.181,0,0]],['#74aa74','#a7c66e'],10)
      for(let i=0;i<3;i++){
        const x=(i-1)*.189
        body.strata([[x,1.12,-.181,.121,.114],[x,1.267,-.179,.073,.081],[x,1.361+.117*(i%2),-.18,0,0]],['#498483','#afe297'],6)
      }
    }else body.oval(umber,[0,.607,-.18],[.594,.569,.587],sandstone)
    face.oval(sandstone,[0,.003,0],[.466,.375,.47],beige)
    face.oval(beige,[0,-.107,.413],[.165,.124,mature?.114:.207])
    face.oval(umber,[0,-.068,mature?.498:.606],[.071,.049,.059])
    for(const s of sides){
      if(!mature){
        face.oval(umber,[s*.308,.324,-.048],[.114,.164,.074],sandstone)
        face.oval('#f5b786',[s*.309,.326,.004],[.071,.105,.052])
      }
      const leg=new Sculpt()
      leg.oval(sandstone,[0,-.108,.114],[.158,.195,.171],beige)
      leg.finish(wings[s===1?1:0],material)
      foot(s*.322,.328,-.432,umber,sandstone)
      const spiral:V[]=[]
      const d=mature?.73:.536
      body.oval(umber,[s*d,.624,-.183],[.106,.333,.331],sandstone)
      for(let n=0;n<=42;n++){
        const r=.273-.0058*n,a=n*.297
        spiral.push([s*(d+.118),.624+r*Math.sin(a),-.183+r*Math.cos(a)])
      }
      body.wire(amberstone,spiral,.033,beige)
      face.blade(umber,[0,-.173,mature?.502:.584],[s*.061,-.196,mature?.515:.6],[s*.114,-.143,mature?.498:.56],.009,.008)
    }
  }else if(sprite){
    const teal=mature?'#135f7a':'#47b7c8', dew=mature?'#46eccb':'#baf8f2', gold='#ffda60'
    const petal=new T.MeshStandardMaterial({vertexColors:true,transparent:true,opacity:.82,depthWrite:false,
      roughness:.44,emissive:'#75ecf7',emissiveIntensity:.19})
    const bud=new T.MeshBasicMaterial({vertexColors:true})
    face.oval(teal,[0,0,0],[.505,.415,.464],dew)
    face.blade(ink,[-.049,-.113,.451],[0,-.165,.457],[.049,-.113,.451],.012,.012)
    body.loft(teal,[[0,.119,-.081,0,0],[0,.24,-.033,.196,.208],[0,.416,0,.288,.254],
      [0,.639,0,.21,.198],[0,.821,0,0,0]],dew)
    for(const s of sides){
      body.blade(dew,[s*.132,.593,0],[s*.368,.488,.047],[s*.405,.392,.211],.086,.078,'#dfffed')
      face.blade('#21928a',[s*.091,.217,-.031],[s*.294,.479,-.096],[s*.446,.448,-.153],.141,.084,dew)
      face.blade('#c8ffe9',[0,.295,-.039],[s*.164,.304,-.04],[s*.253,.487,-.019],.058,.041)
      const frond=new Sculpt()
      // Layer translucent petals with opaque pollen tips, all bound to the wing joint.
      const petals=mature?5:3
      for(let i=0;i<petals;i++){
        const a=.853-i*(mature?.459:.821)
        const x=s*(mature?.978:.824)*Math.cos(a),y=(mature?.999:.777)*Math.sin(a)
        const root:V=[0,0,-.072],tip:V=[x,y,-.066-i*.027]
        frond.blade(i%2?'#547bc9':teal,root,[x*.641,y*.501,-.242],tip,mature?.177:.216,.063,
          mature&&i%2?'#f8caff':'#afffff')
        frond.blade('#fafffd',root,[x*.64,y*.501,-.171],tip,.017,.019)
        frond.oval('#fff8b4',[x*.921,y*.907,-.071-i*.027],[.036,.044,.028])
      }
      frond.finish(wings[s===1?1:0],petal)
      if(mature){
        body.blade('#856ac8',[s*.208,.624,.036],[s*.206,.244,.312],[s*.571,.016,.052],.176,.076,'#ffe0fc')
        body.blade(dew,[s*.039,.617,.106],[s*.151,.299,.292],[s*.177,.108,.154],.106,.061,'#eeffde')
      }
    }
    // A golden, five-point sprout is suspended by a curved stalk on the forehead.
    const pollen=new Sculpt()
    face.wire('#229481',[[0,.293,.016],[.046,.479,.041],[0,.583,.087]],.029,dew)
    pollen.oval(gold,[0,.67,.105],[.111,.112,.041],'#fff7a9')
    for(let i=0;i<5;i++){
      const a=i*Math.PI*2/5,x=Math.sin(a),y=Math.cos(a)
      pollen.blade(gold,[0,.67,.105],[x*.089,.67+y*.089,.105],[x*.215,.67+y*.215,.105],.069,.035,'#fffec5')
    }
    pollen.finish(head,bud)
  }else if(owl){
    const purple=mature?'#282054':'#583398',top=mature?'#593996':'#9066d2',lilac='#d3b2fe',gold='#ffdb5c'
    body.oval(purple,[0,.556,-.065],[.462,.469,.418],top)
    body.oval(mature?'#34236c':'#7647b7',[0,.474,.189],[.356,.362,.236],top)
    face.oval(purple,[0,0,0],[.567,.466,.451],top)
    for(const s of sides){
      face.oval(lilac,[s*.173,-.048,.284],[.286,.285,.177],'#e5ccff')
      face.blade(purple,[s*.211,.167,-.032],[s*.499,.369,-.071],[s*(mature?.54:.496),mature?.7:.566,-.109],.149,.129,top)
      face.blade(gold,[s*.158,.144,.402],[s*.319,.239,.362],[s*.507,.234,.076],.051,.034,'#fff8ba')
      const wing=new Sculpt()
      for(let i=0;i<3;i++){
        const w=(mature?.631:.368)-i*.074,h=(mature?.69:.486)+i*.049
        wing.blade(i%2?top:purple,[0,.055,-.013],[s*(w-.057),-.157,-.167-i*.115],
          [s*w,-h,-.193-i*.161],.171,.09,i%2?purple:top)
        if(mature)wing.oval(gold,[s*(w-.077),-h*.711,-.072-i*.147],[.035,.069,.036])
      }
      wing.blade(lilac,[s*.057,-.019,.035],[s*(mature?.429:.209),-.253,-.022],
        [s*(mature?.517:.266),mature?-.487:-.372,-.096],.033,.032)
      // Waxing crescents ride the outer coverts, clear of the facial discs.
      const cx=mature?.438:.278, cy=mature?-.255:-.202, r=mature?.135:.093
      wing.blade(gold,[s*(cx-.057),cy+r,.006],[s*(cx+2*r),cy,.029],
        [s*(cx-.057),cy-r,.007],r*.34,.02,'#fff6ad')
      wing.finish(wings[s===1?1:0],material)
      foot(s*.185,.201,.079,top,amber)
      for(let j=0;j<2;j++)body.blade(purple,[s*.072,.401,-.121],[s*.156,.37,-.481],[s*(.31-j*.199),.225,-.624],.153,.082,top)
    }
    face.strata([[0,-.221,.457,0,0],[0,-.091,.484,.102,.114],[0,-.017,.417,0,0]],['#f6a532',gold],6)
    // Curved lunar breast patch and a free crescent above the adult's crown.
    body.blade(gold,[-.201,.613,.373],[0,.243,.531],[.201,.613,.373],.074,.024,'#ffef99')
    if(mature){
      const halo=new Sculpt()
      halo.blade(gold,[-.396,.909,-.042],[0,.221,-.081],[.396,.909,-.042],.099,.042,'#fff9ba')
      halo.strata([[0,.701,-.081,0,0],[0,.85,-.052,.075,.073],[0,1,-.061,0,0]],['#90ecff','#ffffff'],5)
      const moonlight=new T.MeshBasicMaterial({vertexColors:true})
      halo.finish(head,moonlight)
      if(moonOrbit){
        const stars=new Sculpt()
        for(let i=0;i<4;i++){
          const a=i*Math.PI/2,x=.57*Math.cos(a),z=.57*Math.sin(a),h=i%2?.053:.092
          stars.strata([[x,-h,z,0,0],[x,0,z,.04,.04],[x,h,z,0,0]],['#8ee2ff','#fff8ce'],5)
          stars.blade('#fff8ce',[x-.066,0,z],[x,0,z],[x+.066,0,z],.017,.019)
        }
        stars.finish(moonOrbit,moonlight)
      }
    }
  }else if(hare||otter){
    const snow='#fbfdff',ice='#74daff',denim='#405983',cave='#183968',deep='#2e79bb'
    const skin=hare?'#c8dbf8':mature?'#697fb1':'#3a6384'
    const fur=hare?snow:mature?'#d8ecff':'#65869d'
    const cream=hare?'#eff9ff':'#ffedc8'
    const crystal=(mesh:Sculpt,x:number,y:number,z:number,r:number)=>{
      mesh.strata([[x,y-r,z,0,0],[x,y-r*.44,z,r*.91,r*.554],[x,y+r*.337,z,r,r*.622],
        [x,y+r*.812,z,r*.619,r*.446],[x,y+r,z,0,0]],['#1476ad','#27c4cf','#81faff','#f3ffff'],7)
    }
    // Six-spoke rosettes are embossed directly in the foot pads / shield.
    function star(mesh:Sculpt,x:number,y:number,z:number,r:number){
      for(let i=0;i<6;i++){
        const a=i*Math.PI/3, dx=Math.sin(a),dy=Math.cos(a)
        mesh.wire(snow,[[x,y,z],[x+dx*r,y+dy*r,z-.021]],r*.106)
        mesh.blade(snow,[x+dx*r*.43,y+dy*r*.43,z-.008],[x+dx*r*.69-dy*r*.19,y+dy*r*.69+dx*r*.19,z-.011],
          [x+dx*r*.74-dy*r*.34,y+dy*r*.74+dx*r*.34,z-.014],r*.083,r*.079)
      }
    }
    body.oval(skin,[0,.509,-.063],[.486,.499,.484],fur)
    body.oval(cream,[0,.469,.188],[.347,.387,.262],snow)
    face.oval(skin,[0,.024,-.01],[.558,.455,.473],fur)
    for(const s of sides){
      const arm=new Sculpt()
      face.oval(cream,[s*.095,-.134,.415],[otter?.167:.113,.101,.086],snow)
      face.blade(ink,[0,-.148,.513],[s*.056,-.177,.518],[s*.085,-.119,.502],.012,.014)
      if(hare){
        const tip=mature?.976:.824
        const end=s*(mature?.554:.32)
        face.loft(skin,[[s*.183,.241,-.064,.081,.067],[s*.24,.494,-.1,.159,.104],
          [end,tip,-.162,.131,.102],[end+s*.03,tip+.168,-.171,0,0]],mature?ice:snow)
        face.blade('#6cbaeb',[s*.186,.346,.006],[s*.244,.617,.04],[end+s*.022,tip+.076,-.115],.084,.043,'#9efaff')
        if(mature)face.strata([[end-s*.061,tip-.095,-.17,.12,.109],[end+s*.02,tip+.046,-.169,.139,.101],
          [end+s*.147,tip+.272,-.143,0,0]],['#4588ca','#9dfaff'],6)
        arm.oval(skin,[s*.044,-.108,.068],[.136,.221,.131],snow)
        // Tufted snowshoes large enough to spread their load, toes raised.
        const paw=pivot(rig,s*.281,.205,.239),shoe=new Sculpt()
        shoe.oval(skin,[0,.047,.087],[.212,.246,.209],snow)
        shoe.oval(deep,[0,.058,.241],[.154,.193,.071],ice)
        star(shoe,0,.056,.319,.137)
        shoe.finish(paw,material);legs.push(paw)
      }else{
        face.oval(skin,[s*.436,.274,-.034],[.149,.152,.104],fur)
        face.oval(cave,[s*.44,.271,.026],[.086,.086,.055],denim)
        for(let j=0;j<2;j++)face.blade(cream,[s*.183,-.139,.472],[s*.448,-.103+j*.047,.442],[s*.576,-.162+j*.125,.416],.012,.011)
        arm.blade(skin,[0,0,0],[s*.084,-.106,.227],[-s*.247,-.167,.413],.141,.128,fur)
        arm.oval(denim,[-s*.184,-.149,.354],[.114,.109,.119],skin)
        if(s===1){
          const r=mature?.386:.202
          crystal(arm,-.367,mature?-.147:-.134,.42,r)
          if(mature)star(arm,-.367,-.147,.664,.248)
        }
        foot(s*.263,.278,-.038,skin,cave)
      }
      arm.finish(wings[s===1?1:0],material)
    }
    face.oval(hare?'#d75d81':cave,[0,-.073,.498],[.068,.042,.037])
    if(hare){
      plume.oval(skin,[0,0,0],[.23,.208,.217],snow)
      if(mature)for(let i=0;i<10;i++){
        const a=i*Math.PI/5
        body.blade('#95dff7',[0,.758,0],[.567*Math.sin(a),.693,.498*Math.cos(a)],
          [.784*Math.sin(a),.828+.056*(i%2),.545*Math.cos(a)],.146,.101,snow)
      }
      crystal(body,0,.697,.485,.127)
    }else{
      plume.blade(skin,[0,0,.147],[.158,.019,-.383],[.499,.223,-.733],.183,.105,fur)
      if(mature)for(const s of sides)face.blade(snow,[s*.16,.098,.436],[s*.289,.199,.319],[s*.452,.199,.242],.045,.039,cream)
    }
  }else if(seal){
    const rose=mature?'#dc4b72':'#ff81a0',pink=mature?'#ff97a8':'#ffbabc',mist='#fffafa',warm='#fee6cc'
    body.loft(rose,[[0,.029,-.154,0,0],[0,.086,-.137,.368,.573],[0,.381,-.081,.573,.633],
      [0,.647,.034,.468,.456],[0,.774,.069,.29,.276],[0,.802,.073,0,0]],pink)
    body.oval(warm,[0,.348,.427],[.341,.25,.216],mist)
    face.oval(rose,[0,0,0],[.587,.491,.484],pink)
    face.oval(milk,[0,-.141,.415],[.195,.127,.099],mist)
    for(const s of sides){
      face.blade('#863651',[0,-.142,.518],[.063*s,-.187,.529],[.098*s,-.133,.503],.009,.012)
      face.oval('#cf2f5c',[s*.028,-.079,.511],[.049,.039,.032])
      for(let i=0;i<2;i++)face.blade(milk,[.236*s,-.148,.434],[.429*s,-.123+i*.053,.393],
        [.598*s,-.137+i*.119,.389],.009,.011)
      face.blade(mist,[0,.416,-.063],[s*.187,.523,-.074],[s*.229,.648,-.099],.094,.103,warm)
      const fin=new Sculpt()
      fin.blade(pink,[0,.038,0],[s*.315,-.117,.208],[s*.406,-.371,.258],.126,.109,rose)
      fin.blade(milk,[s*.041,.031,.03],[s*.269,-.116,.299],[s*.296,-.178,.324],.021,.02)
      fin.finish(wings[s>0?1:0],material)
      plume.blade(rose,[0,-.021,.076],[s*.203,.034,-.236],[s*.265,.298,-.29],.121,.083,pink)
      if(mature){
        face.blade(mist,[s*.242,.221,.342],[s*.341,.216,.414],[s*.523,.311,.17],.067,.067,'#e9e9ff')
        body.blade(mist,[s*.346,.675,-.087],[s*.849,.817,-.372],[s*.642,1.179,-.442],.127,.12,'#dcf5ff')
      }
    }
    face.loft('#d62a5d',[[0,-.137,.512,0,0],[0,-.086,.518,.063,.028],[0,-.067,.521,.023,.022]],'#f56664',10)
    face.loft(amber,[[0,.411,-.047,0,0],[0,.484,-.049,.123,.116],[0,.596,-.05,.108,.097],[.047,.742,-.071,0,0]],'#fff790',12)
    if(mature){
      // Collar of hot-spring mineral foam, rising into two curved plumes.
      for(let i=0;i<13;i++){
        const a=i*Math.PI*2/13
        body.oval(i%3===0?'#c1deff':'#efdbf2',[.552*Math.cos(a),.695-.103*Math.sin(a),.446*Math.sin(a)],
          [.166,.155+.022*(i%3),.172],mist,10)
      }
      face.blade(milk,[-.031,.615,-.114],[-.106,.729,-.155],[.031,.819,-.194],.046,.053,mist)
      face.oval('#e0f5ff',[.084,.877,-.198],[.046,.047,.045])
    }
  }else if(newt){
    const char='#242336',ash=mature?'#51303a':'#4c4a62',lava=mature?'#e73d34':'#f87930'
    body.oval(char,[0,.416,-.125],[.535,.38,.599],ash)
    body.oval(lava,[0,.277,.11],[.412,.197,.45],'#ff9f43')
    face.oval(char,[0,0,0],[.65,.394,.511],ash)
    face.oval(mature?'#c73927':'#fc8233',[0,-.172,.192],[.513,.191,.298],'#ffc359')
    for(const s of sides){
      face.blade(ink,[0,-.172,.481],[s*.121,-.165,.493],[s*.263,-.082,.45],.014,.019)
      face.oval(lava,[s*.333,.152,.363],[.08,.049,.027],amber)
      face.oval(ink,[s*.067,-.051,.511],[.017,.011,.008])
      const paw=new Sculpt()
      paw.oval(char,[s*.035,-.07,.04],[.153,.181,.171],ash)
      for(let j=-1;j<=1;j++)paw.oval(lava,[.129*s,-.188,.137+.094*j],[.109,.038,.041],amber,8)
      paw.finish(wings[s>0?1:0],material)
      foot(s*.335,.27,-.373,char,lava)
      for(let j=0;j<3;j++){
        const v=j*.147
        body.oval(lava,[s*(.5-v*.4),.541,-.077-v],[.044,.075,.056],amber)
      }
      if(mature)face.blade('#ffbd4b',[s*.091,.138,.46],[s*.351,.146,.414],[s*.602,.233,.13],.058,.055,lava)
    }
    face.oval(lava,[0,.241,.402],[.086,.062,.042],amber)
    // A coal nested in three petals of basalt, not a flame sprite.
    plume.blade(char,[0,-.043,.311],[0,.043,-.603],[0,.723,-.66],.148,.152,ash)
    plume.oval('#fb631b',[0,.639,-.661],[.17,.186,.174],'#fff681')
    for(let i=0;i<3;i++){
      const x=Math.cos(i*Math.PI*2/3)*.183,z=Math.sin(i*Math.PI*2/3)*.183
      plume.blade(char,[0,.354,-.619],[x*1.294,.524,-.661+z*1.296],[x*.88,.704,-.661+z*.88],.077,.056,lava)
    }
    if(mature){
      body.strata([[0,.445,-.271,0,0],[0,.502,-.266,.531,.573],[0,.77,-.272,.473,.461],
        [0,.916,-.276,.374,.368],[0,.972,-.28,.363,.366],[0,1.213,-.271,.301,.311],[0,1.277,-.27,.346,.337]],
        [char,ash,char,lava,char,lava],9)
      body.oval('#ff742b',[0,1.258,-.271],[.318,.04,.294],amber)
      for(let i=0;i<4;i++){
        const a=i*1.571
        body.blade('#e6331d',[0,1.232,-.268],[.189*Math.cos(a),1.441,-.268+.167*Math.sin(a)],
          [.184*Math.cos(a),1.548+.102*(i%2),-.28+.138*Math.sin(a)],.081,.081,amber)
      }
      body.oval(amber,[-.019,1.704,-.25],[.044,.068,.046],milk)
    }
  }else if(glider) {
    const dusk='#212448', iris=mature?'#493eaa':'#38478b',sun=mature?'#49d4ff':'#ffda53'
    body.oval(dusk,[0,.555,-.034],[.381,.457,.341],iris)
    body.oval(milk,[0,.562,.213],[.236,.347,.161],'#ffdc9a')
    face.oval(iris,[0,.015,0],[.577,.476,.478],dusk)
    face.oval(milk,[0,-.145,.401],[.226,.153,.126])
    face.oval(ink,[0,-.08,.527],[.058,.037,.029])
    face.blade('#fffcd4',[0,.165,.446],[0,.237,.406],[-.09,.397,.295],.053,.024,sun)
    for(const s of sides) {
      face.oval(dusk,[.429*s,.366,-.06],[.224,.231,.135],iris)
      face.oval('#d77d74',[.432*s,.376,.023],[.146,.147,.063],'#ffbd95')
      face.oval(sun,[s*.377,-.141,.313],[.147,.131,.097],mature?'#a1feff':milk)
      face.blade(ink,[0,-.142,.531],[.052*s,-.19,.535],[.082*s,-.143,.521],.013,.013)
      face.blade(milk,[.279*s,-.17,.424],[.452*s,-.19,.401],[.602*s,-.183,.355],.009,.011)
      if(mature){
        face.blade(iris,[s*.427,.168,-.026],[s*.724,.193,-.231],[s*.792,.294,-.381],.13,.058,sun)
        face.blade(iris,[s*.398,.068,-.036],[s*.734,.088,-.206],[s*.764,.106,-.306],.081,.061,sun)
      }
      foot(s*.205,.356,-.016,dusk,iris)
      const web=new Sculpt(), reach=mature?.69:.491
      web.loft('#3473c6',[[s*.066,-.458,0,0,0],[s*.188,-.267,.026,.172,.051],[s*(reach*.51),-.084,.064,reach*.506,.074],[s*reach,.062,.104,0,0]],'#84f6ff',10,2)
      web.blade(dusk,[0,0,0],[s*reach*.47,-.019,.11],[s*reach,.042,.128],.089,.104,iris)
      web.oval(sun,[s*reach,.034,.139],[.111,.084,.098],milk)
      web.blade(milk,[s*.116,-.346,.084],[s*.224,-.14,.118],[s*reach,.02,.16],.026,.017,sun)
      web.finish(wings[s>0?1:0],material)
    }
    for(const j of (mature?[-1,0,1]:[0])){
      const fan=j*(mature?.506:0), h=j===0?1.359:1.138
      plume.loft(dusk,[[0,-.346,.189,0,0],[fan*.42,-.233,-.131,.144,.147],
        [fan*.82,.034,-.41,.169,.212],[fan,.379,-.693,.228,.214],
        [fan,.858,-.722,.288,.306],[fan*.92,h-.131,-.46,.196,.266],[fan*.698,h,-.134,0,0]],iris,14,3)
      for(const s of sides)plume.wire(sun,[[fan*.867+s*.145,.038,-.333],[fan+s*.245,.454,-.658],
        [fan+s*.205,.499,-.575],[fan+s*.293,.879,-.724],[fan*.922+s*.215,h-.181,-.528]],.039,milk)
      if(j===0)plume.wire(sun,[[-.015,.612,-.439],[.13,.966,-.379],[-.079,.961,-.364],[.038,1.246,-.174]],.043,milk)
    }
  }else if(snail){
    const shell='#134562',jade='#328387',mint='#7aefd5',bronze='#bb5e35',copper='#ffa253'
    body.loft(shell,[[0,.013,-.067,0,0],[0,.053,-.076,.458,.988],[0,.119,-.098,.456,.941],[0,.268,-.027,.381,.758],[0,.396,.289,0,0]],jade)
    body.oval(jade,[0,.418,.349],[.39,.36,.389],mint)
    face.oval(mint,[0,-.03,0],[.532,.389,.461],milk)
    for(const s of sides) {
      face.blade(ink,[0,-.123,.445],[.081*s,-.137,.452],[.137*s,-.097,.435],.011,.012)
      face.wire(shell,[[s*.244,.228,.039],[s*.271,.408,.08],[s*.389,.55,.114]],.039)
      face.oval(copper,[s*.389,.55,.114],[.105,.107,.105],milk)
      face.oval(milk,[s*.37,.586,.194],[.026,.026,.028])
      if(mature)face.blade(shell,[.091*s,.169,.401],[.302*s,.227,.335],[.464*s,.125,.157],.056,.061,jade)
    }
    const radius=mature?.713:.599
    plume.oval(shell,[0,0,0],[.543,radius,radius],jade)
    for(const s of sides){
      const rotor=new Sculpt()
      rotor.oval(shell,[0,0,0],[.07,.546,.546],bronze,20)
      const winding:V[]=[]
      for(let i=0;i<=86;i++){
        const a=i*.189, r=.025+.00572*i
        winding.push([s*.078,Math.sin(a)*r,Math.cos(a)*r])
      }
      rotor.wire('#fff680',winding,mature?.05:.043,copper)
      rotor.oval(amber,[s*.125,0,0],[.051,.094,.094],milk)
      if(mature)for(let i=0;i<9;i++){
        const a=i*Math.PI*2/9
        rotor.oval(jade,[0,.562*Math.sin(a),.562*Math.cos(a)],[.094,.086,.087],foam,8)
      }
      rotor.finish(wings[s>0?1:0],material)
      const knob:V[]=[]
      for(let i=0;i<=23;i++){
        const a=i*Math.PI*2/23
        knob.push([s*.127+.119*Math.cos(a),radius+.19+.097*Math.sin(a),0])
      }
      plume.wire(bronze,knob,.043,copper)
    }
    plume.wire(bronze,[[0,radius-.104,0],[0,radius+.172,0]],.061,copper)
    if(mature)for(let j=-2;j<=2;j++){
      const line:V[]=[]
      for(let i=0;i<=36;i++){
        const a=i*Math.PI/18,r=radius*Math.sqrt(1-(j*.223)**2)
        line.push([j*.121,r*Math.sin(a),r*Math.cos(a)])
      }
      plume.wire('#b7612b',line,.038,'#ffb566')
    }
  }else if(stone) {
    const shale='#42436a', slate='#696994', sand='#ffe0a0', ochre='#e88f43'
    function quartz(m:Sculpt,x:number,y:number,z:number,h:number,r:number,lean:number){
      m.strata([[x,y,z,0,0],[x,y+.07*h,z,r*.84,r*.84],[x+.67*lean,y+.72*h,z,r,r],
        [x+lean,y+h,z+.02,0,0]],['#8a3840','#ff8e0f','#ffd94a'],6)
    }
    face.strata([[0,-.468,0,0,0],[0,-.331,0,.489,.376],[0,-.205,0,.628,.458],
      [0,.167,0,.65,.53],[0,.265,0,.588,.46],[0,.414,-.045,.409,.322],[0,.451,0,0,0]],
      [shale,slate,sand,ochre,slate,shale])
    quartz(face,.025,.302,-.014,mature?.502:.536,.195,.069)
    for(const s of sides){
      quartz(face,s*.28,.257,-.09,mature?.328:.414,.129,s*.127)
      face.blade(ink,[0,-.095,.452],[s*.068,-.164,.45],[s*.098,-.098,.442],.011,.012)
      const y=mature?.61:.26
      const base=pivot(rig,s*(mature?.307:.201),y,0),boot=new Sculpt()
      const r=mature?.314:.186
      boot.strata([[0,-y,.071,0,0],[0,-y+.013,.088,r,r],[0,-y+.165,.041,r*.825,r*.923],[0,.039,0,r*.61,r*.637],[0,.105,0,0,0]],[shale,slate,shale,slate])
      boot.finish(base,material);legs.push(base)
      const glove=new Sculpt()
      if(mature){
        glove.strata([[0,-.761,.263,0,0],[0,-.73,.257,.288,.307],[0,-.508,.242,.413,.436],[0,-.415,.219,.4,.439],[0,-.216,.196,.323,.302],[0,.133,.062,.236,.231],[0,.278,0,0,0]],
          [shale,slate,amber,shale,slate,shale])
        quartz(glove,.244*s,-.488,.149,.694,.181,s*.129)
        quartz(glove,.048*s,-.456,.388,.371,.144,s*.066)
        glove.oval(shale,[-.231*s,-.595,.428],[.131,.148,.126])
      }else{
        glove.oval(shale,[0,-.103,.139],[.136,.151,.175],slate,9)
        quartz(glove,.042*s,-.089,.163,.224,.081,s*.067)
      }
      glove.finish(wings[s>0?1:0],material)
    }
    if(mature){
      body.strata([[0,.344,0,0,0],[0,.598,0,.499,.39],[0,.778,0,.526,.418],[0,.842,0,.588,.457],[0,1.128,-.02,.74,.509],[0,1.289,0,.417,.349],[0,1.391,0,0,0]],
        [shale,slate,ochre,shale,slate,shale])
      quartz(body,0,.758,.392,.439,.173,0)
      for(const s of sides)quartz(body,s*.486,1.102,-.278,.499,.177,s*.266)
    }else body.oval(shale,[0,.315,.027],[.429,.183,.385],slate,9)
  }else if(burrow) {
    const fur='#763e46',nut='#b15738',coal='#4b3144',cream='#ffe2b6',berry='#fa7086'
    body.oval(coal,[0,mature?.689:.53,-.136],[mature?.587:.475,mature?.608:.427,.47],fur)
    body.oval(nut,[0,mature?.613:.362,.165],[.358,mature?.414:.214,.219],cream)
    face.oval(fur,[0,0,0],[.59,.496,.491],nut)
    face.oval(cream,[0,-.159,.405],[.269,.154,.17],milk)
    face.oval(berry,[0,-.066,.581],[.114,.081,.069],'#ffac9c')
    for(let i=0;i<6;i++){
      const a=i*Math.PI/3
      face.blade(berry,[0,-.066,.572],[.127*Math.cos(a),-.066+.083*Math.sin(a),.648],[.162*Math.cos(a),-.066+.133*Math.sin(a),.609],.034,.034,'#ffb3a9')
    }
    for(const s of sides){
      face.oval(coal,[.407*s,.249,-.043],[.121,.165,.097],nut)
      face.oval(berry,[.419*s,.264,.03],[.064,.097,.037])
      face.blade(ink,[0,-.198,.57],[s*.066,-.249,.571],[s*.089,-.186,.571],.011,.011)
      for(let j=0;j<3;j++)face.blade(cream,[.143*s,-.113,.512],[s*.345,-.107+j*.014,.584],[s*(.638-j*.063),-.223+j*.119,.552],.011,.012,milk)
      foot(s*(mature?.261:.193),.284,-.054,coal,nut)
      const paw=new Sculpt()
      paw.oval(coal,[.037*s,-.116,.104],[.195,.283,.197],fur)
      paw.oval('#104572',[.073*s,-.225,.252],[mature?.266:.198,mature?.276:.162,.209],'#1986b5')
      if(mature){
        paw.auger([.081*s,-.234,.341],.25,.739)
        for(const j of [-1,1])paw.oval('#a8ffff',[.269*s,-.238+j*.083,.32],[.05,.048,.07])
      }else{
        for(let j=-1;j<=1;j++)paw.blade('#194bb7',[s*.054+j*.064,-.237,.265],[s*.077+j*.107,-.129,.528],[s*.079+j*.135,-.372,.659-.09*Math.abs(j)],.062,.085,foam)
      }
      paw.finish(wings[s>0?1:0],material)
    }
    for(let j=-1;j<=1;j++)face.blade(coal,[j*.081,.291,.123],[j*.146,.484,.169],[j*.162-.076,.616-.086*Math.abs(j),-.077],.094,.107,nut)
    if(mature)for(const s of sides){
      face.blade('#4578a8',[.064*s,.114,.451],[.215*s,.171,.429],[.458*s,.236,.302],.06,.078,'#aeffff')
      body.blade(cream,[0,.766,.338],[.461*s,.802,.312],[.532*s,.906,-.174],.07,.113,amber)
    }
  }else if(fire) {
    // Hibana / Homura: tapering coals, a plume of live embers and hooked beak.
    body.loft(red,[[0,.29,0,0,0],[0,.41,0,.34,.31],[0,.68,-.04,.43,.46],[0,1,.02,.36,.31],[0,mature?1.48:1.28,.23,.22,.2],[0,1.56,.22,0,0]],peach,24)
    body.loft(amber,[[0,.4,.26,0,0],[0,.63,.32,.27,.13],[0,.92,.31,.235,.113],[0,1.22,.34,0,0]],milk)
    face.loft('#e34b34',[[0,-.36,.08,0,0],[0,-.23,.08,.38,.32],[0,-.04,0,.485,.475],[0,.23,-.036,.43,.4],[0,.416,-.06,.26,.22],[0,.487,-.12,0,0]],'#ffa523',24)
    face.loft('#92384b',[[0,-.24,.455,0,0],[0,-.2,.49,.12,.098],[0,-.123,.5,.16,.145],[0,-.05,.43,0,0]],amber)
    face.blade(amber,[0,-.1,.37],[0,-.017,.61],[0,-.174,.68],.16,.089,'#fff99e')
    face.blade(red,[0,.29,.02],[0,.88,-.08],[0,.8,-.52],.167,.13,amber)
    face.blade(amber,[0,.27,.19],[0,.58,.24],[0,.71,-.09],.105,.086,milk)
    sides.forEach((s,i)=>{
      foot(s*.199,.57,.08,red,'#51304c')
      face.blade(mature?plum:red,[s*.3,.18,.04],[s*.52,.35,-.17],[s*(mature?.68:.5),mature?.65:.36,-.44],.112,.1,mature?amber:red)
      face.blade(amber,[s*.15,.149,.41],[s*.266,mature?.24:.17,.385],[s*.45,.177,.25],.034,.028,milk)
      for(let j=0;j<3;j++){
        body.blade(red,[s*.13,.99,-.29],[s*(.17+j*.095),1.4-j*.19,-.55],[s*(.28+j*.08),1.33-j*.18,-.83],.085,.064,amber)
        face.blade(milk,[s*.077,-.196,.35],[s*.4,-.23+.045*j,.355],[s*(.444+.047*j),-.227+.056*j,0],.071,.075,'#ffcb55')
      }
      const wing=new Sculpt()
      if(mature){
        wing.blade(plum,[0,0,0],[s*.51,.49,-.3],[s*1.04,.86,-.08],.119,.095,red,true)
        for(let j=0;j<6;j++){
          const t=j/5
          wing.blade('#992440',[s*.26,.247,-.15],[s*(.59+.36*t),.33+.15*t,-.16],
            [s*(.61+.67*t),-.35+.98*t,-.31],.147,.055,j%2?amber:peach)
        }
      }else {
        for(let j=0;j<3;j++)wing.blade(red,[0,.014,-.02],[s*.246,.033,.095*j],[s*(.2+.081*j),-.44+.087*j,.055+j*.12],.126,.11,peach)
      }
      wing.finish(wings[i],material)
    })
    plume.blade(red,[0,0,.17],[.12,-.062,-.79],[.49,.165,-.93],.155,.15,amber,true)
    plume.blade(red,[.37,.08,-.88],[.72,.234,-.995],[.544,.758,-1.05],.184,.145,amber)
    plume.blade(amber,[.51,.16,-.88],[.62,.29,-.86],[.628,.502,-.947],.074,.056,milk)
  } else if(forest) {
    // Kono / Mori: a spring fawn with a mantle of leaves; branching apple boughs.
    const neck=mature?1.59:1.27
    body.loft(pine,[[0,.37,-.1,0,0],[0,.56,-.08,.337,.58],[0,.868,0,.398,.67],[0,.998,.198,.26,.412],[0,neck,.55,.213,.217],[0,neck+.152,.56,0,0]],leafy,24)
    face.loft('#55a641',[[0,-.39,.157,0,0],[0,-.27,.124,.273,.352],[0,-.05,0,.442,.441],[0,.184,-.044,.427,.373],[0,.335,-.02,.281,.277],[0,.4,0,0,0]],mint,24)
    face.oval(milk,[0,-.206,.363],[.24,.169,.196])
    face.oval(ink,[0,-.14,.555],[.077,.053,.033])
    face.blade(ink,[0,-.163,.552],[0,-.19,.553],[0,-.234,.553],.012,.014,ink,true)
    for(const s of sides){
      foot(s*.229,.68,-.395,leafy,pine);foot(s*.214,.694,.379,leafy,pine)
      face.blade(pine,[s*.25,.127,0],[s*.636,.111,.05],[s*.827,.446,-.215],.163,.103,leafy)
      face.blade(mint,[s*.333,.164,.072],[s*.539,.204,.11],[s*.714,.347,-.093],.082,.06,milk)
      for(let j=0;j<3;j++) {
        body.blade(j%2?pine:leafy,[0,neck-.218,.49],[s*.36,neck-.245,.766-.254*j],[s*(.16+.149*j),neck-.601,.767-.137*j],.163,.098,j===0?mint:leafy)
        body.oval(milk,[s*.37,.85,-.3+j*.22],[.045,.044,.047])
      }
      face.blade('#fbf2ab',[s*.034,.15,.394],[s*.094,.296,.33],[s*.109,.351,.201],.046,.02,milk)
      face.blade(ink,[0,-.226,.557],[s*.072,-.265,.546],[s*.115,-.214,.528],.014,.012)
      if(mature){
        face.blade('#924531',[s*.14,.26,-.115],[s*.376,.621,-.174],[s*.713,.812,-.251],.063,.064,amber,true)
        face.blade('#a05027',[s*.35,.565,-.18],[s*.239,.92,-.105],[s*.315,1.016,.05],.038,.039,amber,true)
        face.blade(pine,[s*.51,.687,-.219],[s*.742,.628,-.125],[s*.909,.698,.033],.102,.065,mint)
        face.blade(leafy,[s*.512,.708,-.219],[s*.483,.905,-.185],[s*.529,.997,-.121],.073,.049,mint)
        face.oval(red,[s*.64,.532,-.127],[.102,.117,.1],peach)
      }else face.blade(leafy,[0,.291,0],[s*.135,.662,0],[s*.43,.564,-.017],.117,.081,mint)
    }
    plume.blade(pine,[0,.047,-.065],[.07,.447,-.356],[.064,.444,-.705],.208,.177,mint)
    body.oval(amber,[0,neck-.375,.787],[.094,.094,.061])
  } else if(water){
    body.loft(lake,[[0,.594,-.09,0,0],[0,.696,-.058,.41,.586],[0,.875,-.11,.52,.706],[0,1.121,-.125,.408,.574],[0,1.266,0,0,0]],sea,24)
    face.loft(foam,[[0,-.374,.113,0,0],[0,-.283,.049,.381,.418],[0,-.091,.034,.555,.523],[0,.126,-.015,.507,.468],[0,.291,-.084,.344,.299],[0,.4,-.159,0,0]],'#1378be',24)
    face.blade(lake,[0,.242,.044],[0,.681,-.121],[0,.512,-.514],.094,.158,foam)
    face.oval(milk,[0,-.251,.348],[.347,.133,.176])
    body.oval(milk,[0,.702,-.027],[.372,.156,.524])
    for(let j=0;j<3;j++)face.oval(j===1?amber:foam,[0,.081+j*.088,.473-j*.071],[.052-j*.007,.052-j*.007,.025])
    plume.blade(lake,[0,.012,.27],[.134,-.128,-.639],[.071,.135,-1.05],.206,.128,sea,true)
    sides.forEach((s,i)=>{
      const wing=new Sculpt(), span=mature?1.12:.643
      wing.blade(lake,[-s*.16,-.004,-.198],[s*span*.572,-.272,.302],[s*span,.199,.607],.119,.212,foam)
      wing.blade('#1862af',[0,.017,-.238],[s*span*.55,-.021,-.298],[s*span*.807,.281,-.164],.109,.185,'#50cde9')
      if(mature){
        wing.blade(foam,[s*.474,-.04,.205],[s*.799,.118,.368],[s*1.044,.139,.527],.053,.061,milk)
        face.blade(foam,[s*.36,.174,0],[s*.545,.384,-.119],[s*.729,.256,-.438],.094,.116,milk)
        body.blade(lake,[s*.192,1.121,-.032],[s*.144,1.508,-.482],[s*.111,1.311,-.683],.074,.145,foam)
      }
      wing.finish(wings[i],material)
      plume.blade(lake,[.044,.089,-.942],[s*.177,.494,-1.056],[s*.48,.641,-1.021],.119,.061,foam)
      face.blade(ink,[0,-.166,.541],[s*.071,-.2,.55],[s*.135,-.134,.538],.016,.018)
      for(let j=0;j<3;j++)body.oval(foam,[s*(.402-.048*j),1.071,-.101-j*.154],[.046,.039,.046])
    })
  } else if(jelly) {
    // Rain chimes: one drop grows into a crown of pearl-tipped bells.
    const royal=variant?'#5a3b91':'#5748a8', lilac=variant?'#f37cbf':'#9d73ee'
    const azure=variant?'#5cf3c2':'#47b8f0', pearl='#defff9'
    const width=mature?.69:.553
    face.loft(lilac,[
      [0,-.374,0,0,0],[0,-.323,0,width*.79,.461],[0,-.256,0,width,.552],
      [0,-.15,0,.552,.525],[0,.025,0,.49,.487],[0,.218,0,.383,.404],
      [0,.389,0,.169,.231],[0,.472,0,.067,.106],[0,.489,0,0,0]
    ],variant?'#ffdb93':mature?'#71ffe5':azure,28)
    // The bands follow the actual bell profile above the eyes; wrap the
    // back too so rotating a dex specimen reveals the complete pattern.
    const prism=['#5dd2ff','#68ffb5','#ffde59','#ff645c']
    if(variant){
      const rings=[[.156,.429,.442],[.200,.403,.419],[.241,.369,.394],[.279,.323,.359]]
      rings.forEach(([y,rx,rz],i)=>{
        face.wire(prism[i],Array.from({length:37},(_,k)=>{
          const a=k*Math.PI/18
          return [rx*Math.sin(a),y,rz*Math.cos(a)]
        }),.028)
      })
      for(const s of sides)for(const [i,a] of [.97,1.42,1.87,2.32,2.77].entries()){
        const r=i%2?.041:.062
        face.oval(pearl,[s*.531*Math.sin(a),-.121,.518*Math.cos(a)],[r,r,r],prism[i%4],8)
      }
    }
    face.oval(royal,[0,-.302,0],[width*.941,.094,.532],lilac,26)
    face.oval(pearl,[0,.394,-.019],[.171,.071,.198],foam)
    face.oval(amber,[0,.493,0],[.089,.102,.089],'#fff1aa')
    if(!variant){
      face.oval(pearl,[-.222,.203,.336],[.059,.04,.028])
      face.oval(pearl,[-.144,.268,.308],[.031,.034,.032])
    }
    face.oval(ink,[0,-.109,.527],[.052,.062,.018])
    face.oval('#ff98ae',[0,-.129,.543],[.031,.025,.009])
    // Projecting scallops skirt the bell; a swinging metal tongue below.
    for(let i=0;i<12;i++) {
      const a=i*Math.PI/6
      face.oval(variant?prism[i%4]:i%2?azure:pearl,[width*.893*Math.cos(a),-.295,.47*Math.sin(a)],[.108,.092,.108],i%2?lilac:foam,10)
    }
    body.loft(royal,[[0,.529,0,0,0],[0,.69,0,.048,.054],[0,.884,0,.133,.126],[0,1.03,0,0,0]],azure)
    const bell=new Sculpt()
    bell.loft('#ef7b2f',[[0,-.35,0,0,0],[0,-.226,0,.124,.128],[0,-.144,0,.121,.123],[0,-.086,0,.062,.064],[0,.16,0,.039,.045],[0,.21,0,0,0]],'#fff4a0')
    bell.oval('#ffea83',[-.041,-.177,.119],[.032,.035,.015])
    bell.finish(tail,material)
    sides.forEach((s,i)=>{
      const limb=new Sculpt()
      limb.blade(royal,[0,.062,0],[s*.549,-.261,.134],[s*.235,-.704,.114],.113,.056,foam,true)
      limb.oval(azure,[s*.236,-.682,.111],[.076,.104,.083],pearl)
      if(mature){
        limb.blade(azure,[s*.099,.083,-.146],[s*.871,-.124,-.392],[s*.672,-.679,-.266],.081,.052,pearl,true)
        limb.oval(amber,[s*.673,-.661,-.259],[.065,.095,.073],milk)
        limb.blade(lilac,[-s*.058,.069,-.27],[s*.119,-.403,-.356],[-s*.026,-.801,-.33],.065,.034,azure,true)
        limb.oval(lilac,[-s*.02,-.782,-.325],[.056,.074,.059],pearl)
        face.blade(royal,[s*.254,.181,-.1],[s*.625,.402,-.107],[s*.532,.718,-.097],.164,.075,foam)
        face.oval(amber,[s*.532,.703,-.097],[.072,.086,.074],milk)
        face.blade(azure,[s*.36,.046,-.09],[s*.758,.043,-.086],[s*.886,.392,-.085],.115,.076,pearl)
        face.oval(foam,[s*.878,.39,-.085],[.049,.059,.054],pearl)
      }
      limb.finish(wings[i],material)
    })
  } else if(bird) {
    // Marsh birds wear a reed fan and carry cattail seed heads as their crest.
    const teal='#148780', jade='#36b89c', sap='#abdf5d', dawn='#f6f1c7'
    const hip=mature?.751:.402, high=mature?1.39:1.184
    body.loft(teal,[
      [0,hip-.069,-.046,0,0],[0,hip+.031,0,.255,.29],[0,hip+.29,-.08,.39,.455],
      [0,hip+.428,-.063,.361,.426],[0,hip+.535,.041,.169,.201],[0,high,.181,0,0],
    ],jade,24)
    body.oval(milk,[0,hip+.24,.221],[.282,.293,.183],dawn)
    if(mature)body.loft(milk,[
      [0,.976,.18,0,0],[0,1.18,.184,.232,.204],[0,1.441,.074,.15,.177],
      [0,1.693,.017,.138,.145],[0,1.873,.171,.194,.195],[0,1.982,.234,0,0],
    ],'#ecfff6',18)
    face.loft(dawn,[
      [0,-.299,.038,0,0],[0,-.204,.023,.351,.362],[0,-.011,0,.44,.455],
      [0,.149,-.012,.408,.423],[0,.279,-.02,.304,.308],[0,.35,-.077,0,0]
    ],'#e0fff1',24)
    face.loft(teal,[
      [0,.059,-.088,0,0],[0,.118,-.068,.447,.453],[0,.228,-.066,.38,.386],
      [0,.325,-.073,.296,.281],[0,.403,-.118,.089,.157],[0,.421,-.137,0,0]
    ],sap,24)
    face.blade('#c86a29',[0,-.061,.365],[0,-.084,.589],[0,-.16,mature?.909:.693],.116,.055,'#ffbd3f')
    face.blade('#f7ac3d',[0,-.061,.371],[0,.017,.593],[0,-.142,mature?.936:.71],.138,.068,'#ffea73')
    face.blade(jade,[0,.22,.205],[0,.475,-.366],[0,mature?.417:.352,mature?-.856:-.548],.117,.056,sap)
    plume.blade(teal,[0,0,.074],[0,.035,-.434],[0,.278,mature?-1.025:-.652],.169,.066,sap)
    sides.forEach((s,i)=>{
      const crest=mature?.787:.598
      face.blade(teal,[s*.081,.277,-.139],[s*.295,crest-.106,-.226],[s*.315,crest,-.359],.034,.028,sap,true)
      face.blade('#783419',[s*.262,crest-.117,-.274],[s*.34,crest,-.365],[s*.395,crest+.085,-.459],.068,.059,'#efaa4d',true)
      face.blade(teal,[s*.236,.111,-.013],[s*.496,.216,-.43],[s*.549,.034,mature?-.861:-.568],.137,.088,foam)
      plume.blade(teal,[s*.066,0,.068],[s*.275,.186,-.364],[s*.389,.296,mature?-.833:-.532],.118,.061,jade)
      const wing=new Sculpt()
      wing.oval(teal,[s*.094,.007,-.083],[.173,.235,.341],jade)
      for(let j=0;j<(mature?5:3);j++){
        wing.blade(j%2?jade:teal,[s*.141,.104,.147],[s*(.32+j*.032),-.067,-.19],[s*(.168+j*.123),-.408+j*.156,-.417-j*.089],.108,.059,j%2?dawn:sap)
      }
      wing.finish(wings[i],material)
      const step=pivot(rig,s*.136,hip+.016,.014),limb=new Sculpt()
      limb.blade('#d97727',[0,-hip,-.006],[0,-hip*.52,-.091],[0,.096,.016],.048,.042,amber,true)
      limb.oval(amber,[0,-hip+.045,.057],[.077,.051,.142],amber)
      for(const v of sides)limb.blade('#f98a36',[0,-hip+.041,.025],[v*.054,-hip+.041,.182],[v*.087,-hip+.008,.227],.039,.032,amber)
      limb.finish(step,material);legs.push(step)
    })
  } else if(glow) {
    // The lantern organ is a separate luminous mesh, nested in a gilded cage.
    // A pair of translucent-looking lamellae fans into swallowtail ribbons.
    const dark='#154059', jade='#0c9980', opal='#9fffc2', saffron='#ffbf39'
    body.loft(dark,[[0,.28,-.13,0,0],[0,.41,-.114,.258,.219],[0,.59,-.085,.31,.303],[0,.84,0,.226,.252],[0,1.15,.07,0,0]],jade,22)
    const core=new Sculpt()
    core.loft(saffron,[[0,.17,-.093,0,0],[0,.32,-.059,.245,.244],[0,.491,-.054,.287,.304],[0,.658,-.008,.189,.18],[0,.721,.009,0,0]],'#ffffab',20)
    core.finish(torso,lantern!)
    for(const y of [.317,.583])body.oval(dark,[0,y,-.05],[.255,.047,.291],amber)
    face.loft(jade,[[0,-.304,.09,0,0],[0,-.214,.067,.384,.324],[0,-.04,.026,.439,.446],[0,.166,0,.382,.4],[0,.311,-.038,.289,.29],[0,.391,-.053,0,0]],opal,26)
    face.oval(ink,[0,-.112,.46],[.052,.061,.016])
    face.oval('#ffa092',[0,-.14,.476],[.032,.019,.008])
    face.blade(amber,[0,.106,.417],[0,.218,.381],[0,.361,.228],.068,.036,milk)
    sides.forEach((s,i)=>{
      face.blade(dark,[s*.166,.232,-.025],[s*.352,.432,-.034],[s*.289,.609,.102],.033,.028,jade,true)
      face.oval(saffron,[s*.289,.609,.099],[.081,.088,.074],milk)
      if(mature){
        for(let n=0;n<4;n++){
          const z=.02*n
          face.blade(jade,[s*.268,.376+n*.058,z],[s*.434,.391+n*.063,z],[s*(.566-.028*n),.444+n*.07,z],.042,.043,opal)
        }
      }
      for(let k=0;k<2;k++)body.blade(dark,[s*.15,.686+.15*k,.03],[s*.353,.537+.31*k,.098],[s*(.349+.09*k),.489+.327*k,.27],.046,.054,jade,true)
      body.blade(amber,[s*.098,.663,.159],[s*.192,.451,.315],[s*.116,.282,.169],.023,.029,milk,true)
      body.blade(dark,[s*.147,.667,.102],[s*.368,.959,.076],[s*.112,1.01,.114],.124,.11,jade)
      const wing=new Sculpt()
      if(mature){
        wing.blade(dark,[-s*.061,.048,.029],[s*.378,.832,-.237],[s*1.107,.736,-.283],.281,.073,jade)
        wing.blade(jade,[0,.138,.073],[s*.477,.797,-.164],[s*.994,.696,-.173],.215,.073,opal)
        wing.blade(saffron,[s*.101,.136,.084],[s*.37,.527,-.037],[s*.816,.484,-.088],.043,.035,milk)
        wing.blade(dark,[0,.049,.039],[s*.961,.54,-.146],[s*.745,-.502,-.184],.244,.09,jade)
        wing.blade(jade,[s*.041,.099,.104],[s*.839,.381,-.044],[s*.705,-.364,-.079],.171,.076,opal)
        wing.blade(opal,[s*.644,-.114,-.128],[s*.843,-.47,-.142],[s*.583,-.778,.027],.058,.047,saffron,true)
        wing.oval(amber,[s*.589,-.788,.033],[.073,.108,.067],milk)
        wing.oval(milk,[s*.634,.086,.051],[.094,.111,.049],saffron)
        wing.oval(jade,[s*.642,.112,.084],[.061,.073,.041])
        wing.blade(opal,[s*.309,.588,-.067],[s*.447,.714,-.084],[s*.563,.61,-.071],.043,.029,milk)
      } else {
        wing.blade(dark,[0,0,0],[s*.421,.405,-.19],[s*.521,.124,-.558],.182,.134,jade)
        wing.blade(jade,[0,.078,.021],[s*.437,.438,-.079],[s*.671,.293,-.211],.149,.104,opal)
        wing.blade(saffron,[s*.014,-.021,0],[s*.199,.091,-.051],[s*.463,.061,-.181],.046,.049,milk)
        wing.blade(opal,[s*.109,-.031,.015],[s*.397,-.053,.067],[s*.391,-.412,-.014],.112,.061,sea)
      }
      wing.finish(wings[i],material)
    })
  } else if(fungus){
    // Bracket mushrooms form a layered mantle over the mobile, jointed shell.
    const bark='#77333d',nut='#b04a34', apricot='#ff8252', cream='#ffe4a9'
    body.loft(bark,[[0,.254,-.056,0,0],[0,.31,-.04,.412,.314],[0,.526,-.056,.585,.484],[0,.704,-.146,.462,.462],[0,.885,-.09,0,0]],nut,26)
    face.loft(apricot,[[0,-.261,.076,0,0],[0,-.192,.054,.416,.365],[0,.002,0,.476,.418],[0,.204,-.068,.392,.321],[0,.318,-.127,0,0]],cream,26)
    face.blade(ink,[-.067,-.099,.409],[0,-.173,.44],[.067,-.099,.409],.019,.018)
    const top=mature?1.17:.91
    const w=mature?.914:.704
    face.loft(cream,[[0,.119,-.023,0,0],[0,.18,-.09,w*.74,w*.71],[0,.268,-.121,w*.97,w*.91],[0,.38,-.156,0,0]],'#e3ab6e',26)
    if(!mature){
      face.loft('#bc293f',[[0,.244,-.121,0,0],[0,.267,-.119,w,w*.917],[0,.47,-.147,.612,.539],[0,.729,-.151,.374,.318],[0,.855,-.14,.178,.165],[0,top,-.143,0,0]],apricot,30)
      face.oval(cream,[0,.667,.232],[.116,.113,.044])
    } else {
      face.loft('#cc532e',[[0,.214,-.137,0,0],[0,.252,-.137,w,w*.91],[0,.444,-.19,.727,.662],[0,.54,-.186,.351,.324],[0,.706,-.199,.38,.39],[0,.863,-.188,.606,.574],[0,.931,-.178,.53,.521],[0,.805,-.162,0,0]],'#ffbf32',32)
      face.loft(nut,[[0,.805,-.165,0,0],[0,.883,-.169,.197,.181],[0,1.037,-.171,.282,.277],[0,1.131,-.181,.232,.191],[0,top,-.181,0,0]],amber,24)
      for(let k=0;k<6;k++){
        const a=k*Math.PI/3
        face.blade(cream,[.29*Math.sin(a),.35,.25*Math.cos(a)-.106],[.276*Math.sin(a),.65,.328*Math.cos(a)-.129],[.558*Math.sin(a),.861,.556*Math.cos(a)-.169],.041,.045,amber)
      }
    }
    sides.forEach((s,i)=>{
      for(let j=0;j<3;j++){
        const g=pivot(rig,s*.374,.435,j*.291-.354), leg=new Sculpt()
        leg.blade(bark,[0,0,0],[s*.336,.137,0],[s*.384,-.031,.066],.079,.092,apricot,true)
        leg.blade(nut,[s*.359,.012,.062],[s*.458,-.246,.043],[s*.357,-.429,.159],.089,.084,amber)
        if(mature)leg.blade(bark,[s*.298,-.101,.019],[s*.446,.031,.071],[s*.488,.146,.073],.084,.078,nut)
        leg.finish(g,material);legs.push(g)
      }
      for(let k=0;k<3;k++){
        const a=.521+k*.875
        face.oval(cream,[s*Math.sin(a)*(mature?.783:.61),mature?.376:.474,Math.cos(a)*(mature?.693:.537)-.138],[.079,.062,.079])
      }
      body.blade(apricot,[s*.376,.442,.123],[s*.548,.313,.273],[s*.727,.504,.344],.096,.084,nut,true)
      const claw=new Sculpt()
      claw.oval(mature?bark:nut,[0,.016,0],[.19,.173,.156],apricot)
      claw.blade(nut,[0,-.072,.053],[-s*.172,.015,.021],[-s*.149,.331,.126],.111,.112,cream)
      claw.blade(apricot,[s*.069,-.075,.046],[s*.227,.132,.026],[s*.119,.401,.148],.123,.132,amber)
      if(mature){
        claw.blade(bark,[s*.198,-.142,-.036],[s*.32,.17,.054],[s*.236,.38,.151],.108,.116,nut)
        claw.oval(amber,[0,.01,.153],[.067,.054,.022])
      }
      claw.finish(wings[i],material)
    })
  } else {
    // Larva has a quilted, wrapped body; after metamorphosis the eye spots
    // and silk gold carry into two independent pairs of moving petals.
    const indigo=variant?'#182561':plum
    const moon='#ffcf42',drop='#fff599'
    // A crescent is a bent gold inlay with a narrower inner arc. Build
    // into the same moving mesh so no decals separate from the face.
    function crescent(mesh:Sculpt,x:number,y:number,z:number,r:number,side:number,slope=0){
      const rows:Row[]=[]
      for(let i=0;i<=10;i++){
        const a=(i/10-.5)*Math.PI
        const h=Math.sin(a),w=Math.cos(a)
        rows.push([x+side*r*(.5-.97*w),y+r*h,z+r*h*slope,r*.415*w,r*.34*w])
      }
      mesh.loft(moon,rows,drop,9,1)
    }
    body.loft(indigo,[[0,.169,-.18,0,0],[0,.369,-.147,.23,.254],[0,.597,-.103,.29,.295],[0,.836,0,.211,.23],[0,1.219,.096,0,0]],variant?'#667ce9':'#b95491')
    if(!flying)for(let j=0;j<4;j++) {
      const h=.221+j*.134
      body.oval(variant?'#3448af':'#ffd181',[0,h,-.177+j*.05],[.38+.052*Math.sin(j),.228,.415],variant?'#95bcff':milk)
      if(variant&&j===2)for(const s of [-1,0,1]){
        const x=.235*s,z=s?.275:.347
        body.loft(moon,[[x,h-.085,z,0,0],[x,h-.022,z,.078,.049],[x,h+.14,z,0,0]],drop,10)
      }
      body.blade(variant?moon:'#e2a353',[-.377,h+.099,0],[.017,h-.198,.444],[.371,h+.063,.073],.032,.028,milk,true)
    }
    face.loft(indigo,[[0,-.34,.056,0,0],[0,-.223,.069,.379,.305],[0,0,.04,.437,.438],[0,.224,0,.348,.334],[0,.327,-.019,0,0]],variant?'#5985ed':flying?'#d373ba':'#9980ce',24)
    if(variant)crescent(face,0,.183,.389,.091,1,-.86)
    face.oval(ink,[0,-.15,.459],[.055,.041,.016])
    face.oval('#ff8898',[0,-.17,.473],[.032,.016,.009])
    sides.forEach((s,i)=>{
      for(let j=0;j<3;j++)body.blade(plum,[s*.17,.466+j*.171,.041],[s*.401,.346+j*.191,.094],[s*.382,(flying?.314:.063)+j*.261,.294],.052,.055,ink,true)
      const wing=new Sculpt(), stalk=new Sculpt()
      if(flying){
        for(let j=0;j<2;j++) {
          const w=j?.737:1.041, y=j?-.708:.954
          wing.blade(indigo,[0,0,0],[s*w*.95,y*.21,-.3],[s*w,y,-.1],.386,.108,'#3f367f')
          wing.blade(variant?'#3455b6':'#d64585',[0,0,.056],[s*w*.884,y*.252,-.246],[s*w*.94,y*.901,-.053],.305,.079,variant?(j?'#5fe0f9':'#8986fc'):j?amber:'#ffaaa4')
          if(variant){
            if(!j)crescent(wing,s*w*.755,y*.453,-.017,.164,s)
            else {
              const x=s*w*.745,h=y*.45
              wing.loft(moon,[[x,h-.132,-.022,0,0],[x,h-.047,-.022,.098,.066],[x,h+.121,-.022,0,0]],drop,10)
            }
          }else{
            wing.oval(amber,[s*w*.755,y*.411,-.018],[.099,.112,.055],milk)
            wing.oval(plum,[s*w*.755,y*.415,.026],[.058,.069,.029])
          }
          for(let k=0;k<3;k++)wing.oval(milk,[s*w*(.956+.038*k),y*(.438+.095*k),-.014],[.032,.033,.023])
        }
      }
      stalk.blade(ink,[s*.116,.172,-.04],[s*.206,.619,-.061],[s*.397,.76,.052],.032,.031,plum,true)
      stalk.oval(amber,[s*.397,.76,.052],[.085,.095,.079],milk)
      stalk.finish(head,material)
      wing.finish(wings[i],material)
    })
  }

  sides.forEach(s=>{
    const x=s*(water?.307:fire?.224:.204), z=relic?.417:drake?.432:sprite?.424:owl?.463:hare||otter?.419:seal?.442:newt?.479:glider?.429:snail?.419:stone?.449:burrow?.435:jelly?.451:bird?.403:fungus?.395:water?.457:forest?.381:fire?.417:.417
    gaze.oval(ink,[x,0,z],[.089,.127,.061])
    gaze.oval(fire?'#a24e2f':forest?'#2d895d':water?'#2779b5':'#895681',[x,-.033,z+.035],[.073,.083,.032],ink)
    gaze.oval(ink,[x,.022,z+.043],[.066,.082,.028])
    gaze.oval('#fff',[x-.021,.052,z+.071],[.031,.033,.013])
    gaze.oval(milk,[x+.03,-.026,z+.069],[.012,.013,.009])
    if(!glider&&!newt)face.oval(fire?'#f78847':water?'#a9fbff':'#ff8890',[x+s*.101,-.104,z-.047],[.06,.026,.021])
  })
  body.finish(torso,material);face.finish(head,material);gaze.finish(eyes,material)
  if(fire||forest||water||bird||snail||glider||seal||newt||hare||otter||drake)plume.finish(tail,material)
  const box=new T.Box3().setFromObject(rig,true)
  const size=box.getSize(new T.Vector3())
  rig.position.y=-box.min.y
  if(water||flying||glow||jelly||sprite)rig.position.y+=.126
  // Reserve the full swept radius of the digging paws when turning in the dex.
  let spinWidth=Math.max(size.x,size.z)
  if(burrow||glider||snail||newt||otter||hare||relic||drake) {
    const point=new T.Vector3()
    rig.traverse(obj=>{
      if(!(obj instanceof T.Mesh))return
      const vertices=obj.geometry.getAttribute('position')
      for(let i=0;i<vertices.count;i++){
        point.fromBufferAttribute(vertices,i).applyMatrix4(obj.matrixWorld)
        spinWidth=Math.max(spinWidth,2*Math.hypot(point.x,point.z))
      }
    })
  }
  const phase=id.charCodeAt(0)*.68
  function pose(t:number, motion:Motion, p:number){
    const q=Math.sin(Math.PI*p)
    const move=motion==='attack'||motion==='special'?q:0
    const hurt=motion==='hit'?q:0
    const cover=motion==='guard'?q:0
    const arrival=motion==='swap'?Math.sin(Math.max(0,p-.3)/.7*Math.PI):0
    const pace=motion==='walk'?1:move
    const breathe=Math.sin(t*3.3+phase)
    const blink=Math.max(0,1-Math.abs(((t+.182*phase)%3.4)-1.5)*14)
    eyes.scale.y=1-.92*Math.max(blink,hurt)
    rig.rotation.x=.045*breathe+.22*move-.18*hurt+.18*cover
    rig.scale.y=1+.019*breathe-.119*cover-.084*hurt-.082*arrival
    rig.position.y=-box.min.y+(water||flying||glow||jelly||sprite?.156+.064*Math.sin(t*4.7):0)+
      (motion==='win'?.224*Math.abs(Math.sin(2*p*Math.PI)):.069*move)+pace*Math.abs(.053*Math.sin(t*9))
    head.rotation.set(.041*Math.sin(2*t)+.19*move+.16*cover-.122*arrival,.144*Math.sin(t*1.5+phase),-.052*Math.sin(t*1.7))
    legs.forEach((g,i)=>{g.rotation.x=(i%2?1:-1)*.436*Math.sin(t*9)*pace})
    tail.rotation.y=(water?.349:.214)*Math.sin(t*(water?5.4:3.9))
    tail.rotation.x=.154*Math.sin(t*3.2)+.22*move
    if(drake||relic){
      rig.rotation.x*=.654
      head.rotation.x*=.661
      if(drake){
        tail.rotation.y=.237*breathe+.25*pace
        tail.rotation.x=.124*breathe
        if(mature)rig.position.y+=.068+.06*breathe
      }else rig.rotation.z=.032*breathe
    }else if(sprite||owl){
      rig.rotation.x*=.579
      if(sprite)rig.rotation.z=.086*breathe-.1*cover
      else {
        head.rotation.y*=1.785
        // Stage feeds t=0 for reduced motion. Never accumulate frame deltas.
        if(moonOrbit)moonOrbit.rotation.y=.42+t*.52
      }
    }else if(hare||otter){
      rig.rotation.x*=.47
      if(hare)rig.position.y+=.137*Math.abs(Math.sin(t*8))*pace+.038*Math.max(0,breathe)
      else rig.rotation.z=.051*breathe
      tail.rotation.y=.273*Math.sin(t*3.11)+.338*move
      head.rotation.z*=1.279
    }else if(seal||newt){
      tail.rotation.y=(newt?.486:.366)*Math.sin(t*3.223)-.281*move
      tail.rotation.x=.093*breathe-.16*move
      if(newt)rig.rotation.x*=.645
      if(seal)rig.rotation.z=.048*breathe
    }
    if(snail){
      tail.rotation.y=0
      tail.rotation.x=.035*breathe
      rig.position.x=.037*pace*Math.sin(9*t+phase)
      head.position.y=.67+.047*breathe-.085*cover
    }
    if(glider){
      tail.rotation.y=.352*breathe-.383*move
      tail.rotation.x=.055*Math.cos(t*2.1)+.189*cover
    }
    if(jelly){
      tail.rotation.z=.346*Math.sin(t*4)+.682*move
      head.scale.set(1+.041*breathe,1-.054*breathe,1+.041*breathe)
    }
    if(lantern)lantern.emissiveIntensity=.46+.29*Math.sin(t*4.1)+.6*move
    if(fungus)rig.position.x=.039*breathe+.091*pace*Math.sin(8*t)
    wings.forEach((g,i)=>{
      const s=sides[i]
      if(drake||relic){
        g.rotation.z=drake?s*(.092*breathe+.141*move-.266*cover):0
        g.rotation.y=drake?s*(.193*Math.sin(t*4.3)+.372*move):0
        g.rotation.x=relic?.33*s*pace*Math.sin(9*t):0
        return
      }
      if(sprite||owl){
        g.rotation.z=s*(sprite?.124*breathe-.45*cover+.213*move:.106*breathe+.679*move-.22*cover)
        g.rotation.y=s*(sprite?.289+.371*Math.sin(t*6.407):.058*breathe-.467*cover)
        return
      }
      if(hare||otter){
        g.rotation.z=hare?s*(.277*breathe+.903*move-.351*cover):0
        g.rotation.x=hare?-.766*cover:-.047*breathe-.579*cover-.407*move
        return
      }
      if(seal||newt){
        g.rotation.z=s*(seal?.409*breathe+.841*move-.344*cover:.051*breathe)
        g.rotation.x=newt?-s*.449*pace*Math.sin(t*9):-.552*cover
        return
      }
      if(snail){
        g.rotation.x=t*.583+p*Math.PI*2*(motion==='attack'||motion==='special'?1:0)
        return
      }
      if(glider){
        g.rotation.z=s*(-.412+.146*breathe+.86*move-.404*cover+.54*arrival)
        g.rotation.y=-s*(.468*cover+.638*move)
        return
      }
      if(stone||burrow){
        g.rotation.x=(stone?.109:.054)*breathe-1.248*cover-.448*move
        g.rotation.y=s*((burrow?.32:.099)+.152*arrival-.316*cover)
        g.rotation.z=s*(.166*move-.044*breathe+.143*arrival)
        g.position.z=(stone?.027:.106)+.187*move+.103*cover
        return
      }
      if(jelly){
        g.rotation.z=s*(.217*Math.sin(4.1*t)+1.019*move-.097*cover)
        g.rotation.x=.167*breathe
        return
      }
      if(bird){
        g.rotation.z=s*(.081*breathe+.893*move+.529*pace)
        g.rotation.y=-s*(.131*breathe+.682*cover)
        return
      }
      if(arrival>0){g.rotation.z=s*arrival*.558;return}
      if(fungus){
        g.rotation.y=-s*.148*breathe
        g.rotation.z=-s*(.285*Math.sin(3*t+i)+.912*move+.518*cover)
        return
      }
      if(glow){
        g.rotation.y=s*(.273+.28*Math.sin(t*(mature?6:14)))
        g.rotation.z=s*(.066*breathe+.278*move)
        return
      }
      g.rotation.y=s*(flying?.36+.372*Math.sin(10*t):fire?.18*breathe-.65*move:.062*breathe)
      g.rotation.z=s*(water?.244*Math.sin(4*t):fire?.121*breathe+.304*move:.053*breathe)
    })
    material.emissive.set(motion==='hit'?'#ff3c23':forms[id][0]).multiplyScalar(hurt*.42+move*.152+arrival*.233)
  }
  const source=drake?pivot(head,0,-.133,.67):relic?pivot(head,0,-.099,.586):sprite?pivot(head,0,.663,.108):owl?pivot(torso,0,.417,.47):otter?pivot(wings[1],-.367,-.143,.612):hare?pivot(head,0,.514,.037):seal?pivot(head,0,.613,.084):newt?(mature?pivot(torso,0,1.414,-.269):pivot(tail,0,.665,-.641)):
    glider?pivot(head,.377,-.136,.35):snail?pivot(head,.389,.55,.114):stone?pivot(head,0,.433,.118):burrow?pivot(wings[1],.081,-.231,mature?1.063:.631):fire?pivot(head,0,-.115,.649):forest?pivot(head,0,.337,.165):
    water?pivot(head,0,-.113,.53):glow?pivot(torso,0,.43,.285):
    jelly?pivot(tail,0,-.183,.128):bird?pivot(head,0,-.051,.721):
    fungus?pivot(wings[1],.035,.164,.124):pivot(head,0,-.151,.459)
  const awaken=(visible:boolean)=>{for(const g of highlights)g.visible=visible}
  // The outdoor observation lens can close the wings and dim the abdomen
  // independently, without changing normal idle, dex or combat clips.
  function displayField(open:number,light:number){
    if(flying||glow)wings.forEach((g,i)=>{
      g.rotation.y=sides[i]*(1-open)*(flying?1.477:1.12)
    })
    if(lantern){
      lantern.color.setScalar(.039+.961*light)
      lantern.emissiveIntensity=light*1.42
    }
  }
  return {parent, pose, displayField, size, spinWidth, awaken, coilBody:glider||snail||newt||otter||relic||drake, mature, source, target:head, color:forms[id][0]}
}
