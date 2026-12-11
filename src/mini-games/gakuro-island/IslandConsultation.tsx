import {useEffect,useRef,useState} from 'react';
import {ArrowLeft,Flower2,Footprints,Landmark,Map,Shell,Sprout,Stamp} from 'lucide-react';
import type {IslandState} from './engine';
import {CONSULTATION_GOALS,type ConsultationGoal} from './islandConsultationData';
import {consultationMetrics,CONSULTATION_TARGETS,type ConsultationCode} from './islandConsultationActions';
import './islandConsultation.css';

const labels={
 connections:{Icon:Map,name:['行き来しやすい島','Connected island','いきき しやすい しま'],checks:[['自作の橋または坂','Built bridge or ramp','つくった はしや さか'],['手づくりの道のマス','Tiles of handmade path','つくった みちの マス']]},
 growing:{Icon:Flower2,name:['育てる暮らし','Growing things','そだてる くらし'],checks:[['栽培中の畑・温室・果樹の区画','Planted crop beds and orchard plots','そだてている はたけ・かじゅの かず'],['花の交配ガーデンの植えた鉢','Planted pots in the flower garden','はなの にわに うえた はち']]},
 welcome:{Icon:Footprints,name:['人を迎える島','Welcoming island','ひとを むかえる しま'],checks:[['親しくなった住民','Neighbors you know','なかよくなった じゅうみん'],['宿での宿泊・喫茶での配膳（どちらか）','Stay at the lodge or serve a café order','やどに とまるか きっさで りょうりを とどける']]},
 museum:{Icon:Landmark,name:['発見を分け合う島','Island of discoveries','はっけんを わけあう しま'],checks:[['寄贈した種類','Different kinds donated','おくった しゅるい'],['道・屋外設備のデザインの種類','Path and outdoor fixture styles','みちや そとの どうぐの しゅるい']]},
} as const;
const noticeCopy:Record<ConsultationCode,readonly [string,string,string]>={
 stamped:['テーマを記録しました。','Theme recorded.','テーマを きろくしたよ。'],
 already:['このテーマは記録済みです。','This theme is already recorded.','この テーマは もう きろくしたよ。'],
 incomplete:['島の様子が変わったので、今は記録できません。','The island changed; this theme is not ready now.','しまの ようすが かわったので、いまは きろく できないよ。'],
 unavailable:['今は相談できません。','The consultation is unavailable.','いまは そうだん できないよ。'],
 stale:['島の記録が変わりました。島を開き直してください。','The save changed. Reopen the island.','きろくが かわったよ。しまを ひらきなおそう。'],
 'save-failed':['保存できなかったため、記録も道の解放もしていません。','Could not save. Neither the record nor paths were unlocked.','ほぞん できなかったので、きろくも みちも かわらないよ。'],
};
export function IslandConsultation({state,lang,onStamp,onBack}:{state:IslandState;lang:0|1|2;onStamp:(goal:ConsultationGoal)=>ConsultationCode;onBack:()=>void}){
 const L=(ja:string,en:string,hi:string)=>[ja,en,hi][lang];
 const metrics=consultationMetrics(state),count=state.consultation?.stamps.length??0;
 const [review,setReview]=useState<ConsultationGoal>(),[notice,setNotice]=useState<ConsultationCode>();
 const cancel=useRef<HTMLButtonElement>(null);
 useEffect(()=>{if(review)cancel.current?.focus();},[review]);
 return <section className="island-consultation" data-island-consultation>
  <p>{L('案内所のノワ。好きなテーマだけ、島でできたことを一緒に振り返ります。点数や順位はなく、いつでも途中でやめられます。','Noa at the guide hall. Reflect on whichever theme you enjoy. No scores, ranks or required goals.','あんないじょの ノワだよ。すきな テーマだけ いっしょに ふりかえろう。てんすうも じゅんいも ないよ。')}</p>
  <div className="island-consultation-unlocks">
   <p data-consultation-perk="seaglass" data-unlocked={count>=1}><Shell size={19}/><span>{L('海色ガラスの小道','Sea-glass path','うみいろガラスの こみち')}</span><small>{count>=1?L('使えます','Available','つかえるよ'):L('好きなテーマを1つ記録','Record any one theme','すきな テーマを 1つ きろく')}</small></p>
   <p data-consultation-perk="sproutMosaic" data-unlocked={count>=2}><Sprout size={19}/><span>{L('若葉モザイクの小道','Leaf mosaic path','わかばモザイクの こみち')}</span><small>{count>=2?L('使えます','Available','つかえるよ'):L('違うテーマを2つ記録','Record any two themes','ちがう テーマを 2つ きろく')}</small></p>
  </div>
  <p role="status" data-consultation-result={notice??'idle'}>{notice?noticeCopy[notice][lang]:''}</p>
  <ul className="island-consultation-goals">{CONSULTATION_GOALS.map(goal=>{
   const {Icon,name,checks}=labels[goal],hit=metrics[goal].every((n,i)=>n>=CONSULTATION_TARGETS[goal][i]);
   const stamped=state.consultation?.stamps.includes(goal);
   return <li key={goal} data-consultation-goal={goal} data-stamped={Boolean(stamped)}>
    <h3><Icon size={17}/> {name[lang]}</h3>
    <dl>{checks.map((label,i)=><div key={i}><dt>{label[lang]}</dt><dd>{metrics[goal][i]} / {CONSULTATION_TARGETS[goal][i]}</dd></div>)}</dl>
    {stamped?<b><Stamp size={17}/>{L('記録済み','Recorded','きろくずみ')}</b>:
     <button type="button" data-consultation-review={goal} disabled={!hit||Boolean(review)} onClick={()=>{setNotice(undefined);setReview(goal);}}>{hit?L('このテーマを振り返る','Reflect on this theme','この テーマを ふりかえる'):L('いつかのヒント','An idea for later','そのうちの ヒント')}</button>}
    {review===goal&&<div className="island-consultation-confirm">
     <p>{L('このテーマを記録しますか？材料やエネルギーは使いません。','Record this theme? No materials or energy are used.','この テーマを きろくする？ざいりょうも エネルギーも いらないよ。')}</p>
     <button type="button" data-consultation-confirm onClick={()=>{const result=onStamp(goal);setNotice(result);if(result!=='save-failed')setReview(undefined);}}>{L('記録する','Record theme','きろくする')}</button>
     <button ref={cancel} type="button" data-consultation-cancel onClick={()=>{setReview(undefined);setNotice(undefined);}}>{L('やめる','Cancel','やめる')}</button>
    </div>}
   </li>;
  })}</ul>
  <button type="button" data-consultation-leave onClick={onBack}><ArrowLeft size={16}/>{L('工作台に戻る','Back to workshop','こうさくだいへ もどる')}</button>
 </section>;
}
