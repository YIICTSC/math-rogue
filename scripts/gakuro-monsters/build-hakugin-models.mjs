// Authoring rig for the Hakugin snowshoe family. Coordinates are Y-up, +Z faces camera.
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
for (const id of ['sledbug','fanfoot']) {
  const adult=id==='fanfoot'
  const doc=new Document(), buf=doc.createBuffer(), scene=doc.createScene(id)
  const mesh=doc.createMesh(id), skin=doc.createSkin('SledJoints')
  const pos=[], normal=[], tint=[], joints=[], weights=[], idx=[], inv=[], bounds=new T.Box3()
  const origin=doc.createNode('SledRig')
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
  const root=bone('Current'), body=bone('Backbone',[0,.51,0],root)
  function put(b,geo,col,light=col){
    const offset=pos.length/3, c=new T.Color(col), e=new T.Color(light)
    if(b.turn)geo.translate(...v(b.p).negate().toArray()).rotateY(b.turn).translate(...b.p)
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
  const gold='#ffc144', cream='#fff3c1', hull='#7f3528', rust='#c6652f', ink='#471f2e'
  const head=bone('Mask',[0,.61,.36],body), eyes=bone('Blink',[0,.62,.58],head)
  const shell=bone('Snowboat',[0,.84,0],body), appendages=[], feet=[], toes=[]
  anchor('FX_Action',[0,.61,.83],head)
  anchor('FX_Hit',[0,.84,0],body)
  // Swept hollow shell. Distinct lip, inlay and underside, open above.
  const length=adult?1.26:1.14
  const taper=u=>Math.sqrt(Math.max(0,1-u*u))
  const hullAt=(u,t)=>{
    const span=taper(u)
    const y=1.18+.48*Math.pow(u,4)
    return [length*u,y-.397*Math.sin(t)*span,.488*span*Math.cos(t)]
  }
  function surface(b,col,top,n,m,fn){
    const p=[],f=[]
    for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){
      p.push(...fn(i/n,j/m))
      const k=i*(m+1)+j
      if(i<n&&j<m)f.push(k,k+1,k+m+2,k,k+m+2,k+m+1)
    }
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(p,3))
    g.setIndex(f);g.computeVertexNormals()
    put(b,g,col,top)
  }
  surface(shell,'#713324','#b55830',22,9,(i,j)=>hullAt(2*i-1,Math.PI*j))
  surface(shell,'#245751','#61ae92',22,8,(i,j)=>{
    const [x,y,z]=hullAt(2*i-1,Math.PI*(1-j))
    return [x,y+.092*taper(2*i-1),z*.953]
  })
  for(const s of S){
    thread(shell,rust,Array.from({length:21},(_,i)=>hullAt(i/10-1,s<0?Math.PI:0)),.039,gold,22,6)
    for(const u of [.42,.78]){
      thread(shell,'#7e271b',Array.from({length:13},(_,i)=>{
        const [x,y,z]=hullAt(s*(u-.154*sin(i/12*Math.PI)),i/12*Math.PI)
        return [x,y-.005,z*1.007]
      }),.019,u>.7?'#ed903c':'#ffbe55',13,5)
    }
  }
  oval(body,'#733c27',[0,.52,0],[.541,.328,.474],'#ffc56c',[],16,10)
  oval(head,hull,[0,.602,.478],[.359,.288,.263],rust,[],16,9)
  oval(head,'#ffbd63',[0,.539,.645],[.276,.17,.137],cream,[],16,8)
  for(const s of S){
    oval(head,'#f6a445',[s*.119,.592,.643],[.158,.141,.125],cream,[0,.34*s,0])
    oval(eyes,ink,[.145*s,.586,.748],[.064,.079,.039],'#773f2c',[0,.31*s,0])
    oval(eyes,cream,[.146*s-.013,.616,.782],[.019,.022,.013],'#ffffff',[],6,4)
    oval(head,'#ffc24a',[s*.254,.526,.68],[.083,.039,.041],cream,[0,s*.7,s*.374],7,5)
    const feel=bone('Curl'+(s<0?'L':'R'),[s*.11,.73,.627],head)
    appendages.push([feel,s])
    const curl=[[s*.11,.738,.64],[s*.126,.852,.704],[s*.216,.982,.708],[s*.291,.929,.708],[s*.263,.861,.708],[s*.212,.885,.709]]
    thread(feel,hull,curl,.027,'#b25032',15,6)
    oval(feel,hull,curl.at(-1),[.031,.032,.029],gold,[],6,4)
  }
  thread(head,ink,[[-.066,.52,.772],[0,.492,.774],[.066,.52,.772]],.008,ink,6,4)
  // Six toes: their spread changes, not the dorsal shell or the payload.
  for(const s of S)for(let i=0;i<3;i++){
    const label=(s<0?'L':'R')+i
    const hip=[.36*s,.485,(i-1)*.258]
    const knee=[s*[.715,.881,.585][i],.408,[-.52,0,.556][i]]
    const ankle=[s*[.889,1.06,.538][i],.134,[-.79,.069,.868][i]]
    const leg=bone('Shin'+label,hip,body)
    feet.push([leg,s*(i===1?-1:1)])
    thread(leg,'#6d2a1d',[hip,knee,ankle],adult?.067:.047,'#cf673b',8,6)
    oval(leg,hull,knee,[.066,.065,.066],rust,[],6,4)
    oval(leg,hull,ankle,[.061,.066,.059],gold,[],6,4)
    const toe=bone('Snowshoe'+label,ankle,leg)
    toes.push(toe)
    const out= s*[2.39,1.54,.355][i]
    // Align each local X axis with the width of that foot, not world X.
    const w=adult?.407:.281,d=adult?.469:.385
    const pt=(u,t)=>{
      const a=(u-.5)*1.972, k=t*(.966+.034*cos((u*6+.5)*tau))
      return [ankle[0]+sin(a)*w*k,.024+.116*(1-t)**2+.009*cos(u*6*tau)*t,ankle[2]+cos(a)*d*k]
    }
    toe.node.setRotation(yaw(0,out).toArray())
    const inverse=new T.Matrix4().makeRotationY(-out).multiply(new T.Matrix4().makeTranslation(...v(ankle).negate().toArray()))
    inv.splice(toe.n*16,16,...inverse.toArray())
    toe.turn=out
    surface(toe,adult?'#0d605c':'#d77227',adult?'#e6ffbd':'#ffe68d',18,4,(u,t)=>pt(u,1-t))
    thread(toe,adult?'#71bf9c':rust,Array.from({length:19},(_,n)=>pt(n/18,1)),.012,cream,18,4)
    for(let j=1;j<=3;j++)thread(toe,adult?'#ffbb4b':'#bd5529',[0,.25,.5,.76,.925].map(t=>{
      const [x,y,z]=pt(j/4,t);return [x,y+.009,z]
    }),.009,gold,4,4)
  }

  if(pos.length/3>=65536)throw Error('Exceeded 16-bit index limit')
  const material=doc.createMaterial('Lacquer and jade').setDoubleSided(true).setRoughnessFactor(.72).setMetallicFactor(0)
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
    channel(body,'rotation',(t,f,q)=>yaw(strike?.24*q:guard?.197*f:name==='hit'?-.34*f:.038*q,name==='swap'?f*.7:jumping?.51*q:.052*q,name==='capture'?.143*sin(t*tau*3):name==='special'?-.24*q:.034*q).toArray())
    channel(head,'rotation',(t,f,q)=>yaw(-.086*q,.09*q,guard?.22*f:-.05*q).toArray())
    channel(eyes,'scale',(t,f)=>[1,guard||name==='hit'?1-.91*f:t===.75?.11:1,1])
    for(const [b,s] of appendages){
      channel(b,'rotation',(t,f,q)=>yaw(.09*q,s*.06*q,s*(guard?.218*f:.12*q)).toArray())
    }
    for(const [b,s] of feet){
      channel(b,'rotation',(t,f,q)=>yaw(s*(walking?.23:.013)*sin(t*tau*agility),0,s*(jumping?.23*f:.011*q)).toArray())
    }
    channel(shell,'rotation',(t,f,q)=>yaw(-.075*q,.067*q,jumping?.19*q:.017*q).toArray())
    for(const b of toes)channel(b,'scale',(t,f)=>[adult?1:guard?.298+.63*f:.298,1,adult?1:.72])
  }
  // The snowboat stays empty. The separate activity supplies the payload.
  // Scale only the local width of each foot, proportional to the area.
  const study=doc.createAnimation('study')
  const ticks=access('SCALAR',new Float32Array([0,1,2,3,4]))
  const spread=access('VEC3',new Float32Array([2,3,6,4,2].flatMap(a=>[a/6,1,1])))
  const curve=doc.createAnimationSampler().setInput(ticks).setInterpolation('STEP').setOutput(spread)
  study.addSampler(curve)
  for(const b of toes)study.addChannel(doc.createAnimationChannel().setSampler(curve).setTargetPath('scale').setTargetNode(b.node))
  for(const a of doc.getRoot().listAccessors())if(!Number.isInteger(a.getCount()))throw Error("Invalid accessor length")
  await doc.transform(dedup())
  await io.write(dir+'/'+id+'.glb',doc)
  console.log(id, 'triangles',idx.length/3, 'joints',bones.length, 'bounds',bounds.min.toArray(),bounds.max.toArray(),bounds.getSize(v([0,0,0])).toArray())
}
