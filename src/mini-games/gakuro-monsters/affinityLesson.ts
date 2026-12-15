import {affinity,elements,type Element} from './biology'

export function lesson(partner:Element,seed:number){
 let state=seed>>>0
 function pick<T>(items:readonly T[]){
  state=(Math.imul(1664525,state)+1013904223)>>>0
  return items[Math.floor(state/4294967296*items.length)]
 }
 // Offensive drills read the foe as target. In a switch drill it is
 // the attacker instead. Only compare cards with an explicit element.
 function task(fixed:Element,defend:boolean,preferred?:Element){
  const ratio=(choice:Element)=>defend?affinity(fixed,choice):affinity(choice,fixed)
  const best=(defend?Math.min:Math.max)(...elements.map(ratio))
  const answer=preferred&&ratio(preferred)===best?preferred:pick(elements.filter(e=>ratio(e)===best))
  const others=elements.filter(e=>ratio(e)!==best)
  const first=pick(others)
  const second=pick(others.filter(e=>e!==first))
  const choices=[first,second]
  choices.splice(pick([0,1,2]),0,answer)
  return {fixed,defend,choices,answer,ratio}
 }
 // Some types (e.g. 菌) have no listed weakness. Keep the partner as
 // among the options instead, against a type it can resist or strike.
 const targets=elements.filter(target=>elements.some(e=>affinity(e,target)>1))
 const first=targets.includes(partner)?partner:pick(targets.filter(e=>affinity(partner,e)>1))
 const incoming=elements.some(e=>affinity(partner,e)<1)?partner:first
 const other=pick(targets.filter(e=>e!==first&&e!==partner))
 return [task(first,false,partner),task(incoming,true,partner),task(other,false),task(other,true)]
}
