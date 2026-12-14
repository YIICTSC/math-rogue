import {level,name,normalizeNickname,species,type Save,type Id} from './biology'
import {family} from './guide'

export type ReserveOrder='party'|'registered'|'highest'|'lowest'
export type ReserveFilters={element:string;root:Id|'';favorites:boolean;order:ReserveOrder}
export const initialReserve:ReserveFilters={element:'',root:'',favorites:false,order:'party'}

// The append-only roster index, not species, party slot, visible row, or nickname,
// is the durable identity used by walkers, sanctuary wards and the shore.
export function reserveView(s:Save,filters:ReserveFilters) {
 const {element,root,favorites,order}=filters
 const registration=s.roster.map((_,i)=>i)
 const elements=Array.from(new Set(s.roster.map(p=>species[p.id][1])))
 const roots=Array.from(new Set(s.roster.map(p=>family(p.id).root)))
 // A received evolved alternate mustn't expose an undiscovered first form.
 const families=roots.map(id=>({id,label:name(s.seen.includes(id)?id:s.roster.find(p=>family(p.id).root===id)!.id)}))
 const source=order==='party'?[...s.squad,...registration.filter(i=>!s.squad.includes(i))]:registration
 const indices=source.filter(i=>{
  const p=s.roster[i]
  return (!element||species[p.id][1]===element)&&(!root||family(p.id).root===root)&&(!favorites||p.favorite)
 })
 if(order==='highest'||order==='lowest'){
  const direction=order==='highest'?-1:1
  indices.sort((a,b)=>direction*(level(s.roster[a])-level(s.roster[b]))||a-b)
 }
 return {indices,elements,families}
}

export type ProfileChange={nickname:string}|{favorite:boolean}
export function editProfile(s:Save,index:number,change:ProfileChange) {
 if(!Number.isSafeInteger(index)||index<0||index>=s.roster.length)return false
 const p=s.roster[index]
 if('nickname' in change) {
  const nick=normalizeNickname(change.nickname)
  if(nick)p.nickname=nick
  else delete p.nickname
 }else if(change.favorite)p.favorite=true
 else delete p.favorite
 return true
}

// Match the original team rules: move to the front, or deposit unless it is
// the last active member. Never splice the roster or renumber other partners.
export function movePartner(s:Save,index:number,destination:'lead'|'reserve') {
 if(!Number.isSafeInteger(index)||index<0||index>=s.roster.length)return false
 const rest=s.squad.filter(i=>i!==index)
 if(destination==='reserve'&&(!rest.length||rest.length===s.squad.length))return false
 if(destination==='lead'&&s.squad[0]===index)return false
 s.squad=destination==='lead'?[index,...rest].slice(0,6):rest
 return true
}
