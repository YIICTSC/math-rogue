import type { ItemId } from './chronicleScorePack.ts';
type Copy=readonly [ja:string,easy:string,en:string];
export const SCORE_AILMENTS={
 ink:{name:['インク汚れ','インクよごれ','Ink stain'],icon:'◆',duration:240,cure:'inkCloth'},
 bind:{name:['譜縛','ふばく','Binding'],icon:'⟷',duration:174,cure:'unbindRibbon'},
 hush:{name:['沈音','ちんおん','Hush'],icon:'⊘',duration:190,cure:'toneWafer'},
} as const satisfies Record<string,{name:Copy;icon:string;duration:number;cure:ItemId}>;
export type AilmentId=keyof typeof SCORE_AILMENTS;
export type ScoreAilments=Partial<Record<AilmentId,{remaining:number;age:number}>>;
export const scoreEffectFor=(id:string):AilmentId|undefined=>
 id==='pale-tag-keeper'||id==='watermark-mark'?'ink':id==='bale-watch-shell'||id==='hoist-seal'?'bind':
 id==='jar-glimmer'||id==='edge-brush'?'hush':undefined;
export function applyScoreAilment(status:ScoreAilments,id:AilmentId) {
 // The same attack cannot keep an ailment alive indefinitely or restart its damage clock.
 if(status[id])return false;
 status[id]={remaining:SCORE_AILMENTS[id].duration,age:0};return true;
}
export function tickScoreAilments(status:ScoreAilments,player:{hearts:number},onInk:()=>void) {
 for(const id of Object.keys(status) as AilmentId[]){
  const s=status[id];if(!s)continue;
  ++s.age;
  if(--s.remaining<=0){delete status[id];continue;}
  // Ink pressure is real but never steals the player's last heart by itself.
  if(id==='ink'&&s.age%78===0&&player.hearts>1){player.hearts--;onInk();}
 }
}
export function cureScoreAilment(status:ScoreAilments,item:ItemId) {
 const ailment=(Object.keys(SCORE_AILMENTS) as AilmentId[]).find(id=>SCORE_AILMENTS[id].cure===item);
 if(!ailment||!status[ailment])return false;
 delete status[ailment];return true;
}
