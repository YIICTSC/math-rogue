import React, { useState } from 'react'
import { createRoot } from 'react-dom/client'
import MiniGameSelectScreen from '../../src/components/MiniGameSelectScreen'
import MiniGameRouter from '../../src/components/MiniGameRouter'
import { GameMode, GameScreen } from '../../src/types'
import { audioService } from '../../src/services/audioService'
import { useMonstersAudio, monstersAceCue } from '../../src/mini-games/gakuro-monsters/monstersAudio'
import '../../src/styles.css'

type Screen = Parameters<typeof useMonstersAudio>[0]
// Test-only state adapter to exercise every score through the production hook.
// The separate normal router mode below uses the actual playable game.
const states = [
  {page:'title'}, {page:'route',region:'school'}, {page:'battle',battle:{}},
  {page:'battle',battle:{school:'rival'}}, {page:'field',region:'school'},
  {page:'field',region:'forest',time:'day'}, {page:'field',region:'water'},
  {page:'field',region:'mine'}, {page:'field',region:'city'}, {page:'field',region:'volcano'},
  {page:'field',region:'snow'}, {page:'field',region:'stars'}, {page:'field',region:'dragon'},
  {page:'field',region:'forest',time:'night'}, {page:'lab',region:'school'},
  {page:'cup',region:'school'}, {page:'shop',region:'school'}, {page:'quiz',study:true},
  {page:'battle',battle:{tower:{floor:5}}}, {page:'battle',battle:{cup:{round:7}}},
  {page:'result',battle:{outcome:'caught'}}, {page:'result',battle:{outcome:'victory'}},
  {page:'result',battle:{outcome:'defeat'}}, {page:'ending'},
] as unknown as readonly Screen[]
function CueProbe({exit}:{exit:()=>void}){
  const [scene,select]=useState(states[0])
  useMonstersAudio(scene)
  return <section data-qa-monsters-probe={monstersAceCue(scene)}>
    {states.map(s=><button key={monstersAceCue(s)} data-qa-cue={monstersAceCue(s)} onClick={()=>select(s)}>{monstersAceCue(s)}</button>)}
    <button onClick={exit}>Exit soundtrack probe</button>
  </section>
}
const isProbe=new URL(location.href).searchParams.has('probe')
function App(){
  const [screen,setScreen]=useState(GameScreen.MINI_GAME_SELECT)
  const [probe,setProbe]=useState(false)
  const [host,setHost]=useState(false)
  const selector=screen===GameScreen.MINI_GAME_SELECT
  const startHost=async()=>{
    await audioService.unlockAudio()
    audioService.setBgmMode('NEW')
    await audioService.playBGM('menu',true,{theme:'elementary'})
    setHost(true)
  }
  return <main className="start-menu-root" style={{position:'relative',height:'100dvh'}}>
    {!host?<button data-qa-host-audio onClick={()=>void startHost()}>Prepare host audio</button>
      : isProbe?probe?<CueProbe exit={()=>setProbe(false)}/>:<button data-qa-start-probe onClick={()=>setProbe(true)}>Start soundtrack probe</button>
      : selector?<MiniGameSelectScreen onSelect={setScreen} onBack={()=>{}} totalMathCorrect={0} mainClearCount={0} isDebug={false} languageMode="JAPANESE"/>
      : <MiniGameRouter screen={screen} onBack={()=>setScreen(GameScreen.MINI_GAME_SELECT)} languageMode="JAPANESE" problemMode={GameMode.ADDITION}/>
    }
  </main>
}
createRoot(document.getElementById('root')!).render(<App/>)
