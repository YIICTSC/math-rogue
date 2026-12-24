import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {boards,start,move,searchWin,searchLoss} from './fixtures/tres-number-tile-driver.mjs';
assert.equal(boards.length,9);
for(let i=0;i<boards.length;i++){
 const b=boards[i];assert.equal(b.board.length,16);assert(b.target>=5&&b.board.every(x=>Number.isInteger(x)&&x>=0&&x<b.target));
 assert.equal(b.win.length>=4,true);
 const play=p=>p.reduce((s,d)=>move(s,d),start(b));assert.equal(play(b.win).phase,1);assert.equal(play(b.loss).phase,2);
 assert(searchWin(b,8));assert(searchLoss(b,b.seed,24));
}
const header='// Independently authored fixed challenge boards; no upstream level data.\nstruct BoardDef {int target; unsigned seed; int board[16];};\nstatic constexpr BoardDef chambers[]={\n'+boards.map(b=>' {'+b.target+','+b.seed+'u,{'+b.board.join(',')+'}},').join('\n')+'\n};\n';
if(process.argv[2])await writeFile(process.argv[2],header);else process.stdout.write(header);
console.log(process.argv[2]?'Proof: nine original fixed layouts have actual legal winning and losing paths.':'');
