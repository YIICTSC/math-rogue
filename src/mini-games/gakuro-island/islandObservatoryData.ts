export const SKY_PHASES=['new','waxingCrescent','firstQuarter','waxingGibbous','full','waningGibbous','lastQuarter','waningCrescent'] as const;
export type SkyPhase=typeof SKY_PHASES[number];
type Words=readonly [string,string,string];
export const SKY_NAMES:Record<SkyPhase,Words>={
 new:['新月','New Moon','しんげつ'],
 waxingCrescent:['満ちていく三日月','Waxing crescent','みちていく みかづき'],
 firstQuarter:['上弦の月','First quarter','じょうげんの つき'],
 waxingGibbous:['満月に近づく月','Waxing gibbous','まんげつに ちかづく つき'],
 full:['満月','Full Moon','まんげつ'],
 waningGibbous:['欠けはじめた月','Waning gibbous','かけはじめた つき'],
 lastQuarter:['下弦の月','Last quarter','かげんの つき'],
 waningCrescent:['細くなっていく月','Waning crescent','ほそくなっていく つき'],
};
export const SKY_CARD_PHASES=['new','firstQuarter','full','lastQuarter'] as const;
export type SkyCardPhase=typeof SKY_CARD_PHASES[number];
export type SkyLedger=Readonly<{version:1;recorded:readonly SkyCardPhase[]}>;
export const SKY_HOURS={open:8,close:22};
export const isSkyPhase=(k:unknown):k is SkyPhase=>SKY_PHASES.some(x=>x===k);
export const isSkyCardPhase=(k:unknown):k is SkyCardPhase=>SKY_CARD_PHASES.some(x=>x===k);
export function parseSkyLedger(raw:unknown):SkyLedger|undefined{
 if(!raw||typeof raw!=='object'||Array.isArray(raw))return;
 const a=raw as Partial<SkyLedger>;
 if(a.version!==1||!Array.isArray(a.recorded)||!a.recorded.length||a.recorded.length>SKY_CARD_PHASES.length||
    !a.recorded.every(isSkyCardPhase)||new Set(a.recorded).size!==a.recorded.length)return;
 return {version:1,recorded:SKY_CARD_PHASES.filter(k=>a.recorded!.includes(k))};
}
export const sameSkyLedger=(a:SkyLedger|undefined,b:SkyLedger|undefined)=>JSON.stringify(a??null)===JSON.stringify(b??null);
/** Idealized sunlight and view from Earth. Not a live sky forecast. */
export function phaseModel(phase:SkyPhase){
 const index=SKY_PHASES.indexOf(phase), angle=index*Math.PI/4;
 const cos=Math.cos(angle), sx=Math.abs(cos)<1e-10?0:Math.abs(cos);
 return {index,angle,lit:Math.round(50*(1-cos)), terminatorScale:sx,mirror:index>4,litPastHalf:cos<0};
}
