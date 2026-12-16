// Authoring rig for the Raimei fan and pendulum families. Coordinates are Y-up, +Z faces camera.
// Run from the repository root. This file is not imported by the game.
import * as T from 'three'
import {Document, NodeIO} from '@gltf-transform/core'
import {dedup} from '@gltf-transform/functions'
import {mkdir} from 'node:fs/promises'
const dir='public/models/gakuro-monsters'
await mkdir(dir,{recursive:true})
const v=p=>new T.Vector3(...p), tau=Math.PI*2, {sin,cos}=Math, S=[-1,1]
const yaw=(x=0,y=0,z=0)=>new T.Quaternion().setFromEuler(new T.Euler(x,y,z))
const io=new NodeIO()
for (const id of ['twinfin','layerbee','pendhorn','tiltguard']) {
  const insect=id==='twinfin'||id==='layerbee', adult=id==='layerbee'||id==='tiltguard'
  const doc=new Document(), buf=doc.createBuffer(), scene=doc.createScene(id)
  const mesh=doc.createMesh(id), skin=doc.createSkin('SenseJoints')
  const pos=[], normal=[], tint=[], joints=[], weights=[], idx=[], inv=[], bounds=new T.Box3()
  const origin=doc.createNode('SenseRig')
  scene.addChild(origin).addChild(doc.createNode('Actor').setSkin(skin).setMesh(mesh))
  const access=(type,array,normalized=false)=>doc.createAccessor().setType(type).setArray(array).setBuffer(buf).setNormalized(normalized)
  const bones=[]
  function bone(name,p=[0,0,0],parent){
    const node=doc.createNode(name), root=parent?.node||origin
    const loc=v(p).sub(v(parent?.p??[0,0,0])).toArray()
    root.addChild(node.setTranslation(loc))
    const n=bones.length, b={node,n,p,loc,name}; bones.push(b)
    skin.addJoint(node); inv.push(...new T.Matrix4().makeTranslation(...p).invert().toArray())
    return b
  }
  function anchor(name,p,parent){parent.node.addChild(doc.createNode(name).setTranslation(v(p).sub(v(parent.p)).toArray()))}
  const root=bone('Current'), body=bone('Backbone',[0,insect?.53:.73,0],root)
  function put(b,geo,col,light=col){
    const offset=pos.length/3, c=new T.Color(col), e=new T.Color(light)
    geo.computeBoundingBox()
    const {min,max}=geo.boundingBox, dy=Math.max(.00001,max.y-min.y)
    const P=geo.attributes.position,N=geo.attributes.normal
    for(let i=0;i<P.count;i++){
      const a=new T.Vector3().fromBufferAttribute(P,i), n=new T.Vector3().fromBufferAttribute(N,i).normalize()
      bounds.expandByPoint(a);pos.push(...a.toArray());normal.push(...n.toArray())
      const k=(a.y-min.y)/dy
      const color=c.clone().lerp(e,k).multiplyScalar(.78+.22*k)
      tint.push(...color.toArray().map(x=>Math.min(255,Math.round(x*255))))
      joints.push(b.n,0,0,0);weights.push(255,0,0,0)
    }
    if(geo.index)for(const i of geo.index.array)idx.push(offset+i)
    else for(let i=0;i<P.count;i++)idx.push(offset+i)
    geo.dispose()
  }
  function oval(b,col,p,r,light=col,angles=[],n=10,h=7){
    const g=new T.SphereGeometry(1,n,h)
    g.scale(...r).applyQuaternion(yaw(...angles)).translate(...p)
    put(b,g,col,light)
  }
  function thread(b,col,path,r,light=col,count=9,edges=5){
    const curve=new T.CatmullRomCurve3(path.map(v))
    put(b,new T.TubeGeometry(curve,count,r,edges,false),col,light)
  }
  function pod(b,col,a,z,r,light=col){
    const dir=v(z).sub(v(a)), middle=v(z).add(v(a)).multiplyScalar(.5)
    const g=new T.SphereGeometry(1,8,5).scale(r,dir.length()*.56,r)
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),dir.normalize())).translate(...middle.toArray())
    put(b,g,col,light)
  }
  const cream='#fff2da', copper='#be5939', wine='#631f49', eye='#541638'
  const y=insect?(adult?.99:.51):(adult?.63:.54), z=insect?.14:adult?.48:.185
  const head=bone('Face',[0,y,z-.16],body), eyes=bone('Blink',[0,y,z],head)
  const appendages=[], feet=[], sensors=[]
  anchor('FX_Action',[0,y,z+.37],head)
  anchor('FX_Hit',[0,y,0],body)

  // Spindle profile with a rounded base and a pointed tip; no textures.
  function drop(b,col,light,p,r){
    const g=new T.SphereGeometry(1,16,11), a=g.attributes.position
    for(let i=0;i<a.count;i++){
      const h=a.getY(i), k=(1-.33*h-.25*h*h*h)
      a.setXYZ(i,k*a.getX(i),h+.13*h*h*h,k*a.getZ(i))
    }
    g.scale(...r).translate(...p).computeVertexNormals()
    put(b,g,col,light)
  }
  drop(head,insect?'#e9b986':'#262548',insect?'#fff8e9':'#675b85',[0,y,z],[.235,.257,.225])
  for(const s of S){
    oval(eyes,'#3e1331',[s*.119,y-.035,z+.197],[.046,.069,.027],'#af3154',[.1,s*.44,0])
    oval(eyes,'#fffbf1',[s*.125-.007,y-.008,z+.221],[.015,.021,.01],cream,[],7,5)
    oval(eyes,'#f06696',[s*.129,y-.071,z+.217],[.016,.012,.007],undefined,[],6,4)
  }
  thread(head,insect?eye:'#fff3cf',[[-.046,y-.088,z+.225],[0,y-.11,z+.22],[.046,y-.088,z+.225]],.0074)
  if(insect){
    // Fan blades are sculpted as a single pleated, scalloped shell per layer.
    // Independent shoulder axes let them meet *in front* of one another.
    for(const s of S){
      const pivot=[.253*s,y-.005,-.036]
      const wing=bone('Fan'+s,pivot,body)
      appendages.push([wing,s])
      const angle=adult?.78:.079
      sensors.push({bone:wing,turn:f=>f===3?s*(1.673-angle):0,depth:f=>f===3?.154*s:0})
      oval(body,wine,pivot,[.095,.108,.143],'#bd7490')
      for(let j=0;j<(adult?3:1);j++){
        const len=adult?1.238-.254*j:.953, aperture=adult?.519:.544
        const g=new T.BufferGeometry(), p=[], ix=[], steps=5, n=36
        const pt=(i,t,face)=>{
          const theta=i*aperture+angle, lobe=Math.abs(cos(i*3*Math.PI))
          const radius=t*len*(1-.153*i*i+.048*lobe)
          return [pivot[0]+s*radius*cos(theta),pivot[1]+radius*sin(theta),pivot[2]+.063*j+
            face*(.012+.023*sin(t*Math.PI))+.034*lobe*t-.042*i*i*t]
        }
        for(const d of [1,-1]){
          const start=p.length/3
          for(let k=0;k<=steps;k++)for(let i=0;i<=n;i++){
            p.push(...pt(i*2/n-1,.022+.978*k/steps,d))
            if(!i||!k)continue
            const a=start+k*(n+1)+i,b=a-1,c=a-n-1,e=c-1
            if(d===s)ix.push(e,b,a,e,a,c)
            else ix.push(e,a,b,e,c,a)
          }
        }
        const side=(steps+1)*(n+1)
        const rim=(a,b)=>ix.push(a,b,a+side,a+side,b,b+side)
        for(let i=0;i<n;i++){rim(i+1,i);rim(side-i-2,side-i-1)}
        for(let k=0;k<steps;k++){
          const a=k*(n+1)
          rim(a,a+n+1);rim(a+2*n+1,a+n)
        }
        g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(ix);g.computeVertexNormals()
        const [base,tip]=adult?[['#783256','#ffddcf'],['#953453','#fb928f'],['#571941','#d9587d']][j]:['#873058','#ff9a8c']
        put(wing,g,base,tip)
        const rimline=Array.from({length:19},(_,i)=>pt(i/9-1,1,1))
        thread(wing,'#ad4e5f',rimline,.011,cream,20,4)
        if(!adult||j===2)for(let k=-2;k<=2;k++){
          thread(wing,wine,[.077,.42,.83,.974].map(t=>pt(k/3,t,1)),.009,'#ffcebb',5,4)
        }
      }
      if(!adult){
        oval(body,wine,[s*.073,.114,.033],[.067,.075,.093],'#a14762')
      }else for(let j=0;j<3;j++){
        const leg=bone('Leg'+s+'_'+j,[s*.145,.68-j*.178,0],body)
        feet.push([leg,s*(j%2?1:-1)])
        const h=.71-.18*j, x=.371-.043*j
        thread(leg,'#3e1d3c',[leg.p,[s*x,h,.04],[s*(x+.06),h-.115,.122],[s*(x+.074),h-.223,.131]],.037,'#ae5166',9,6)
        oval(leg,'#862949',[s*x,h,.04],[.049,.048,.054],'#ffb583',[],7,4)
      }
    }
    for(let i=0;i<(adult?5:2);i++){
      const r=.216-.026*i
      oval(body,'#451534',[0,y-.17-.145*i,0],[r,.20,r],'#aa536d')
    }
    if(adult)for(let i=0;i<9;i++){
      const phi=i*tau/9
      oval(body,wine,[.291*sin(phi),.773,.235*cos(phi)],[.111,.102,.105],'#b6617e',[],8,5)
    }
  }else{
    // The teardrops hang on left/right pivots; each shoulder plate can open
    // on its own, without moving the opposite weight or rolling the body.
    const indigo='#262340'
    if(adult){
      oval(body,indigo,[0,.627,-.068],[.829,.475,.678],'#514066',[],14,8)
      drop(body,'#8d302a','#ffc483',[0,y,.398],[.355,.371,.25])
      for(let j=0;j<3;j++)oval(body,copper,[0,1.055-j*.047,-.367+j*.32],[.351,.113,.278],'#ffb889')
    }else{
      oval(body,indigo,[0,.297,0],[.29,.259,.232],'#6a537c')
      drop(body,'#872e2d','#ef8650',[0,.582,.078],[.272,.311,.221])
    }
    for(const s of S){
      const x=adult?1.059:.773, h=adult?1.153:1.72
      const hook=adult?[[.398*s,.893,.119],[.63*s,1.115,.137],[.828*s,1.28,.152],[1.009*s,1.271,.149],[x*s,h,.149]]:
        [[.143*s,.619,0],[.187*s,1.214,0],[.271*s,1.707,0],[.471*s,1.94,0],[.69*s,1.924,0],[x*s,h,0]]
      thread(body,'#873029',hook,adult?.071:.052,'#ff9461',24,9)
      thread(body,'#d55c3b',hook.map(([u,b,c])=>[u,b,c+(adult?.065:.046)]),.011,'#ffd798',21,5)
      const joint=bone('Swing'+s,hook.at(-1),body)
      sensors.push({bone:joint,turn:f=>f===(s<0?1:2)?s*.849:0})
      appendages.push([joint,s])
      const tip=adult?.36:.432, a=hook.at(-1)[2]
      oval(joint,'#893b22',joint.p,[.068,.065,.064],'#ffc278')
      pod(joint,'#ae5032',joint.p,[x*s,h-tip+.065,a],.025,'#ffd19b')
      drop(joint,'#268588','#e4ffe7',[x*s,h-tip,a],[.144,.219,.14])
      oval(joint,copper,[x*s,h-tip+.175,a],[.09,.04,.089],'#ffd6a2')
      oval(joint,'#e1ffef',[x*s-.034,h-tip+.053,a+.106],[.029,.047,.017],'#fffdf4',[],8,5)
      if(adult){
        const lid=bone('Scute'+s,[s*.172,.953,.176],body)
        sensors.push({bone:lid,turn:f=>f===(s<0?1:2)?s*.92:0})
        appendages.push([lid,s])
        for(let j=0;j<3;j++){
          const size=.351-.065*j
          oval(lid,'#932f27',[s*(.471-j*.025),.83+.067*j,.312+.061*j],[size,.102,.214],'#ffab71',[0,.052,-s*.37],11,6)
        }
      }
      for(let i=0;i<(adult?2:1);i++){
        const u=s*(adult?.458+i*.251:.143), z=adult?.3-i*.58:0
        const foot=bone('Foot'+s+'_'+i,[u,adult?.548:.236,z],body)
        feet.push([foot,s*(i?-1:1)])
        oval(foot,indigo,[u,adult?.329:.142,z],[adult?.158:.097,adult?.314:.131,adult?.179:.119],'#57446e',[0,0,s*.103],9,6)
        if(adult)for(let d=-1;d<=1;d++){
          oval(foot,'#bf7454',[u+d*.076,.085,z+.115],[.058,.084,.088],cream,[],7,4)
        }
      }
    }
  }
  if(pos.length/3>=65536)throw Error('Exceeded 16-bit index limit')
  const material=doc.createMaterial('Soft nacre').setDoubleSided(true).setRoughnessFactor(.72).setMetallicFactor(0)
  const prim=doc.createPrimitive().setMaterial(material)
    .setAttribute('POSITION',access('VEC3',new Float32Array(pos)))
    .setAttribute('NORMAL',access('VEC3',new Float32Array(normal)))
    .setAttribute('COLOR_0',access('VEC3',new Uint8Array(tint),true))
    .setAttribute('JOINTS_0',access('VEC4',new Uint8Array(joints)))
    .setAttribute('WEIGHTS_0',access('VEC4',new Uint8Array(weights),true))
    .setIndices(access('SCALAR',new Uint16Array(idx)))
  mesh.addPrimitive(prim)
  skin.setInverseBindMatrices(access('MAT4',new Float32Array(inv)))
  for(const [name,duration] of Object.entries({idle:2.8,walk:.79,attack:.79,special:.79,guard:.79,hit:.79,win:1.44,capture:1.18,evolve:1.43,swap:.717})){
    const clip=doc.createAnimation(name), times=Array.from({length:13},(_,i)=>i/12)
    const input=access('SCALAR',new Float32Array(times.map(t=>t*duration)))
    function channel(b,path,fn){
      const output=access(path==='rotation'?'VEC4':'VEC3',new Float32Array(times.flatMap(t=>fn(t,sin(Math.PI*t),sin(t*tau)))))
      const sampler=doc.createAnimationSampler().setInput(input).setOutput(output)
      clip.addSampler(sampler).addChannel(doc.createAnimationChannel().setSampler(sampler).setTargetPath(path).setTargetNode(b.node))
    }
    const walking=name==='walk', jumping=name==='win'||name==='evolve', guard=name==='guard', strike=name==='attack'||name==='special'
    const agility=walking?2:1
    channel(root,'translation',(t,f,q)=>[0,guard?-.063*f:jumping?.23*f:walking?.07*Math.abs(sin(t*tau*2)):.028*(1-cos(t*tau)),strike?.245*f:name==='hit'?-.188*f:0])
    channel(body,'rotation',(t,f,q)=>yaw(strike?.38*q:guard?.31*f:name==='hit'?-.34*f:.038*q,name==='swap'?f*.7:jumping?.51*q:.052*q,name==='capture'?.143*sin(t*tau*3):name==='special'?-.24*q:.034*q).toArray())
    channel(head,'rotation',(t,f,q)=>yaw(-.086*q,.09*q,guard?.22*f:-.05*q).toArray())
    channel(eyes,'scale',(t,f)=>[1,guard||name==='hit'?1-.91*f:t===.75?.11:1,1])
    for(const [b,s] of appendages){
      channel(b,'rotation',(t,f,q)=>yaw(.051*q,s*(b.name.startsWith('Fan')?.12*agility:.038)*sin(t*tau*agility),s*(guard?.171*f:.079*q)).toArray())
    }
    for(const [b,s] of feet){
      channel(b,'rotation',(t,f,q)=>yaw(s*(walking?.58:.082)*sin(t*tau*agility),0,s*(jumping?.25*f:.061*q)).toArray())
    }
  }
  // One step per observation, not an interpolated transition. The last key
  // closes the loop so the stage selects exact frames with duration * i / 4.
  const sense=doc.createAnimation('study')
  const frames=[0,1,2,3,0], ticks=access('SCALAR',new Float32Array([0,1,2,3,4]))
  for(const {bone:b,turn,depth} of sensors){
    const add=(path,type,data)=>{
      const sampler=doc.createAnimationSampler().setInput(ticks).setInterpolation('STEP').setOutput(access(type,new Float32Array(data)))
      sense.addSampler(sampler).addChannel(doc.createAnimationChannel().setSampler(sampler).setTargetPath(path).setTargetNode(b.node))
    }
    add('rotation','VEC4',frames.flatMap(f=>yaw(0,0,turn(f)).toArray()))
    if(depth)add('translation','VEC3',frames.flatMap(f=>[b.loc[0],b.loc[1],b.loc[2]+depth(f)]))
  }

  await doc.transform(dedup())
  await io.write(dir+'/'+id+'.glb',doc)
  console.log(id, 'triangles',idx.length/3, 'joints',bones.length, 'bounds',bounds.min.toArray(),bounds.max.toArray(),bounds.getSize(v([0,0,0])).toArray())
}
