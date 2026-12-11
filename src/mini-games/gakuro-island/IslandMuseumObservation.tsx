import {useState} from 'react';
import {Check,Eye} from 'lucide-react';
import {SEA_STAR_OBSERVATION_CHOICES,seaStarObservationChoices,type SeaStarObservation} from './museumObservationCard';
import './islandMuseumObservation.css';

export function IslandMuseumObservation({lang,selected,onRecord}:{
 lang:0|1|2;selected?:SeaStarObservation;onRecord:(choice:SeaStarObservation)=>boolean;
}){
 const [failed,setFailed]=useState(false);
 const L=(ja:string,en:string,hi:string)=>[ja,en,hi][lang];
 return <section className="island-museum-observation" aria-label={L('ヒトデの観察カード','Sea star observation card','ヒトデの かんさつカード')}
  data-museum-observation={selected??'blank'}>
  <h4><Eye size={19} aria-hidden="true"/>{L('観察カード','Observation card','かんさつカード')}</h4>
  {selected?<div role="status">
    <strong className="island-museum-observed"><Check size={16} aria-hidden="true"/>{L('観察済み','Observed','かんさつしたよ')}</strong>
    <p><b>{seaStarObservationChoices[selected].label[lang]}</b></p>
    <p>{seaStarObservationChoices[selected].feedback[lang]}</p>
   </div>:<>
    <p>{L('ヒトデの形を見て、気になったところを1つ選ぼう。どれを選んでも大丈夫。','Look at the sea star. Pick one part that catches your eye. Any choice is fine.','ヒトデの かたちを みて、きになった ところを 1つ えらんでね。どれでも いいよ。')}</p>
    <div className="island-museum-observation-choices">
     {SEA_STAR_OBSERVATION_CHOICES.map(choice=><button type="button" key={choice} data-museum-observation-choice={choice}
      onClick={()=>setFailed(!onRecord(choice))}>{seaStarObservationChoices[choice].label[lang]}</button>)}
    </div>
    {failed&&<p role="alert">{L('観察を保存できませんでした。もう一度お試しください。','Your observation could not be saved. Try again.','かんさつを ほぞんできなかったよ。もういちど ためしてね。')}</p>}
   </>}
 </section>;
}
