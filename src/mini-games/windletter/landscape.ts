import {gates,detours,isSpring,routes,stamps,relays,caches,berries,ruins,nests,night,rain} from './island';
import {courier} from './courier';
import * as T from 'three';
import {height,ports,winds,type Pilot} from './island';

export function landscape(canvas:HTMLCanvasElement){
  const renderer=new T.WebGLRenderer({canvas,antialias:true});
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
  const scene=new T.Scene(), camera=new T.PerspectiveCamera(59,1,.1,450);
  scene.background=new T.Color('#88dafa');
  scene.fog=new T.FogExp2('#c4e9ef',.008);
  scene.add(new T.HemisphereLight(0xfffadc,0x8aa6bf,1.8));
  const light=new T.DirectionalLight(0xffedc7,2.1);
  light.position.set(-40,55,20);scene.add(light);
  const top=new T.PlaneGeometry(190,190,164,164).rotateX(-Math.PI/2);
  const pos=top.attributes.position,colors=[];
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),z=pos.getZ(i),y=height(x,z);
    pos.setY(i,y);
    const steep=Math.hypot(height(x+.5,z)-height(x-.5,z),height(x,z+.5)-height(x,z-.5));
    const col=new T.Color(y<1?'#f8d899':steep>.94?'#777b76':y>17?'#bfd755':'#75bf61');
    colors.push(...col.multiplyScalar(.92+.08*Math.sin(x*.8+z)).toArray());
  }
  top.setAttribute('color',new T.Float32BufferAttribute(colors,3));top.computeVertexNormals();
  scene.add(new T.Mesh(top,new T.MeshStandardMaterial({vertexColors:true,flatShading:true})));
  const mats=new Map<string,T.MeshStandardMaterial>();
  function part(parent:T.Object3D,geo:T.BufferGeometry,color:string,x:number,y:number,z:number){
    if(!mats.has(color))mats.set(color,new T.MeshStandardMaterial({color,flatShading:true}));
    const m=new T.Mesh(geo,mats.get(color)!);m.position.set(x,y,z);parent.add(m);return m;
  }
  const box=new T.BoxGeometry(),ball=new T.IcosahedronGeometry(1,1),cone=new T.ConeGeometry(1,1,7);
  part(scene,new T.PlaneGeometry(600,600).rotateX(-Math.PI/2),'#13b4be',0,0,0);
  let seed=32;
  const rand=()=> (seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296;
  function scatter(geo:T.BufferGeometry,color:string,count:number,place:(o:T.Object3D,i:number)=>void){
    const mesh=new T.InstancedMesh(geo,new T.MeshStandardMaterial({color,flatShading:true}),count);
    const obj=new T.Object3D();
    for(let i=0;i<count;i++){place(obj,i);obj.updateMatrix();mesh.setMatrixAt(i,obj.matrix);}
    scene.add(mesh);return mesh;
  }
  scatter(cone,'#4e88a2',46,(o,i)=>{
    o.position.set(137*Math.sin(i*2),0,137*Math.cos(i*2));o.scale.set(30,35+rand()*80,30);
  });
  const clouds=scatter(ball,'#ffffff',65,(o,i)=>{
    o.position.set(Math.sin(i*4)*93,36+rand()*10,Math.cos(i*4)*93);o.scale.set(9+rand()*15,2+rand()*3,8);
  });
  scatter(box,'#b7f8ed',700,o=>{o.position.set(rand()*220-110,.04,rand()*220-110);o.scale.set(.5+rand()*3,.03,.1);});
  const trees=Array.from({length:340},()=>[rand()*144-72,rand()*144-72,rand()+.65])
    .filter(([x,z])=>height(x,z)>2&&[...ports,...winds].every(([a,b])=>Math.hypot(x-a,z-b)>7));
  for(const [geo,color,h,r,y] of [[box,'#794d38',2,.4,.8],[cone,'#146b58',4,1.8,2.8],[cone,'#329451',3,1.35,4.2]] as const){
    scatter(geo,color,trees.length,(o,i)=>{
      const [x,z,k]=trees[i];o.position.set(x,height(x,z)+k*y,z);o.scale.set(r*k,h*k,r*k);
    });
  }
  for(const color of ['#ffe575','#fffbe8'])scatter(ball,color,1300,o=>{
    const x=rand()*130-65,z=rand()*130-65;o.position.set(x,Math.hypot(x,z-42)<5?-10:height(x,z)+.1,z);o.scale.setScalar(.08+rand()*.15);
  });
  const lamps=ports.map(([x,z],i)=>{
    const g=new T.Group();g.position.set(x,height(x,z),z);scene.add(g);
    part(g,new T.CylinderGeometry(.86,1.6,7,8),'#fff1cf',0,2,0);
    part(g,cone,i===3?'#0c4068':'#cf402d',0,7.5,0).scale.set(1.9,2,1.9);
    const beam=new T.Mesh(new T.CylinderGeometry(.1,.5,36,8),new T.MeshBasicMaterial({color:i===3?'#83ecff':'#ffce49',transparent:true,opacity:.68,depthWrite:false}));
    beam.position.y=24;g.add(beam);
    const lamp=part(g,ball,'#ffad24',0,6,0);lamp.scale.setScalar(1.25);
    return {beam,lamp,g};
  });
  const gusts=winds.map(([x,z])=>{
    const g=new T.Group();scene.add(g);g.position.set(x,height(x,z),z);
    for(let i=0;i<6;i++){
      const arc=part(g,new T.TorusGeometry(3,.056,4,28,4),'#a4ffff',0,0,0);
      arc.rotation.x=Math.PI/2;arc.rotation.z=i;
    }return g;
  });
  const fill=new T.DirectionalLight(0xffe3c9,1.32);fill.position.set(3,2,6);scene.add(fill);
  const offset=scene.children.length;
  const pose=courier(scene);
  const rider=scene.children.slice(offset);
  const fruit=berries.map(([x,z])=>{
    const g=new T.Group();scene.add(g);g.position.set(x,height(x,z),z);
    part(g,ball,'#347337',0,.56,0).scale.set(1,.81,1);
    for(const s of [-1,0,1])part(g,ball,'#ff402b',s*.55,1.45-.28*Math.abs(s),s*.32).scale.setScalar(.36);
    return g;
  });
  const shrines=ruins.map(([x,z])=>{
    const g=new T.Group();scene.add(g);g.position.set(x,height(x,z),z);
    for(const s of [-1,1])part(g,box,'#494970',s*2,1,0).scale.set(.77,6,.77);
    part(g,box,'#766f9c',0,4,0).scale.set(5,.65,1);
    const gem=part(g,new T.OctahedronGeometry(1),'#d54dff',0,2,0);
    gem.material=gem.material.clone();return gem;
  });
  const houses=relays.map(([x,z],i)=>{
    const g=new T.Group();scene.add(g);g.position.set(x,height(x,z),z);
    const roof=['#c55436','#297c98','#8863ac'][i];
    part(g,box,'#ffdb93',0,1,0).scale.set(3,3,3);
    part(g,cone,roof,0,3.5,0).scale.set(3,2,3);
    part(g,box,'#663840',0,1,1.52).scale.set(1,2,.14);
    for(const side of [-1,1])part(g,box,'#fffbaf',side,1.6,1.53).scale.set(.56,.68,.15);
    const flag=part(g,box,'#ffe18b',0,4.8,0);flag.scale.set(.12,2,.12);
    const cloth=part(g,box,roof,.75,5.4,0);cloth.scale.set(1.5,.8,.08);
    return cloth;
  });
  const parcels=caches.map(([x,z])=>{
    const g=new T.Group();scene.add(g);g.position.set(x,height(x,z)+1,z);
    part(g,box,'#d48233',0,0,0).scale.set(1.4,1,1);
    part(g,box,'#ffed96',0,0,0).scale.set(.24,1.04,1.04);
    part(g,box,'#ffed96',0,0,0).scale.set(1.44,.18,1.04);
    return g;
  });
  const sprites=nests.map((_,i)=>{
    const g=new T.Group();scene.add(g);
    const core=part(g,ball,i>6?'#267577':'#36254a',0,0,0);
    core.material=core.material.clone();
    for(const s of [-1,1]){
      part(g,ball,'#ffce53',s*.36,.13,.89).scale.set(.19,.24,.12);
      const horn=part(g,cone,'#cf4990',s*.75,.8,0);
      horn.scale.set(.43,1.26,.43);horn.rotation.z=-s*.56;
    }
    const warning=part(scene,new T.TorusGeometry(i===6?6:3.8,.12,5,38),'#ff3421',0,0,0);
    warning.rotation.x=Math.PI/2;
    return {g,core,warning};
  });
  const burst=part(scene,new T.TorusGeometry(1,.04,6,48),'#faffbb',0,0,0);
  burst.rotation.x=Math.PI/2;
  const showers=scatter(box,'#aadbff',360,(o)=>{
    o.position.set(rand()*36-18,rand()*22,rand()*36-18);o.scale.set(.023,.52,.023);
  });
  const daySky=new T.Color('#88dafa'),darkSky=new T.Color('#182554');
  function weather(p:Pilot,t:number,portrait:boolean){
    const dim=portrait?0:night(p)?.86:rain(p)?.38:0;
    (scene.background as T.Color).copy(daySky).lerp(darkSky,dim);
    scene.fog!.color.copy(scene.background as T.Color);
    light.intensity=2.1*(1-dim);
    showers.visible=!portrait&&rain(p);
    showers.position.set(p.x,p.y-(t*15)%11,p.z);
    houses.forEach((flag,i)=>flag.rotation.y=.3*Math.sin(t*3+i));
    parcels.forEach((g,i)=>{g.visible=!portrait&&!(p.found&(1<<i));g.rotation.y=t;});
    fruit.forEach((g,i)=>g.visible=!portrait&&!(p.picked&(1<<i)));
    shrines.forEach((gem,i)=>{
      gem.rotation.y=t;gem.material.emissive.set(p.seals&(1<<i)?'#00ffaa':'#920099');
    });
    sprites.forEach(({g,core,warning},i)=>{
      const e=p.enemies[i];
      g.visible=!portrait&&e.hp>0;
      g.position.set(e.x,e.y+(e.boss?2.3:1.35)+.18*Math.sin(4*t+i),e.z);
      g.rotation.y=Math.atan2(p.x-e.x,p.z-e.z);g.scale.setScalar(e.boss?2:1);
      core.material.emissive.set(e.hit?'#ffde62':e.timer>1?'#ef2731':'#10051e');
      warning.visible=g.visible&&e.timer>1;
      warning.position.set(e.x,e.y+.36,e.z);
      warning.scale.setScalar((2-e.timer)*(e.boss&&e.hp<=6?1.5:1));
    });
    burst.visible=!portrait&&p.cool>.21;
    burst.position.set(p.x,p.y+.91,p.z);
    burst.scale.setScalar((p.power?10:7)*Math.max(.01,(.55-p.cool)/.34));
  }
  const shadow=part(scene,new T.CircleGeometry(.66,16).rotateX(-Math.PI/2),'#314936',0,0,0);
  const festival=new T.Group();scene.add(festival);
  for(let i=0;i<18;i++){
    const a=i*Math.PI/9;
    const lantern=part(festival,ball,i%2?'#ffc654':'#ff754f',9*Math.cos(a),26+Math.sin(a*3),42+9*Math.sin(a));
    lantern.scale.set(.4,.6,.4);lantern.material=lantern.material.clone();lantern.material.emissive.set('#eb6522');
  }
  const mainland=new T.Group();
  for(const obj of [...scene.children]){
    if(!rider.includes(obj)&&obj!==shadow&&!(obj instanceof T.Light))mainland.add(obj);
  }
  scene.add(mainland);
  const decks=routes.map((pads,l)=>{
    const group=new T.Group();scene.add(group);
    const mail:T.Mesh[]=[];
    const springs:T.Mesh[]=[];
    const disc=new T.CylinderGeometry(1,1,1,24);
    pads.forEach(([x,z,y,r],i)=>{
      part(group,disc,l===4?'#8d629f':l===3?'#dcf5ff':l===2?'#ffd7a2':l?'#43859d':'#aacf72',x,y-.35,z).scale.set(r,.7,r);
      const rock=part(group,cone,l===4?'#402e64':l===3?'#526eab':l===2?'#ce6557':l?'#33335e':'#99775e',x,y-4,z);
      rock.scale.set(r,7,r);rock.rotation.z=Math.PI;
      const ring=part(group,new T.TorusGeometry(r-.32,.07,5,32),l?'#71fcfd':'#ffeeaf',x,y+.06,z);
      ring.rotation.x=Math.PI/2;
      if(isSpring(l+1,i)){
        const hoop=part(group,new T.TorusGeometry(r*.69,.14,6,36),'#53ffdb',x,y+.4,z);
        hoop.material.emissive.set('#15efad');hoop.rotation.x=Math.PI/2;springs.push(hoop);
      }
      if(stamps[l].includes(i)){
        const letter=part(group,box,'#fff2be',x,y+1.8,z);
        letter.scale.set(2,1.25,.22);
        part(letter,ball,'#da4844',0,0,.6).scale.set(.13,.21,.5);
        part(letter,ball,'#da4844',0,0,-.6).scale.set(.13,.21,.5);
        mail.push(letter);
        const beacon=part(group,disc,'#ffcc60',x,y+6,z);
        beacon.scale.set(.12,10,.12);letter.userData.beacon=beacon;
      }
    });
    for(let n=0;n<64;n++){
      const side=n%2?1:-1,x=side*(33+rand()*43),z=rand()*150-84;
      if(l===1||l===3){
        const spire=part(group,cone,n%3?'#34335b':'#526ab8',x,-8,z);
        spire.scale.set(7,24+rand()*43,7);
        part(group,new T.OctahedronGeometry(1),'#61eedd',x,rand()*10,z).scale.set(1,4,1);
      }else part(group,ball,'#fff5da',x,rand()*22-15,z).scale.set(12,3,6);
    }
    part(group,new T.PlaneGeometry(400,400).rotateX(-Math.PI/2),l===2?'#16bbc5':l===3?'#56689e':l?'#162a54':'#d6efff',0,l===2?-4:-14,0);
    // Cluster detail around the rim so the launch and landing lines remain clear.
    const rotors:T.Group[]=[];
    const shards=new T.OctahedronGeometry(1);
    for(const [i,color] of (l===2?['#ff7154','#ffa084','#ef4381']:l===3?['#e4ffff','#96cbff','#bccdfc']:l?['#60faff','#807cef','#4baddf']:['#88ae3b','#fff2a0','#f38e53']).entries()){
      group.add(scatter(l?shards:cone,color,pads.length*18,(o,j)=>{
        const [x,z,y,r]=pads[Math.floor(j/18)];
        const a=(j%18+rand()*.6)*Math.PI/9;
        const d=r*(.8+rand()*.18),h=(.2+rand()**3)*(l?1.5:.58);
        o.position.set(x+d*Math.cos(a),y+h*.4,z+d*Math.sin(a));
        o.scale.set(.1+h*.1,h,.1+h*.1);o.rotation.z=Math.cos(a)*-.38;
        if(i===0&&!l)o.scale.x=.3;
      }));
    }
    pads.forEach(([x,z,y,r],i)=>{
      const side=i%2?-1:1;
      const px=x+side*(r-.5);
      if(l===2){
        for(const dir of [-1,0,1]){
          const coral=part(group,ball,dir?'#ff795f':'#ef4171',px+dir*.4,y+.9,z);
          coral.scale.set(.25,dir?1:1.7,.28);coral.rotation.z=-dir*.44;
        }
      }else if(l===3){
        part(group,cone,'#194870',px,y+1.4,z).scale.set(1.3,3.6,1.3);
        part(group,cone,'#f2faff',px,y+2.6,z).scale.set(1,2.6,1);
      }else if(l){
        const gem=part(group,shards,'#44defa',px,y+1.2,z);
        gem.scale.set(.55,2,.55);gem.rotation.z=-side*.21;
        gem.material.emissive.set('#0d738f');
      }else{
        part(group,cone,'#f5e4af',px,y+1.35,z).scale.set(.72,4,.72);
        const rotor=new T.Group();group.add(rotor);rotor.position.set(px,y+2.6,z+.35);
        for(let j=0;j<4;j++){
          const a=j*Math.PI/2;
          const blade=part(rotor,box,j%2?'#fff2cd':'#e95433',Math.cos(a)*.75,Math.sin(a)*.75,0);
          blade.scale.set(1.35,.36,.14);blade.rotation.z=a+.14;
        }
        part(rotor,ball,'#f0b542',0,0,.1).scale.setScalar(.29);
        rotors.push(rotor);
      }
    });
    const dust=scatter(shards,l?'#78fcff':'#fffbd4',380,o=>{
      o.position.set(rand()*65-32,rand()*21-6,rand()*96-54);
      o.scale.setScalar(.035+rand()*.065);
    });
    group.add(dust);
    const veil:T.Mesh[]=[];
    if(l===3)for(let j=0;j<3;j++){
      const path=new T.CatmullRomCurve3(Array.from({length:18},(_,k)=>new T.Vector3(k*10-85,13+j*2+5*Math.sin(.7*k),-60+4*Math.sin(k))));
      const arc=part(group,new T.TubeGeometry(path,90,1.6,5,false),['#54fbd5','#67b1ff','#c77aff'][j],0,0,0);
      arc.material=arc.material.clone();arc.material.transparent=true;arc.material.opacity=.52;arc.material.emissive.copy(arc.material.color);veil.push(arc);
    }
    if(l===4){
      for(let j=0;j<7;j++){
        const arch=part(group,new T.TorusGeometry(33, .36, 6, 48,Math.PI),'#ffbc63',0,-6,35-j*14);
        arch.material.emissive.set('#b95024');
      }
      for(let j=0;j<120;j++){
        const star=part(group,shards,'#ffe6a1',rand()*140-70,rand()*54,-52-rand()*28);
        star.material.emissive.set('#ffbd6e');star.scale.set(.17,.5,.17);
      }
    }
    return {group,mail,rotors,dust,springs,veil};
  });
  const finish=new T.Group();scene.add(finish);
  const gold=part(finish,new T.TorusGeometry(2.6,.15,6,48),'#ffcb30',0,.16,0);
  gold.rotation.x=Math.PI/2;gold.material.emissive.set('#ff9d00');
  for(const side of [-1,1]){
    part(finish,box,'#ffcb30',side*2.6,1.5,0).scale.set(.12,3,.12);
    part(finish,box,'#ff7825',side*3,2.8,0).scale.set(.9,.72,.14);
  }
  const marker=part(finish,new T.OctahedronGeometry(.55),'#ffcb30',0,3,0);
  const feather=new T.Group();scene.add(feather);
  for(let j=0;j<6;j++)for(const side of [-1,1]){
    const quill=part(feather,ball,'#cd8bff',side*.23,j*.24,0);
    quill.rotation.z=-side*.7;quill.scale.set(.15,.52-j*.04,.1);quill.material.emissive.set('#a240e5');
  }
  part(feather,box,'#fff1ff',0,.55,0).scale.set(.09,2.35,.09);
  const raft=part(scene,new T.CylinderGeometry(3,3,.25,24),'#46efdf',0,0,0);
  const lantern=new T.PointLight(0x7deeff,55,20);scene.add(lantern);
  let w=0,h=0;
  function draw(p:Pilot,t:number,move:number,face:number,pitch:number,portrait:boolean){
    if(w!==canvas.clientWidth||h!==canvas.clientHeight){
      w=canvas.clientWidth;h=canvas.clientHeight;renderer.setSize(w,h,false);
      camera.aspect=w/Math.max(1,h);camera.updateProjectionMatrix();
    }
    clouds.rotation.y=t*.006;
    gusts.forEach(g=>{g.rotation.y=t*2;g.children.forEach((a,i)=>a.position.y=(i*2+t*3)%12);});
    lamps.forEach(({beam,lamp},i)=>{
      const on=i===3?p.mask===7:!(p.mask&(1<<i));beam.visible=on;
      lamp.material.emissive.set(on?'#ffad24':'#20daba');
    });
    fill.visible=portrait;
    const layer=portrait?0:p.layer;
    mainland.visible=!layer;
    finish.visible=!!layer&&p.racing;
    if(finish.visible){
      const [x,z,y]=routes[layer-1][gates[layer-1][p.checkpoint]];
      finish.position.set(x,y,z);marker.position.y=3.1+.4*Math.sin(4*t);
    }
    feather.visible=!!layer&&!(p.feathers&(1<<(layer-1)));
    if(feather.visible){
      const [x,z,y]=routes[layer-1][detours[layer-1]];
      feather.position.set(x,y+1.35+.25*Math.sin(t*3),z);feather.rotation.y=t*2;
    }
    festival.visible=!!p.festival&&!portrait;
    festival.position.y=Math.sin(t)*.6;
    raft.visible=!!layer&&p.bridge>0;
    raft.position.set(p.bx,p.by-.13,p.bz);
    lantern.visible=layer===2;
    lantern.position.set(p.x,p.y+3,p.z);
    decks.forEach(({group,mail,rotors,dust,springs,veil},l)=>{
      group.visible=layer===l+1;
      if(!group.visible)return;
      springs.forEach(r=>r.scale.setScalar(1+.17*Math.sin(t*3)));
      veil.forEach((v,i)=>v.position.y=Math.sin(t*.6+i)*2);
      rotors.forEach((rotor,i)=>rotor.rotation.z=t*1.3+i);
      dust.position.set(2*Math.sin(t*.45),Math.sin(t*.8),0);
      mail.forEach((m,n)=>{
        m.visible=m.userData.beacon.visible=!p.racing&&!(p.post&(1<<(l*3+n)));
        m.rotation.y=t*1.8;
      });
    });
    if(!layer)weather(p,t,portrait);
    else{
      (scene.background as T.Color).set(['','#87d9fd','#151836','#ffbf91','#273260','#2d154e'][layer]);
      scene.fog!.color.copy(scene.background as T.Color);
      light.intensity=layer===1||layer===3?2.4:.38;
    }
    shadow.visible=!layer||!p.air;
    if(portrait)p={...p,x:0,z:42,y:height(0,42)};
    pose(p,t,portrait?0:move,face,portrait);
    camera.clearViewOffset();
    if(portrait){
      lamps.forEach(l=>l.g.visible=false);
      camera.position.set(p.x,p.y+1.65,p.z+(w<h?4.6:2.52));
      camera.lookAt(p.x,p.y+1.41,p.z);
      camera.setViewOffset(w,h,w<h?0:-w*.238,w<h?h*.17:0,w,h);
      renderer.render(scene,camera);
      return;
    }
    shadow.position.set(p.x,layer?p.y+.04:height(p.x,p.z)+.1,p.z);
    const dist=w<h?10:8;
    const x=p.x-Math.sin(p.yaw)*dist,z=p.z+Math.cos(p.yaw)*dist;
    camera.position.set(x,layer?p.y+pitch:Math.max(height(x,z)+2,p.y+pitch),z);
    lamps.forEach(({g},i)=>{
      const [a,b]=ports[i],u=a-p.x,v=b-p.z;
      const behind=(-u*Math.sin(p.yaw)+v*Math.cos(p.yaw));
      g.visible=!(behind> -1.3 && behind<dist+1 && Math.abs(u*Math.cos(p.yaw)+v*Math.sin(p.yaw))<1.9 && p.y<g.position.y+8);
    });
    camera.lookAt(p.x,p.y+1.54,p.z);renderer.render(scene,camera);
  }
  return {draw,dispose(){
    const geometries=new Set<T.BufferGeometry>(),materials=new Set<T.Material>();
    scene.traverse(m=>{if(m instanceof T.Mesh){geometries.add(m.geometry);materials.add(m.material);if(m instanceof T.InstancedMesh)m.dispose();}});
    geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());renderer.dispose();
  }};
}
