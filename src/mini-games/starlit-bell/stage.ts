import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
type Point={x:number;z:number};
const clamp=(n:number,a:number,b:number)=>Math.max(a,Math.min(b,n));
export function makeStage(host:HTMLDivElement,low:boolean,keys:Set<string>,blocked:()=>boolean,onMove:(p:Point)=>void){
 const xz={x:7,z:14};
 let frame=0,last=0,walk=0,d=-1,facing=0,reported=0;
 const collision=[{x:7,z:5,w:5,h:4},{x:1.3,z:10,w:3,h:3},{x:11.5,z:12.6,w:3,h:3},{x:24,z:-10,w:5,h:3}];
 function move(dt:number,t:number){
  const mx=+([...keys].some(k=>k==='arrowright'||k==='d'))-(+([...keys].some(k=>k==='arrowleft'||k==='a')));
  const mz=+([...keys].some(k=>k==='arrowdown'||k==='s'))-(+([...keys].some(k=>k==='arrowup'||k==='w')));
  if(!blocked()&&(mx||mz)){const scale=3.65*dt/(mx&&mz?Math.SQRT2:1);const tryAxis=(x:number,z:number)=>!collision.some(c=>Math.abs(x-c.x)<c.w/2+.33&&Math.abs(z-c.z)<c.h/2+.28);
   const nx=clamp(xz.x+mx*scale,.6,28.3),nz=clamp(xz.z+mz*scale,-12.1,16.5);
   if(tryAxis(nx,xz.z))xz.x=nx;if(tryAxis(xz.x,nz))xz.z=nz;walk+=dt*9;d=mx===0?d:mx;facing=mx?1:mz<0?2:0;
  }else walk=0;
  if(t-reported>38){reported=t;onMove({...xz});}
 }
 let renderer:T.WebGLRenderer;
 try{renderer=new T.WebGLRenderer({antialias:!low,powerPreference:'low-power'});}catch{
   const c=document.createElement('canvas');host.append(c);const ctx=c.getContext('2d');
   const loop=(t:number)=>{const dt=Math.min(.045,(t-(last||t))/1000);last=t;move(dt,t);
    const w=Math.round(host.clientWidth),h=Math.round(host.clientHeight);if(c.width!==w||c.height!==h){c.width=w;c.height=h;}
    if(ctx){const g=ctx.createLinearGradient(0,0,w,h);g.addColorStop(0,'#362335');g.addColorStop(1,'#162645');ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
    const px=(x:number)=>w/2+(x-xz.x)*w/33,pz=(z:number)=>h/2+(z-xz.z)*h/34;
    ctx.fillStyle='#817467';ctx.beginPath();ctx.moveTo(px(7),pz(17));ctx.lineTo(px(7),pz(9));ctx.lineTo(px(13),pz(4));ctx.lineTo(px(18),pz(0));ctx.lineTo(px(24),pz(-7));ctx.lineWidth=16;ctx.strokeStyle='#817467';ctx.stroke();
    for(const [x,z,label] of [[7,5,'宿屋'],[13,4,'石灯籠'],[18,0,'星のかけら'],[24,-10,'鐘の祠']] as [number,number,string][]){ctx.fillStyle='#ddb46e';ctx.fillRect(px(x)-9,pz(z)-12,18,14);ctx.fillStyle='#fff2ce';ctx.font='12px sans-serif'; ctx.fillText(label,px(x)+13,pz(z));}
    for(let i=0;i<42;i++){const x=(i*7.83)%30,z=(i*4.77)%32-14;if(Math.abs(x-(14-z*.78))<3)continue;ctx.fillStyle=i%2?'#2c5252':'#224044';ctx.fillRect(px(x)-7,pz(z)-14,14,17);}
    ctx.fillStyle='#ffc476';ctx.fillRect(w/2-5,h/2-17,10,7);ctx.fillStyle='#335f77';ctx.fillRect(w/2-6,h/2-10,12,10);}
   frame=requestAnimationFrame(loop);
  };frame=requestAnimationFrame(loop);return{webgl:false,dispose:()=>{cancelAnimationFrame(frame);c.remove();}};
 }
 renderer.setPixelRatio(Math.min(devicePixelRatio,low?1:1.6));renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.22;
 host.append(renderer.domElement);
 const scene=new T.Scene();scene.background=new T.Color(0x26243b);scene.fog=new T.FogExp2(0x353149,.026);
 const camera=new T.OrthographicCamera(-8,8,6,-6,.1,130);
 const ambient=new T.HemisphereLight(0xc2c8f5,0x493337,1.9);scene.add(ambient);
 const moon=new T.DirectionalLight(0xd2b3ff,1.95);moon.position.set(-5,13,4);scene.add(moon);
 const sun=new T.DirectionalLight(0xffc08b,1.25);sun.position.set(3,8,17);scene.add(sun);
 const materials=new Map<number,T.MeshStandardMaterial>();
 const m=(color:number)=>{let mat=materials.get(color);if(!mat){mat=new T.MeshStandardMaterial({color,roughness:.91});materials.set(color,mat);}return mat;};
 function box(x:number,y:number,z:number,w:number,h:number,l:number,c:number){const o=new T.Mesh(new T.BoxGeometry(w,h,l),m(c));o.position.set(x,y,z);scene.add(o);return o;}
 function mesh(g:T.BufferGeometry,c:number,x:number,y:number,z:number){const o=new T.Mesh(g,m(c));o.position.set(x,y,z);scene.add(o);return o;}
 let seed=43923;const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const ground=box(14,-.29,1,34,.5,34,0x44445b);ground.receiveShadow=true;
 for(let i=0;i<430;i++){const x=rand()*32-2,z=rand()*32-14;box(x,-.025,z,.24+rand()*.72,.038,.3+rand()*.45,[0x4f4354,0x544a59,0x493d4e,0x584d58,0x45465c][i%5]);}
 const path=[[7,16],[7,9.8],[13,4],[18,0],[24,-7]];
 for(let j=0;j<path.length-1;j++){const [ax,az]=path[j],[bx,bz]=path[j+1];const dx=bx-ax,dz=bz-az,n=Math.ceil(Math.hypot(dx,dz)*2);
  for(let i=0;i<=n;i++){const t=i/n;for(let k=-2;k<=2;k++){const xx=ax+dx*t+k*.35,zz=az+dz*t;box(xx,.005,zz,.42+rand()*.15,.046,.45,[0x72605f,0x897063,0x6c6169,0x92786e][Math.floor(rand()*4)]);}}
 }
 const glows:T.Mesh[]=[];
 function lantern(x:number,z:number,h:number,blue=false,lit=true){
  box(x,h*.41,z,.095,h*.82,.095,0x4a3540);box(x,h*.82,z,.34,.48,.32,0x382b32);
  const o=new T.Mesh(new T.BoxGeometry(.24,.29,.24),new T.MeshStandardMaterial({color:blue?0x9ac7ff:0xffd88b,emissive:blue?0x596dff:0xff990f,emissiveIntensity:2.1}));o.position.set(x,h*.84,z);scene.add(o);glows.push(o);
  if(lit&&!low){const l=new T.PointLight(blue?0x7484ff:0xffab57,13,8,1.6);l.position.copy(o.position);scene.add(l);}
 }
 function house(x:number,z:number,w:number,dep:number,h:number,inn=false){
  const front=z+dep/2;
  box(x,.16,z,w+.45,.42,dep+.45,0x605365);box(x,h/2,z,w,h,dep,inn?0xac8262:0x99776e);
  const roof=mesh(new T.CylinderGeometry(.1,w*.76,h*.77,4,1,false),inn?0x632f4b:0x513854,x,h+h*.33,z);roof.rotation.y=Math.PI/4;roof.scale.z=dep/w;
  for(const side of [-1,1]){box(x+side*w*.44,h*.53,front+.03,.18,h,.13,0x5d4147);box(x+side*w*.43,.47,front+.16,.42,.14,.43,0xa2715d);}
  for(let j=0;j<5;j++)box(x,.49+j*h*.19,front+.035,w,.09,.1,0x6c4850);
  box(x,.83,front+.12,.82,1.66,.12,0x382433);box(x,.1,front+.42,1.16,.2,.56,0x82696a);
  for(const delta of [-w*.27,w*.27]){const win=new T.Mesh(new T.BoxGeometry(.52,.56,.10),new T.MeshStandardMaterial({color:0xffce7b,emissive:0xffab3e,emissiveIntensity:.83}));win.position.set(x+delta,h*.67,front+.09);scene.add(win);box(x+delta,h*.67,front+.15,.035,.55,.06,0x60404c);}
  if(inn){box(x,2.72,front+.5,1.9,.15,.92,0x60424e).rotation.x=.17;box(x,2.37,front+.49,.63,.3,.06,0x986465);lantern(x-1.23,front+.58,2.35);lantern(x+1.23,front+.58,2.35);}
 }
 house(7,5,5,4,3.75,true);house(1.3,10,3.25,3,2.7);house(11.5,12.6,3,3,2.8);house(1.4,3.5,3.1,3,2.6);house(3.9,-1.3,3.3,3,2.8);
 for(let i=0;i<47;i++){const x=rand()*32-1,z=rand()*23-14;if((x<15&&z>0)||Math.abs(x-(17-z*.8))<2.6||Math.hypot(x-24,z+9)<4)continue;const h=1.75+rand()*2.5;mesh(new T.CylinderGeometry(.13,.25,h*.65,6),0x493b46,x,h*.31,z);for(let j=0;j<3;j++)mesh(new T.ConeGeometry((1.35-j*.28)*h*.48,h*.6,7),[0x21464b,0x305155,0x475a64][j],x,h*.48+j*h*.27,z);}
 for(const [x,z] of [[5.6,13],[8.4,10.4],[10.7,7],[13,4],[17,1],[19,-2],[22,-4],[23,-7],[26,-7]])lantern(x,z,x>11?1.4:2,x>15);
 box(24,.18,-9,5,.34,4.8,0x716780);box(24,.08,-6.5,3.3,.15,1.2,0x756b86);
 for(const x of [22,26]){box(x,1.6,-9,.47,3.3,.58,0x79718e);box(x,3.3,-9,.73,.26,.76,0x837891);for(let i=0;i<5;i++)box(x,i*.54+.26,-8.7,.49,.032,.04,0x524f6b);}
 box(24,3.54,-9,4.7,.42,.74,0x847a94);mesh(new T.CylinderGeometry(.36,.69,.82,12),0xc38b55,24,2.75,-9);
 // Bake static world props by material, keeping emissive and moving meshes separate.
 for(const mat of materials.values()){const parts=scene.children.filter((o):o is T.Mesh=>o instanceof T.Mesh&&o.material===mat);if(parts.length<2)continue;const posed=parts.map(o=>{o.updateMatrix();return o.geometry.clone().applyMatrix4(o.matrix);});const combined=mergeGeometries(posed);posed.forEach(g=>g.dispose());if(combined){parts.forEach(o=>{scene.remove(o);o.geometry.dispose();});scene.add(new T.Mesh(combined,mat));}}
 const spark=mesh(new T.OctahedronGeometry(.27),0xf8cf84,18,.54,0);
 const points=new Float32Array(150*3);for(let i=0;i<points.length;i+=3){points[i]=rand()*32;points[i+1]=.6+rand()*5;points[i+2]=rand()*30-13;}
 const pg=new T.BufferGeometry();pg.setAttribute('position',new T.Float32BufferAttribute(points,3));const dust=new T.Points(pg,new T.PointsMaterial({color:0xffd491,size:.048,transparent:true,opacity:.53}));scene.add(dust);
 const pixel=document.createElement('canvas');pixel.width=20;pixel.height=29;const p=pixel.getContext('2d')!;
 const rect=(c:string,x:number,y:number,w:number,h:number)=>{p.fillStyle=c;p.fillRect(x,y,w,h);};
 rect('#242232',6,2,9,11);rect('#674331',7,1,8,6);rect('#967050',8,2,5,2);rect('#e7b891',8,6,7,6);rect('#fbce9a',10,7,6,4);rect('#322636',13,7,1,2);rect('#734731',6,4,3,8);
 rect('#203247',5,12,12,10);rect('#344f68',5,14,8,9);rect('#4c7584',5,15,2,5);rect('#e6aa66',9,11,8,3);rect('#ffe0aa',12,12,4,1);rect('#eee0be',12,14,4,7);rect('#986146',6,18,5,5);rect('#71463c',7,19,3,1);rect('#393044',8,22,8,4);rect('#312b38',7,26,4,2);rect('#312b38',13,26,4,2);
 const texture=new T.CanvasTexture(pixel);texture.magFilter=T.NearestFilter;texture.minFilter=T.NearestFilter;texture.colorSpace=T.SRGBColorSpace;
 const sm=new T.SpriteMaterial({map:texture,transparent:true,alphaTest:.32,depthTest:true,depthWrite:true,toneMapped:false});
 const fronts=texture;
 const view=(id:number)=>{const q=document.createElement('canvas');q.width=pixel.width;q.height=pixel.height;const c=q.getContext('2d')!;c.drawImage(pixel,0,0);if(id===2){c.fillStyle='#6c4836';c.fillRect(8,6,7,6);c.fillStyle='#29495b';c.fillRect(12,14,4,7);c.fillStyle='#ba8255';c.fillRect(8,18,7,5);c.fillStyle='#f2ba6d';c.fillRect(9,19,5,1);}else{c.fillStyle='#674331';c.fillRect(6,6,4,6);c.fillStyle='#35304a';c.fillRect(11,7,1,2);}const tex=new T.CanvasTexture(q);tex.magFilter=T.NearestFilter;tex.minFilter=T.NearestFilter;tex.colorSpace=T.SRGBColorSpace;return tex;};
 const faces=[fronts,view(1),view(2)];
 const hero=new T.Sprite(sm);hero.scale.set(.94,1.37,1);scene.add(hero);
 const shade=new T.Mesh(new T.CircleGeometry(.41,18),new T.MeshBasicMaterial({color:0x1a1525,transparent:true,opacity:.49,depthWrite:false}));shade.rotation.x=-Math.PI/2;scene.add(shade);
 const resize=()=>{const w=host.clientWidth,h=host.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);const span=w<h?5.6:6.1;camera.left=-span*w/h;camera.right=span*w/h;camera.top=span;camera.bottom=-span;camera.updateProjectionMatrix();};
 const obs=new ResizeObserver(resize);obs.observe(host);resize();
 let cx=xz.x,cz=xz.z;
 const loop=(t:number)=>{const dt=Math.min(.045,(t-(last||t))/1000);last=t;move(dt,t);cx=T.MathUtils.damp(cx,xz.x,5,dt);cz=T.MathUtils.damp(cz,xz.z,5,dt);
 camera.position.set(cx+4.9,9.1,cz+11);camera.lookAt(cx,.26,cz-1.2);
 hero.position.set(xz.x,.72+Math.abs(Math.sin(walk))*.075,xz.z);hero.scale.x=facing===1&&d<0?-.94:.94;sm.map=faces[facing];shade.position.set(xz.x,.042,xz.z);
 spark.rotation.y=t*.001;spark.position.y=.55+Math.sin(t*.004)*.14;dust.position.y=Math.sin(t*.00067)*.17;
 for(let i=0;i<glows.length;i++)(glows[i].material as T.MeshStandardMaterial).emissiveIntensity=1.8+Math.sin(t*.006+i)*.27;
 renderer.render(scene,camera);frame=requestAnimationFrame(loop);
 };frame=requestAnimationFrame(loop);
 return{webgl:true,dispose:()=>{cancelAnimationFrame(frame);obs.disconnect();scene.traverse(obj=>{if(obj instanceof T.Mesh||obj instanceof T.Points){obj.geometry.dispose();const ms=Array.isArray(obj.material)?obj.material:[obj.material];ms.forEach(mat=>mat.dispose());}});faces.forEach(tex=>tex.dispose());sm.dispose();renderer.dispose();renderer.domElement.remove();}};
}
