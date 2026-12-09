import {useEffect,useRef,useState} from 'react';
import {Music2,Volume2,VolumeX} from 'lucide-react';
import {INSTRUMENTS,INSTRUMENT_KEYS,instrumentKeyLabel,makeInstrumentNoise,scheduleIslandInstrument,type InstrumentId} from './islandInstruments';
import {IslandInstrumentModel} from './IslandInstrumentModel';
import './islandInstrumentStudio.css';

export function IslandInstrumentStudio({lang,sound,paused}:{lang:0|1|2;sound:boolean;paused:boolean}){
 const L=(ja:string,en:string,hi:string)=>[ja,en,hi][lang];
 const [id,setId]=useState<InstrumentId>('kalimba'),[last,setLast]=useState<number>(),[volume,setVolume]=useState(70);
 const [unavailable,setUnavailable]=useState(false);
 const room=useRef<HTMLElement>(null);
 const current=useRef<{ctx:AudioContext;bus:DynamicsCompressorNode;gain:GainNode;noise:AudioBuffer}|null>(null);
 const voices=useRef(new Map<number,{stop:()=>void;timer:ReturnType<typeof setTimeout>}>()),sequence=useRef(0);
 const flash=useRef<ReturnType<typeof setTimeout>|undefined>(undefined);
 const selected=INSTRUMENTS.find(i=>i.id===id)??INSTRUMENTS[0];
 const cancelVoices=()=>{
  for(const entry of voices.current.values()){clearTimeout(entry.timer);entry.stop();}
  voices.current.clear();
 };
 const shutdown=()=>{
  cancelVoices();if(flash.current)clearTimeout(flash.current);
  const active=current.current;current.current=null;if(active)void active.ctx.close().catch(()=>{});
 };
 useEffect(()=>{
  if(!sound||paused){shutdown();setLast(undefined);}
 },[sound,paused]);
 useEffect(()=>{
  if(current.current)current.current.gain.gain.setTargetAtTime(volume/100,current.current.ctx.currentTime,.027);
 },[volume]);
 useEffect(()=>{
  room.current?.focus({preventScroll:true});
  const hide=()=>{if(document.hidden){shutdown();setLast(undefined);}};
  document.addEventListener('visibilitychange',hide);
  return()=>{document.removeEventListener('visibilitychange',hide);shutdown();};
 },[]);
 const strike=(step:number)=>{
  if(paused||document.hidden||step<0||step>7)return;
  setLast(step);if(flash.current)clearTimeout(flash.current);
  flash.current=setTimeout(()=>setLast(undefined),280);
  if(!sound||volume===0)return;
  try{
   if(!current.current){
    const ctx=new AudioContext(),bus=ctx.createDynamicsCompressor(),gain=ctx.createGain();
    bus.threshold.value=-13;bus.knee.value=12;bus.ratio.value=9;bus.attack.value=.008;bus.release.value=.19;
    gain.gain.value=volume/100;bus.connect(gain).connect(ctx.destination);
    current.current={ctx,bus,gain,noise:makeInstrumentNoise(ctx)};
   }
   const {ctx,bus,noise}=current.current;
   if(ctx.state==='suspended')void ctx.resume().catch(()=>setUnavailable(true));
   if(voices.current.size>=6){
    const oldest=voices.current.keys().next().value;
    if(oldest!==undefined){const voice=voices.current.get(oldest);if(voice){clearTimeout(voice.timer);voice.stop();}voices.current.delete(oldest);}
   }
   const voice=scheduleIslandInstrument(ctx,bus,selected,step,noise),key=++sequence.current;
   voices.current.set(key,{stop:voice.stop,timer:setTimeout(()=>voices.current.delete(key),voice.duration*1000)});
  }catch{shutdown();setUnavailable(true);}
 };
 const change=(next:InstrumentId)=>{cancelVoices();if(flash.current)clearTimeout(flash.current);setLast(undefined);setId(next);};
 return <article ref={room} tabIndex={-1} className="island-instrument-studio" data-island-instrument-studio data-instrument={id}
  onKeyDown={event=>{
   if(event.altKey||event.ctrlKey||event.metaKey||event.repeat||event.target instanceof HTMLElement&&event.target.closest('input,select,textarea,[contenteditable]'))return;
   const step=INSTRUMENT_KEYS.findIndex(key=>key===event.key);
   if(step>=0){event.preventDefault();event.stopPropagation();strike(step);}
  }}>
  <div className="island-instrument-heading"><Music2 aria-hidden="true"/><div>
   <h3>{L('島の楽器スタジオ','Island instrument studio','しまの がっき スタジオ')}</h3>
   <p>{L('楽器を選んで自由に演奏。記録やエネルギーは使いません。','Choose an instrument and play freely. No journal or energy is used.','がっきを えらんで ならそう。きろくや エネルギーは つかわないよ。')}</p>
  </div></div>
  <div className="island-instrument-choices" role="group" aria-label={L('楽器を選ぶ','Choose an instrument','がっきを えらぶ')}>
   {INSTRUMENTS.map(item=><button type="button" key={item.id} aria-pressed={id===item.id} data-instrument-choice={item.id}
    onClick={()=>change(item.id)}><i style={{backgroundColor:item.color}} aria-hidden="true"/>{item.title[lang]}</button>)}
  </div>
  <div className="island-instrument-feature">
   <IslandInstrumentModel id={id} title={selected.title[lang]} lang={lang} color={selected.color}/>
   <div><h4>{selected.title[lang]}</h4><p>{selected.description[lang]}</p>
    <label className="island-instrument-volume">{sound?<Volume2 aria-hidden="true"/>:<VolumeX aria-hidden="true"/>}
     <span>{L('音量','Volume','おんりょう')}</span>
     <input type="range" min={0} max={100} value={volume} disabled={!sound||paused} onChange={e=>setVolume(Number(e.currentTarget.value))}/>
     <span aria-hidden="true">{volume}%</span></label>
    {!sound&&<p>{L('ゲームの効果音がオフです。','Game sound effects are off.','ゲームのおとが オフだよ。')}</p>}
    {unavailable&&sound&&<p role="status">{L('音声を再生できません。このまま操作は試せます。','Audio is unavailable. You can still try the controls.','おとは ならないけれど、そうさは ためせるよ。')}</p>}
   </div>
  </div>
  <div className="island-instrument-keys" role="group" aria-label={L('演奏ボタン','Play notes','えんそうボタン')}>
   {INSTRUMENT_KEYS.map((key,index)=><button type="button" key={key} disabled={paused} data-instrument-key={index}
    data-hit={last===index?'true':undefined} onClick={()=>strike(index)}><kbd aria-hidden="true">{key}</kbd>{instrumentKeyLabel(selected,index,lang)}</button>)}
  </div>
 </article>;
}
