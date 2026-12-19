import {restorePadBindings,type PadOverrides} from './chronicleGamepad.ts';

export const INPUT_PROFILE_KEY='learning-rogue:re-chronicle:input-profile:v1';
export const DEFAULT_BINDINGS={
  left:'ArrowLeft',right:'ArrowRight',jump:'Space',dive:'ArrowDown',attack:'KeyX',dash:'KeyC',
  interact:'KeyE',swap:'KeyQ',cast:'KeyV',map:'KeyM',equipment:'KeyI',guide:'KeyG',study:'KeyF',party:'KeyP',
  fold:'KeyB',hook:'KeyH',impulse:'KeyJ',protection:'KeyK',
} as const;
export type BindingAction=keyof typeof DEFAULT_BINDINGS;
export const BINDING_ACTIONS=Object.keys(DEFAULT_BINDINGS) as BindingAction[];
export type SoundChoice='both'|'voice'|'effects'|'none';
type Overrides=Partial<Record<BindingAction,string>>;
export type ChronicleInputProfile={keys:Overrides;pad:PadOverrides;hand:'right'|'left';jumpAssist:boolean;contrast:boolean;sound:SoundChoice;version:1};
export const defaultInputProfile=():ChronicleInputProfile=>({keys:{},pad:{},hand:'right',jumpAssist:false,contrast:false,sound:'both',version:1});
const validCode=(s:unknown):s is string=>typeof s==='string'&&/^(Key[A-Z]|Digit[0-9]|Arrow(Up|Down|Left|Right)|Space|Shift(Left|Right)|Numpad[0-9])$/.test(s);
const aliases:Partial<Record<string,BindingAction>>={KeyA:'left',KeyD:'right',ArrowUp:'jump',KeyZ:'jump',KeyS:'dive',ShiftLeft:'dash'};
export const bindingFor=(p:ChronicleInputProfile,a:BindingAction)=>p.keys[a]??DEFAULT_BINDINGS[a];
export function resolveChronicleKey(p:ChronicleInputProfile,code:string):BindingAction|undefined{
  const exact=BINDING_ACTIONS.find(action=>bindingFor(p,action)===code);
  if(exact)return exact;
  const alias=aliases[code];
  return alias&&!p.keys[alias]?alias:undefined;
}
export function restoreInputProfile(raw:unknown):ChronicleInputProfile {
  const safe=defaultInputProfile();
  if(!raw||typeof raw!=='object')return safe;
  const v=raw as Partial<ChronicleInputProfile>;
  if(v.version!==1)return safe;
  safe.pad=restorePadBindings(v.pad);
  safe.hand=v.hand==='left'?'left':'right';safe.jumpAssist=v.jumpAssist===true;safe.contrast=v.contrast===true;
  if(v.sound==='voice'||v.sound==='effects'||v.sound==='none')safe.sound=v.sound;
  if(v.keys&&typeof v.keys==='object')for(const a of BINDING_ACTIONS){
    const key=v.keys[a];if(validCode(key)&&key!==DEFAULT_BINDINGS[a])safe.keys[a]=key;
  }
  if(new Set(BINDING_ACTIONS.map(a=>bindingFor(safe,a))).size!==BINDING_ACTIONS.length)safe.keys={};
  return safe;
}
export function changeChronicleBinding(p:ChronicleInputProfile,a:BindingAction,code:string):ChronicleInputProfile|null{
  if(!BINDING_ACTIONS.includes(a)||!validCode(code))return null;
  const old=bindingFor(p,a),occupied=BINDING_ACTIONS.find(other=>other!==a&&bindingFor(p,other)===code);
  const keys={...p.keys};
  const assign=(move:BindingAction,k:string)=>{if(k===DEFAULT_BINDINGS[move])delete keys[move];else keys[move]=k;};
  if(occupied)assign(occupied,old);
  assign(a,code);
  return {...p,keys};
}
export function readInputProfile():ChronicleInputProfile{
  try{const raw=localStorage.getItem(INPUT_PROFILE_KEY);return restoreInputProfile(raw?JSON.parse(raw):null);}
  catch{return defaultInputProfile();}
}
export function writeInputProfile(p:ChronicleInputProfile){
  try{localStorage.setItem(INPUT_PROFILE_KEY,JSON.stringify(restoreInputProfile(p)));return true;}
  catch{return false;}
}
export const allowEchoVoice=(p:ChronicleInputProfile)=>p.sound==='both'||p.sound==='voice';
export const allowEchoEffects=(p:ChronicleInputProfile)=>p.sound==='both'||p.sound==='effects';
export function lightJump(p:ChronicleInputProfile,now:number,tapped:boolean,through:number){
  return !p.jumpAssist?0:tapped?now+18:through;
}
export function keyMark(code:string){
 const shorthand:Record<string,string>={Space:'Space',ArrowUp:'↑',ArrowDown:'↓',ArrowLeft:'←',ArrowRight:'→',ShiftLeft:'Shift L',ShiftRight:'Shift R'};
 return Object.prototype.hasOwnProperty.call(shorthand,code)?shorthand[code]:code.replace(/^Key|^Digit/,'').replace(/^Numpad/,'Num ');
}
