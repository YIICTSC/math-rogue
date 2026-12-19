import {combatProfile,type ChronicleCast,type TechniqueId} from './chronicleCombat.ts';
import {DUNGEONS2_HERO_IDS} from './dungeons2Guests.ts';
import type {Point} from './world.ts';

type Words=readonly [ja:string,kana:string,en:string];
export const TECHNIQUE_NOTE_WORDS={
 studyTechnique:['技の譜面を調べる','わざの ふめんを しらべる','Read the technique score'],
 techniqueRead:['技の手帳に譜面を写した。MP表示かコマンド手引きで確認できる。','わざの てちょうに うつした。MPか てびきで みられるよ。','Copied the score. Open the technique guide from the MP display.'],
 techniqueNotes:['技の手帳','わざの てちょう','Technique journal'],
 techniqueDiscovered:['譜面を確認済み','ふめんを みた','Score studied'],
 techniqueUnseen:['譜面を読むか、実際に使って記録','ふめんを みるか、わざを つかおう','Find a score or record a successful cast'],
 techniqueProven:['発動を記録済み','わざを つかった','Cast recorded'],
 techniqueReady:['未記録でも使用可','まだでも つかえる','Usable before recording'],
 techniqueStyle:['使う武器','つかう ぶき','Weapon used'],
 techniqueNoteHint:['譜面は中央校舎・欄外の稽古部屋・湯気灯の中庭にある。','ふめんは こうしゃ、けいこべや、おちゃの にわに ある。','Find a score in the main hall, Marginalia Study or Steam Lantern Court.'],
} as const satisfies Record<string,Words>;
export const TECHNIQUE_JOURNAL_HEROES=['ronin','akari','ren',...DUNGEONS2_HERO_IDS] as const;
export type JournalHero=typeof TECHNIQUE_JOURNAL_HEROES[number];
type TechniqueStudy={hero:JournalHero;technique:TechniqueId};
export type TechniqueJournal={scores:JournalHero[];casts:TechniqueStudy[];seals?:JournalHero[]};
type Holder={techniqueJournal?:TechniqueJournal;hero:string};
const plates=[
 {room:'hall',x:313,y:300},
 {room:'marginaliaStudy',x:686,y:665},
 {room:'teaLanternCourt',x:1041,y:560},
] as const satisfies readonly (Point&{room:string})[];
export const techniquePlateIn=(room:string)=>plates.find(p=>p.room===room);
export const techniquePlateAt=(room:string,feet:Point)=>plates.find(p=>p.room===room&&Math.abs(feet.x-p.x)<=28&&Math.abs(feet.y-p.y)<=27);
const blank=():TechniqueJournal=>({scores:[],casts:[]});
const knownHero=(v:unknown):v is JournalHero=>typeof v==='string'&&(TECHNIQUE_JOURNAL_HEROES as readonly string[]).includes(v);
export function restoreTechniqueJournal(raw:unknown):TechniqueJournal {
 const out=blank();if(!raw||typeof raw!=='object')return out;
 const value=raw as Partial<TechniqueJournal>;
 if(Array.isArray(value.scores))out.scores=TECHNIQUE_JOURNAL_HEROES.filter(h=>value.scores!.includes(h));
 if(Array.isArray(value.seals))out.seals=TECHNIQUE_JOURNAL_HEROES.filter(h=>value.seals!.includes(h));
 if(!Array.isArray(value.casts))return out;
 const keys=new Set<string>();
 for(const entry of value.casts.slice(0,120)){
  if(!entry||typeof entry!=='object'||!knownHero(entry.hero))continue;
  const p=combatProfile(entry.hero);
  if(entry.technique===p.spell||entry.technique===p.finisher)keys.add(entry.hero+'/'+entry.technique);
 }
 for(const hero of TECHNIQUE_JOURNAL_HEROES){
  const p=combatProfile(hero);
  for(const technique of [p.spell,p.finisher])if(keys.has(hero+'/'+technique))out.casts.push({hero,technique});
 }
 return out;
}
export function studyTechniqueScore(h:Holder){
 const old=h.techniqueJournal??blank();if(!knownHero(h.hero)||old.scores.includes(h.hero))return false;
 h.techniqueJournal={...old,scores:[...old.scores,h.hero]};return true;
}
export const hasTechniqueCast=(h:{techniqueJournal?:TechniqueJournal},hero:string,id:TechniqueId)=>
 !!h.techniqueJournal?.casts.some(v=>v.hero===hero&&v.technique===id);
export function verifiedCastCue(cast:Pick<ChronicleCast,'caster'|'weapon'|'id'>):{hero:JournalHero;cue:'spell'|'finisher';id:TechniqueId}|null{
 if(!knownHero(cast.caster))return null;
 const p=combatProfile(cast.caster);
 if(cast.weapon!==p.weapon)return null;
 const cue=cast.id===p.spell?'spell':cast.id===p.finisher?'finisher':null;
 return cue&&{hero:cast.caster,cue,id:cast.id};
}
export function recordTechniqueCast(h:Holder,cast:ChronicleCast){
 const v=verifiedCastCue(cast);if(!v||hasTechniqueCast(h,v.hero,v.id))return false;
 const old=h.techniqueJournal??blank();h.techniqueJournal={...old,casts:[...old.casts,{hero:v.hero,technique:v.id}]};return true;
}
