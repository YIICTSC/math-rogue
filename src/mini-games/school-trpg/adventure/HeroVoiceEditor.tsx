import React,{useEffect,useId,useRef,useState} from 'react';
import {Play,Square,RotateCcw,Volume2} from 'lucide-react';
import {FrontierHeroVoiceSpeaker,frontierHeroVoiceSupported,unlockFrontierHeroVoice} from './frontierHeroVoice';
import {defaultFrontierHeroVoice,HERO_VOICE_RANGES,sameFrontierHeroVoice,heroVoiceFor,type FrontierHeroVoice} from './heroVoiceSettings';
import type {Adventure} from './state';
import type {Local,Send} from './ui';
import type {Text} from './content';
import './frontierHeroVoice.css';
const samples=[
 {id:'hello',text:'こんにちは。今日もいい天気ですね。',label:['あいさつ','Greeting','あいさつ']},
 {id:'journey',text:'さあ、次の町へ出発しよう！',label:['冒険','Adventure','ぼうけん']},
 {id:'battle',text:'これが私の力だ！',label:['戦闘','Battle','せんとう']},
] as const;
type Status='idle'|'playing'|'completed'|'cancelled'|'unavailable';
const sliderNames={
 pitch:['声の高さ','Pitch','こえの たかさ'],
 tempo:['話す速さ','Speaking speed','はなす はやさ'],
 tone:['声色（深い・明るい）','Tone (deep · bright)','こわいろ（ふかい・あかるい）'],
 volume:['声の強さ','Voice strength','こえの つよさ'],
} satisfies Record<keyof typeof HERO_VOICE_RANGES,Text>;
const statusText:Record<Status,Text>={
 idle:['日本語の試聴ができます。','Preview Japanese speech.','にほんごの こえを きけます。'],
 playing:['音声を準備・再生中…','Preparing or playing…','こえを じゅんび・さいせいちゅう…'],
 completed:['試聴完了','Preview complete','しちょう おわり'],
 cancelled:['停止しました。音声の設定も確認してください。','Stopped. Check the game voice settings.','とめました。おとの せっていも みてね。'],
 unavailable:['音声を再生できませんでした。もう一度お試しください。','Voice unavailable. Please try again.','こえを さいせい できませんでした。もういちど ためしてね。'],
};
export function HeroVoiceEditor({value,portrait,t,onChange}:{value:FrontierHeroVoice;portrait:string;t:Local;onChange:(value:FrontierHeroVoice)=>void}){
 const id=useId(),engine=useRef<FrontierHeroVoiceSpeaker|null>(null),request=useRef<AbortController|null>(null);
 const [sample,setSample]=useState('hello');const [status,setStatus]=useState<Status>('idle');
 const stop=()=>{request.current?.abort();request.current=null;setStatus('idle');};
 useEffect(()=>()=>{request.current?.abort();engine.current?.dispose();engine.current=null;},[]);
 const update=(patch:Partial<FrontierHeroVoice>)=>{stop();onChange({...value,...patch});};
 const listen=async()=>{
   if(status==='playing'){stop();return;}
   if(!value.enabled||!frontierHeroVoiceSupported()){setStatus('unavailable');return;}
   // Direct user gesture is essential for iOS Web Audio.
   unlockFrontierHeroVoice();request.current?.abort();
   const controller=new AbortController();request.current=controller;setStatus('playing');
   const selected=samples.find(s=>s.id===sample)??samples[0];
   const speaker=engine.current??=new FrontierHeroVoiceSpeaker();
   const result=await speaker.speak(value,selected.text,controller.signal,selected.text);
   if(request.current===controller){request.current=null;setStatus(result);}
 };
 return <section className="sa-hero-voice sa-panel" aria-label={t(['主人公の声設定','Hero voice editor','しゅじんこうの こえせってい'])}>
  <div className="sa-hero-voice-head"><h2><Volume2 size={18}/>{t(['主人公の声','Hero voice','しゅじんこうの こえ'])}</h2><label className="sa-hero-voice-toggle">
   <input type="checkbox" checked={value.enabled} onChange={e=>update({enabled:e.target.checked})}/>{t(['ボイスを使用','Enable voice','こえを つかう'])}
  </label></div>
  <fieldset className="sa-hero-voice-bases"><legend>{t(['基本の声質','Base voice','きほんの こえ'])}</legend>
   <button type="button" aria-pressed={value.voice==='mio'} onClick={()=>update({voice:'mio'})}>{t(['女性系・ミオ','Feminine · Mio','じょせいけい・ミオ'])}</button>
   <button type="button" aria-pressed={value.voice==='yamato'} onClick={()=>update({voice:'yamato'})}>{t(['男性系・ヤマト','Masculine · Yamato','だんせいけい・ヤマト'])}</button>
  </fieldset>
  <div className="sa-hero-voice-sliders">
   {(Object.keys(HERO_VOICE_RANGES) as Array<keyof typeof HERO_VOICE_RANGES>).map(key=>{
    const [min,max]=HERO_VOICE_RANGES[key];return <label className="sa-hero-voice-slider" key={key} htmlFor={id+'-'+key}><span>{t(sliderNames[key])}</span><output>{key==='tone'?(value[key]>0?'+':'')+value[key].toFixed(2):Math.round(value[key]*100)+'%'}</output><input id={id+'-'+key} type="range" min={min} max={max} step={.05} value={value[key]} onChange={e=>update({[key]:Number(e.target.value)})}/></label>;
   })}
  </div>
  <div className="sa-hero-voice-preview">
   <label className="sa-field"><span>{t(['試聴する場面','Preview line','きく ばめん'])}</span>
    <select value={sample} onChange={e=>{stop();setSample(e.target.value);}}>{samples.map(s=><option key={s.id} value={s.id}>{t(s.label as unknown as Text)}</option>)}</select>
   </label>
   <div className="sa-hero-voice-buttons"><button type="button" className="sa-primary" disabled={!value.enabled&&status!=='playing'} onClick={()=>void listen()}>
     {status==='playing'?<Square size={17}/>:<Play size={17}/>} {t(status==='playing'?['停止','Stop','とめる']:['試聴','Preview','きいてみる'])}
   </button><button type="button" onClick={()=>{stop();onChange(defaultFrontierHeroVoice(portrait));}}><RotateCcw size={16}/>{t(['初期値','Reset','はじめの せってい'])}</button></div>
  </div>
  <p aria-live="polite" role="status" className="sa-hero-voice-status">{t(statusText[status])}</p>
  <small>{t(['ChibiTTSの日本語ボイスです。声の高さ・速さ・声色は独立に調整できます。ゲーム全体のボイス音量・消音設定が優先されます。','Japanese ChibiTTS voice. Pitch, speech speed, and tone are independent. The game voice volume and mute settings take priority.','チビTTSの にほんごの こえです。こえの たかさ・はやさ・こわいろを かえられます。ゲームの おとの せっていが ゆうせんです。'])}</small>
 </section>;
}
export function SavedHeroVoiceEditor({s,t,send}:{s:Adventure;t:Local;send?:Send}){
 const saved=heroVoiceFor(s.character),[draft,setDraft]=useState(saved),[notice,setNotice]=useState(false);
 useEffect(()=>{setDraft(heroVoiceFor(s.character));setNotice(false);},[s.id,s.character.voice,s.character.portrait]);
 return <><HeroVoiceEditor value={draft} portrait={s.character.portrait} t={t} onChange={v=>{setDraft(v);setNotice(false);}}/>
  <button className="sa-primary sa-hero-voice-save" type="button" disabled={!send||sameFrontierHeroVoice(saved,draft)} onClick={()=>{if(send?.({type:'hero-voice',voice:draft,revision:s.revision}))setNotice(true);}}>{t(['声設定を保存','Save voice settings','こえの せっていを ほぞん'])}</button>
  {notice&&<p role="status" className="sa-hint">{t(['声設定を反映しました。','Voice settings applied.','こえの せっていが かわりました。'])}</p>}</>;
}
