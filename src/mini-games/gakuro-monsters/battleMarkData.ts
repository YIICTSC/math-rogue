/** Resolved battle marks are additive; damage/hit is never inferred from a move's printed description. */
export type MarkKind='impact'|'burst'|'chain'|'barrier'|'mirage'|'restore'|'cleanse'|'poison'|'burn'|'frost'|'weaken'|'counter'|'charge'|'drain'|'bloom'|'spirit'|'immune'|'recoil'
export type MarkAnchor='source'|'target'|'return'
export type BattleMark={kind:MarkKind;anchor:MarkAnchor}
export type Outcome={
 damage?:number;damaging?:boolean;block?:number;guardSpent?:number;heal?:number;cleanse?:number|boolean;
 poison?:number;burn?:number;freeze?:number;weak?:number;counter?:number;retaliation?:number;charge?:number;discharge?:number;generated?:number;chain?:number;
 mirage?:number;dodged?:number;fruit?:number;seed?:number;combo?:number;summon?:number;ratio?:number;recoil?:number
}
export type MoveKind='burst'|'heal'|'absorb'|'guard'|'normal'
const positive=(n:number|undefined)=>typeof n==='number'&&n>0
export function battleMarks(o:Outcome|undefined,kind:MoveKind='normal'):BattleMark[]{
 if(!o)return []
 const marks:BattleMark[]=[]
 const add=(k:MarkKind,a:MarkAnchor)=>marks.push({kind:k,anchor:a})
 const strike=o.damaging||positive(o.damage)
 if(o.ratio===0)add('immune','target')
 else if(positive(o.dodged)&&!positive(o.damage))add('mirage','target')
 else if(strike)add(!positive(o.damage)?'barrier':positive(o.chain)?'chain':kind==='burst'?'burst':'impact','target')
 if(positive(o.retaliation))add('counter','return')
 if(positive(o.dodged)&&positive(o.damage))add('mirage','target')
 if(o.cleanse)add('cleanse','source')
 if(positive(o.heal))add(kind==='absorb'&&strike?'drain':'restore','source')
 if(positive(o.freeze))add('frost','target')
 if(positive(o.burn))add('burn','target')
 if(positive(o.poison))add('poison','target')
 if(positive(o.weak))add('weaken','target')
 if(positive(o.block))add('barrier','source')
 if(positive(o.counter)&&!positive(o.retaliation))add('counter','source')
 if(positive(o.mirage))add('mirage','source')
 if(positive(o.seed)||positive(o.fruit))add('bloom','source')
 if(positive(o.summon)||positive(o.combo))add('spirit','source')
 if(positive(o.discharge)||(!strike&&positive(o.charge))||positive(o.generated))add('charge','source')
 if(positive(o.recoil))add('recoil','source')
 return marks.slice(0,3)
}
type Graphic={color:string;light:string;paths:readonly string[]}
export const marksArt:Record<MarkKind,Graphic>={
 impact:{color:'#f9a55a',light:'#fff9dc',paths:['M50 8v16m0 52v16M8 50h16m52 0h16M21 21l11 11m36 36 11 11M21 79l11-11m36-36 11-11','M24 50 43 43 50 24 57 43 76 50 57 57 50 76 43 57Z']},
 burst:{color:'#ffca58',light:'#fff7c5',paths:['M50 3 59 30 85 14 72 40 97 50 72 60 85 86 59 70 50 97 41 70 15 86 28 60 3 50 28 40 15 14 41 30Z','M50 27 58 43 76 50 58 57 50 74 42 57 24 50 42 43Z']},
 chain:{color:'#5cf0ff',light:'#e8ffff',paths:['M20 25h54L61 13m13 12L61 37M27 50h56L70 38m13 12L70 62M20 76h54L61 64m13 12L61 88','M10 25h3M17 50h3M10 76h3']},
 barrier:{color:'#69c8ff',light:'#e4fbff',paths:['M50 11 79 24v24c0 18-10 32-29 42C31 80 21 66 21 48V24Z','M36 49l9 9 19-20M11 39v20m78-20v20']},
 mirage:{color:'#c8a0ff',light:'#fbecff',paths:['M23 18v16m0 11v13m0 11v13M77 18v16m0 11v13m0 11v13','M32 50c8-14 24-20 37 0-13 20-29 14-37 0Zm16 0a3 3 0 1 0 6 0 3 3 0 1 0-6 0']},
 restore:{color:'#73efb1',light:'#e6ffcf',paths:['M50 21v56M22 49h56','M13 37v-9m-5 4h10m70 42v-11m-5 6h10M33 13l-4 4m40 67 4 4']},
 cleanse:{color:'#fff0ae',light:'#ffffff',paths:['M19 63c19-18 39-27 64-24M15 50c20-18 45-26 71-23M25 72c17-11 40-15 54-12','M25 24v16m-8-8h16m44 40v14m-7-7h14']},
 poison:{color:'#be83f3',light:'#fae3ff',paths:['M27 47c0-14 9-22 18-25l2-10h10l2 10c11 3 18 12 18 25 0 15-10 25-25 25S27 62 27 47Z','M44 45h2m11 0h2M44 56q8-6 15 0m-28 26-6 5m50-7 5 7']},
 burn:{color:'#ff7f67',light:'#fff4a2',paths:['M54 11c4 14-2 19 7 27l9-11c14 15 19 41 2 53-10 8-30 10-44 1-17-12-11-34 0-46 3 10 6 11 8 12 9-8 10-20 18-36Z','M48 78c-12-7-8-16 2-26 0 7 6 8 9 15l2 9']},
 frost:{color:'#8bf0ff',light:'#ffffff',paths:['M50 8v84M14 29l72 42M14 71l72-42M39 16l11 11 11-11M39 84l11-11 11 11','M16 40l15-4-4-16m57 40-15 4 4 16M16 60l15 4-4 16m57-40-15-4 4-16']},
 weaken:{color:'#d5a3f7',light:'#f7e7ff',paths:['M20 25l30 25 30-25M20 49l30 25 30-25','M36 78l14 12 14-12']},
 counter:{color:'#ffae80',light:'#fff3db',paths:['M80 67H37c-12 0-20-7-20-18s8-18 20-18h35M42 13 23 31l19 18','M61 72l13 14 15-14']},
 charge:{color:'#ffc749',light:'#fffdb2',paths:['M54 10 29 53h20l-5 37 27-47H51Z','M16 30l-4 9m68 24 6 7M22 70l-6 5m61-55 7-7']},
 drain:{color:'#74efc5',light:'#d9fff0',paths:['M18 63c7-11 22-13 31-7s18 4 27-9m-3 1 9-3 1 10M16 41c10 4 11 8 13 16','M62 24v15m-8-8h16m-26 42c0 9 10 9 10 0 0-3-3-6-5-9-2 4-5 6-5 9Z']},
 bloom:{color:'#9aef7c',light:'#edffd0',paths:['M49 86c2-18 3-30 4-46M52 66C37 65 24 59 20 43c14 0 27 7 32 23ZM53 51c6-15 16-25 29-25-3 16-14 24-29 25Z','M45 86h18M36 20v14m-8-7h16']},
 spirit:{color:'#8af0e5',light:'#fff4bb',paths:['M51 12c-15 13-23 28-19 43 3 13 18 22 29 16 15-7 18-26 3-41 2 10-4 13-8 11-8-4-8-15-5-29Z','M22 53v13m-7-6h14m47-14v14m-7-7h14M39 81q13 8 26 0']},
 immune:{color:'#92a9c3',light:'#f4f8ff',paths:['M50 17a33 33 0 1 0 0 66 33 33 0 1 0 0-66Z','M27 73l46-46']},
 recoil:{color:'#fb8c9a',light:'#fff4e6',paths:['M46 17 30 42l17 1-18 37 35-43-17-1 15-17','M75 22 61 44l17 1-13 32']},
}
