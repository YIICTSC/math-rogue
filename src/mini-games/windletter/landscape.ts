import {relays,caches,berries,ruins,nests,night,rain} from './island';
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
  const pose=courier(scene);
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
    weather(p,t,portrait);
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
    shadow.position.set(p.x,height(p.x,p.z)+.1,p.z);
    const dist=w<h?10:8;
    const x=p.x-Math.sin(p.yaw)*dist,z=p.z+Math.cos(p.yaw)*dist;
    camera.position.set(x,Math.max(height(x,z)+2,p.y+pitch),z);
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
