import assert from 'node:assert/strict';
export const starKey='yard/pocket-single-ennead-starcard';
export const starSave='learning-rogue:single-ennead-starcard:v1';
export const controls={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x',64:'Escape'};
export const matches=[{"win":[[0,0],[1,6],[2,3],[3,2],[4,8]],"lose":[[0,0],[1,2],[2,3],[3,4],[4,8]],"rule":0},{"win":[[0,0],[1,2],[2,1],[3,5],[4,6]],"lose":[[0,0],[1,1],[2,4],[3,5],[4,6]],"rule":0},{"win":[[0,0],[1,2],[2,3],[3,6],[4,8]],"lose":[[0,0],[1,2],[2,3],[3,5],[4,6]],"rule":0},{"win":[[0,0],[1,2],[2,4],[4,8],[3,3]],"lose":[[0,0],[1,2],[2,3],[3,6],[4,8]],"rule":1},{"win":[[0,0],[1,3],[3,4],[4,2],[2,7]],"lose":[[0,0],[1,2],[2,3],[3,4],[4,8]],"rule":1},{"win":[[0,0],[1,1],[2,2],[4,8],[3,6]],"lose":[[0,0],[1,1],[2,2],[3,6],[4,7]],"rule":1},{"win":[[0,0],[1,3],[2,7],[3,2],[4,8]],"lose":[[0,0],[1,2],[2,3],[3,6],[4,8]],"rule":2},{"win":[[0,0],[1,3],[2,6],[3,7],[4,5]],"lose":[[0,0],[1,2],[2,3],[3,4],[4,8]],"rule":2},{"win":[[3,2],[4,5]],"lose":[[4,5],[3,8]],"rule":0,"draw":[[3,5],[4,8]]}];
export const shortWin=matches[8].win,shortLoss=matches[8].lose,shortDraw=matches[8].draw,fullWin=matches[0].win;
export function starDriver({host,hold,advance,reach}){
 const value=k=>host.getAttribute('data-star-'+k),n=async k=>Number(await value(k));
 const wait=(k,v)=>reach(async()=>await value(k)===String(v),'star '+k+'='+v);
 async function press(bit){const release=await hold(bit);await advance(34);await release();await advance(35);}
 async function choose(id){let count=0;while(await n('pick')!==id){assert.ok(count++<5);await press(2)}}
 async function cursor(cell){let tries=0;while((await n('cursor'))%3!==cell%3){assert.ok(tries++<3);await press(2)}
  tries=0;while(Math.floor((await n('cursor'))/3)!==Math.floor(cell/3)){assert.ok(tries++<3);await press(8)}}
 async function place(id,cell){await wait('mode',0);await choose(id);await press(16);await wait('mode',1);await cursor(cell);await press(16);await advance(300);await reach(async()=>await n('mode')!==2||(await n('phase'))>0,'rival move completed')}
 async function play(path){for(const [id,cell] of path)await place(id,cell);return n('phase')}
 return {value,n,wait,press,choose,cursor,place,play};
}
export const starThumbRecipe={id:starKey,mode:'short',initialMs:100,shell:'.starcard-court',ready:{attr:'data-star-level',equals:'8'},
 input:[{keys:['z'],ms:34,after:35},{keys:['z'],ms:34,after:330}],
 phase:{attr:'data-star-phase',values:['0']},witness:{attr:'data-star-placed',values:['8']},
 evidence:'One real player placement and the rival’s actual response leave one empty space and a visible edge comparison.'};
