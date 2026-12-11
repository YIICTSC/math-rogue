import {useEffect,useRef,useState} from 'react';
import type {DeepSeaStop} from './museumDeepSeaData';

type Props={zone:DeepSeaStop;lamp:boolean};
export function IslandDeepSeaWindow3d({zone,lamp}:Props){
 const host=useRef<HTMLDivElement>(null),settings=useRef({zone,lamp});
 const redraw=useRef<()=>void>(undefined);
 const [ready,setReady]=useState(false);
 useEffect(()=>{settings.current={zone,lamp};redraw.current?.();},[zone,lamp]);
 useEffect(()=>{
  const target=host.current;if(!target)return;
  let disposed=false,release=()=>{};
  const lost=(event:Event)=>{event.preventDefault();release();setReady(false);};
  void import('three').then(T=>{
   if(disposed)return;
   const renderer=new T.WebGLRenderer({antialias:true,powerPreference:'low-power'});
   let frame=0,resize:ResizeObserver|undefined,active=true;
   const motion=matchMedia('(prefers-reduced-motion: reduce)');
   const geometry=new Set<import('three').BufferGeometry>(), materials=new Set<import('three').Material>();
   const onPreference=()=>{if(motion.matches){cancelAnimationFrame(frame);frame=0;}draw();};
   const onVisibility=()=>{if(document.hidden){cancelAnimationFrame(frame);frame=0;}else draw();};
   release=()=>{
    if(!active)return;active=false;redraw.current=undefined;
    cancelAnimationFrame(frame);resize?.disconnect();motion.removeEventListener('change',onPreference);
    document.removeEventListener('visibilitychange',onVisibility);
    renderer.domElement.removeEventListener('webglcontextlost',lost);
    renderer.domElement.remove();geometry.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());
    renderer.dispose();renderer.forceContextLoss();
   };
   const scene=new T.Scene(), camera=new T.OrthographicCamera(-4.4,4.4,2.48,-2.48,.1,45);
   camera.position.set(0,0,12);camera.lookAt(0,0,0);
   renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
   renderer.domElement.className='island-deep-canvas';
   renderer.domElement.addEventListener('webglcontextlost',lost);
   const own=<G extends import('three').BufferGeometry>(g:G)=>{geometry.add(g);return g;};
   const phong=(color:string,emissive='#000000',intensity=0)=>{
    const m=new T.MeshStandardMaterial({color,emissive,emissiveIntensity:intensity,roughness:.68});materials.add(m);return m;
   };
   const sphere=own(new T.SphereGeometry(1,20,14)),cone=own(new T.ConeGeometry(1,1,12));
   const piece=(parent:import('three').Object3D,mat:import('three').Material,
    x:number,y:number,z:number,sx:number,sy:number,sz:number,g=sphere as import('three').BufferGeometry)=>{
    const m=new T.Mesh(g,mat);m.position.set(x,y,z);m.scale.set(sx,sy,sz);parent.add(m);return m;
   };
   const shell=phong('#c59450','#705630',.38),glass=phong('#2d8093','#2a9cba',.65),gold=phong('#f6d492','#947b56',.58);
   const sub=new T.Group();scene.add(sub);sub.position.set(-2.55,-.68,.85);
   piece(sub,shell,0,0,0,1.04,.44,.44);
   piece(sub,gold,-.12,.4,0,.36,.18,.29);
   piece(sub,gold,-.93,-.09,0,.36,.08,.26);
   piece(sub,gold,.16,-.01,.392,.31,.31,.112);
   piece(sub,glass,.16,-.01,.491,.224,.224,.039);
   piece(sub,phong('#dbfaf3','#b0f5fa',.75),.085,.07,.524,.058,.058,.014);
   const bandGeo=own(new T.TorusGeometry(.274,.031,10,40));
   piece(sub,phong('#efd0a0','#ac7c40',.42),.16,-.01,.502,1,1,1,bandGeo);
   const bulb=phong('#a89268','#fff4b1',0);
   piece(sub,bulb,.95,.03,.24,.114,.115,.095);
   const ambient=new T.HemisphereLight('#b3dfde','#27324d',1);scene.add(ambient);
   const key=new T.DirectionalLight('#c1e5ee',2.1);key.position.set(0,4,5);scene.add(key);
   const lampLight=new T.SpotLight('#fff2ce',55,10,.38,.68,1.1);
   lampLight.position.set(-1.64,-.64,3.5);lampLight.target.position.set(1.76,0,0);scene.add(lampLight,lampLight.target);
   const beamMat=new T.ShaderMaterial({
    vertexShader:'varying vec2 uvBeam; void main(){uvBeam=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
    fragmentShader:'varying vec2 uvBeam; void main(){float edge=pow(max(0.0,sin(3.141593*uvBeam.y)),1.7);gl_FragColor=vec4(.89,.82,.54,.20*edge*pow(1.0-uvBeam.x,1.22));}',
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,
   });materials.add(beamMat);
   const beamShape=own(new T.BufferGeometry());
   beamShape.setAttribute('position',new T.Float32BufferAttribute([.99,-.005,.255, .99,.065,.255, 5.5,-.83,-.8, 5.5,1.61,-.8],3));
   beamShape.setAttribute('uv',new T.Float32BufferAttribute([0,0, 0,1, 1,0, 1,1],2));
   beamShape.setIndex([0,2,1,1,2,3]);
   const beam=new T.Mesh(beamShape,beamMat);sub.add(beam);

   const particles=own(new T.BufferGeometry()),coordinates=new Float32Array(105*3);
   for(let i=0;i<105;i++){coordinates[i*3]=(i*71%997)/997*10-5;coordinates[i*3+1]=(i*107%991)/991*6-3;coordinates[i*3+2]=-1-(i*41%83)/83*5;}
   particles.setAttribute('position',new T.BufferAttribute(coordinates,3));
   const dust=new T.PointsMaterial({color:'#a3dfd4',size:.062,transparent:true,opacity:.45,depthWrite:false});materials.add(dust);
   const drift=new T.Points(particles,dust);scene.add(drift);

   const school=new T.Group();scene.add(school);
   const shoal=Array.from({length:7},(_,i)=>{
    const p=new T.Group();school.add(p);
    const m=phong(i%2?'#ecb875':'#c8dca0','#5f827a',.21);
    piece(p,m,0,0,0,.21,.089,.075);
    const tail=piece(p,m,-.24,0,0,.11,.15,.036,cone);tail.rotation.z=Math.PI/2;
    return {p,tail};
   });
   function fish(angler:boolean){
    const root=new T.Group();scene.add(root);
    const skin=phong(angler?'#657a84':'#88abae');
    const fin=phong(angler?'#82919b':'#6d899c');
    const glow=phong('#d6ffdf','#83ffd6',2.1);
    const eye=phong('#d9e9c8'), pupil=phong('#141f2d');
    piece(root,skin,0,0,0,.86,angler?.64:.33,angler?.54:.29);
    piece(root,fin,angler?.18:0,-.27,0,angler?.69:.61,angler?.39:.17,angler?.49:.26);
    const hinge=new T.Group();hinge.position.set(-.66,0,0);root.add(hinge);
    const tail=piece(hinge,fin,-.27,0,0,angler?.29:.28,.54,.13,cone);tail.rotation.z=-Math.PI/2;
    for(const side of [-1,1]){
     piece(root,eye,.48,.12,side*(angler?.39:.235),.13,.137,.073);
     piece(root,pupil,.507,.123,side*(angler?.446:.285),.058,.064,.037);
     const flap=piece(root,fin,-.23,-.16,side*(angler?.39:.24),.27,.126,.16);flap.rotation.z=.42;flap.rotation.x=side*.32;
     if(!angler)for(let i=0;i<6;i++)piece(root,glow,-.53+i*.205,-.205-.045*Math.sin(i*.55),side*(.214+.03*Math.sin(i*.62)),.043,.04,.046);
    }
    let lure:import('three').Group|undefined;
    if(angler){
     lure=new T.Group();lure.position.set(.17,.43,.02);root.add(lure);
     const line=new T.CatmullRomCurve3([new T.Vector3(0,0,0),new T.Vector3(.10,.45,0),new T.Vector3(.48,.83,.025),new T.Vector3(.87,.58,.10),new T.Vector3(.9,.43,.12)]);
     piece(lure,fin,0,0,0,1,1,1,own(new T.TubeGeometry(line,18,.034,7,false)));
     piece(lure,glow,.901,.429,.12,.104,.104,.104);
     const aura=new T.PointLight('#b1ffdb',.5,2,2);aura.position.set(.91,.43,.16);lure.add(aura);
     const mouth=piece(root,phong('#283946'),.57,-.145,.241,.27,.14,.222);mouth.rotation.z=.24;
     for(let i=0;i<5;i++){const t=piece(root,eye,.438+i*.082,-.22+i*.024,.419-i*.012,.035,.097,.035,cone);t.rotation.z=-.2;}
    }
    return {root,hinge,lure,glow};
   }
   const lantern=fish(false),angler=fish(true);
   const themes={
    sunlit:{bg:'#327d9b',fog:'#5aa4b8',light:2.6,ambient:2.1,dust:.47},
    twilight:{bg:'#102b44',fog:'#164158',light:.45,ambient:.60,dust:.34},
    midnight:{bg:'#071427',fog:'#0c2439',light:.11,ambient:.22,dust:.20},
   } as const;
   const background=new T.Color();scene.background=background;const fog=new T.FogExp2('#102b44',.073);scene.fog=fog;
   const begun=performance.now();
   function draw(now=performance.now()){
    if(disposed||!active||document.hidden||renderer.getContext().isContextLost())return;
    const s=settings.current,p=themes[s.zone],t=motion.matches?0:(now-begun)/1000;
    background.set(p.bg);fog.color.set(p.fog);ambient.intensity=p.ambient;key.intensity=p.light;
    lampLight.visible=beam.visible=s.lamp;bulb.emissiveIntensity=s.lamp?2:.07;dust.opacity=p.dust;
    sub.position.y=-.72+.085*Math.sin(t*.89);sub.rotation.z=.042*Math.sin(t*.92);
    drift.position.y=.14*Math.sin(t*.23);drift.position.x=.26*Math.sin(t*.29);
    school.visible=s.zone==='sunlit';lantern.root.visible=s.zone==='twilight';angler.root.visible=s.zone==='midnight';
    shoal.forEach(({p:fish,tail},i)=>{
     fish.position.set(.1+i*.49+.55*Math.sin(t*.92+i*.49),.6+(i%3)*.55-.39*i/7+.17*Math.cos(t*1.43+i),-.35-i*.23);
     tail.rotation.y=.45*Math.sin(t*6+i);
    });
    for(const [i,f] of [lantern,angler].entries()){
     f.root.position.set(1.15+.66*Math.sin(t*.79+i*.4),.12+.26*Math.sin(t*1.22+i*.8),.18*Math.cos(t*.47));
     f.root.rotation.y=.21*Math.sin(t*1.15+i);f.root.rotation.z=.10*Math.cos(t*.9+i);
     f.hinge.rotation.y=.47*Math.sin(t*(i?4.7:6.2));if(f.lure)f.lure.rotation.z=.13*Math.sin(t*2.35);
     f.glow.emissiveIntensity=s.lamp&&!i?.34:2.1+.25*Math.sin(t*2);
    }
    renderer.render(scene,camera);
    if(!frame&&!motion.matches)frame=requestAnimationFrame(next=>{frame=0;draw(next);});
   }
   const measure=()=>{if(!active)return;const width=target.clientWidth,height=target.clientHeight;
    if(width<2||height<2)return;renderer.setSize(width,height,false);draw();
   };
   target.appendChild(renderer.domElement);resize=new ResizeObserver(measure);resize.observe(target);
   motion.addEventListener('change',onPreference);document.addEventListener('visibilitychange',onVisibility);
   redraw.current=()=>draw();measure();draw();setReady(true);
  }).catch(()=>{release();if(!disposed)setReady(false);});
  return()=>{disposed=true;release();};
 },[]);
 return <div ref={host} className="island-deep-3d" data-deep-render={ready?'webgl':'illustration'} aria-hidden="true"/>;
}
