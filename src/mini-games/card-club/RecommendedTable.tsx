import React from 'react';
import {CardFace} from './CardFace';
import type {RecommendedView,RecommendedCopy} from './recommendedModel';
export function recommendedText(copy:RecommendedCopy,l:(jp:string,en:string)=>string,hiragana=false){return hiragana&&copy[2]?copy[2]:l(copy[0],copy[1]);}
export function RecommendedTable({view,l,hiragana,select,selected,active,differentiateJoker=false}:{view:RecommendedView;l:(jp:string,en:string)=>string;hiragana:boolean;select:(c:number)=>void;selected:number[];active:boolean;differentiateJoker?:boolean}){
 const text=(c:RecommendedCopy)=>recommendedText(c,l,hiragana);
 return <div className="cc-recommended-table" data-recommended-table>
  {view.phase&&<p className="cc-step" role="status">{text(view.phase)}</p>}
  {view.notes?.length?<dl>{view.notes.map((n,i)=><div key={i}><dt>{text(n.label)}</dt><dd>{n.value}</dd></div>)}</dl>:null}
  {view.rows?.length?<div className="cc-recommended-rows">{view.rows.map((r,i)=><section key={i} aria-label={text(r.label)}><h3>{text(r.label)}</h3><div className="cc-recommended-cards">{r.cards.map((card,j)=><CardFace card={card} key={card>=0?card:j+'-hidden'} selected={selected.includes(card)} differentiateJoker={differentiateJoker} onClick={active&&r.selectable&&card>=0?()=>select(card):undefined} showRank/>)}</div></section>)}</div>:null}
 </div>;
}
