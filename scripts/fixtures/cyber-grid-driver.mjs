import {readFileSync} from 'node:fs';
export const boards=JSON.parse(readFileSync(new URL('./cyber-symbol-boards.json',import.meta.url),'utf8'));
export const cyberKeys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x',64:'Escape'};
export const cyberSave='learning-rogue:cyber-symbol-grid:v1';
export const cyberId='lab/pocket-cyber-symbol-grid';
export const cyberThumbInputs=[2,16,8,8,8,16,2,2,2,16,4,4,4,16];
export const cyberThumbRecipe={id:cyberId,mode:'short',shell:'.cyber-symbol-grid',initialMs:40,
 ready:{attr:'data-cyber-scene',equals:'field'},phase:{attr:'data-cyber-phase',values:['0']},
 witness:{attr:'data-cyber-mask',values:['1']},
 evidence:'Real alternating row and column route: four inserted symbols, first exact goal complete (90/180), second target still unfinished.',
 input:cyberThumbInputs.map(k=>({keys:[cyberKeys[k]],ms:25,after:20}))};
// The independent verifier searches alternatives without relying on the constructive witness.
export function matches(board,seq){
 const done=board.goals.map(g=>seq.some((_,from)=>from+g.length<=seq.length&&g.every((v,j)=>seq[from+j]===v)));
 return {mask:done.reduce((m,v,i)=>m|(v?1<<i:0),0),score:done.reduce((n,v,i)=>n+(v?board.weights[i]:0),0)};
}
export function solve(board,wanted='win'){
 const path=[],selected=new Set;function dfs(){
  const seq=path.map(i=>board.cells[i]),points=matches(board,seq).score;
  if(points>=board.target)return wanted==='win'?[...path]:null;
  if(path.length===board.cap)return wanted==='loss'?[...path]:wanted==='partial'&&points>0?[...path]:null;
  if(wanted==='partial'&&points>0)return [...path];
  let next=[];
  if(!path.length)next=Array.from({length:board.size},(_,i)=>i);
  else {const last=path.at(-1),col=path.length%2;
    for(let i=0;i<board.size;i++){const at=col?i*board.size+last%board.size:Math.floor(last/board.size)*board.size+i;if(!selected.has(at))next.push(at);}}
  if(!next.length)return wanted==='loss'?[...path]:null;
  for(const at of next){path.push(at);selected.add(at);const found=dfs();if(found)return found;path.pop();selected.delete(at);}
  return null;
 }return dfs();
}
export function verifyPath(board,path){
 const seq=[],selected=new Set;
 for(let i=0;i<path.length;i++){const at=path[i];if(at<0||at>=board.size*board.size||selected.has(at))throw Error('illegal route');
 if(i===0&&at>=board.size)throw Error('first cell must be in the top row');
 if(i>0){const last=path[i-1];if(i%2?last%board.size!==at%board.size:Math.floor(last/board.size)!==Math.floor(at/board.size))throw Error('not alternating');}
 selected.add(at);seq.push(board.cells[at]);}
 return matches(board,seq);
}
export function driver({host,hold,advance,reach}){
 const read=k=>host.getAttribute('data-cyber-'+k),n=async k=>Number(await read(k));
 const want=(k,v)=>reach(async()=>String(await read(k))===String(v),'cyber '+k+'='+v);
 async function press(mask){const release=await hold(mask);try{await advance(25);}finally{await release();}await advance(20);}
 async function choose(target){
  const size=await n('size');for(let i=0;i<=size;i++){
   const cur=await n('cursor');if(cur===target)break;
   const axis=await n('axis');const bit=axis?(target<cur?4:8):(target<cur?1:2);await press(bit);
  }
  await want('cursor',target);await press(16);
 }
 async function route(path){for(const pos of path){if(await n('phase'))break;await choose(pos);}}
 return {read,n,want,press,choose,route};
}
