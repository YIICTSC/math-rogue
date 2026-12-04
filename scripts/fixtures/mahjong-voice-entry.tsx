import React,{useState} from 'react';
import {createRoot} from 'react-dom/client';
import MiniGameSelectScreen from '../../src/components/MiniGameSelectScreen';
import MiniGameRouter from '../../src/components/MiniGameRouter';
import {GameMode,GameScreen,type LanguageMode} from '../../src/types';
import {audioService} from '../../src/services/audioService';
import '../../src/styles.css';

const mode=new URL(location.href).searchParams.get('lang');
const languageMode:LanguageMode=mode==='en'?'ENGLISH':mode==='hi'?'HIRAGANA':'JAPANESE';
Object.assign(window,{mahjongTestAudio:audioService});
function Harness(){
 const [screen,setScreen]=useState(GameScreen.MINI_GAME_SELECT);
 return screen===GameScreen.MINI_GAME_SELECT?
 <MiniGameSelectScreen onSelect={setScreen} onBack={()=>{}} totalMathCorrect={100000} mainClearCount={100} isDebug={false} debugMode={false} languageMode={languageMode}/>:
 <MiniGameRouter screen={screen} onBack={()=>setScreen(GameScreen.MINI_GAME_SELECT)} onFinish={()=>{}} problemMode={GameMode.ADDITION} languageMode={languageMode}/>;
}
createRoot(document.getElementById('root')!).render(<React.StrictMode><Harness/></React.StrictMode>);
