import {winRoutes} from './marker-court-openings.mjs';
export {winRoutes};
export function makeCourtDriver(probe,tap,advance){
 const state=async()=>await probe();
 async function go(n){let s=await state();let c=s.cursor;while(c%6!==n%6){const r=(n%6-c%6+6)%6,k=r<=3?2:1;await tap(k);s=await state();c=s.cursor;}while(Math.floor(c/6)!==Math.floor(n/6)){const r=(Math.floor(n/6)-Math.floor(c/6)+3)%3;await tap(r===1?8:4);c=(await state()).cursor;}}
 async function click(n){await go(n);await tap(16);return state();}
 async function play([f,d,r]){if(f>=0)await click(f);let s=await click(d);if(r>=0){if(!s.pending)throw Error('actual required retirement missing');s=await click(r);}if(s.pending)throw Error('retirement not resolved');return s;}
 async function win(stage){for(const a of winRoutes[stage])await play(a);return state();}
 return {state,go,click,play,win,advance};
}
