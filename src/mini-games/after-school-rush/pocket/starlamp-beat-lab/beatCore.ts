export type RhythmCore={rb_begin:(course:number,mode:number,wide:number)=>void;rb_tick:(input:number)=>void;rb_get:(field:number)=>number;rb_note:(index:number,field:number)=>number;rb_judge:(difference:number,tight:number,wide:number)=>number};
export const RHYTHM_COURSES=6;
export const RHYTHM_LANES=[1,4,8,2,16,32] as const;
export type RhythmNote={time:number;key:number;state:number};
export const RHYTHM_SAVE='learning-rogue:starlamp-beat:v1';
export async function rhythmCore(url:string,signal:AbortSignal):Promise<RhythmCore>{
 const res=await fetch(url,{signal});if(!res.ok)throw Error('Rhythm core unavailable');
 const module=await WebAssembly.compile(await res.arrayBuffer());
 if(WebAssembly.Module.imports(module).length)throw Error('Rhythm core must be import-free');
 const {exports}=await WebAssembly.instantiate(module);const c=exports as unknown as RhythmCore;
 if(![c.rb_begin,c.rb_tick,c.rb_get,c.rb_note,c.rb_judge].every(x=>typeof x==='function'))throw Error('Rhythm core does not expose expected controls');
 return c;
}
export function rhythmFrame(c:RhythmCore){
 const r=Array.from({length:25},(_,i)=>c.rb_get(i));
 return {phase:r[0],tick:r[1],mode:r[2],level:r[3],tight:r[4],wide:r[5],step:r[6],hit:r[7],miss:r[8],great:r[9],combo:r[10],bestCombo:r[11],
  score:r[12],goal:r[13],count:r[14],qualified:r[15],lastMask:r[16],judge:r[17],event:r[18],limit:r[19],lead:r[20],relaxed:r[21],judgedAt:r[22],lastNote:r[23],threshold:r[24]};
}
export type RhythmFrame=ReturnType<typeof rhythmFrame>;
export function rhythmNotes(c:RhythmCore,n:number):RhythmNote[]{return Array.from({length:n},(_,i)=>({time:c.rb_note(i,0),key:c.rb_note(i,1),state:c.rb_note(i,2)}));}
