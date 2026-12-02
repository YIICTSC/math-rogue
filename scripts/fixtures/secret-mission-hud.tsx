import React,{useState} from 'react';
import {createRoot} from 'react-dom/client';
import {defaultAvatar} from '../../src/mini-games/gakuro-kart/avatar';
import Field from '../../src/mini-games/secret-mission/Field';
import {readProfile} from '../../src/mini-games/secret-mission/profile';
import {PRESETS,type Actor,type Command,type Phase,type Roster,type View} from '../../src/mini-games/secret-mission/rules';
import type {LanguageMode} from '../../src/types';
import '../../src/mini-games/secret-mission/mission.css';

const locale=new URL(location.href).searchParams.get('locale')??'ja';
const language:LanguageMode=locale==='en'?'ENGLISH':locale==='hi'?'HIRAGANA':'JAPANESE';
const commands:Command[]=[];
Object.assign(window,{secretHudCommands:commands});
const me:Actor={id:'self',name:'プレイヤー',x:0,z:0,avatar:defaultAvatar(),face:0,presence:'active',animation:'idle'};
const roster:Roster[]=Array.from({length:38},(_,i)=>({
  id:i===0?'self':'member-'+i,name:i===0?'プレイヤー':i===1?'Reporter':i===2?'一番長い表示名の参加者二番目':'生徒 '+(i+1),
  color:i%8,species:0,presence:i===2?'ghost':'active',bot:false,connected:i!==3,ready:true,voted:i===4,
}));
const map='school';
function Harness(){
  const [phase,setPhase]=useState<Phase>('field');
  const [voted,setVoted]=useState(false);
  const [report,setReport]=useState(false);
  const settings={...PRESETS.standard,chat:'quick'} as const;
  const view:View={
    round:'qa',who:'self',host:true,observer:false,now:0,deadline:69000,settings,phase,paused:false,lesson:'試験',
    map,large:false,roster,group:0,groups:[{id:0,count:38,phase,done:5,total:12}],canStart:true,canRematch:true,self:me,actors:[me],
    role:'medic',allies:[],bodies:[],hint:{body:'member-2',special:'member-2',terminal:0},assigned:[0,1],completed:[1],clock:69000,done:5,total:12,
    meeting:phase==='field'?undefined:{
      by:report?'self':'member-1',victim:'member-2',messages:[{id:1,from:'member-1',line:0,station:1}],voted,
      ...(phase==='eject'?{totals:{'member-1':3,skip:1},ballots:{self:'member-1'},ejected:'member-1'}:{}),
    },
  };
  const send=(c:Command)=>{
    if(c.type==='input')return;
    commands.push(c);
    if(c.type==='report'){setReport(true);setPhase('talk');}
    if(c.type==='vote')setVoted(true);
  };
  Object.assign(window,{secretHudSetPhase:setPhase});
  return <div className="sm-app"><Field view={view} send={send} t={(ja,en)=>locale==='en'?en:ja} language={language}
    profile={readProfile()} status="" onExit={()=>setPhase('field')} quality={false} onQuality={()=>{}}/></div>;
}
createRoot(document.getElementById('root')!).render(<Harness/>);
