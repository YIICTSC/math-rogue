import assert from 'node:assert/strict';
import {keys,fields,begin,act,state,winPlan,failurePlan,L,R,U,D,A,B,canonical} from './perimeter-envelope-reference.mjs';
export {begin,act,state,winPlan,failurePlan,L,R,U,D,A,B,canonical};
export const envelopeSave='learning-rogue:perimeter-envelope-archive:v1';
export const envelopeKeys=keys;
export function envelopeDriver({host,advance,hold,reach,tapControl}){
 const n=async f=>Number(await host.getAttribute('data-envelope-'+f));
 const read=async()=>host.evaluate((el,fs)=>Object.fromEntries(fs.map(f=>[f,Number(el.getAttribute('data-envelope-'+f))])),fields);
 const want=async(f,v)=>{await reach(async()=>await n(f)===v,f+'='+v,20);return n(f);};
 async function press(k){if(tapControl&&k!==64)await tapControl(k);else{const release=await hold(keys[k]);await release();}await advance(25);}
 async function exact(s){const expected=state(s);const actual=await read();for(const k of fields)if(k!=='age')assert.equal(actual[k],expected[k],k+' from actual UI');return actual;}
 async function apply(s,moves,strict=true){for(const k of moves){const ok=act(s,k);if(strict)assert.ok(ok,'oracle expected legal '+k);await press(k);await exact(s);}return read();}
 async function win(stage=0,short=true,variant=0){const s=begin(stage,short,variant);return apply(s,winPlan(s).moves);}
 async function lose(stage=0,short=true,variant=0,reason=1){const s=begin(stage,short,variant);return apply(s,failurePlan(s,reason).moves);}
 return {n,read,want,press,exact,apply,win,lose};
}
