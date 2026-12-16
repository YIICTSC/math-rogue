export const WIND_HALL='facility-wind-hall';
export const WIND_HALL_NAMES=['風音ホール','Wind Chime Hall','かぜおと ホール'] as const;
export const WIND_HALL_SITES={forest:[8,-4],hill:[11,-4],pier:[13,1],grove:[6,-5]} as const;
export type WindHallSite=keyof typeof WIND_HALL_SITES|'deferred';
export const isWindHallSite=(v:unknown):v is WindHallSite=>typeof v==='string'&&(v==='deferred'||Object.hasOwn(WIND_HALL_SITES,v));
export const WIND_HALL_HOURS=[9,19] as const;
export const WIND_NOTES=[
 {tone:261.63,color:'#68a584',mark:'●',names:['ド','C','ド']},
 {tone:329.63,color:'#ca8956',mark:'▲',names:['ミ','E','ミ']},
 {tone:392,color:'#7792ca',mark:'■',names:['ソ','G','ソ']},
] as const;
export type WindNote=0|1|2;
type Words=readonly[string,string,string];
const song=(title:Words,notes:readonly WindNote[])=>({title,notes});
export const WIND_PROGRAMS={
 breeze:song(['そよ風のあいさつ','Hello, soft breeze','そよかぜの あいさつ'],[0,1,2]),
 tide:song(['波のかえり道','The returning tide','なみの かえりみち'],[1,0,1,2]),
 starlight:song(['星あかりの小曲','Little starlight tune','ほしあかりの こきょく'],[2,1,0,1,2,0]),
};
export type WindProgram=keyof typeof WIND_PROGRAMS;
export const WIND_PROGRAM_IDS=Object.keys(WIND_PROGRAMS) as WindProgram[];
export const isWindProgram=(v:unknown):v is WindProgram=>typeof v==='string'&&Object.hasOwn(WIND_PROGRAMS,v);
export type WindHallLedger=Readonly<{version:1;programs:readonly WindProgram[]}>;
export function parseWindHallLedger(raw:unknown):WindHallLedger|undefined{
 if(!raw||typeof raw!=='object'||Array.isArray(raw))return;
 const v=raw as Partial<WindHallLedger>;
 if(Object.keys(v).length!==2||v.version!==1||!Array.isArray(v.programs)||
  !v.programs.length||v.programs.length>3||!v.programs.every(isWindProgram)||new Set(v.programs).size!==v.programs.length)return;
 return Object.freeze({version:1,programs:Object.freeze(WIND_PROGRAM_IDS.filter(id=>v.programs!.includes(id)))});
}
export const sameWindHallLedger=(a:WindHallLedger|undefined,b:WindHallLedger|undefined)=>a?.programs.join()===b?.programs.join();
