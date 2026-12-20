import React,{ useState } from 'react';
import { createRoot } from 'react-dom/client';
import AfterSchoolRush from '../../src/mini-games/after-school-rush/AfterSchoolRush';
import { pocketRound } from '../../src/mini-games/after-school-rush/pocket/genreCatalog';
import { audioService } from '../../src/services/audioService';

const app=audioService;
const cues:string[]=[];
const originalCue=app.playMiniRushCue.bind(app);
app.playMiniRushCue=cue=>{cues.push(cue);originalCue(cue);};

const debug=app as unknown as {
  ctx:AudioContext|null; bgmGain:GainNode|null; currentHtmlAudio:HTMLAudioElement|null;
  activeBgmHtmlAudios:Set<HTMLAudioElement>; activeSfxSources:Map<string,Set<AudioBufferSourceNode>>;
  activeHtmlSfx:Map<string,Set<HTMLAudioElement>>;
};
let other:(()=>void)|undefined;
Object.assign(window,{
  rushAudio:{
    app,cues,
    seed(id:string){
      const seed=Array.from({length:2000},(_,n)=>n).find(n=>pocketRound(n,1).key===id);
      if(seed===undefined)throw Error('Entered no real Mix seed');
      const previous=Math.random;Math.random=()=>seed/2**32;
      return ()=>{Math.random=previous;};
    },
    sibling(on:boolean){
      if(on)other=app.acquireBgmScene('event',{theme:'high-school'},40);
      else{other?.();other=undefined;}
    },
    observe(){
      return {bgm:debug.bgmGain?.gain.value??-1,track:app.getCurrentBgmType(),
        shellContext:debug.ctx, mutedHtml:[...debug.activeBgmHtmlAudios].every(e=>e.muted),
        rushSources:[...debug.activeSfxSources,...debug.activeHtmlSfx].filter(([key])=>key.startsWith('mini-rush-'))
          .reduce((n,[,set])=>n+set.size,0)};
    }
  }
});
function Entry(){
  const [shown,show]=useState(false);
  return <>
    <button id="open" onClick={()=>{app.init();void app.unlockAudio();void app.playBGM('map');show(true);}}>Open Rush</button>
    <button id="close" onClick={()=>show(false)}>Leave Rush</button>
    {shown&&<AfterSchoolRush languageMode="ENGLISH" onBack={()=>show(false)}/>}
  </>;
}
const mount=document.querySelector('#root');
if(mount)createRoot(mount).render(<Entry/>);
