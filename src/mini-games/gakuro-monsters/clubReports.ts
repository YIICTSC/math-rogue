import type {Save} from './biology'

// A finished pair has one stable ID. Drafts, rejected choices, and text stay
// off disk. The two motion subjects share a single page in this notebook.
const ids={
 forest:{a:'signal',b:'shade'},
 river:{a:'stones',b:'shelter'},
 hornet:{a:'hover',b:'wingSpeed'},
 goldfish:{a:'fin',b:'swimSpeed'}
} as const
export type Topic=keyof typeof ids
export type Fact='a'|'b'|'wish'
export type Idea='a'|'b'|'all'
type Choice='a'|'b'
type Slot='forest'|'river'|'motion'
export type Reports=Partial<Record<Slot,(typeof ids)[Topic][Choice]>>
const all:Topic[]=['forest','river','hornet','goldfish']
export const slot=(key:Topic):Slot=>key==='forest'||key==='river'?key:'motion'
export function topics(s:Save){
 return all.filter(k=>k==='forest'?s.echo===6:k==='river'?s.river===2:s.lab?.[k]===2)
}
export function published(s:Save,key:Topic){
 if(!topics(s).includes(key))return
 const id=s.redPen?.[slot(key)]
 if(id===ids[key].a)return 'a'
 if(id===ids[key].b)return 'b'
}
export function judge(s:Save,key:Topic,fact:Fact,idea:Idea){
 if(!topics(s).includes(key)||!['a','b','wish'].includes(fact)||!['a','b','all'].includes(idea))return
 if(fact==='wish')return 'wish'
 if(idea==='all')return 'all'
 if(fact!==idea)return fact==='a'?'ab':'ba'
 return 'fits'
}
export function publish(s:Save,key:Topic,fact:Fact,idea:Idea){
 if(judge(s,key,fact,idea)!=='fits'||fact==='wish')return false
 const page=slot(key),id=ids[key][fact]
 if(s.redPen?.[page]===id)return false
 s.redPen={...s.redPen,[page]:id}
 return true
}
function recovered(s:Save,raw:unknown){
 const result:Reports={}
 if(raw&&typeof raw==='object'&&!Array.isArray(raw)){
  for(const key of topics(s)){
   const page=slot(key)
   if(!Object.prototype.hasOwnProperty.call(raw,page))continue
   const id=(raw as Reports)[page]
   if(id===ids[key].a||id===ids[key].b)result[page]=id
  }
 }
 return result
}
export function validReports(s:Save){
 if(s.redPen===undefined)return true
 const count=Object.keys(recovered(s,s.redPen)).length
 return count>0&&count===Object.keys(s.redPen).length
}
export function restoreReports(s:Save,raw:unknown){
 const redPen=recovered(s,raw)
 return Object.keys(redPen).length?{...s,redPen}:s
}
