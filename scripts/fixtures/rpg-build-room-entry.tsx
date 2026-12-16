import React,{useState} from 'react';
import {createRoot} from 'react-dom/client';
import RpgTitle from '../../src/rpg/RpgTitle';
import RpgOnline from '../../src/rpg/RpgOnline';
import type {RpgStartIntent} from '../../src/rpg/creative';
import type {EarthDraft} from '../../src/rpg/earthWorld/atlas';
import type {Player} from '../../src/types';
import type {RpgRoom} from '../../src/rpg/network';
import '../../src/styles.css';
import '../../src/rpg/rpg.css';

const player={id:'WARRIOR',deck:[],relics:[],currentHp:75,maxHp:75} as Player;
const adventureSetup={visualTheme:'elementary',mode:'ADDITION',answerMode:'CHOICE',difficultyLevel:1} as const;
const invite=!!new URL(location.href).searchParams.get('rpgRoom');
const expose=window as Window&{testBuildRoom?:RpgRoom};
function Fixture(){
 const [entry,setEntry]=useState<{mode:RpgStartIntent;draft?:EarthDraft}>();
 if(!entry&&!invite)return <RpgTitle languageMode="JAPANESE" onNew={(mode,draft)=>setEntry({mode,draft})} onContinue={()=>{throw Error('Unexpected saved-world launch');}} onClose={()=>{}}/>;
 return <RpgOnline player={player} languageMode="JAPANESE" active autoJoinInvite={invite} initialIntent={entry?.mode??'join'}
  earthDraft={entry?.draft} adventureSetup={adventureSetup} onRoom={room=>{expose.testBuildRoom=room;}} onSnapshot={()=>{}}
  onSetup={()=>{}} onTitle={()=>setEntry(undefined)} onClose={()=>setEntry(undefined)}/>;
}
createRoot(document.getElementById('root')!).render(<Fixture/>);
