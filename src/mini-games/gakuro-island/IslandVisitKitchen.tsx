import {useEffect,useRef} from 'react';
import type {IslandVisitCookAction,IslandVisitCookView} from './islandVisitWire';
import type {VisitCookPhase} from './islandVisitCook';
import './islandVisitKitchen.css';
type Lang=0|1|2;
const cue={
 prep:['野菜を切る番です。','Chop the vegetables.','やさいを きる ばん。'],broth:['だしを入れる番です。','Pour in the broth.','だしを いれる ばん。'],
 stir:['野菜とだしを混ぜます。','Stir the soup.','やさいと だしを まぜよう。'],season:['味をととのえます。','Season the soup.','あじを ととのえよう。'],
 simmer:['コトコト。煮えるまで待ちましょう。','The soup is simmering. Wait for the cue.','ことこと。にえるまで まとう。'],
 serve:['できあがり。器によそえます！','Ready! Serve the soup.','できあがり。うつわに よそおう！'],
 done:['2人でスープを作れました！','You made the soup together!','ふたりで すうぷを つくれた！']
} as const;
const labels={chop:['野菜を切る','Chop vegetables','やさいを きる'],broth:['だしを入れる','Add broth','だしを いれる'],
 stir:['かき混ぜる','Stir the soup','まぜる'],season:['味つけする','Season','あじを つける'],serve:['器によそう','Serve the soup','うつわに よそう']} as const;
function Stove({phase}:{phase:VisitCookPhase}){
 const bowl=phase==='done',broth=phase!=='prep'&&phase!=='broth';
 return <svg aria-hidden="true" className="island-kitchen-picture" viewBox="0 0 280 94">
  <rect width="280" height="94" fill="#e3ecca"/>
  <path d="M0 65h280v29H0z" fill="#c98e60"/><path d="M13 82h254" stroke="#b87952" strokeWidth="2"/>
  {bowl?<><ellipse cx="140" cy="74" rx="62" ry="9" fill="#dab389"/>
   <path d="M88 52h104q-10 28-52 28T88 52z" fill="#b9e0cf" stroke="#45776a" strokeWidth="2"/>
   <ellipse cx="140" cy="52" rx="52" ry="9" fill="#ffdc7b" stroke="#45776a" strokeWidth="2"/>
   <path d="M118 51h8m12 3h6m11-4h7" stroke="#d27f32" strokeWidth="3" strokeLinecap="round"/>
  </>:<><path d="M84 57H62q-5 0-5-7t5-6h19m113 13h22q5 0 5-7t-5-6h-19" fill="none" stroke="#537c78" strokeWidth="6"/>
   <path d="M80 38h120l-9 39H89z" fill="#83b3a2" stroke="#416c69" strokeWidth="2"/>
   <ellipse cx="140" cy="38" rx="60" ry="12" fill={broth?'#ffe38c':'#b8d4ae'} stroke="#416c69" strokeWidth="2"/>
   {phase!=='prep'&&<path d="M112 35h9m12 6h6m15-5h9" fill="none" stroke="#da753c" strokeWidth="5" strokeLinecap="round"/>}
   {phase==='prep'&&<><rect x="204" y="65" width="61" height="15" rx="5" fill="#e6bb7d"/><path d="M214 71l12-6 17 2-14 8z" fill="#ed8b42"/><circle cx="251" cy="72" r="4" fill="#56834e"/></>}
   {phase==='stir'&&<path d="M128 40l40-20" stroke="#875e45" strokeWidth="5" strokeLinecap="round"/>}
  </>}
  {(phase==='simmer'||phase==='serve'||bowl)&&<g className="island-kitchen-steam" fill="none" stroke="#fbfbeb" strokeWidth="2.5" strokeLinecap="round">
   <path d="M119 31q-8-7 0-11t0-10m21 20q-7-7 0-11t0-10m22 23q-8-7 0-11t0-10"/>
  </g>}
 </svg>;
}
export function IslandVisitKitchen({lang,role,game,act}:{lang:Lang;role:'host'|'guest';game?:IslandVisitCookView;act:(m:IslandVisitCookAction)=>void}){
 const L=(j:string,e:string,k:string)=>[j,e,k][lang];
 const board=game?.type==='cook-board'?game:null,offer=game?.type==='cook-offer'?game:null;
 const wasOffered=useRef(false),focus=useRef<HTMLParagraphElement>(null);
 useEffect(()=>{if(offer)wasOffered.current=true;else if(board&&role==='guest'&&wasOffered.current){wasOffered.current=false;focus.current?.focus({preventScroll:true});}},[board,offer,role]);
 if(role==='guest'&&!board&&!offer)return null;
 return <fieldset className="island-visit-cook" data-island-visit-cook={board?.phase??(offer?'offered':'idle')}>
  <legend>{L('いっしょに台所','Shared island kitchen','いっしょに だいどころ')}</legend>
  {!board&&role==='host'&&<>
   <p>{L('下ごしらえと火加減を交代し、島のスープを1皿作ります。','Two visitors take turns to make one bowl of island soup.','やくわりを こうたいして、しまの すうぷを つくろう。')}</p>
   <button type="button" onClick={()=>act({type:'cook-start'})}>{L('共同料理を始める','Start cooking together','いっしょに りょうりを はじめる')}</button>
  </>}
  {offer&&<>
   <p>{L('試験のスープです。普段の食材・レシピ・記録は変わりません。','This is a test soup. It does not change your normal ingredients, recipes, or records.','おためしの すうぷです。いつもの しょくざいや きろくは かわりません。')}</p>
   <button type="button" disabled={offer.full} onClick={()=>act({type:'cook-join',round:offer.round,attempt:offer.attempt})}>{L('共同料理に参加する','Join the kitchen','いっしょに りょうりに さんか')}</button>
   {offer.full&&<p>{L('台所は2人が参加中です。','Two cooks are already in the kitchen.','だいどころには ふたり います。')}</p>}
  </>}
  {board&&<>
   <div className="island-kitchen-recipe"><strong>{L('島のやさいスープ','Island vegetable soup','しまの やさいすうぷ')}</strong><span data-island-cook-turn={board.turn}>{board.turn}/6</span></div>
   <Stove phase={board.phase}/>
   {board.role&&<p><strong>{L('あなたの担当：','Your role: ','あなたの たんとう：')}</strong>{board.role==='prep'?L('下ごしらえ','Prep cook','したごしらえ'):L('火加減','Stove cook','ひかげん')}</p>}
   <p role="status" ref={focus} tabIndex={-1} aria-live="polite">{board.people<2?L('2人の参加を待っています。','Waiting for two cooks.','ふたりの さんかを まっています。'):cue[board.phase][lang]}</p>
   <div className="island-kitchen-controls">
    {role==='guest'&&board.move&&<button type="button" data-island-cook-action={board.move} onClick={()=>{if(board.move)act({type:'cook-act',round:board.round,attempt:board.attempt,turn:board.turn,move:board.move});}}>{labels[board.move][lang]}</button>}
    <button type="button" onClick={()=>role==='host'?act({type:'cook-stop'}):act({type:'cook-leave',round:board.round,attempt:board.attempt})}>{role==='host'?L('共同料理を終了','End cooking activity','りょうりを おわる'):L('料理だけをやめる','Leave only the kitchen','りょうりだけを やめる')}</button>
   </div>
  </>}
 </fieldset>;
}
