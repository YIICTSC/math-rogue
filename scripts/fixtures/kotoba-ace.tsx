import React, { useState } from 'react';
import { createRoot } from 'react-dom/client';
import MiniGameSelectScreen from '../../src/components/MiniGameSelectScreen';
import MiniGameRouter from '../../src/components/MiniGameRouter';
import { GameMode, GameScreen } from '../../src/types';
import { audioService } from '../../src/services/audioService';
import '../../src/styles.css';

const assignment={id:'kotoba-ace-questions',title:'Energy questions',units:[],customProblems:[0,1,2].map(i=>({id:'energy-'+i,question:'1 + 1 = ?',answer:'2',options:['2','3','4','5']})),dueAt:'2099-01-01T00:00:00.000Z',gameMode:'FREE',answerMode:'CHOICE',createdAt:'2026-10-28T00:00:00.000Z'} as React.ComponentProps<typeof MiniGameRouter>['assignment'];
function App(){
 const [ready,setReady]=useState(false);
 const [screen,setScreen]=useState(GameScreen.MINI_GAME_SELECT);
 const [answers,setAnswers]=useState(0);
 const prepare=async()=>{
   await audioService.unlockAudio();
   audioService.setBgmMode('NEW');
   await audioService.playBGM('menu',true,{theme:'elementary'});
   setReady(true);
 };
 return <main className="start-menu-root" style={{position:'relative',height:'100dvh'}} data-answers={answers}>
  {!ready?<button data-qa-host-audio onClick={()=>void prepare()}>Prepare host audio</button>
   :screen===GameScreen.MINI_GAME_SELECT?<MiniGameSelectScreen onSelect={setScreen} onBack={()=>{}} totalMathCorrect={0} mainClearCount={0} isDebug={false} languageMode="JAPANESE"/>
   :<MiniGameRouter screen={screen} onBack={()=>setScreen(GameScreen.MINI_GAME_SELECT)} languageMode="JAPANESE" problemMode={GameMode.ADDITION} assignment={assignment} onAnswerResult={()=>setAnswers(n=>n+1)}/>}
 </main>;
}
createRoot(document.getElementById('root')!).render(<App/>);
