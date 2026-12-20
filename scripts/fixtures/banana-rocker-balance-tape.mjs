import assert from 'node:assert/strict';
export function balanceCommand(o,winning=true,useAB=true){
 const lean=useAB?(o.direction<0?16:32):(o.direction<0?1:2);
 if(o.phase===0)return useAB?16:1;
 if(o.phase>=2)return 0;
 if(!winning)return lean;
 if(o.energy>=3900)return 4|(o.energy<4200?lean:0);
 return lean;
}
export const balanceStatus=c=>({phase:c.br_get(0),energy:c.br_get(5),direction:c.br_get(4)});
export const balanceVector=c=>Array.from({length:28},(_,i)=>c.br_get(i)).join(' ');
export function runBalance(c,course,trial,win=true){
 c.br_begin(course,Number(trial));const tape=[];
 for(let i=0;i<750&&c.br_get(0)<3;i++){const command=balanceCommand(balanceStatus(c),win);tape.push(command);c.br_tick(command);}
 assert.equal(c.br_get(0),win?3:4,'real finish for course '+course);
 return {tape,ticks:c.br_get(1),score:c.br_get(7),arcs:c.br_get(26),brakes:c.br_get(16),pushes:c.br_get(17),peak:c.br_get(18)};
}
