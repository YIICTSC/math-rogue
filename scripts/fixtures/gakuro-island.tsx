import React,{useState} from 'react';
import {createRoot} from 'react-dom/client';
import MiniGameSelectScreen from '../../src/components/MiniGameSelectScreen';
import MiniGameRouter from '../../src/components/MiniGameRouter';
import {GameMode,GameScreen,type AssignmentPayload,type LanguageMode} from '../../src/types';
import '../../src/styles.css';

const raw=new URL(location.href).searchParams.get('lang');
const languageMode:LanguageMode=raw==='en'?'ENGLISH':raw==='hi'?'HIRAGANA':'JAPANESE';
const missionAssignment:AssignmentPayload|null=new URL(location.href).searchParams.has('mission-assignment')?{
 id:'island-mission-qa',title:'Island assignment test',units:[{id:'QA_MATH',name:'Grade 1 addition',modes:['NATIVE_MATH_G1_ADD_SUB_20'],targetCorrect:1}],
 customProblems:[],gameMode:'FREE',answerMode:'CHOICE',dueAt:'2026-12-31T00:00:00Z',createdAt:'2026-07-01T00:00:00Z',requirementType:'required',
}:null;
function App(){
 const [screen,setScreen]=useState<GameScreen>(GameScreen.MINI_GAME_SELECT);
 return <main className="start-menu-root" style={{position:'relative',height:'100dvh'}}>
 {screen===GameScreen.MINI_GAME_SELECT
  ? <MiniGameSelectScreen onSelect={setScreen} onBack={()=>{}} totalMathCorrect={0} mainClearCount={0} isDebug={false} languageMode={languageMode}/>
  : <MiniGameRouter screen={screen} onBack={()=>setScreen(GameScreen.MINI_GAME_SELECT)} languageMode={languageMode}
    problemMode={GameMode.ADDITION} assignment={missionAssignment}/>}
 </main>;
}
createRoot(document.getElementById('root')!).render(<App/>);
