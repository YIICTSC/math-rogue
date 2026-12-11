import {useState} from 'react';
import {createRoot} from 'react-dom/client';
import MiniGameSelectScreen from '../../src/components/MiniGameSelectScreen';
import MiniGameRouter from '../../src/components/MiniGameRouter';
import {GameMode,GameScreen,type LanguageMode} from '../../src/types';
import '../../src/styles.css';

const params=new URL(location.href).searchParams;
const mode=params.get('lang');
const lang:LanguageMode=mode==='en'?'ENGLISH':mode==='hi'?'HIRAGANA':'JAPANESE';
const debugMode=params.get('debug')==='1';
function Fixture(){
 const [screen,setScreen]=useState(params.has('direct')?GameScreen.MINI_GAME_GAKURO_FANTASIA:GameScreen.MINI_GAME_SELECT);
 return screen===GameScreen.MINI_GAME_SELECT
  ? <MiniGameSelectScreen onSelect={setScreen} onBack={()=>{}} totalMathCorrect={0} mainClearCount={0} isDebug={false} debugMode={debugMode} languageMode={lang}/>
  : <MiniGameRouter screen={screen} onBack={()=>setScreen(GameScreen.MINI_GAME_SELECT)} languageMode={lang} debugMode={debugMode} problemMode={GameMode.ADDITION}/>;
}
createRoot(document.getElementById('root')!).render(<Fixture/>);
