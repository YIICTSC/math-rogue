import {useEffect,useRef,useState} from 'react';
import type {Adventure} from './state';
import type {Biome,Text} from './content';
import type {Resident} from './world';
import type {Local} from './ui';
import {FrontierHeroVoiceSpeaker,unlockFrontierHeroVoice,type FrontierHeroVoice} from './frontierHeroVoice';
import {frontierResidentVoice,frontierResidentLines,frontierResidentReading,type ResidentVoiceEvent} from './residentVoice';

type Scene={resident:Resident;event:ResidentVoiceEvent;voice:FrontierHeroVoice;lines:readonly Text[];index:number;scope:string};
type Status='playing'|'completed'|'unavailable'|'cancelled';
let active:AbortController|undefined;
/** A conversation belongs to the actual action accepted by the engine. No
 * automatic speech on opening a panel, no trust changes when paging/replaying,
 * no stale audio after another NPC, language, dispatch, or screen change. */
export function useResidentConversation(scope:string|undefined,t:Local){
 const engine=useRef<FrontierHeroVoiceSpeaker|null>(null),controller=useRef<AbortController|null>(null);
 const [scene,setScene]=useState<Scene|null>(null),[status,setStatus]=useState<Status>('cancelled');
 function stop(){
  const previous=controller.current;
  controller.current=null;previous?.abort();if(active===previous)active=undefined;
 }
 useEffect(()=>{stop();setScene(null);setStatus('cancelled');return stop;},[scope]);
 useEffect(()=>()=>{stop();engine.current?.dispose();engine.current=null;},[]);
 function unlock(){try{unlockFrontierHeroVoice();}catch{/* Text remains usable. */}}
 function speak(next:Scene){
  stop();active?.abort();
  const current=new AbortController();controller.current=current;active=current;
  current.signal.addEventListener('abort',()=>{if(controller.current===current)setStatus('cancelled');},{once:true});
  const text=frontierResidentReading(next.lines[next.index]);setStatus('playing');
  try{
   engine.current??=new FrontierHeroVoiceSpeaker();
   void engine.current.speak(next.voice,text,current.signal,next.lines[next.index][0]).then(result=>{
    if(controller.current===current&&!current.signal.aborted){setStatus(result);if(active===current)active=undefined;}
   }).catch(()=>{if(controller.current===current&&!current.signal.aborted)setStatus('unavailable');});
  }catch{if(controller.current===current)setStatus('unavailable');}
 }
 function start(s:Adventure,resident:Resident,event:ResidentVoiceEvent,perform:()=>boolean,origin?:Biome){
  // Unlock synchronously in the click handler. Engine must still accept the
  // game action; an unavailable resident is never rewarded or spoken for.
  unlock();
  const accepted=perform();
  if(accepted!==true||!scope)return accepted;
  const next:Scene={resident,event,voice:frontierResidentVoice(resident),lines:frontierResidentLines(s,resident,event,origin),index:0,scope};
  setScene(next);speak(next);return accepted;
 }
 function close(){stop();setScene(null);setStatus('cancelled');}
 function advance(){
  if(!scene||scene.scope!==scope)return;
  if(scene.index+1>=scene.lines.length){close();return;}
  unlock();const next={...scene,index:scene.index+1};setScene(next);speak(next);
 }
 const panel=scene&&scene.scope===scope?<section className="sa-memory" data-frontier-npc-conversation={scene.resident.id} data-frontier-npc-event={scene.event} data-frontier-npc-line={scene.index} data-frontier-npc-voice={scene.voice.voice} data-frontier-npc-status={status}
  aria-label={t(['住民との会話','Resident conversation','じゅうみんとの かいわ'])}
  style={{margin:'6px 0',padding:8,minWidth:0}}>
  <div className="sa-inline"><strong>{t(scene.resident.name)}</strong><small>{scene.index+1}/{scene.lines.length}</small></div>
  <p style={{margin:'6px 0',overflowWrap:'anywhere'}} aria-live="polite">{t(scene.lines[scene.index])}</p>
  <div className="sa-inline" style={{flexWrap:'wrap'}}>
   <button type="button" data-frontier-npc-next onClick={advance}>{scene.index+1===scene.lines.length?t(['会話を終える','Finish','はなしを おえる']):t(['次のことば','Next','つぎの ことば'])}</button>
   <button type="button" data-frontier-npc-repeat onClick={()=>{unlock();speak(scene)}}>{t(['もう一度聞く','Listen again','もういちど きく'])}</button>
   <button type="button" data-frontier-npc-stop onClick={()=>{stop();setStatus('cancelled')}}>{t(['音声を止める','Stop voice','おとを とめる'])}</button>
   <button type="button" data-frontier-npc-close onClick={close}>{t(['閉じる','Close','とじる'])}</button>
  </div>
  {status==='unavailable'&&<small>{t(['音声を再生できません。会話は読めます。','Voice unavailable. You can still read the conversation.','おんせいを ながせません。おはなしは よめます。'])}</small>}
 </section>:null;
 return {start,panel,close};
}
