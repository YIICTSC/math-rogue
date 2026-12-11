import {useState} from 'react';
import {BookOpen,Check,Flag,Leaf} from 'lucide-react';
import type {IslandState} from './engine';
import {CARE_AREAS,CARE_FLAGS,CARE_FLAG_IDS,CARE_IDS,COMMEMORATIVE_FLAGS,careEvidence,type CareAction,type CareCode,type CareFlag} from './islandCareData';
import {DESIGN_PALETTE,DESIGN_SIZE} from './islandDesignCanvasData';
import './islandCareJournal.css';

const LABELS:Record<CareCode,readonly[string,string,string]>={
 recorded:['島での体験を記録しました。','Island experiences recorded.','しまの たいけんを きろく したよ。'],
 displayed:['記念旗を選びました。','Commemorative flag selected.','きねんの はたを えらんだよ。'],
 hidden:['記念旗を外しました。','Commemorative flag removed.','きねんの はたを はずしたよ。'],
 unchanged:['新しく記録できる体験はありません。','There are no new experiences to record.','あたらしい きろくは まだ ないよ。'],
 locked:['もう少し島での体験を記録すると選べます。','Record a few more experiences to choose this flag.','もうすこし たいけんを きろくすると えらべるよ。'],
 stale:['別のタブで変更があります。島を開き直してね。','Another tab changed the save. Reopen the island.','べつの タブで きろくが かわったよ。しまを ひらきなおそう。'],
 unavailable:['島を歩ける状態で記録できます。','You can record when the island is open.','しまを あるける ときに きろくできるよ。'],
 'save-failed':['保存できず、今までの記録はそのままです。','Could not save. Your previous journal is unchanged.','ほぞん できなかったので、まえの きろくは そのまま。'],
};
const runs=(pixels:string,ink:string)=>{
 let path='';
 for(let y=0;y<DESIGN_SIZE;y++)for(let x=0;x<DESIGN_SIZE;x++)if(pixels[y*DESIGN_SIZE+x]===ink){
  const start=x;while(x+1<DESIGN_SIZE&&pixels[y*DESIGN_SIZE+x+1]===ink)x++;
  path+=`M${start} ${y}h${x+1-start}v1H${start}Z`;
 }
 return path;
};
const graphics=Object.fromEntries(CARE_FLAG_IDS.map(id=>[id,DESIGN_PALETTE.map((c,i)=>({c,p:runs(COMMEMORATIVE_FLAGS[id],String(i))}))])) as Record<CareFlag,{c:string;p:string}[]>;
function FlagPreview({flag}:{flag:CareFlag}){
 return <svg className="island-care-flag-preview" viewBox="0 0 32 32" shapeRendering="crispEdges" aria-hidden="true">
  {graphics[flag].map(({c,p})=>p&&<path key={c} d={p} fill={c}/>)}
 </svg>;
}
export function IslandCareJournal({state,lang,editable,hasCustomFlag,onAction}:{state:IslandState;lang:0|1|2;editable:boolean;hasCustomFlag:boolean;onAction:(a:CareAction)=>CareCode}){
 const L=(ja:string,en:string,hi:string)=>[ja,en,hi][lang];
 const [notice,setNotice]=useState<CareCode>();
 const [showExamples,setExamples]=useState(false);
 const journal=state.islandCare,live=careEvidence(state),count=journal?.seen.length??0,
  fresh=CARE_IDS.filter(id=>live[id]&&!journal?.seen.includes(id));
 const action=(a:CareAction)=>setNotice(onAction(a));
 return <details className="island-care-journal" data-island-care-journal>
  <summary><BookOpen size={20}/><strong>{L('島のあしあと','Island footprints','しまの あしあと')}</strong></summary>
  <div className="island-care-body">
   <p>{L('島で見つけた楽しみ方を、自分の手帳に残そう。順位や減点はなく、記録しなくても島での遊びは変わりません。','Remember the things you enjoyed. No rankings or deductions, and island life continues whether or not you use this page.','しまの たのしみを じぶんの てちょうに。じゅんいも げんてんも なく、きろくしなくても あそべるよ。')}</p>
   <div className="island-care-actions">
    <button type="button" className="island-primary" data-care-record disabled={!editable||fresh.length===0} onClick={()=>action({kind:'record'})}>
      <Check size={16}/>{L('見つけた体験を記録','Record new experiences','みつけた たいけんを きろく')}{fresh.length? ` · ${fresh.length}`:''}
    </button>
    <button type="button" aria-expanded={showExamples} data-care-examples onClick={()=>setExamples(old=>!old)}>{L('楽しみ方の例','Show ideas','たのしみかたの れい')}</button>
   </div>
   <ul className="island-care-areas">
    {CARE_IDS.map(id=>{
     const saved=journal?.seen.includes(id);
     return <li key={id} data-care-area={id} data-care-known={String(Boolean(saved))}><span>{saved?<Check size={16}/>:<Leaf size={15}/>}<b>{CARE_AREAS[id].title[lang]}</b></span>
      {showExamples&&<small>{CARE_AREAS[id].idea[lang]}</small>}
      {saved&&<small>{L('記録済み','Recorded','きろくずみ')}</small>}
      {!saved&&live[id]&&<small>{L('記録できます','Ready to record','きろく できるよ')}</small>}
     </li>;
    })}
   </ul>
   <section className="island-care-flags" aria-label={L('記念旗','Commemorative flags','きねんの はた')}>
    <h3><Flag size={19}/>{L('案内所の記念旗','Guide hall flags','あんないじょの きねんの はた')}</h3>
    <p>{hasCustomFlag?L('マイデザインの旗を優先します。記念旗を選んでも、そのデザインは変更されません。','Your custom flag stays on display and is never changed by this choice.','マイデザインの はたを ひょうじするよ。えらんでも デザインは かわらないよ。'):
    L('記録がそろうと、案内所に飾る記念旗を選べます。いつでも外せます。','Record more experiences to choose a flag for the hall. You can remove it at any time.','きろくが そろうと あんないじょに はたを かざせるよ。いつでも はずせるよ。')}</p>
    <div>
     {CARE_FLAG_IDS.map(id=><button type="button" key={id} data-care-flag={id} aria-pressed={journal?.display===id} disabled={!editable||count<CARE_FLAGS[id].need}
      onClick={()=>action({kind:'display',flag:id})}><FlagPreview flag={id}/><span><b>{CARE_FLAGS[id].names[lang]}</b><small>{count>=CARE_FLAGS[id].need?L('選べます','Available','えらべる'):L(`体験を${CARE_FLAGS[id].need}種類記録`,`Record ${CARE_FLAGS[id].need} kinds of experience`,`たいけんを ${CARE_FLAGS[id].need}しゅるい きろく`)}</small></span></button>)}
    </div>
    {journal?.display&&<button type="button" data-care-hide disabled={!editable} onClick={()=>action({kind:'display',flag:'none'})}>{L('記念旗を外す','Remove the flag','きねんの はたを はずす')}</button>}
   </section>
   {notice&&<p role="status" data-care-result={notice}>{LABELS[notice][lang]}</p>}
  </div>
 </details>;
}
