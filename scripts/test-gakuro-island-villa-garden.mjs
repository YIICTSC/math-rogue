import assert from 'node:assert/strict';
import {build} from 'esbuild';
const {outputFiles:[file]}=await build({stdin:{contents:"export * from './src/mini-games/gakuro-island/islandVillaGardenState'",resolveDir:process.cwd()},bundle:true,write:false,format:'esm'});
const m=await import('data:text/javascript;base64,'+Buffer.from(file.text).toString('base64'));
const open=m.openVillaGarden,step=m.useVillaGarden,move=direction=>({kind:'move',direction});
const start=open();
assert.deepEqual(start,{position:{x:2,z:4},mode:'walking'});
assert.equal(step(start,{kind:'sit'}),start);
assert.equal(step(start,{kind:'read'}),start);
assert.equal(step(start,move('down')),start);
assert.equal(step(start,move('__proto__')),start);
let near=start;
for(const direction of ['up','left','up'])near=step(near,move(direction));
assert.deepEqual(near.position,m.VILLA_GARDEN_APPROACH);
assert.equal(step(near,move('up')),near,'bench is solid');
assert.equal(m.canWalkVillaGarden(m.VILLA_GARDEN_PLANTER),false);
assert.equal(step(near,{kind:'read'}),near,'standing can’t read');
const seated=step(Object.freeze(near),{kind:'sit'});
assert.deepEqual(seated,{position:near.position,mode:'seated'});
assert.equal(step(seated,move('down')),seated);
const book=step(seated,{kind:'read'});
assert.deepEqual(book,{position:near.position,mode:'reading'});
assert.equal(step(book,move('left')),book);
assert.deepEqual(step(book,{kind:'stand'}),near);
assert.deepEqual(step(seated,{kind:'stand'}),near);
assert.notEqual(open().position,start.position,'each visit is independent');
const cell=p=>p.x+','+p.z;
const queue=[start],visited=new Set([cell(start.position)]);
for(let i=0;i<queue.length;i++)for(const direction of ['up','right','down','left']){
 const next=step(queue[i],move(direction)),key=cell(next.position);
 if(!visited.has(key)){visited.add(key);queue.push(next);}
}
assert.equal(visited.size,23,'all nonfixture cells connect to entrance');
assert(!visited.has(cell(m.VILLA_GARDEN_BENCH))&&!visited.has(cell(m.VILLA_GARDEN_PLANTER)));
assert(!m.canWalkVillaGarden({x:1.2,z:1}));
console.log('Villa garden: bounded 23 walkable cells, solid bench/planter, front-only seat, read/stand and session reopening');
