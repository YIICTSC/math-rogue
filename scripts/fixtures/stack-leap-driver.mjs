export const controls={L:1,R:2,U:4,D:8,A:16,B:32,MENU:64};
export const bot=(s,i,k)=>s['r'+i+k];
export const distance=s=>s.gateX-Math.max(...[0,1,2,3].filter(i=>bot(s,i,'Alive')).map(i=>bot(s,i,'X')));
export function recommended(s){return !s.ready&&!s.delay&&distance(s)<=(s.gate?108:48);}
export function makeStackDriver(probe,tick){
 async function wait(pred,limit=600){for(let n=0;n<limit;n++){const s=await probe();if(pred(s))return s;if(s.phase)throw Error('Unexpected terminal '+JSON.stringify(s));await tick(0,0);}throw Error('State not reached');}
 async function leap(){await tick(16,16);return probe();}
 async function first(){await wait(s=>s.gate===0&&recommended(s));await leap();await wait(s=>s.passed===1&&s.supportCount>=2);return probe();}
 async function second(){await wait(s=>s.gate===1&&recommended(s));await leap();return wait(s=>s.phase!==0);}
 async function finish(){await first();return second();}
 return {wait,leap,first,second,finish};
}
