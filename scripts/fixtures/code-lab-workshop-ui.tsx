import React, {useEffect,useMemo,useState} from 'react';
import {createRoot} from 'react-dom/client';
import CodeLab from '../../src/rpg/codeLab/CodeLab';
import WorldView from '../../src/rpg/WorldView';
import {createLabLessonWorld,LabSimulation} from '../../src/rpg/codeLab/simulation';
import {farmOf} from '../../src/rpg/farm/model';
import {DAY_SECONDS} from '../../src/rpg/town/catalog';
import type {CodeLabReport} from '../../src/rpg/codeLab/authority';

function Fixture(){
  const [closed,setClosed]=useState(false);
  const [report,setReport]=useState<CodeLabReport>();
  const root=useMemo(()=>{
    const query=new URLSearchParams(location.search);
    const animals=query.has('nature');
    const world=createLabLessonWorld('qa','テスト',animals?'pets':'flat');
    if(animals){
      const farm=farmOf(world,world.players.qa);
      farm.pets[0].name='むぎ';
      farm.animals.push({id:'qa-hen',kind:'chicken',name:'ひなた',born:0,feed:-1,brush:-1,clean:-1,bond:0,health:100,progress:0,ready:1});
      world.players.other={...structuredClone(world.players.qa),id:'other',name:'別のプレイヤー'};
      const unrelated=farmOf(world,world.players.other);
      unrelated.pets.push({...farm.pets[0],id:'other-pet',name:'別の人のペット'});
    }
    if(query.has('coordinate-assignment'))world.codeLabClass={paused:false,assignment:{
      id:'coordinate-assignment',lesson:'lab-001',title:'XYZの確認課題',description:'',
      opensAt:0,closesAt:Date.now()+60_000,practice:{fixture:'flat',objective:{kind:'position',cell:{x:31,y:2,z:24}}},
    }};
    world.town!.elapsed=DAY_SECONDS*.875;
    return world;
  },[]);
  const sim=useMemo(()=>new LabSimulation(root,'qa'),[root]);
  useEffect(()=>{
    const id=setInterval(()=>{sim.tick();setReport(sim.report);},65);
    return ()=>clearInterval(id);
  },[sim]);
  return closed?<main><button onClick={()=>setClosed(false)}>Code Labを開く</button><div role="status">実ワールド</div>
    <label>実ワールドのチャット<input name="chat" onKeyDown={e=>{if(e.key==='Enter')sim.send({type:'code-lab',command:'chat',value:e.currentTarget.value});}}/></label>
    <p>{report?.logs.join(' ')}</p></main>
    :<CodeLab languageMode="JAPANESE" world={root} selfId="qa" peerRoom={false} roomAcceptsSubmissions={false}
      report={report} send={a=>{sim.send(a);setReport(sim.report);}} onClose={()=>setClosed(true)}
      renderWorld={(world,game,daylight)=><div className="fixture-map" data-daylight={daylight}>
        <WorldView world={world} selfId="qa" facing={0} onFacing={()=>{}} onTile={()=>{}} labGame={game} labDaylight={daylight} presentation="codeLab" inputBlocked/>
      </div>}/>;
}
createRoot(document.getElementById('root')!).render(<Fixture/>);
