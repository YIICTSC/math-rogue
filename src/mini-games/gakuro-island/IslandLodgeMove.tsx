import {useEffect,useMemo,useRef,useState} from 'react';
import {ArrowLeft,MapPin,Redo2,Undo2} from 'lucide-react';
import {IslandLodgeSite,projectLodgeSurvey} from './IslandLodgeSite';
import {lodgeMoveChoice,prepareLodgeMove,surveyIslandLodgeMoves,type LodgeMoveChoice,type LodgeMoveCode,type LodgeMoveHistory} from './islandLodgeMoveActions';
import type {IslandState} from './engine';
import type {IslandLodgePlacement} from './islandLodgePlacement';
import './islandLodgeMove.css';

type Props={state:IslandState;lang:0|1|2;lowQuality:boolean;history:LodgeMoveHistory;onMove:(choice:LodgeMoveChoice)=>LodgeMoveCode;onBack:()=>void};
const point=(p:{x:number;z:number})=>(p.x+1)+' / '+(p.z+1);
const notices:Record<LodgeMoveCode,readonly [string,string,string]>={
 moved:['宿を移設して保存しました。新しい正面入口から入れます。','Lodge moved and saved. Its new front door is ready.','やどを うつして ほぞんしたよ。あたらしい いりぐちから はいれるよ。'],
 undone:['宿を前の場所に戻して保存しました。','Previous lodge site restored and saved.','やどを まえの ばしょに もどして ほぞんしたよ。'],
 redone:['宿を移設先に戻して保存しました。','Lodge relocation redone and saved.','やどを あたらしい ばしょに もどして ほぞんしたよ。'],
 stale:['島の記録が変わりました。島を開き直してください。','The save changed. Reopen the island.','しまの きろくが かわったよ。しまを ひらきなおそう。'],
 blocked:['道や入口を保てないため変更していません。','The route or entrance is blocked. Nothing moved.','みちや いりぐちが ふさがるから、うつさなかったよ。'],
 unavailable:['今は宿を移せません。','Lodge relocation is unavailable.','いまは やどを うつせないよ。'],
 'save-failed':['保存できなかったため、宿の場所と履歴はそのままです。','Could not save. The lodge and edit history are unchanged.','ほぞん できなかったので、やども きろくも そのままです。'],
};
export function IslandLodgeMove({state,lang,lowQuality,history,onMove,onBack}:Props){
 const L=(ja:string,en:string,hi:string)=>[ja,en,hi][lang];
 const [selected,select]=useState(0),[review,setReview]=useState<LodgeMoveChoice>(),[notice,setNotice]=useState<LodgeMoveCode>();
 const [done,setDone]=useState<{before:IslandLodgePlacement;after:IslandLodgePlacement}>();
 const cancel=useRef<HTMLButtonElement>(null),status=useRef<HTMLParagraphElement>(null);
 useEffect(()=>{if(review)cancel.current?.focus();},[review]);
 const snapshot=useMemo(()=>surveyIslandLodgeMoves(state),[state]);
 const planned=review?prepareLodgeMove(state,history,review):null;
 const prior=planned&&'before'in planned?planned.before:done?.before??snapshot?.before;
 const site=planned&&'after'in planned?planned.after:done?.after??snapshot?.choices.at(selected);
 const view=useMemo(()=>site?projectLodgeSurvey(state,{code:'placeable',plan:site}):null,[state,site]);
 const begin=(choice:LodgeMoveChoice)=>{setNotice(undefined);setDone(undefined);setReview(choice);};
 const finish=()=>{
  if(!review)return;
  const result=onMove(review);setNotice(result);
  if(result!=='save-failed')setReview(undefined);
  if((result==='moved'||result==='undone'||result==='redone')&&planned&&'after'in planned){setDone(planned);select(0);}
  requestAnimationFrame(()=>status.current?.focus({preventScroll:true}));
 };
 const prev=history.past.at(-1),next=history.future.at(-1);
 return <section className="island-lodge island-lodge-move" data-island-lodge-move data-lodge-location={snapshot?point(snapshot.before.origin):''}>
  <p>{L('宿の記録はそのままに、島の中で場所だけを移せます。お金や材料はかかりません。','Move the building without losing stay records. No coins or materials are used.','やどの きろくは そのまま。コインも ざいりょうも つかわず ばしょを うつせるよ。')}</p>
  <p role="status" tabIndex={-1} ref={status} data-lodge-move-status={notice??'idle'}>{notice?notices[notice][lang]:''}</p>
  {snapshot?<p><MapPin size={16}/>{L('いまの場所','Current site','いまの ばしょ')} · {point(snapshot.before.origin)}</p>:<p>{L('使える宿がありません。','No usable lodge is built.','つかえる やどが ないよ。')}</p>}
  {!review&&!done&&Boolean(snapshot?.choices.length)&&<div className="island-lodge-actions" aria-label={L('移設候補','Relocation options','うつす こうほ')}>
   {snapshot?.choices.map((p,i)=><button type="button" key={point(p.origin)} data-lodge-move-option={i} aria-pressed={i===selected}
    onClick={()=>{select(i);setNotice(undefined);}}>{L('候補','Site','こうほ')} {i+1} · {point(p.origin)}</button>)}
  </div>}
  {site&&prior&&view&&<IslandLodgeSite survey={view} lang={lang} lowQuality={lowQuality} previous={prior} committed={Boolean(done)}/>}
  {!site&&snapshot&&<p>{L('いまは通り道を残せる別の場所がありません。宿はそのままです。','No other site preserves the island routes right now. The lodge stays where it is.','いまは とおりみちを のこせる べつの ばしょが ないよ。やどは そのままだよ。')}</p>}
  {review?<div className="island-lodge-move-confirm">
    <p>{L('場所の変更を確認','Review the move','ばしょの へんこうを かくにん')} · {point(review.kind==='undo'?review.step.to:review.step.from)} → {point(review.kind==='undo'?review.step.from:review.step.to)}</p>
    <button type="button" ref={cancel} data-lodge-move-cancel onClick={()=>{setReview(undefined);setNotice(undefined);}}>{L('やめる','Cancel','やめる')}</button>
    <button type="button" data-lodge-move-confirm disabled={!planned||!('after'in planned)} onClick={finish}>{L('変更して保存','Apply and save','へんこうして ほぞん')}</button>
   </div>:<div className="island-lodge-actions">
    {!done&&snapshot&&site&&<button type="button" data-lodge-move-review onClick={()=>begin(lodgeMoveChoice(state,snapshot.before.origin,site.origin))}>{L('この場所への移設を確認','Review this relocation','この ばしょへの いせつを かくにん')}</button>}
    {done&&<button type="button" data-lodge-move-more onClick={()=>{setNotice(undefined);setDone(undefined);}}>{L('別の候補を見る','See other sites','べつの こうほを みる')}</button>}
    <button type="button" data-lodge-move-undo disabled={!prev||!snapshot} onClick={()=>prev&&begin({kind:'undo',step:prev})}><Undo2 size={16}/>{L('元に戻す','Undo','もとに もどす')}</button>
    <button type="button" data-lodge-move-redo disabled={!next||!snapshot} onClick={()=>next&&begin({kind:'redo',step:next})}><Redo2 size={16}/>{L('やり直す','Redo','やりなおす')}</button>
   </div>}
  <button type="button" data-lodge-move-leave onClick={onBack}><ArrowLeft size={16}/>{L('工作台に戻る','Back to workshop','こうさくだいへ もどる')}</button>
 </section>;
}
