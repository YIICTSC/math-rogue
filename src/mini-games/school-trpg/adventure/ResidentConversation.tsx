import {useEffect,useRef,useState} from 'react';
import type {Adventure} from './state';
import type {Biome,Text} from './content';
import type {Resident} from './world';
import type {Local} from './ui';
import {FrontierHeroVoiceSpeaker,unlockFrontierHeroVoice,type FrontierHeroVoice} from './frontierHeroVoice';
import {frontierResidentVoice,frontierResidentLines,frontierResidentReading,type ResidentVoiceEvent} from './residentVoice';

type ConversationSubject={id:string;name:Text};
type Scene={resident:ConversationSubject;event:string;voice:FrontierHeroVoice;lines:readonly Text[];index:number;scope:string;reading?:(copy:Text)=>string;autoReveal?:boolean};
type Status='playing'|'completed'|'unavailable'|'cancelled';
const compactButton={minWidth:0,minHeight:34,padding:'5px 2px',fontSize:11,whiteSpace:'nowrap' as const};
let active:AbortController|undefined;
/** A conversation belongs to the actual action accepted by the engine. No
 * automatic speech on opening a panel, no trust changes when paging/replaying,
 * no stale audio after another NPC, language, dispatch, or screen change. */
export function useResidentConversation(scope:string|undefined,t:Local){
 const engine=useRef<FrontierHeroVoiceSpeaker|null>(null),controller=useRef<AbortController|null>(null);
 const [scene,setScene]=useState<Scene|null>(null),[status,setStatus]=useState<Status>('cancelled');
 const panelRef=useRef<HTMLElement|null>(null);
 function stop(){
  const previous=controller.current;
  controller.current=null;previous?.abort();if(active===previous)active=undefined;
 }
 useEffect(()=>{stop();setScene(null);setStatus('cancelled');return stop;},[scope]);
 useEffect(()=>()=>{stop();engine.current?.dispose();engine.current=null;},[]);
 // The island's resident cards scroll inside a compact lower rail. Reveal a
 // newly accepted exchange at the top of that rail, without moving the map.
 useEffect(()=>{if(!scene?.autoReveal||scene.index!==0||scene.scope!==scope)return;const frame=requestAnimationFrame(()=>panelRef.current?.scrollIntoView({block:'start',inline:'nearest'}));return ()=>cancelAnimationFrame(frame);},[scene?.resident.id,scene?.event,scene?.index,scope]);
 function unlock(){try{unlockFrontierHeroVoice();}catch{/* Text remains usable. */}}
 function speak(next:Scene){
  stop();active?.abort();
  const current=new AbortController();controller.current=current;active=current;
  current.signal.addEventListener('abort',()=>{if(controller.current===current)setStatus('cancelled');},{once:true});
  const text=(next.reading??frontierResidentReading)(next.lines[next.index]);setStatus('playing');
  try{
   engine.current??=new FrontierHeroVoiceSpeaker();
   void engine.current.speak(next.voice,text,current.signal,next.lines[next.index][0]).then(result=>{
    if(controller.current===current&&!current.signal.aborted){setStatus(result);if(active===current)active=undefined;}
   }).catch(()=>{if(controller.current===current&&!current.signal.aborted)setStatus('unavailable');});
  }catch{if(controller.current===current)setStatus('unavailable');}
 }
 function startCustom(resident:ConversationSubject,event:string,voice:FrontierHeroVoice,lines:readonly Text[],perform:()=>boolean,reading?:(copy:Text)=>string,autoReveal=false){
  // Only the real accepted interaction starts speech. This interface also
  // serves the independent OneBlock state without fabricating a town save.
  unlock();
  const accepted=perform();
  if(accepted!==true||!scope||!lines.length)return accepted;
  const next:Scene={resident,event,voice,lines,index:0,scope,reading,autoReveal};
  setScene(next);speak(next);return accepted;
 }
 function start(s:Adventure,resident:Resident,event:ResidentVoiceEvent,perform:()=>boolean,origin?:Biome){
  return startCustom(resident,event,frontierResidentVoice(resident),frontierResidentLines(s,resident,event,origin),perform);
 }
 function close(){stop();setScene(null);setStatus('cancelled');}
 function advance(){
  if(!scene||scene.scope!==scope)return;
  if(scene.index+1>=scene.lines.length){close();return;}
  unlock();const next={...scene,index:scene.index+1};setScene(next);speak(next);
 }
 const panel=scene&&scene.scope===scope?<section ref={panelRef} className="sa-memory" data-frontier-npc-conversation={scene.resident.id} data-frontier-npc-event={scene.event} data-frontier-npc-line={scene.index} data-frontier-npc-voice={scene.voice.voice} data-frontier-npc-status={status} data-frontier-npc-compact={scene.autoReveal||undefined}
  aria-label={t(['住民との会話','Resident conversation','じゅうみんとの かいわ'])}
  style={{margin:'6px 0',padding:8,minWidth:0}}>
  <div className="sa-inline"><strong>{t(scene.resident.name)}</strong><small>{scene.index+1}/{scene.lines.length}</small></div>
  <p style={{margin:'6px 0',overflowWrap:'anywhere'}} aria-live="polite">{t(scene.lines[scene.index])}</p>
  <div className="sa-inline" style={scene.autoReveal?{display:'grid',gridTemplateColumns:'repeat(4,minmax(0,1fr))',gap:4}:{flexWrap:'wrap'}}>
   <button type="button" data-frontier-npc-next style={scene.autoReveal?compactButton:undefined} aria-label={scene.index+1===scene.lines.length?t(['会話を終える','Finish','はなしを おえる']):t(['次のことば','Next','つぎの ことば'])} onClick={advance}>{scene.autoReveal?(scene.index+1===scene.lines.length?t(['終了','Finish','おわる']):t(['次へ','Next','つぎ'])):(scene.index+1===scene.lines.length?t(['会話を終える','Finish','はなしを おえる']):t(['次のことば','Next','つぎの ことば']))}</button>
   <button type="button" data-frontier-npc-repeat style={scene.autoReveal?compactButton:undefined} aria-label={t(['もう一度聞く','Listen again','もういちど きく'])} onClick={()=>{unlock();speak(scene)}}>{scene.autoReveal?t(['再聴','Again','きく']):t(['もう一度聞く','Listen again','もういちど きく'])}</button>
   <button type="button" data-frontier-npc-stop style={scene.autoReveal?compactButton:undefined} aria-label={t(['音声を止める','Stop voice','おとを とめる'])} onClick={()=>{stop();setStatus('cancelled')}}>{scene.autoReveal?t(['停止','Stop','とめる']):t(['音声を止める','Stop voice','おとを とめる'])}</button>
   <button type="button" data-frontier-npc-close style={scene.autoReveal?compactButton:undefined} aria-label={t(['閉じる','Close','とじる'])} onClick={close}>{scene.autoReveal?t(['閉じる','Close','とじる']):t(['閉じる','Close','とじる'])}</button>
  </div>
  {status==='unavailable'&&<small>{t(['音声を再生できません。会話は読めます。','Voice unavailable. You can still read the conversation.','おんせいを ながせません。おはなしは よめます。'])}</small>}
 </section>:null;
 return {start,startCustom,panel,close};
}
