import {battleMarks,type MoveKind,type Outcome,type MarkKind} from './battleMarkData'

export type MonsterMoveCue={name:string;id?:string;element?:string;kind?:MoveKind;outcome?:Outcome}
type Voice={
 t:number;len:number;hz:number;to:number;gain:number;wave:'sine'|'fm'|'reed'|'chime'|'noise';parameter?:number
}
export type MoveRecipe={identity:number;critical:boolean;duration:number;voices:readonly Voice[];effects:readonly MarkKind[]}
export const MONSTER_AUDIO_RATE=24000
const hash=(s:string)=>[...s].reduce((a,c)=>Math.imul(a^c.codePointAt(0)!,16777619)>>>0,2166136261)
const clip=(n:number,a:number,b:number)=>Math.max(a,Math.min(b,n))
const pitch=(f:number,semitones:number)=>f*2**(semitones/12)
const color:Record<string,{hz:number;wave:Voice['wave'];drag:number;parameter:number}>={
 炎:{hz:239,wave:'reed',drag:-7,parameter:1.37},水:{hz:402,wave:'sine',drag:7,parameter:1},
 草:{hz:308,wave:'fm',drag:-4,parameter:1.99},虫:{hz:540,wave:'reed',drag:5,parameter:3.4},
 岩:{hz:129,wave:'fm',drag:-7,parameter:2.71},雷:{hz:463,wave:'fm',drag:14,parameter:3.18},
 氷:{hz:625,wave:'chime',drag:2,parameter:1.47},光:{hz:540,wave:'chime',drag:8,parameter:1.99},
 魔:{hz:348,wave:'fm',drag:-12,parameter:.51},菌:{hz:286,wave:'reed',drag:-5,parameter:.82},
 plain:{hz:258,wave:'fm',drag:-4,parameter:1.59}
}
const effectAccent:Partial<Record<MarkKind,(base:number)=>Voice[]>>={
 impact:f=>[{t:.087,len:.105,hz:f*.62,to:f*.31,gain:.105,wave:'fm',parameter:2.03}],
 burst:f=>[{t:.077,len:.237,hz:f*.69,to:f*.36,gain:.12,wave:'fm',parameter:3.24},{t:.081,len:.14,hz:2530,to:670,gain:.11,wave:'noise'}],
 chain:f=>[0,1,2].map(i=>({t:.102+i*.035,len:.107,hz:pitch(f,2+i*3),to:pitch(f,-3+i*3),gain:.084-i*.012,wave:'chime'})),
 barrier:f=>[{t:.104,len:.158,hz:254,to:184,gain:.097,wave:'fm',parameter:2.82},{t:.117,len:.142,hz:570,to:569,gain:.061,wave:'chime'}],
 mirage:f=>[{t:.103,len:.159,hz:f*1.27,to:f*.59,gain:.054,wave:'reed',parameter:.67},{t:.139,len:.147,hz:f*.79,to:f*1.31,gain:.040,wave:'sine'}],
 restore:f=>[0,1,2].map(i=>({t:.101+i*.047,len:.163,hz:pitch(f,2+i*4),to:pitch(f,2+i*4+.16),gain:.071-i*.012,wave:'sine'})),
 cleanse:f=>[{t:.106,len:.16,hz:2360,to:1210,gain:.074,wave:'noise'},{t:.144,len:.15,hz:f*2,to:f*2.1,gain:.061,wave:'chime'}],
 poison:f=>[{t:.128,len:.14,hz:f*.94,to:f*.57,gain:.070,wave:'fm',parameter:1.45},{t:.166,len:.11,hz:f*.65,to:f*.45,gain:.034,wave:'reed'}],
 burn:f=>[{t:.116,len:.17,hz:1600,to:410,gain:.088,wave:'noise'},{t:.13,len:.12,hz:f*.63,to:f*.43,gain:.052,wave:'reed'}],
 frost:f=>[{t:.114,len:.14,hz:1440,to:1430,gain:.057,wave:'chime'},{t:.146,len:.16,hz:960,to:945,gain:.059,wave:'chime'}],
 weaken:f=>[{t:.113,len:.19,hz:f*.95,to:f*.42,gain:.071,wave:'reed',parameter:.66}],
 counter:f=>[{t:.126,len:.07,hz:748,to:522,gain:.065,wave:'chime'},{t:.166,len:.16,hz:211,to:104,gain:.105,wave:'fm',parameter:2.98}],
 charge:f=>[0,1,2].map(i=>({t:.098+i*.046,len:.11,hz:pitch(f,5+i*4),to:pitch(f,5+i*4+2),gain:.047,wave:'reed'})),
 drain:f=>[{t:.116,len:.16,hz:f*1.67,to:f*.79,gain:.065,wave:'fm',parameter:.58},{t:.18,len:.18,hz:f*.75,to:f*1.19,gain:.067,wave:'sine'}],
 bloom:f=>[{t:.113,len:.15,hz:f*.91,to:f*1.65,gain:.058,wave:'fm',parameter:1.99},{t:.18,len:.18,hz:f*1.48,to:f*1.72,gain:.057,wave:'chime'}],
 spirit:f=>[{t:.117,len:.24,hz:f*1.48,to:f*1.02,gain:.064,wave:'sine'},{t:.169,len:.172,hz:f*2.01,to:f*1.98,gain:.039,wave:'chime'}],
 immune:f=>[{t:.095,len:.15,hz:221,to:147,gain:.061,wave:'reed',parameter:1}],
 recoil:f=>[{t:.144,len:.095,hz:f*.77,to:f*.34,gain:.105,wave:'fm',parameter:2.37}]
}
const bespoke:Record<string,(f:number)=>Voice[]>={
 '古竜の究極ブレス':f=>[{t:.003,len:.32,hz:91,to:46,gain:.16,wave:'reed',parameter:.52},{t:.048,len:.27,hz:1850,to:620,gain:.11,wave:'noise'},{t:.147,len:.23,hz:pitch(f,5),to:pitch(f,-9),gain:.097,wave:'fm',parameter:2.74}],
 '火の粉':f=>[{t:.04,len:.11,hz:2550,to:940,gain:.071,wave:'noise'},{t:.079,len:.11,hz:f*1.19,to:f*.94,gain:.055,wave:'reed'}],
 'ひらめき':f=>[5,12,16].map((n,i)=>({t:.026+i*.045,len:.11,hz:pitch(f,n),to:pitch(f,n+.13),gain:.063,wave:'chime'})),
 'きずな突き':f=>[{t:.04,len:.104,hz:f*1.12,to:f*.75,gain:.118,wave:'fm',parameter:2.87},{t:.14,len:.14,hz:f*1.6,to:f*1.607,gain:.069,wave:'chime'}],
 '石灰の城':f=>[{t:.045,len:.16,hz:145,to:59,gain:.104,wave:'fm',parameter:3.02},{t:.116,len:.165,hz:520,to:418,gain:.078,wave:'chime'}],
 '氷輪よけ':f=>[{t:.044,len:.19,hz:1046,to:690,gain:.077,wave:'chime'},{t:.157,len:.14,hz:823,to:811,gain:.061,wave:'chime'}],
}
export function weaknessImpact(outcome?:Outcome&{effective?:boolean}){
 return !!outcome&&typeof outcome.damage==='number'&&Number.isFinite(outcome.damage)&&outcome.damage>0&&
    (typeof outcome.ratio==='number'&&Number.isFinite(outcome.ratio)?outcome.ratio>1:outcome.effective===true)
}
export function monsterMoveRecipe(cue:MonsterMoveCue):MoveRecipe | undefined{
 const name=typeof cue.name==='string'?cue.name.trim().normalize('NFKC').slice(0,120):''
 if(!name)return
 const identity=hash(cue.id?cue.id.slice(0,120):name)
 const theme=Object.hasOwn(color,cue.element??'')?color[cue.element!]:color.plain
 const signature=pitch(theme.hz,[-4,-2,0,2,5,7,9][identity%7]+(((identity>>>24)&255)-128)/900)
 const kick=pitch(signature,[-7,-5,-2,2,4,7,12][(identity>>>5)%7])
 const gap=.033+((identity>>>9)&15)*.003
 const tone=theme.wave
 const voices:Voice[]=[
  {t:.003,len:.09+((identity>>>13)&15)*.004,hz:signature,to:pitch(signature,theme.drag),gain:.146,wave:tone,parameter:theme.parameter},
  {t:gap,len:.114+((identity>>>17)&7)*.008,hz:kick,to:pitch(kick,theme.drag*.57),gain:.103,wave:(identity&4)&&tone!=='chime'?'sine':tone,parameter:theme.parameter},
  {t:gap+(.033+((identity>>>20)&7)*.003),len:.093,hz:pitch(signature,4+((identity>>>23)&7)),to:pitch(signature,(identity>>>23)&7),gain:.061,wave:(identity&32)?'chime':'fm',parameter:theme.parameter},
 ]
 if(Object.hasOwn(bespoke,name))voices.push(...bespoke[name](signature))
 const marks=battleMarks(cue.outcome,cue.kind)
 for(const {kind} of marks)voices.push(...(effectAccent[kind]?.(signature)??[]))
 const critical=weaknessImpact(cue.outcome)
 if(critical)voices.push(
  // Weakness sting: fast metallic incisive pair + short body impact. Not a louder replay of the base.
  {t:.092,len:.140,hz:2530,to:1460,gain:.132,wave:'chime',parameter:2.14},
  {t:.102,len:.094,hz:3530,to:2200,gain:.102,wave:'noise'},
  {t:.099,len:.116,hz:161,to:59,gain:.181,wave:'fm',parameter:2.41},
  {t:.145,len:.18,hz:1174,to:1130,gain:.095,wave:'chime',parameter:1.98})
 return {identity,critical,duration:Math.max(...voices.map(v=>v.t+v.len))+.022,voices,effects:marks.map(m=>m.kind)}
}
export function renderMonsterMove(recipe:MoveRecipe,rate=MONSTER_AUDIO_RATE):Float32Array<ArrayBuffer>{
 const output=new Float32Array(Math.ceil(rate*recipe.duration))
 for(const [i,v] of recipe.voices.entries()){
  const start=Math.floor(v.t*rate),len=Math.floor(v.len*rate)
  let phase=0,noise=(recipe.identity^(i+1)*0x9e3779b9)|0,lpFast=0,lpSlow=0
  let last=0
  for(let j=0;j<len&&start+j<output.length;j++){
   const p=j/len, shape=Math.min(1,j/(rate*.0045))*Math.min(1,(len-j)/(rate*.018))*Math.exp(-p*(v.wave==='chime'?5.6:3.75))
   const f=v.hz*(v.to/v.hz)**p
   phase+=2*Math.PI*f/rate
   let raw:number
   if(v.wave==='noise'){
    noise^=noise<<13;noise^=noise>>>17;noise^=noise<<5
    const white=noise/2147483648
    lpFast+=clip(f*2*Math.PI/rate,.025,.78)*(white-lpFast)
    lpSlow+=clip(f*.41*2*Math.PI/rate,.01,.54)*(white-lpSlow)
    raw=(lpFast-lpSlow)*1.37
   }else if(v.wave==='fm'){
    raw=Math.sin(phase+Math.sin(phase*(v.parameter??2))*2.03*(1-p))
   }else if(v.wave==='reed'){
    raw=Math.sin(phase)*.64+Math.sin(phase*2)*.21+Math.sin(phase*3+(v.parameter??1))*.15
   }else if(v.wave==='chime'){
    raw=Math.sin(phase)*.69+Math.sin(phase*(v.parameter??2.08))*.21+Math.sin(phase*3.19)*.10
   }else raw=Math.sin(phase)
   last+=.65*(raw-last)
   output[start+j]+=last*v.gain*shape
  }
 }
 // No gain boost for advantage; both mixtures use the same soft knee and peak ceiling.
 for(let i=0;i<output.length;i++)output[i]=Math.tanh(output[i]*1.23)*.78
 return output
}
