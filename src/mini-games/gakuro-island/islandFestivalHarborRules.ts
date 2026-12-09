/** The summer harbor has two hands-on challenges plus the existing firework cue show.
 * Moves are plain bounded numbers; the shared catalog still owns the save/award. */
export type HarborChallenge='watermelon'|'sea-opening'|'fishing';
export const isHarborChallenge=(id:string):id is HarborChallenge=>id==='watermelon'||id==='sea-opening'||id==='fishing';
export const isSummerHarborEvent=(id:string)=>isHarborChallenge(id)||id==='fireworks';
const patterns=['plain','stripe','speckle'] as const;
const silhouettes=['fan','spiral'] as const;
const perm=(day:number)=>((day%6)+6)%6;
export function melonChallenge(day:number){
 const visitors=[3,4,2,4][day%4],perGuest=[2,1,3,2][day%4];
 return {visitors,perGuest,choices:[4,6,8],answer:visitors*perGuest};
}
export function shellChallenge(day:number){
 const offset=perm(day),targetPattern=patterns[day%3],targetSilhouette=silhouettes[Math.floor(day/3)%2];
 const cards=Array.from({length:6},(_,slot)=>{
  const value=(slot+offset)%6;
  return {slot,pattern:patterns[value%3],silhouette:silhouettes[Math.floor(value/3)]};
 });
 // Another shell shares the pattern, and two decoys share the outline.
 const matches=cards.filter(c=>c.pattern===targetPattern&&c.silhouette===targetSilhouette).map(c=>c.slot);
 return {cards,targetPattern,targetSilhouette,matches};
}
export const fishingBite=(day:number)=>2+day%3;
export function matchesHarborChallenge(id:HarborChallenge,day:number,moves:readonly number[]){
 if(!Number.isSafeInteger(day)||day<0||day>100000)return false;
 if(id==='watermelon'){
  const setup=melonChallenge(day),[cut,...served]=moves;
  return setup.choices.includes(cut)&&cut===setup.answer&&served.length===setup.visitors&&served.every(n=>Number.isInteger(n)&&n===setup.perGuest);
 }
 if(id==='fishing')return moves.length===1&&moves[0]===fishingBite(day);
 const {matches}=shellChallenge(day);
 return moves.length===matches.length&&new Set(moves).size===matches.length&&moves.every(n=>matches.includes(n));
}
