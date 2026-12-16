import {useState} from 'react';
import {specimenObservation} from './museumSpecimenCards';
import type {ExhibitId} from './museumHabitatLayouts';

type Text=readonly [string,string,string];
type Observation={choices:readonly Text[];correct:number;detail:Text;question?:Text};

export function IslandMuseumSpecimenCard({id,lang}:{id:Exclude<ExhibitId,'seaStar'>;lang:0|1|2}){
 return <IslandObservationCard key={id} id={id} lang={lang} observation={specimenObservation(id)}/>;
}

export function IslandObservationCard({id,lang,observation}:{id:string;lang:0|1|2;observation:Observation}){
 const [answered,choose]=useState<number>();
 const {choices,correct,detail,question}=observation;
 const L=(ja:string,en:string,hi:string)=>[ja,en,hi][lang];
 const result=answered===undefined?undefined:answered===correct?'found':'retry';
 const feedback=result==='found'?L('見つけたね！','You found it!','みつけたね！')+' '+detail[lang]:
  result==='retry'?L('もう一度、模型をよく見てみよう。','Take another look at the model and try again.','もういちど、もけいを よく みてみよう。'):undefined;
 return <details className="island-specimen-card" data-museum-specimen-card={id}>
  <summary>{L('観察カード','Observation card','かんさつカード')}</summary>
  <div className="island-specimen-content">
   <p>{question?.[lang]??L('この展示の模型で見つけられる特徴はどれ？','Which feature can you spot on this exhibit model?','この もけいで みつけられる とくちょうは どれ？')}</p>
   <details className="island-specimen-hint">
    <summary>{L('文字でヒントを見る','Read a text clue','もじで ヒントを みる')}</summary>
    <p>{detail[lang]}</p>
   </details>
   <div>
    <div className="island-specimen-choices">{choices.map((option,i)=><button type="button" key={i} onClick={()=>choose(i)}
     aria-pressed={answered===i} data-museum-specimen-choice={i}>{option[lang]}</button>)}</div>
    {/* Keep the status node available before answering so AT can observe its text changes. */}
    <p className="island-specimen-feedback" role="status" aria-live="polite" aria-atomic="true"
     data-museum-specimen-result={result}>{feedback}</p>
   </div>
  </div>
 </details>;
}
