import type {IslandPoint,IslandState} from './engine';
import {channelCost,MAX_CHANNEL_LENGTH,WATERFALL_ENERGY,type WaterfallAction,type ChannelResult} from './islandChannel';

export const CHANNEL_DIRECTIONS=[
 {dx:0,dz:-1,labels:['北','North','きた']},{dx:1,dz:0,labels:['東','East','ひがし']},
 {dx:0,dz:1,labels:['南','South','みなみ']},{dx:-1,dz:0,labels:['西','West','にし']},
] as const;
export function channelMessage(code:ChannelResult['code'],lang:0|1|2){
 const L=(ja:string,en:string,hi:string)=>[ja,en,hi][lang];
 switch(code){
  case 'dug':return L('水路を掘りました。','Channel dug.','すいろを ほったよ。');
  case 'fall-built':return L('水路の端に石造りの滝を作りました。','Built a stone waterfall at the end of the channel.','すいろの はしに いしの たきを つくったよ。');
  case 'fall-removed':return L('石造りの滝を撤去しました。','Removed the stone waterfall.','いしの たきを とりのぞいたよ。');
  case 'remove-fall-first':return L('埋め戻す前に滝を撤去してください。','Remove the waterfall before filling the channel.','すいろを うめる まえに、たきを とりのぞこう。');
  case 'filled':return L('水路を埋め戻しました。','Channel filled.','すいろを うめたよ。');
  case 'undone':return L('水路の工事を元に戻しました。','Undid the channel edit.','すいろの こうじを もどしたよ。');
  case 'redone':return L('水路の工事をやり直しました。','Redid the channel edit.','すいろの こうじを やりなおしたよ。');
  case 'need-energy':return L('エネルギーが足りません。','You need more energy.','エネルギーが たりないよ。');
  case 'energy-full':return L('エネルギーをこれ以上戻せません。','There is no room to refund the energy.','エネルギーを これいじょう もどせないよ。');
  case 'too-far':return L('水路の隣まで移動してください。','Walk next to the channel.','すいろの となりまで いこう。');
  case 'near-water':return L('池・海・川から離れた草地を選んでください。','Choose grass away from ponds, rivers, and the sea.','いけ・うみ・かわから はなれた くさちを えらぼう。');
  case 'would-block':return L('通り道をふさぐため、この水路は作れません。','This channel would cut off a route.','とおりみちを ふさぐので、この すいろは つくれないよ。');
  case 'occupied':return L('住人の道や建物などがある場所は掘れません。','Keep resident routes and existing objects clear.','じゅうにんの みちや たてものが ある ばしょは ほれないよ。');
  default:return L('この水路は安全に変更できません。','This channel cannot be edited safely.','この すいろは あんぜんに かえられないよ。');
 }
}
export type WaterfallDraft={end:IslandPoint;action:WaterfallAction};
type Props={fall?:WaterfallDraft;fallCode?:ChannelResult['code'];onPickFall:(draft:WaterfallDraft)=>void;onCommitFall:()=>void;lang:0|1|2;state:IslandState;cells:readonly IslandPoint[];filling:boolean;code?:ChannelResult['code'];
 blocked:boolean;notice:string;canUndo:boolean;canRedo:boolean;onAdd:(dx:number,dz:number)=>void;
 onRemovePoint:()=>void;onPreviewFill:()=>void;onCancel:()=>void;onConfirm:()=>void;onUndo:()=>void;onRedo:()=>void;onStudy:()=>void};
export function IslandChannelPanel({lang,state,cells,filling,code,blocked,notice,canUndo,canRedo,onAdd,onRemovePoint,
 onPreviewFill,onCancel,onConfirm,onUndo,onRedo,onStudy,fall,fallCode,onPickFall,onCommitFall}:Props){
 const L=(ja:string,en:string,hi:string)=>[ja,en,hi][lang];
 const confirmed=code==='dug'||code==='filled',selected=filling?(state.customChannel??[]):cells;
 const tip=selected.at(-1)??state.position;
 return <section className="island-pond-panel" data-island-channel-panel>
  <p>{L('となりから方向を選び、2〜5マスをつないで一度に掘ります。水路は島に1本。掘る・埋める工事は1マスにつきエネルギー1です。',
   'Start next to you and connect 2–5 squares. Each island can have one channel. Digging or filling costs one energy per square.',
   'となりから むきを えらび、2〜5マスを つなごう。すいろは しまに 1つ。ほる・うめるには 1マス エネルギー1だよ。')}</p>
  {!state.customChannel&&<div className="island-path-tools" role="group" aria-label={L('水路を伸ばす方向','Extend the channel','すいろを のばす むき')}>
   {CHANNEL_DIRECTIONS.map(({dx,dz,labels},i)=>{
    const x=tip.x+dx,z=tip.z+dz;
    return <button key={i} type="button" data-channel-direction={i} aria-label={labels[lang]+ ' ('+x+', '+z+')'}
     disabled={blocked||cells.length>=MAX_CHANNEL_LENGTH||cells.some(p=>p.x===x&&p.z===z)||(state.position.x===x&&state.position.z===z)}
     onClick={()=>onAdd(dx,dz)}>{labels[lang]} <small>({x}, {z})</small></button>;
   })}
   {!!cells.length&&<button type="button" data-channel-pop disabled={blocked} onClick={onRemovePoint}>{L('選択を1マス戻す','Remove last square','さいごの マスを はずす')}</button>}
  </div>}
  {state.customChannel&&!filling&&<button type="button" data-channel-fill disabled={blocked} onClick={onPreviewFill}>
   {L('埋め戻しを確認する','Preview filling','うめもどす ばしょを みる')}</button>}
  {state.customChannel&&!filling&&<section className="island-pond-confirm" aria-label={L('石造りの滝','Stone waterfall','いしの たき')}>
   <strong>{L('石造りの滝','Stone waterfall','いしの たき')}</strong>
   <p>{L('水路の端から水が流れ落ちる景色を作れます。施工または撤去する端の隣に立ってください。',
    'Add a stone cascade at either end. Stand next to the end you want to build on or clear.',
    'すいろの はしに みずが ながれる たきを つくれるよ。こうじする はしの となりに たとう。')}</p>
   <div className="island-path-tools">
    {state.customWaterfall?<button type="button" data-waterfall-remove disabled={blocked}
     onClick={()=>onPickFall({action:'fall-remove',end:state.customWaterfall!})}>{L('滝の撤去を確認','Preview removal','たきを とりのぞく ばしょを みる')}</button>:
     [state.customChannel[0],state.customChannel[state.customChannel.length-1]].map((end,i)=><button type="button" key={i} data-waterfall-end={i}
       disabled={blocked} aria-pressed={fall?.end.x===end.x&&fall.end.z===end.z} onClick={()=>onPickFall({action:'fall-build',end})}>
       {L(i===0?'端A':'端B',i===0?'End A':'End B',i===0?'はし A':'はし B')} ({end.x}, {end.z})
     </button>)}
   </div>
   {fall&&<><p>{L('消費エネルギー','Energy cost','つかう エネルギー')}: {WATERFALL_ENERGY} / {state.energy}</p>
    {fallCode&&fallCode!=='fall-built'&&fallCode!=='fall-removed'&&<p>{channelMessage(fallCode,lang)}</p>}
    <div className="island-path-tools">
     <button type="button" data-waterfall-confirm disabled={blocked||(fallCode!=='fall-built'&&fallCode!=='fall-removed')} onClick={onCommitFall}>
      {fall.action==='fall-build'?L('滝を作る','Build waterfall','たきを つくる'):L('滝を撤去する','Remove waterfall','たきを とりのぞく')}</button>
     <button type="button" data-waterfall-cancel onClick={onCancel}>{L('キャンセル','Cancel','やめる')}</button>
    </div>
   </>}
  </section>}
  {!!selected.length&&<div className="island-pond-confirm">
   <p>{L('選択','Selected','えらんだ マス')}: {selected.map(p=>'('+p.x+', '+p.z+')').join(' → ')}</p>
   <p>{L('消費エネルギー','Energy cost','つかう エネルギー')}: {channelCost(selected.length)} / {state.energy}</p>
   <p>{selected.length<2?L('あと1マス以上つないでください。','Connect at least one more square.','もう 1マス つなごう。'):
    confirmed?L('まとめて工事を確定できます。','Confirm to edit all selected squares.','えらんだ マスを まとめて こうじできるよ。'):
    code?channelMessage(code,lang):null}</p>
   <div className="island-path-tools">
    <button type="button" data-channel-confirm disabled={blocked||!confirmed} onClick={onConfirm}>
     {filling?L('水路を埋め戻す','Fill channel','すいろを うめる'):L('水路を掘る','Dig channel','すいろを ほる')}</button>
    <button type="button" data-channel-cancel onClick={onCancel}>{L('キャンセル','Cancel','やめる')}</button>
   </div>
  </div>}
  <div className="island-path-tools">
   <button type="button" data-channel-undo disabled={blocked||!canUndo} onClick={onUndo}>{L('水路を元に戻す','Undo channel edit','すいろの こうじを もどす')}</button>
   <button type="button" data-channel-redo disabled={blocked||!canRedo} onClick={onRedo}>{L('水路をやり直す','Redo channel edit','すいろの こうじを やりなおす')}</button>
   <button type="button" disabled={blocked} onClick={onStudy}>{L('問題','Study','もんだい')}</button>
  </div>
  {notice&&<p role="status">{notice}</p>}
 </section>;
}
