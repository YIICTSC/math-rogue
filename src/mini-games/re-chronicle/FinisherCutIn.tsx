import {useState} from 'react';
import {FINISHER_ART_DIR,FINISHER_SEALS,finisherArtId,type FinisherFxCue} from './chronicleFinisherSeals';
import './finisherCutIn.css';

export function finisherArtUrl(hero:FinisherFxCue['hero']){
 return `${import.meta.env.BASE_URL}${FINISHER_ART_DIR}${finisherArtId(hero)}.webp`;
}
export function FinisherCutIn({cue,hero,move,label,skipLabel,reduced,skip}:{
 cue:FinisherFxCue;hero:string;move:string;label:string;skipLabel:string;reduced:boolean;skip:()=>void;
}){
 const [missing,setMissing]=useState(false);
 const color='#'+FINISHER_SEALS[cue.hero].color.toString(16).padStart(6,'0');
 return <div className="rc-finisher-cut-in" data-finisher-cut-in={cue.hero} data-reduced={reduced||undefined}
   style={{borderColor:color}}>
   {!missing&&<img alt="" src={finisherArtUrl(cue.hero)} onError={()=>setMissing(true)} draggable={false}/>}
   <div className="rc-finisher-cut-in__shade" aria-hidden="true"/>
   <div className="rc-finisher-cut-in__title" role="status" aria-atomic="true">
     <small style={{color}}>{hero} / {label}</small><strong>{move}</strong>
   </div>
   <button type="button" aria-label={skipLabel} title={skipLabel} onClick={skip}>×</button>
 </div>;
}

