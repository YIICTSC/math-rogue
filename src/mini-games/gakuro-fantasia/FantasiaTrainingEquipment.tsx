import {useEffect,useRef} from 'react';
import type {LanguageMode} from '../../types';
import type {TrainingHand,TrainingHandItem,TrainingLoadout} from './fantasiaTrainingHands';

const copy={
 label:['両手装備を試す','Try left and right equipment','りょうての そうびを ためす'],
 choose:['使う装備を選んでから開始します。装備はこの練習の間だけです。','Choose what to use, then begin. Your equipment lasts only for this practice.','そうびを えらんで はじめよう。この れんしゅうの あいだだけ つかえます。'],
 start:['両手装備で始める','Begin equipment practice','りょうての そうびで はじめる'],
 close:['通常の訓練に戻る','Back to regular training','ふつうの くんれんに もどる'],
 left:['左手','Left hand','ひだりて'],right:['右手','Right hand','みぎて'],
 practice:['木の練習具','Wooden practice tool','きの れんしゅうぐ'],
 spark:['光の魔法','Light magic','ひかりの まほう'],
 shield:['盾','Shield','たて'],empty:['なし','Empty','なし'],
 practiceHint:['1回押す・近くで使う','Press once · short reach','1かい おす・ちかくで つかう'],
 sparkHint:['1回押す・遠くに届く','Press once · reaches farther','1かい おす・とおくまで とどく'],
 shieldHint:['長押しで守る','Hold to guard','ながおしで まもる'],
 emptyHint:['動作なし','No action','なにもしない'],
 keys:['WASD／矢印：移動 · J：左手 · K：右手 · Space：回避','WASD / arrows: Move · J: Left hand · K: Right hand · Space: Dodge','WASD／やじるし：いどう · J：ひだりて · K：みぎて · Space：かいひ'],
} as const;
const hints={practice:'practiceHint',spark:'sparkHint',shield:'shieldHint',empty:'emptyHint'} as const;
export const TRAINING_HANDS=['left','right'] as const;
const items=['practice','spark','shield','empty'] as const;
export function trainingHandsCopy(lang:LanguageMode,key:keyof typeof copy){
 return copy[key][lang==='ENGLISH'?1:lang==='HIRAGANA'?2:0];
}
export function trainingHandHint(lang:LanguageMode,item:TrainingHandItem){
 return trainingHandsCopy(lang,hints[item]);
}

export default function FantasiaTrainingEquipment({lang,loadout,onEquip,onStart,onClose}:{
 lang:LanguageMode;loadout:TrainingLoadout;onEquip:(hand:TrainingHand,item:TrainingHandItem)=>void;onStart:()=>void;onClose:()=>void;
}){
 const firstSelect=useRef<HTMLSelectElement>(null);
 useEffect(()=>{firstSelect.current?.focus({preventScroll:true});},[]);
 const word=(key:keyof typeof copy)=>trainingHandsCopy(lang,key);
 return <div className="gf-training-hands-setup" data-training-hands-setup="">
  <p>{word('choose')}</p>
  <div className="gf-training-hands-options">
   {TRAINING_HANDS.map(hand=><label key={hand}>
    <span>{word(hand)}</span>
    <select ref={hand==='left'?firstSelect:undefined} data-training-equip={hand} aria-describedby={`gf-training-equip-${hand}-hint`} value={loadout[hand]} onChange={event=>{
     const item=items.find(value=>value===event.currentTarget.value);
     if(item)onEquip(hand,item);
    }}>{items.map(item=><option key={item} value={item}>{word(item)}</option>)}</select>
    <small id={`gf-training-equip-${hand}-hint`}>{trainingHandHint(lang,loadout[hand])}</small>
   </label>)}
  </div>
  <div className="gf-training-hands-decide">
   <button type="button" data-training-hands-start="" onClick={onStart}>{word('start')}</button>
   <button type="button" onClick={onClose}>{word('close')}</button>
  </div>
 </div>;
}
