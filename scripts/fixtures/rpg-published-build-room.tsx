import React,{useState} from 'react';
import {createRoot} from 'react-dom/client';
import RpgOnline from '../../src/rpg/RpgOnline';
import RpgTitle from '../../src/rpg/RpgTitle';
import type {RpgStartIntent} from '../../src/rpg/creative';
import type {CreativeLaunchInput} from '../../src/rpg/createMode2/onlineBuildLaunch';
import type {RpgRoom} from '../../src/rpg/network';
import type {Player} from '../../src/types';

const query=new URLSearchParams(location.search);
const hero={id:query.get('hero')==='caretaker'?'CARETAKER':'WARRIOR',deck:[],relics:[],currentHp:75,maxHp:75} as Player;
const setup={visualTheme:'high-school',mode:'ADDITION',answerMode:'CHOICE',difficultyLevel:1} as const;
const fromInvite=query.has('rpgRoom');
const probe=window as Window&{publishedRoom?:RpgRoom};
function Harness(){
 const [entry,setEntry]=useState<{mode:RpgStartIntent;scenario?:CreativeLaunchInput}>();
 return entry||fromInvite
  ?<RpgOnline player={hero} languageMode="JAPANESE" active autoJoinInvite={fromInvite} initialIntent={entry?.mode??'join'}
    initialScenario={entry?.scenario} adventureSetup={setup} onRoom={room=>{probe.publishedRoom=room;}}
    onSnapshot={()=>{}} onSetup={()=>{}} onTitle={()=>setEntry(undefined)} onClose={()=>setEntry(undefined)}/>
  :<RpgTitle debugEnabled languageMode="JAPANESE" onNew={(mode,_draft,scenario)=>setEntry({mode,scenario})}
    onContinue={()=>{throw Error('unexpected resume');}} onClose={()=>{}}/>;
}
createRoot(document.getElementById('root')!).render(<Harness/>);
