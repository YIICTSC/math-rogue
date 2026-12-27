import assert from 'node:assert/strict';
import {fields,state,act} from './hidden-shape-reference.mjs';
export const shapeSave='learning-rogue:hidden-shape-match:v1';
export const shapeKeys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x',64:'Escape'};
const arrays=['own','view','other','rows','cols','ownrows','owncols'];
export function shapeDriver({host,advance,hold,reach,tapControl}){
 const raw=k=>host.getAttribute('data-shape-'+k.toLowerCase());
 const n=async k=>Number(await raw(k));
 const read=()=>host.evaluate((e,{fields,arrays})=>Object.fromEntries([...fields.map(k=>[k,Number(e.getAttribute('data-shape-'+k.toLowerCase()))]),...arrays.map(k=>[k,e.getAttribute('data-shape-'+k).split(',').map(Number)])]),{fields,arrays});
 async function press(k){if(tapControl)await tapControl(k);else{const release=await hold(shapeKeys[k]);await release();}await advance(18);}
 async function exact(s,{transient=false}={}){
  const expected=state(s);delete expected.age;const got=await read();delete got.age;
  if(transient){delete expected.event;delete got.event;}
  assert.deepEqual(got,expected,'visible shape board after actual input');
  return read();
 }
 async function apply(s,moves){for(const k of moves){assert.ok(k);act(s,k);await press(k);await exact(s);}return read();}
 return {raw,n,read,press,exact,apply,reach,advance};
}
