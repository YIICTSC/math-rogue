export type DailyFestival='birthday'|'anniversary'|'traveling-merchant'|'wayfarer'|'exercise'|'clean-up'|'ensemble';
export const isDailyFestival=(id:string):id is DailyFestival=>
 id==='birthday'||id==='anniversary'||id==='traveling-merchant'||id==='wayfarer'||id==='exercise'||id==='clean-up'||id==='ensemble';
export const birthdayGift=(day:number)=>[day%3,(day+1)%3,(day+2+Math.floor(day/3))%3];
export const anniversaryAlbum=(day:number)=>[day%4,(day+2)%4];
export function merchantShelf(day:number){
 const fragile=day%3,roll=(day+1)%3,heavy=(day+2)%3;
 return {fragile,heavy,roll,solution:[fragile,roll,heavy]};
}
export const harborWay=(day:number)=>({start:12,goal:3,checkpoint:day%2?5:6,blocked:day%2?[4,9]:[5,10]});
export function canStepWay(a:number,b:number,blocked:readonly number[]){
 return Number.isInteger(a)&&a>=0&&a<16&&Number.isInteger(b)&&b>=0&&b<16&&!blocked.includes(b)&&
  Math.abs(Math.floor(a/4)-Math.floor(b/4))+Math.abs(a%4-b%4)===1;
}
export const cleanupKinds=(day:number)=>[0,1,2,0,1,2].map(n=>(n+day%3)%3);
export const exerciseMoves=(day:number)=>[day%3,(day+1)%3,(day+2)%3,(day+1)%3];
export const ensembleScore=(day:number)=>[0,(day+1)%3,(day+2)%3,0];
const eq=(expected:readonly number[],moves:readonly number[])=>expected.length===moves.length&&expected.every((n,i)=>moves[i]===n);
export function matchesDailyFestival(id:DailyFestival,day:number,moves:readonly number[]){
 if(!Number.isSafeInteger(day)||day<0||day>100000||moves.length>16)return false;
 switch(id){
  case 'birthday':return eq(birthdayGift(day),moves);
  case 'anniversary':return eq(anniversaryAlbum(day),moves);
  case 'traveling-merchant':return eq(merchantShelf(day).solution,moves);
  case 'ensemble':return eq(ensembleScore(day),moves);
  case 'exercise':return eq(exerciseMoves(day),moves);
  case 'clean-up':return eq(cleanupKinds(day),moves);
  case 'wayfarer':{
   const w=harborWay(day);
   return moves.length>=2&&moves[0]===w.start&&moves.at(-1)===w.goal&&moves.includes(w.checkpoint)&&new Set(moves).size===moves.length&&
    moves.slice(1).every((n,i)=>canStepWay(moves[i],n,w.blocked));
  }
 }
}
