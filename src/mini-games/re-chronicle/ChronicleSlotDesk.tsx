import {useEffect,useRef,useState} from 'react';
import {CHRONICLE_SLOTS,backupBeforeNew,chronicleSlotKey,confirmFileAction,previewFileAction,selectedChronicleSlot,selectChronicleSlot,slotHasBackup,type ChronicleSlot,type FileAction,type FileReview} from './chronicleSaveSlots';
import {decodeChronicleSave,type RoomId} from './save';
import './chronicleSlots.css';
const text={
 title:['冒険の記録','ぼうけんの きろく','Adventure files'],choose:['この枠を使う','この わくを つかう','Use slot'],empty:['未使用','みしよう','Empty'],unknown:['読み取り不可・保護中','よめないため ほごちゅう','Unreadable · preserved'],
 copy:['コピー先','コピーさき','Copy to'],del:['削除','さくじょ','Delete'],undo:['直前の記録を復元','ひとつ まえの きろくを もどす','Restore backup'],back:['閉じる','とじる','Close'],
 active:['使用中','つかっている','Active'],confirm:['この変更を実行','この へんこうを おこなう','Confirm change'],cancel:['やめる','やめる','Cancel'],
 review:['保存先の現在の記録は、一世代だけ戻せます。','いまの きろくは ひとつまえまで もどせます。','One previous version of the destination is kept.'],
 ok:['記録を更新しました','きろくを こうしんしました','Files updated'],fail:['記録が変わったか、保存できません。選び直してください。','きろくが かわったか ほぞんできません。えらびなおして ください。','File changed or storage unavailable. Select again.']
} as const;
const valid=(raw:string|null)=>!!decodeChronicleSave(raw);
export function ChronicleSlotDesk({language,name,onChange}:{language?:string;name:(r:RoomId)=>string;onChange:()=>void}){
 const [open,setOpen]=useState(false),[pending,setPending]=useState<FileReview|null>(null),[msg,say]=useState<'ok'|'fail'|null>(null),[,refresh]=useState(0);
 const dlg=useRef<HTMLDialogElement>(null);useEffect(()=>{const el=dlg.current;if(!el)return;if(open&&!el.open)el.showModal();if(!open&&el.open)el.close()},[open]);
 const t=(k:keyof typeof text)=>text[k][language==='ENGLISH'?2:language==='HIRAGANA'?1:0];
 const active=selectedChronicleSlot();const close=()=>{setOpen(false);setPending(null);say(null)};
 const ask=(job:FileAction)=>{const r=previewFileAction(job,valid);setPending(r);say(r?null:'fail')};
 const run=()=>{if(!pending)return;const ok=confirmFileAction(pending,valid)==='ok';setPending(null);say(ok?'ok':'fail');if(ok)onChange();refresh(n=>n+1)};
 const label=(id:ChronicleSlot)=>{try{const raw=localStorage.getItem(chronicleSlotKey(id)),r=decodeChronicleSave(raw);return r?name(r.room)+' · '+r.visited.length:raw===null?t('empty'):t('unknown')}catch{return t('unknown')}};
 return <><button type="button" onClick={()=>setOpen(true)}>{t('title')} · {active}</button>
 <dialog className="rc-slot-dialog" ref={dlg} onCancel={close} aria-label={t('title')} data-gamepad-modal data-gamepad-navigation-root>
 <header><b>{t('title')}</b><button type="button" onClick={close} data-gamepad-back>{t('back')}</button></header>
 {pending?<section><b>{pending.job.kind==='copy'?pending.job.from+' → '+pending.job.to:pending.job.to+' · '+t(pending.job.kind==='remove'?'del':'undo')}</b>
 <p>{t('review')}</p><button type="button" autoFocus onClick={()=>setPending(null)}>{t('cancel')}</button><button type="button" onClick={run}>{t('confirm')}</button></section>:
 <div>{CHRONICLE_SLOTS.map(id=>{const l=label(id),writable=l!==t('unknown'),filled=writable&&l!==t('empty');return <section key={id}>
 <h3>{id} · {l}{id===active&&' · '+t('active')}</h3>
 {writable&&<button type="button" disabled={active===id} onClick={()=>{selectChronicleSlot(id);onChange();close()}}>{t('choose')}</button>}
 {filled&&CHRONICLE_SLOTS.filter(d=>d!==id).map(d=><button key={d} type="button" onClick={()=>ask({kind:'copy',from:id,to:d})}>{t('copy')} {d}</button>)}
 {filled&&<button type="button" onClick={()=>ask({kind:'remove',to:id})}>{t('del')}</button>}
 {writable&&slotHasBackup(id,valid)&&<button type="button" onClick={()=>ask({kind:'restore',to:id})}>{t('undo')}</button>}</section>})}</div>}
 {msg&&<output aria-live="polite">{t(msg)}</output>}</dialog></>;
}

export function NewChronicleAdventure({language,label,primary,onStart}:{language?:string;label:string;primary:boolean;onStart:()=>void}){
 const [request,set]=useState<{slot:ChronicleSlot;raw:string|null}|null>(null),[failed,fail]=useState(false);
 const dlg=useRef<HTMLDialogElement>(null);useEffect(()=>{const el=dlg.current;if(!el)return;if(request&&!el.open)el.showModal();if(!request&&el.open)el.close()},[request]);
 const t=(k:keyof typeof text)=>text[k][language==='ENGLISH'?2:language==='HIRAGANA'?1:0];
 const begin=()=>{const slot=selectedChronicleSlot();fail(false);try{const raw=localStorage.getItem(chronicleSlotKey(slot));if(raw===null){if(backupBeforeNew(slot,null,valid)==='ok')onStart();return}set({slot,raw});if(!valid(raw))fail(true)}catch{set({slot,raw:null});fail(true)}};
 const execute=()=>{if(!request)return;if(backupBeforeNew(request.slot,request.raw,valid)!=='ok'){fail(true);return}set(null);onStart()};
 return <><button type="button" className={primary?'rc-primary':undefined} data-gamepad-autofocus={primary?true:undefined} onClick={begin}>{label}</button>
 <dialog ref={dlg} className="rc-slot-dialog" aria-label={label} onCancel={()=>set(null)} data-gamepad-modal data-gamepad-navigation-root>
 <b>{label} · {request?.slot}</b><p>{failed?t('fail'):t('review')}</p>
 <button type="button" autoFocus data-gamepad-back onClick={()=>set(null)}>{t('cancel')}</button>
 {!failed&&<button type="button" onClick={execute}>{t('confirm')}</button>}</dialog></>;
}
