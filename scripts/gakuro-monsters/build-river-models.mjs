// Authoring rig for the two Mikagami stream families. Coordinates are Y-up, +Z faces camera.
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
for (const id of ['caddis','weaver','rootlet','reedveil']) {
  const insect=id==='caddis'||id==='weaver', adult=id==='weaver'||id==='reedveil'
  const doc=new Document(), buf=doc.createBuffer(), scene=doc.createScene(id)
  const mesh=doc.createMesh(id), skin=doc.createSkin('StreamJoints')
  const pos=[], normal=[], tint=[], joints=[], weights=[], idx=[], inv=[], bounds=new T.Box3()
  const origin=doc.createNode('RiverRig')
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
      const plant=!insect&&(b.name.startsWith('Blade')||b.name.startsWith('Root'))
      const color=c.clone().lerp(e,plant?k**2.6:k).multiplyScalar(.78+.22*k)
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
  // Closed, arched leaf/wing with a central fold. Rail function is reused by its veins.
  function frond(b,col,light,rail,cross,w,depth){
    const g=new T.BufferGeometry(), p=[],ix=[],steps=12, sides=10
    const at=(t,u=0,d=1)=>{
      const centre=rail(t), profile=Math.pow(Math.max(0,sin(Math.PI*t)),.69)
      return centre.map((x,i)=>x+cross[i]*w*profile*u+(i===2?depth*profile*(d-.63*u*u):0))
    }
    for(let j=0;j<=steps;j++)for(let i=0;i<sides;i++){
      const t=.001+.998*j/steps, a=i*tau/sides
      p.push(...at(t,cos(a),sin(a)))
      if(j){const cur=j*sides+i, nx=j*sides+(i+1)%sides
        ix.push(cur-sides,cur,nx,nx,nx-sides,cur-sides)}
    }
    g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(ix);g.computeVertexNormals()
    put(b,g,col,light)
    return at
  }
  const y=insect?(adult?.72:.42):(adult?1.18:.93), z=insect?(adult?.66:.855):.12
  const head=bone('Face',[0,y,z-.16],body), eyes=bone('Blink',[0,y,z],head)
  anchor('FX_Action',[0,y,z+.34],head)
  anchor('FX_Hit',[0,y,0],body)
  const cream='#ffefb4', bronze='#8a4422', dark='#351b1c', ink='#2f2030'
  const appendages=[], feet=[]
  const H=insect&&!adult?.295:.264
  oval(head,insect?'#e67919':'#8fb737',[0,y,z],[H*1.1,H,H],insect?'#ffd45b':'#fff5ad',[],20,12)
  for(const s of S){
    const a=[-.1,s*.43,-s*.22]
    oval(eyes,ink,[s*H*.47,y+H*.05,z+H*.87],[.046,.077,.031],dark,a)
    oval(eyes,'#fffdeb',[s*H*.51-.008,y+.042,z+H*.96],[.016,.021,.014],undefined,a,7,5)
    oval(head,insect?'#f88412':'#ff7c32',[s*H*.68,y-.064,z+H*.70],[.045,.033,.019],'#ffae5c',[0,.72*s,0],8,5)
  }
  if(insect){
    oval(head,ink,[0,y-.078,z+H*.955],[.058,.039,.015],undefined,[.25,0,0])
    oval(head,'#fa7173',[0,y-.092,z+H*1.001],[.038,.02,.009])
  }else thread(head,dark,[[-.041,y-.047,z+.256],[0,y-.063,z+.257],[.041,y-.047,z+.256]],.007)
  if(insect){
    // Stones are set along a narrowing case; the two silk turns are continuous.
    const back=bone('Case',[0,y,.37],body)
    const R=adult?.222:.406, len=adult?1.31:1.71
    const ring=(t,a,offset=0)=>{
      const r=R*(1-.67*t)+offset
      return [sin(a)*r,(adult?.605:.575)-t*(adult?.31:.09)+cos(a)*r,(adult?.31:.602)-t*len]
    }
    for(let k=0;k<5;k++){
      const t=k/4
      const r=R*(1-.67*t)
      const p=ring(t,0,-r)
      oval(back,'#463135',p,[r,r,.30],'#6b4a39',[],9,5)
      for(let j=0;j<7;j++){
        const a=j*tau/7+k*.41
        const c=['#8091a6','#d7c9b1','#bd6938','#756966','#a8b9c9','#af7c55','#5b697e'][(j+k*3)%7]
        oval(back,'#513c38',ring(t,a),[.53*r,.31*r,.29-.15*t],c,[0,.25*sin(a),-a],7,5)
      }
    }
    const wrap=Array.from({length:67},(_,i)=>ring(.035+i/69,(i/66*3.25+.55)*tau,.305*R*(1-i/112)))
    thread(back,'#e0b678',wrap,R*.092,'#fffde3',87,6)
    oval(body,'#733c20',[0,y-.062,.41],[.249,.215,.392],'#c27831')
    for(const s of S){
      const feeler=bone('Antenna'+s,[s*.08,y+.17,z+.1],head)
      appendages.push([feeler,s])
      const line=adult?[[.08*s,.89,.78],[.15*s,1.21,.96],[.32*s,1.50,.90],[.44*s,1.47,.73],[.41*s,1.40,.67]]:[[.08*s,.605,1.02],[.165*s,.743,1.195],[.297*s,.737,1.255]]
      thread(feeler,bronze,line,.021,'#ffc858',15,6)
      oval(feeler,'#a1531d',line.at(-1),[.026,.026,.026],undefined,[],6,4)
      if(adult){
        for(let j=-2;j<=2;j++){
          const a=j*.59, tip=[s*.372*cos(a),y+.338*sin(a),z-.181]
          pod(head,bronze,[s*.16*cos(a),y+.165*sin(a),z-.038],tip,.084,'#ffdb80')
          pod(body,'#ca8a35',[s*.153*cos(a),y-.17+.161*sin(a),.53],[s*.315*cos(a),y-.167+.307*sin(a),.36],.078,cream)
        }
        const wing=bone('Sail'+s,[.1*s,.69,.35],body)
        appendages.push([wing,s])
        const rail=t=>[s*(.124+.651*t),.712+1.403*t,.344-1.565*t]
        const at=frond(wing,'#ffe6a8','#69ddd2',rail,[.88,-s*.48,.23*s],.397,.056)
        for(const edge of [-.985,0,.985]){
          thread(wing,'#a4622b',Array.from({length:13},(_,i)=>at(i/12,edge,edge?.04:1)),.018,cream,19)
        }
        for(const d of S)for(let j=0;j<3;j++){
          const t=.085+j*.239, curve=[at(t,0),at(t+.085,d*.45,.9),at(t+.173,d,.05)]
          thread(wing,'#a66b3d',curve,.011,'#fffed4',6)
        }
        const inlay=t=>at(t*.66+.211,-s*.43,1.43)
        frond(wing,'#4dbbad','#078d88',inlay,[.88,-s*.48,.23*s],.102,.019)
      }
      for(let k=0;k<3;k++){
        const c=adult?.593-k*.227:.931-k*.34
        const pivot=[s*.133,adult?.505:.294,c],leg=bone('Leg'+s+'_'+k,pivot,body)
        feet.push([leg,s*(k%2?-1:1)])
        const knee=[s*(.32+k*.061),adult?.362:.164,c+.15-.148*k]
        const foot=[s*(.382+.106*k),.028,c+.173-.22*k]
        pod(leg,bronze,pivot,knee,adult?.068:.094,'#eb9e37')
        pod(leg,dark,knee,foot,adult?.044:.059,'#90421a')
      }
    }
  }else{
    // Root curtains bend from the crown with individual motion, not a single billboard.
    const crest=bone('Crown',[0,y-.18,0],body)
    appendages.push([crest,1])
    oval(crest,'#407032',[0,y+.057,-.091],[.338,.395,.279],'#b5d62d')
    const arc=adult?[-2,-1,0,1,2]:[0]
    for(const i of arc){
      const a=i*.582, sign=Math.sign(i), h=Math.abs(i)
      const rail=t=>adult?[sin(a)*1.417*t+.127*sign*sin(tau*t),y-.14+cos(a)*1.378*t+.081*sin(Math.PI*t*3),-.03-.221*t+.094*sin(tau*t)-.061*h]:[.362*t*t*t,y-.261+1.282*t-.178*Math.pow(t,8),-.073-.25*t]
      const leaf=bone('Blade'+i,rail(0),crest)
      appendages.push([leaf,sign||1])
      const at=frond(leaf,adult?'#046e58':'#477024',adult?'#d3e322':'#d5e819',rail,[cos(a),-sin(a),0],adult?.321:.437,.159)
      for(const d of [-.98,0,.98]){
        thread(leaf,'#93c54a',Array.from({length:14},(_,j)=>at(j/13,d,d?.12:1)),.012,'#fff593',17)
      }
      for(const d of S)for(const t of [.31,.54]){
        thread(leaf,'#5d9e3e',[at(t),at(t+.114,d*.47,.87),at(t+.25,d*.88,.46)],.007,'#fcf785',7)
      }
    }
    for(const s of S){
      const vine=[[s*.01,y-.37,.054],[s*.272,y-.146,.14],[s*.327,y+.057,.16],[s*.221,y+.324,.106],[s*.054+.099,y+.469,.234]]
      if(!adult&&s===-1)vine.push([.21,y+.663,.116],[.341,y+.786,-.138])
      thread(crest,'#548221',vine,.066,'#d9e943',18,8)
      thread(crest,'#7fb334',vine.map(([x,b,c])=>[x,b,c+.064]),.009,cream,17)
    }
    for(const s of (adult?[-1,0,1]:S)){
      const top=[.155*s,y-.174,0], foot=bone('Root'+s,top,body)
      feet.push([foot,s||-.79])
      if(adult){
        const rail=t=>[s*(.143+.726*t)+.083*sin(t*3.8*Math.PI+s),1.041-(s?.864:1.013)*t,.036+.107*cos(tau*t+s)]
        const at=frond(foot,'#0ba3a4',cream,rail,[-1,0,0],.174,.126)
        for(const d of [-.57,.32]){
          thread(foot,'#4dd8ce',Array.from({length:18},(_,j)=>at(.026+.926*j/17,d,.92)),.014,'#fff7d9',20)
        }
      }else{
        const end=[s*.316,s===1?.091:.227,s===1?0:.17]
        thread(foot,'#d8a455',[top,[.017*s,.473,.01],[s*.238,.325,.04],end],.091,'#fff6c1',15,9)
        oval(foot,'#c8924b',end,[.172,.091,.125],cream,[0,0,s<0?-.682:0])
        for(const j of S)oval(foot,'#deb15a',[end[0]+j*.093,end[1],end[2]+.065],[.08,.078,.077],cream)
      }
    }
  }
  if(pos.length/3>=65536)throw Error('Exceeded 16-bit index limit')
  const material=doc.createMaterial('River watercolour').setDoubleSided(true).setRoughnessFactor(.72).setMetallicFactor(0)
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
      channel(b,'rotation',(t,f,q)=>yaw(.051*q,s*(b.name.startsWith('Sail')?.225*agility:.038)*sin(t*tau*agility),s*(guard?.171*f:.079*q)).toArray())
    }
    for(const [b,s] of feet){
      channel(b,'rotation',(t,f,q)=>yaw(s*(walking?.58:.082)*sin(t*tau*agility),0,s*(jumping?.25*f:.061*q)).toArray())
    }
  }
  await doc.transform(dedup())
  await io.write(dir+'/'+id+'.glb',doc)
  console.log(id, 'triangles',idx.length/3, 'joints',bones.length, 'bounds',bounds.min.toArray(),bounds.max.toArray(),bounds.getSize(v([0,0,0])).toArray())
}
