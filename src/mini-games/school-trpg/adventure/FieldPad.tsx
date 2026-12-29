import React, {useEffect} from 'react';
import type {Local} from './ui';
import type {Text} from './content';

const keys = new Map([['arrowup',0],['w',0],['arrowright',1],['d',1],
  ['arrowdown',2],['s',2],['arrowleft',3],['a',3]]);
const labels:Text[]=[['上へ移動','Move north','うえへ いどう'],['右へ移動','Move east','みぎへ いどう'],
  ['下へ移動','Move south','したへ いどう'],['左へ移動','Move west','ひだりへ いどう']];

// Compass order throughout. Adapt legacy cell indices only at the edge of each field.
export function useFieldKeys(enabled:boolean,move:(dir:number)=>void,repeat=true){
 useEffect(()=>{
  if(!enabled)return;
  function handle(e:KeyboardEvent){
   const dir=keys.get(e.key.toLowerCase());
   if(dir===undefined||e.defaultPrevented||e.altKey||e.ctrlKey||e.metaKey||e.isComposing||
      (e.target instanceof Element&&e.target.closest('input,textarea,select,[contenteditable],[role="slider"]'))||
      document.querySelector('dialog[open],[aria-modal="true"]'))return;
   e.preventDefault();
   if(repeat||!e.repeat)move(dir);
  }
  window.addEventListener('keydown',handle);
  return ()=>window.removeEventListener('keydown',handle);
 },[enabled,move,repeat]);
}

export function FieldPad({t,move,can,tag,index=d=>d,repeat=true,enabled=true,tip}:{
 t:Local;move:(d:number)=>void;can?:(d:number)=>boolean;tag:string;index?:(d:number)=>number;
 repeat?:boolean;enabled?:boolean;tip?:(d:number)=>string;
}){
 const step=(d:number)=>{if(enabled&&(!can||can(d)))move(d)};
 useFieldKeys(enabled,step,repeat);
 return <div role="group" aria-label={t(['移動','Movement','いどう'])} data-field-pad={tag}
   style={{display:'grid',gridTemplateColumns:'repeat(3, 42px)',gap:3,flexShrink:0,touchAction:'manipulation'}}>
   {[0,3,2,1].map(d=><button type="button" key={d} {...{['data-'+tag]:index(d)}} disabled={!enabled||!!can&&!can(d)}
     aria-label={t(labels[d])} title={tip?.(d)??t(labels[d])} onClick={()=>step(d)}
     style={{gridArea:['1/2','2/3','2/2','2/1'][d],fontSize:22,padding:0,minHeight:40,minWidth:0,lineHeight:1}}>
     {['↑','→','↓','←'][d]}</button>)}
 </div>;
}
