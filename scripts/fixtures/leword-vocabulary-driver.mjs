import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
export const boards=JSON.parse(readFileSync(new URL('./leword-vocabulary-words.json',import.meta.url),'utf8'));
export const lewordId='lab/pocket-leword-vocabulary';
export const lewordSave='learning-rogue:leword-vocabulary:v1';
export const lewordKeys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x'};
export const solutionIndex=(stage,seed=1)=>(stage+(seed>>>0)%6)%6;
export const wordsFor=(stage,english=false)=>boards[stage][english?'en':'ja'];
export function lewordDriver({host,hold,advance,reach}){
 const read=k=>host.getAttribute('data-leword-'+k),n=async k=>Number(await read(k)??-99),want=(k,v)=>reach(async()=>String(await read(k))===String(v),'leword '+k+'='+v);
 async function press(k){const release=await hold(k);try{await advance(40);}finally{await release();}await advance(30);}
 async function go(index){for(let i=0;i<40;i++){const at=await n('cursor');if(at===index)return;const count=await n('count');const l=(at-index+count)%count,r=(index-at+count)%count;
  if(index-at>=6&&at+6<count)await press(8);else if(at-index>=6&&at>=6)await press(4);else await press(r<=l?2:1);}
  assert.fail('lexical keyboard cursor never reached '+index);
 }
 async function put(ch){const keys=(await read('keys')).split(',').map(Number);const pos=keys.indexOf(ch.codePointAt(0));assert(pos>=0);await go(pos);await press(16);}
 async function type(word){for(const c of word)await put(c);}
 async function guess(word){await type(word);await want('len',5);await press(16);}
 async function win(stage=8,english=false,seed=1){const words=wordsFor(stage,english),target=solutionIndex(stage,seed);await guess(words[(target+1)%6]);await want('turn',1);await guess(words[target]);await want('phase',1);}
 async function lose(stage=8,english=false,seed=1){const words=wordsFor(stage,english),target=solutionIndex(stage,seed),limit=await n('limit');for(let n=0;n<limit;n++)await guess(words[(target+1+n%5)%6]);await want('phase',2);}
 return {read,n,want,press,go,put,type,guess,win,lose,advance};
}
