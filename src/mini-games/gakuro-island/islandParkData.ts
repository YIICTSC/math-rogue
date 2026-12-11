export const PARK_FACILITY='facility-park';
export const PARK_NAMES=['波音ポケット公園','Wavefront Pocket Park','なみおと ポケットこうえん'] as const;
export const PARK_SITES={south:[3,4],garden:[6,3],east:[11,3],north:[9,-4]} as const satisfies Readonly<Record<string,readonly[number,number]>>;
export type ParkSite=keyof typeof PARK_SITES|'deferred';
export function isParkSite(x:unknown):x is ParkSite{return typeof x==='string'&&(x==='deferred'||Object.hasOwn(PARK_SITES,x));}
export const PARK_HOURS=[7,19] as const;
export const PARK_LITTER=['paper','can','bottle'] as const;
export type ParkLitter=(typeof PARK_LITTER)[number];
export const PARK_ITEMS={
 paper:['紙の包み','Paper wrapper','かみの つつみ'],
 can:['空き缶','Empty can','あきかん'],
 bottle:['ペットボトル','Plastic bottle','ペットボトル'],
} as const;
export const PARK_BINS={
 paper:['紙','Paper','かみ'],
 can:['缶','Cans','かん'],
 bottle:['ボトル','Bottles','ボトル'],
} as const;
export const isParkLitter=(x:unknown):x is ParkLitter=>typeof x==='string'&&Object.hasOwn(PARK_ITEMS,x);
export type ParkLedger=Readonly<{version:1;day:number;picked:readonly ParkLitter[];sorted:readonly ParkLitter[];finishedDays:number}>;
const object=(raw:unknown):raw is Record<string,unknown>=>!!raw&&typeof raw==='object'&&!Array.isArray(raw);
export const parkCount=(v:unknown,minimum:number):v is number=>typeof v==='number'&&Number.isSafeInteger(v)&&v>=minimum&&v<=100_000;
function decode(raw:unknown):readonly ParkLitter[]|null{
 if(!Array.isArray(raw)||raw.length>PARK_LITTER.length||!raw.every(isParkLitter)||new Set(raw).size!==raw.length)return null;
 return Object.freeze(PARK_LITTER.filter(id=>raw.includes(id)));
}
export function parseParkLedger(raw:unknown):ParkLedger|undefined{
 if(!object(raw)||Object.keys(raw).length!==5||raw.version!==1||!parkCount(raw.day,1)||!parkCount(raw.finishedDays,0)||raw.finishedDays>raw.day)return;
 const picked=decode(raw.picked),sorted=decode(raw.sorted);
 if(!picked?.length||!sorted||sorted.some(id=>!picked.includes(id))||(sorted.length===PARK_LITTER.length?raw.finishedDays===0:raw.finishedDays>=raw.day))return;
 return Object.freeze({version:1,day:raw.day,picked,sorted,finishedDays:raw.finishedDays});
}
export const sameParkLedger=(a:ParkLedger|undefined,b:ParkLedger|undefined)=>
 a?.day===b?.day&&a?.finishedDays===b?.finishedDays&&a?.picked.join()===b?.picked.join()&&a?.sorted.join()===b?.sorted.join();
