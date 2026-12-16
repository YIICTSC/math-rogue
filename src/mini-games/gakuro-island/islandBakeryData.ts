export const BAKING_SUPPLIES={
 wheatFlour:{names:['小麦粉','Wheat flour','こむぎこ'],price:8,color:'#ead9b1'},
 islandMilk:{names:['ミルク','Milk','ミルク'],price:10,color:'#faf0d5'},
 proofedDough:{names:['発酵した生地','Proofed dough','はっこうした きじ'],price:0,color:'#d7a36d'},
} as const;
export type BakingSupply=keyof typeof BAKING_SUPPLIES;
export const BAKERY_SHOP=['wheatFlour','islandMilk'] as const;
export const BAKERY_HOURS={open:7,close:19} as const;
export const PROOF_MINUTES=10,PROOF_OUTPUT=3;
export type BakeryLedger=Readonly<{version:1;lastAt:number;serial:number;startedAt?:number}>;
const valid=(n:unknown,min:number,max:number):n is number=>typeof n==='number'&&Number.isSafeInteger(n)&&n>=min&&n<=max;
export function parseBakery(raw:unknown):BakeryLedger|undefined{
 if(!raw||typeof raw!=='object'||Array.isArray(raw))return;
 const d=raw as Partial<BakeryLedger>;
 if(d.version!==1||!valid(d.lastAt,0,100_000_000)||!valid(d.serial,1,1_000_000)||d.startedAt!==undefined&&!valid(d.startedAt,0,d.lastAt))return;
 return {version:1,lastAt:d.lastAt,serial:d.serial,...(d.startedAt!==undefined?{startedAt:d.startedAt}:{})};
}
export const sameBakery=(a:BakeryLedger|undefined,b:BakeryLedger|undefined)=>a?.lastAt===b?.lastAt&&a?.serial===b?.serial&&a?.startedAt===b?.startedAt;
