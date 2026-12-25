import React,{useLayoutEffect,useRef} from 'react';
import { SUITS,cardLabel,isJoker,suit,cardFace } from './cards';
import { audioService } from '../../services/audioService';
export function CardFace({card,selected,onClick,label,showRank,differentiateJoker=false}:{card:number;selected?:boolean;onClick?:()=>void;label?:string;showRank?:boolean;differentiateJoker?:boolean}){
  const back=card<0,red=!back&&(isJoker(card)?differentiateJoker&&cardFace(card)===53:[1,2].includes(suit(card)));
  const face=back?'?':differentiateJoker&&isJoker(card)?(cardFace(card)===53?'JOKER R':'JOKER B'):cardLabel(card);
  const body=useRef<HTMLSpanElement|null>(null),previous=useRef(card);
  useLayoutEffect(()=>{
    const changed=previous.current>=0&&card>=0&&previous.current!==card;previous.current=card;
    // A newly exposed lower card can replace a face-up card in the same layout slot.
    if(!changed||matchMedia('(prefers-reduced-motion: reduce)').matches||!body.current?.animate)return;
    const animation=body.current.animate([{transform:'rotateY(180deg)'},{transform:'rotateY(0)'}],{duration:260,easing:'ease-out'});
    return ()=>animation.cancel();
  },[card]);
  return <button type="button" data-card={card} className={`cc-card ${back?'cc-back':''} ${red?'cc-red':''} ${selected?'cc-selected':''}`} onClick={onClick?()=>{audioService.playCardClubSound('select');onClick();}:undefined} disabled={!onClick} aria-pressed={onClick?!!selected:undefined} aria-label={label||face}>
    <span ref={body} className="cc-card-body" aria-hidden="true"><span className="cc-card-front">{!back&&<><small>{face}</small><strong>{showRank&&!isJoker(card)&&<b>{face.slice(1)}</b>}{isJoker(card)?'★':SUITS[suit(card)]}</strong><i>{face}</i></>}</span><span className="cc-card-reverse"><b>✦</b></span></span>
  </button>;
}
