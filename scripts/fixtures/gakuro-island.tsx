import React,{useState} from 'react';
import {createRoot} from 'react-dom/client';
import MiniGameSelectScreen from '../../src/components/MiniGameSelectScreen';
import MiniGameRouter from '../../src/components/MiniGameRouter';
import {GameMode,GameScreen,type LanguageMode} from '../../src/types';
import '../../src/styles.css';

const raw=new URL(location.href).searchParams.get('lang');
const languageMode:LanguageMode=raw==='en'?'ENGLISH':raw==='hi'?'HIRAGANA':'JAPANESE';
function App(){
 const [screen,setScreen]=useState<GameScreen>(GameScreen.MINI_GAME_SELECT);
 return <main className="start-menu-root" style={{position:'relative',height:'100dvh'}}>
 {screen===GameScreen.MINI_GAME_SELECT
  ? <MiniGameSelectScreen onSelect={setScreen} onBack={()=>{}} totalMathCorrect={0} mainClearCount={0} isDebug={false} languageMode={languageMode}/>
  : <MiniGameRouter screen={screen} onBack={()=>setScreen(GameScreen.MINI_GAME_SELECT)} languageMode={languageMode}
    problemMode={GameMode.ADDITION}/>}
 </main>;
}
createRoot(document.getElementById('root')!).render(<App/>);
