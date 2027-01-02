import {useEffect,useRef,useState} from 'react';
import {ChevronRight,Volume2,SkipForward,Pause,Play} from 'lucide-react';
import {assetUrl} from '../../utils/assetPaths';
import {audioService} from '../../services/audioService';
import {ROSTER} from './engine';
import {RIVAL_IDS,portraitPairPath,pairVoicePath} from './rivalCampaign';
import dialogue from './pairDialogue.json';
import expandedDialogue from './pairDialogueExpansion.json';
type Scene='opening'|'ending';
type SceneLines=readonly (readonly string[])[];
const scripts:Record<string,Record<Scene,SceneLines>>={...dialogue,...expandedDialogue};
export function PairStory({hero,ally,scene,lang,onFinish,onBack,onResume}:{hero:number;ally:number;scene:Scene;lang:number;onFinish:()=>void;onBack:()=>void;onResume?:()=>void}){
 const [index,setIndex]=useState(0),[playing,setPlaying]=useState(true),[replay,setReplay]=useState(0),[assetStatus,setAssetStatus]=useState('loading'),[voiceStatus,setVoiceStatus]=useState<'idle'|'loading'|'error'>('idle');
 const screen=useRef<HTMLDivElement>(null),done=useRef(false),finish=useRef(onFinish);finish.current=onFinish;
 const lines=scripts[RIVAL_IDS[hero]+'-'+RIVAL_IDS[ally]][scene],speaker=ROSTER[index===0?hero:ally],txt=(a:string,b:string,c:string)=>[a,b,c][lang];
 const next=()=>{setVoiceStatus('idle');audioService.stopSchoolClashVoice();if(index===lines.length-1){if(!done.current){done.current=true;finish.current();}}else setIndex(i=>i+1);};
 useEffect(()=>{
  if(!playing)return;
  setVoiceStatus(audioService.canPlayConversationVoice()?'loading':'idle');
  let active=true,timer=0,launch=0;
  const voice=pairVoicePath(hero,ally,scene,index);
  audioService.preloadSchoolClashVoices(lines.map((_,n)=>pairVoicePath(hero,ally,scene,n)));
  // Allow a complete utterance and readable subtitles, and still advance
  // gracefully in muted mode. Pause/next/replay/exit cancels pending playback.
  const reading=Math.min(6500,Math.max(1800,lines[index][lang].length*(lang===1?55:85)));
  // Parent scene changes and old battle scope cleanup run in the same
  // passive-effect pass. Start after that pass, not during it: otherwise the
  // first authored line can be cancelled before the player hears a syllable.
  launch=window.setTimeout(()=>{
   if(!active)return;const start=performance.now();
   void audioService.playSchoolClashVoice(voice,8).then(played=>{
    if(!active)return;
    // Do not silently skip the spoken line when the owner has voices on.
    // Muted dialogue keeps the original readable automatic text behavior.
    if(!played&&audioService.canPlayConversationVoice()){setVoiceStatus('error');setPlaying(false);return;}
    setVoiceStatus('idle');
    timer=window.setTimeout(()=>{if(!active)return;if(index<lines.length-1)setIndex(i=>i+1);else setPlaying(false);},Math.max(400,reading-(performance.now()-start)));
   });
  },100);
  return()=>{active=false;window.clearTimeout(launch);window.clearTimeout(timer);audioService.stopSchoolClashVoice();};
 },[hero,ally,scene,index,playing,replay,lang]);
 useEffect(()=>{const visibility=()=>{if(document.hidden){setVoiceStatus('idle');setPlaying(false);audioService.stopSchoolClashVoice();}};document.addEventListener('visibilitychange',visibility);return()=>document.removeEventListener('visibilitychange',visibility);},[]);
 return <div ref={screen} className="clash-pair-scene" data-pair-scene={scene} data-pair-lead={hero} data-pair-ally={ally} data-pair-line={index} data-pair-image={assetStatus} data-pair-playing={playing} data-pair-voice={voiceStatus}>
  <header className="clash-pair-heading"><small>AFTER SCHOOL CLASH　/　{scene==='opening'?'PROLOGUE':'EPILOGUE'}</small><h2>{scene==='opening'?txt('二人の放課後','An after-school story','ふたりの ほうかご'):txt('文化祭の約束','The festival promise','ぶんかさいの やくそく')}</h2></header>
  <div className="clash-pair-art"><img src={assetUrl(portraitPairPath(hero,ally,scene))} onLoad={()=>setAssetStatus('ready')} onError={()=>setAssetStatus('error')} alt={txt('二人の物語の挿絵','The pair’s story illustration','ふたりの ものがたりの え')}/>{assetStatus==='error'&&<span>{txt('画像を読み込めませんでした','Illustration unavailable','がぞうを よみこめませんでした')}</span>}</div>
  <div className="clash-pair-dialogue" data-allow-japanese aria-live="polite" role="status" style={{borderColor:speaker.color}}><div className="clash-pair-speaker" style={{color:speaker.color}}>{[speaker.name,speaker.en,speaker.kana][lang]}<small>{index+1} / {lines.length}</small></div><p>{lines[index][lang]}</p>{voiceStatus==='error'&&<small role="status" className="clash-pair-voice-error">{txt('音声を読み込めませんでした。もう一度聞くか、次へ進んでください。','Voice unavailable. Replay or choose Next.','こえを よみこめませんでした。もういちど きくか、つぎへ。')}</small>}</div>
  <footer className="clash-pair-buttons">
   <button data-pair-replay onClick={()=>{audioService.stopSchoolClashVoice();setVoiceStatus('idle');setPlaying(true);setReplay(n=>n+1);}} aria-label={txt('もう一度聞く','Replay voice','もういちど きく')}><Volume2 size={16}/></button>
   <button data-pair-pause onClick={()=>{if(playing)setVoiceStatus('idle');setPlaying(v=>!v);}} aria-label={playing?txt('停止','Pause voice','ていし'):txt('再生','Play voice','さいせい')}>{playing?<Pause size={16}/>:<Play size={16}/>}</button>
   <button data-pair-next onClick={()=>{setPlaying(true);next();}}>{index===lines.length-1?txt('進む','Proceed','すすむ'):txt('次へ','Next','つぎへ')}<ChevronRight size={16}/></button>
   <button data-pair-skip onClick={()=>{audioService.stopSchoolClashVoice();if(!done.current){done.current=true;finish.current();}}}>{txt('スキップ','Skip','スキップ')}<SkipForward size={16}/></button>
   {onResume&&<button data-classic-resume onClick={onResume}>{txt('中断から再開','Resume story','ちゅうだんから さいかい')}</button>}
   <button onClick={onBack}>{txt('キャラ選択へ','Character select','キャラせんたくへ')}</button>
  </footer>
 </div>;
}
