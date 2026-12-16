import React,{useEffect,useState} from 'react';
import {prepareApprovedIslandCottageMarker,reviewIslandCottageMarker,captureIslandCottageLayout,type LocalCottageDraft} from './islandVisitCottageProposal';
import {commitIslandCottageStore,islandCottageSaveId,readIslandCottageStore} from './islandVisitCottageStore';
import type {IslandState} from './engine';
import type {IslandVisitPanelSnapshot} from './islandVisitPanelState';

type Review=NonNullable<ReturnType<typeof reviewIslandCottageMarker>>;
type Layout=NonNullable<ReturnType<typeof captureIslandCottageLayout>>;
export type IslandVisitCottagePersistenceProps={
 lang:0|1|2; island:(recheck?:true)=>IslandState|null; snapshot:IslandVisitPanelSnapshot;
 fresh:()=>IslandVisitPanelSnapshot;layout:()=>Layout|null;session:()=>object|null;now?:()=>number;enableLegacy?:()=>Promise<boolean>;
};
export function IslandVisitCottagePersistence({lang,island,snapshot,fresh,layout,session,enableLegacy,now=Date.now}:IslandVisitCottagePersistenceProps){
 const active=island();
 const identity=active?.mode==='real'?islandCottageSaveId(active):null;
 const [saved,setSaved]=useState<{key:string;draft:LocalCottageDraft}|null>(null);
 const [review,setReview]=useState<{key:string;room:string;value:Review}|null>(null);
 const [busy,setBusy]=useState(false);
 const [status,note]=useState<'saved'|'storage-error'|'stale'|'invalid'|null>(null);
 const L=(ja:string,en:string,easy:string)=>[ja,en,easy][lang];
 const canView=Boolean(identity&&(snapshot.phase==='hosting'||snapshot.phase==='idle'||snapshot.phase==='ended'||snapshot.phase==='expired'));
 const draft=saved?.key===identity?saved?.draft:null;
 const room=snapshot.phase==='hosting'&&snapshot.expiresAt>now()&&snapshot.cottages?.seat===0?snapshot:null;
 const projection=layout();
 useEffect(()=>{
  if(!canView||!identity)return;
  let active=true;
  void (async()=>{
   const factory=globalThis.indexedDB;
   const loaded=factory&&await readIslandCottageStore(factory,identity);
   if(active){if(loaded&&'draft' in loaded)setSaved({key:identity,draft:loaded.draft});else note('storage-error');}
  })().catch(()=>{if(active)note('storage-error');});
  return()=>{active=false;};
 },[identity,canView]);
 if(!canView)return active?.mode==='real'&&!identity&&(snapshot.phase==='hosting'||snapshot.phase==='idle')?
  <section><p>{L('このセーブに、この端末専用の家の目印を保存できるようにします。島の内容やバックアップは変更しません。','Enable private cottage markers on this device. Island contents and backups stay unchanged.','この たんまつに いえの めじるしを のこす せっていです。')}</p>
  {snapshot.phase==='idle'&&enableLegacy&&<button type="button" data-island-cottage-enable-legacy disabled={busy} onClick={async()=>{
   setBusy(true);note(null);
   try{if(!await enableLegacy())note('storage-error');}catch{note('storage-error');}finally{setBusy(false);}
  }}>{L('目印の保存を有効にする','Enable marker saving','めじるしの ほぞんを つかう')}</button>}
  {status==='storage-error'&&<p role="status">{L('セーブを安全に更新できませんでした。島を開き直してお試しください。','The save could not be updated safely. Reopen the island and try again.','セーブを こうしんできませんでした。しまを ひらきなおしてください。')}</p>}</section>:null;
 const showReview=(tile:number)=>{
  if(!identity||!active||!projection||!room?.cottages||!draft||busy)return;
  const handle=session();
  if(!handle)return;
  const result=reviewIslandCottageMarker(active,projection,{...room.cottages,session:handle},draft,tile);
  note(result?null:'invalid');setReview(result?{key:identity,room:room.code,value:result}:null);
 };
 const pending=review&&review.key===identity&&room&&room.code===review.room&&room.cottages?.revision===review.value.revision?review:null;
 const confirm=async()=>{
  if(!pending||!identity||busy)return;
  setBusy(true);setReview(null);note(null);
  try{
   const result=await commitIslandCottageStore(globalThis.indexedDB,identity,disk=>{
    const latest=fresh(),current=island(true),handle=session();
    if(!handle||!current||islandCottageSaveId(current)!==identity||latest.phase!=='hosting'||
       latest.code!==pending.room||latest.expiresAt<=now()||latest.cottages?.seat!==0)return {code:'stale-room'};
    return prepareApprovedIslandCottageMarker(current,{...latest.cottages,session:handle},disk,pending.value,'confirm');
   });
   if('draft' in result){setSaved({key:identity,draft:result.draft});note('saved');}
   else if(result.code==='storage-error')note('storage-error');
   else {
    const reload=await readIslandCottageStore(globalThis.indexedDB,identity);
    if('draft' in reload)setSaved({key:identity,draft:reload.draft});
    note('stale');
   }
  }catch{note('storage-error');}finally{setBusy(false);}
 };
 return <section data-island-cottage-saved aria-label={L('この端末の家の目印','Local cottage markers','この たんまつの いえの めじるし')}>
  <h3>{L('この端末の家の目印','Local cottage markers','この たんまつの いえの めじるし')}</h3>
  <p>{L('場所と屋根色だけを記録します。家の所有権は引き継がず、3Dの島は変わりません。','Saves the plot and roof color only. Ownership does not carry over and your 3D island does not change.','ばしょと やねの いろだけ のこします。もちぬしや 3Dの しまは かわりません。')}</p>
  <ul>{draft?.markers.map(({x,z,style})=><li key={x+','+z} data-island-cottage-marker={x+','+z} data-roof={style}>{x+1}, {z+1} ·
   {({cedar:L('木の屋根','Cedar roof','きの やね'),mint:L('ミントの屋根','Mint roof','みんとの やね'),navy:L('紺の屋根','Navy roof','こんの やね')})[style]}</li>)}</ul>
  {room?.cottages&&projection&&draft&&draft.markers.length<3&&room.cottages.plots.filter(p=>p.seat!==null&&
   !draft.markers.some(m=>p.tile===m.z*projection.preview.width+m.x)).map(p=>
   <button key={p.tile} type="button" disabled={busy} data-island-cottage-review={p.tile} onClick={()=>showReview(p.tile)}>
    {L('目印を残す','Keep this marker','めじるしを のこす')} ({p.tile%projection.preview.width+1}, {Math.floor(p.tile/projection.preview.width)+1})
   </button>)}
  {pending&&<div>
   <p>{L('この場所の目印をこの端末に残しますか？','Keep this plot marker on this device?','この ばしょを この たんまつに のこしますか？')}</p>
   <button type="button" data-island-cottage-confirm onClick={()=>void confirm()}>{L('目印を保存','Save marker','めじるしを ほぞん')}</button>
   <button type="button" onClick={()=>setReview(null)}>{L('やめる','Cancel','やめる')}</button>
  </div>}
  {status&&<p role="status">{status==='saved'?L('目印を保存しました。','Marker saved.','めじるしを ほぞんしました。'):
   status==='storage-error'?L('この端末に保存できません。','Storage is unavailable on this device.','この たんまつに ほぞんできません。'):
   status==='invalid'?L('ここには目印を残せません。','This plot cannot be saved.','ここには めじるしを のこせません。'):
   L('島や通信の状態が変わりました。もう一度選んでください。','The island or visit changed. Select a plot again.','しまか つうしんが かわりました。もういちど えらんでね。')}</p>}
 </section>;
}
