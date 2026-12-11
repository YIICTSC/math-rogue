/** Browser-only anonymous fixture using the real launcher, cover and placement TCG. */
import React,{useState} from 'react';
import {createRoot} from 'react-dom/client';
import MiniGameSelectScreen from '../../src/components/MiniGameSelectScreen';
import MiniGameRouter from '../../src/components/MiniGameRouter';
import {GameMode,GameScreen} from '../../src/types';
import {createPlacementBattle,createNewPlacementRun,savePlacementRun} from '../../src/mini-games/placement-tcg/placementTcgEngine';
import {PLACEMENT_TCG_EDITION_DECKS} from '../../src/mini-games/placement-tcg/placementTcgCards';
import '../../src/styles.css';

const card='MTCG_EVENT_KOKUGO_KANJI_TEST';
const deck=[...PLACEMENT_TCG_EDITION_DECKS.ELEMENTARY];
if(!deck.includes(card))deck[deck.length-1]=card;
const seed=Array.from({length:100},(_,i)=>48001+i).find(s=>createPlacementBattle(deck,0,s).player.hand.includes(card));
if(seed===undefined)throw Error('No deterministic starting hand contains the reviewed card');
savePlacementRun(createNewPlacementRun('ELEMENTARY',seed,deck));
function Fixture(){
 const [screen,setScreen]=useState<GameScreen>(GameScreen.MINI_GAME_SELECT);
 return <main className="start-menu-root" style={{position:'relative',height:'100dvh'}}>
 {screen===GameScreen.MINI_GAME_SELECT
  ? <MiniGameSelectScreen onSelect={setScreen} onBack={()=>{}} totalMathCorrect={0} mainClearCount={7} isDebug={false} languageMode="JAPANESE"/>
  : <MiniGameRouter screen={screen} onBack={()=>setScreen(GameScreen.MINI_GAME_SELECT)} problemMode={GameMode.ADDITION} languageMode="JAPANESE"/>}
 </main>;
}
createRoot(document.getElementById('root')!).render(<Fixture/>);
