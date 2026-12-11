import React,{useMemo,useState} from 'react';
import {createRoot} from 'react-dom/client';
import CodeLab from '../../src/rpg/codeLab/CodeLab';
import CourseHud from '../../src/rpg/codeLab/CourseHud';
import {addPlayer,createWorld,WIDTH,HEIGHT} from '../../src/rpg/engine';
import {applyCodeLabAction,type LabAction} from '../../src/rpg/codeLab/authority';

function Fixture(){
 const online=new URLSearchParams(location.search).has('online');
 const world=useMemo(()=>{
  const w=createWorld(12,undefined,0,Date.now(),'COOP'),n=WIDTH*HEIGHT;
  w.earthTerrain={version:1,lat:35.7,lon:140.3,source:'standard',baseElevation:4,heights:Array(n).fill(4),features:Array(n).fill(0),buildingHeights:Array(n).fill(0)};
  addPlayer(w,'host','ホスト');if(online)addPlayer(w,'guest','ゲスト');w.hostId='host';w.started=true;
  for(const p of Object.values(w.players))p.position3D={x:40.5,z:40.5,y:4,surface2D:true};
  return w;
 },[online]);
 const [edit,setEdit]=useState(true);
 const [,refresh]=useState(0);
 const [sampleMaterials,setSampleMaterials]=useState<string>();
 const send=(id:string,a:LabAction)=>{if(a.command==='course-sample')setSampleMaterials(a.materials);applyCodeLabAction(world,world.players[id],a,Date.now());refresh(x=>x+1);};
 if(edit)return <CodeLab languageMode="JAPANESE" world={world} selfId="host" peerRoom={false} sharedGameRoom={online} roomAcceptsSubmissions={false} send={a=>send('host',a)} onClose={()=>setEdit(false)} renderWorld={()=>null}/>;
 const course=world.codeLabCourse;
 return <main><h1>地球ワールド</h1>{course&&Object.keys(world.players).map(id=><section key={id} aria-label={id}><CourseHud world={world} player={world.players[id]} course={course} now={Date.now()} t={ja=>ja} send={a=>send(id,a)}/></section>)}
 <output>{course?.phase}</output><span data-testid="sample-materials">{sampleMaterials}</span></main>;
}
createRoot(document.getElementById('root')!).render(<Fixture/>);
