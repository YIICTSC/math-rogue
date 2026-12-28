import type { OneBlock, Stock } from './oneBlockState';
import { CORE,neighbors,near,islandDay,hasFixture,stockLimit } from './oneBlockState';
import {accessibleNeighbors,islandNear,openCrossedDoors} from './oneBlockArchitecture';
import type { Text } from './content';

export const DEFENSE_LIMIT=72;
export const DEFENSE_CORE_HP=4;
export const DEFENSE_FOES=[0,10] as const;
export const DEFENSE_HP=[2,3] as const;
export const DEFENSE_REWARD:Partial<Stock>={stone:4,wood:3,grain:2};
export type DefenseAction={type:'defense-start'|'defense-strike'|'defense-ward'|'defense-breathe'|'defense-meal'|'defense-retreat'}|{type:'defense-move';cell:string};
export type IslandDefense={serial:number;wave:0|1;enemy:string;hp:number;coreHp:number;ward:boolean;turns:number;startedAt:number;lastAction?:DefenseAction['type'];feedback:'arrival'|'move'|'strike'|'ward'|'breath'|'meal'|'core'|'blocked'|'wave'};
export type DefenseReceipt={serial:number;won:boolean;turns:number;finishedAt:number;delivered:Partial<Stock>};
const i=(v:unknown,a=0,b=1e9)=>Number.isSafeInteger(v)&&Number(v)>=a&&Number(v)<=b;
const copy=(a:string,b:string,c:string):Text=>[a,b,c];
const open=(s:OneBlock,c:string)=>!!s.tiles[c]&&!s.tiles[c].fixture;
export function defenseDistance(s:OneBlock){
 const distances=new Map<string,number>([[CORE,0]]),queue=[CORE];
 for(const c of queue)for(const n of accessibleNeighbors(s,c))if(open(s,n)&&!distances.has(n)){distances.set(n,distances.get(c)!+1);queue.push(n);}
 return distances;
}
export function defenseSpawn(s:OneBlock,wave:number,serial:number,exclude?:string){
 const choices=[...defenseDistance(s)].filter(([c,d])=>d>=2&&c!==exclude).sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]));
 if(!choices.length)return null;
 const edges=choices.filter(([,d])=>d===choices[0][1]);return edges[(serial+wave)%edges.length][0];
}
export function canStartDefense(s:OneBlock){
 return !s.activeTrip&&!s.activeDefense&&s.successfulTrips>0&&hasFixture(s,'lookout')&&s.player===CORE&&s.energy>=3&&islandDay(s)>=s.defenseNextDay&&!!defenseSpawn(s,0,s.defenseSerial+1);
}
export function defend(s:OneBlock,a:DefenseAction):OneBlock{
 const d=s.activeDefense;
 if(a.type==='defense-start'){
  if(!canStartDefense(s))return s;
  const n=structuredClone(s);n.revision++;n.defenseSerial++;
  n.activeDefense={serial:n.defenseSerial,wave:0,enemy:defenseSpawn(s,0,n.defenseSerial)!,hp:DEFENSE_HP[0],coreHp:DEFENSE_CORE_HP,ward:false,turns:0,startedAt:n.time,feedback:'arrival'};
  n.log=copy('警戒の鐘が鳴った！星核を守ろう。','The alarm rang! Protect the star core.','けいかいの かねが なった！ほしの かくを まもろう。');return n;
 }
 if(!d)return s;
 if(a.type==='defense-move'&&(!accessibleNeighbors(s,s.player).includes(a.cell)||!open(s,a.cell)||d.enemy===a.cell))return s;
 if(a.type==='defense-strike'&&(!islandNear(s,s.player,d.enemy)||s.energy<1))return s;
 if(a.type==='defense-ward'&&(!islandNear(s,s.player,CORE)||d.ward||s.stock.stone<1))return s;
 if(a.type==='defense-meal'&&(!s.stock.grain||s.energy>=8))return s;
 if(!['defense-move','defense-strike','defense-ward','defense-breathe','defense-meal','defense-retreat'].includes(a.type))return s;
 const n=structuredClone(s),r=n.activeDefense!;
 n.revision++;r.turns++;n.time++;r.lastAction=a.type;
 function end(won:boolean){
  const delivered:Partial<Stock>={};
  if(won){n.defenseWins++;for(const k of ['stone','wood','grain'] as const){const amount=Math.min(DEFENSE_REWARD[k]!,stockLimit(n)-n.stock[k]);n.stock[k]+=amount;delivered[k]=amount;}}
  n.lastDefense={serial:r.serial,won,turns:r.turns,finishedAt:n.time,delivered};n.activeDefense=null;n.defenseNextDay=islandDay(n)+1;n.player=CORE;
  n.log=won?copy('島を守った！防衛報酬を保管した。','Island secured! The defense reward is stored.','しまを まもった！ほうしゅうを ほかんした。'):copy('避難の鐘が鳴った。島と住人は無事。休んで次の日に再挑戦しよう。','The shelter bell rang. Your island and residents are safe. Rest and try another day.','ひなんの かねが なった。しまも じゅうにんも ぶじ。やすんで また ちょうせん。');
  return n;
 }
 if(a.type==='defense-retreat')return end(false);
 if(a.type==='defense-move'){n.facing=neighbors(s.player).indexOf(a.cell);n.player=a.cell;openCrossedDoors(n,s.player,[a.cell]);r.feedback='move';}
 if(a.type==='defense-strike'){
  n.energy--;r.hp-=s.improvedTool?2:1;r.feedback='strike';
  if(r.hp<=0){
   if(r.wave===1)return end(true);
   if(r.turns>=DEFENSE_LIMIT)return end(false);
   r.wave=1;r.hp=DEFENSE_HP[1];r.enemy=defenseSpawn(n,1,r.serial,n.player)??defenseSpawn(n,1,r.serial)!;
   // A new enemy gets an announced arrival turn, never an instant hit.
   r.feedback='wave';n.log=copy('第2波！風紋のワイバーンが迫る。','Wave 2! The Windmark Wyvern approaches.','だい2は！ワイバーンが せまる。');return n;
  }
 }
 if(a.type==='defense-ward'){n.stock.stone--;r.ward=true;r.feedback='ward';}
 if(a.type==='defense-breathe'){n.energy=Math.min(8,n.energy+1);r.feedback='breath';}
 if(a.type==='defense-meal'){n.stock.grain--;n.energy=Math.min(8,n.energy+4);r.feedback='meal';}
 const distance=defenseDistance(n);
 if(islandNear(n,r.enemy,CORE)){
  if(r.ward){r.ward=false;r.feedback='blocked';}
  else{r.coreHp--;r.feedback='core';}
 }else{
  const next=accessibleNeighbors(n,r.enemy).find(c=>c!==n.player&&(distance.get(c)??Infinity)<(distance.get(r.enemy)??Infinity));
  if(next){openCrossedDoors(n,r.enemy,[next]);r.enemy=next;}
 }
 if(r.coreHp<=0||r.turns>=DEFENSE_LIMIT)return end(false);
 n.log=r.feedback==='core'?copy('星核に一撃！残り耐久を確認しよう。','The core took a hit! Check its remaining integrity.','ほしの かくが こうげきを うけた！'):r.feedback==='blocked'?copy('護りの石が星核への攻撃を防いだ。','The ward absorbed a hit against the core.','まもりの いしで こうげきを ふせいだ。'):copy('敵は毎ターン星核へ近づく。先回りして守ろう。','The creature approaches the core each turn. Intercept it.','てきは まいターン ほしの かくへ。さきに まもろう。');
 return n;
}
export function validDefense(s:OneBlock):boolean{
 const d=s.activeDefense,r=s.lastDefense;
 if(!i(s.defenseSerial)||!i(s.defenseWins,0,s.defenseSerial)||!i(s.defenseNextDay,1,islandDay(s)+1))return false;
 if(d!==null){
  if(!d||s.activeTrip||!hasFixture(s,'lookout')||!s.successfulTrips||d.serial!==s.defenseSerial||!(d.wave===0||d.wave===1)||!open(s,d.enemy)||d.enemy===CORE||
    !i(d.hp,1,DEFENSE_HP[d.wave])||!i(d.coreHp,1,DEFENSE_CORE_HP)||typeof d.ward!=='boolean'||!i(d.turns,0,DEFENSE_LIMIT-1)||d.turns>0&&!['defense-move','defense-strike','defense-ward','defense-breathe','defense-meal'].includes(d.lastAction??'')||!i(d.startedAt,8,s.time)||s.time!==d.startedAt+d.turns||
    !['arrival','move','strike','ward','breath','meal','core','blocked','wave'].includes(d.feedback))return false;
 }
 const completed=s.defenseSerial-Number(d!==null);
 if(completed<0||s.defenseWins>completed)return false;
 if(completed===0)return r===null&&s.defenseNextDay===1;
 if(!r||r.serial!==completed||typeof r.won!=='boolean'||!i(r.turns,1,DEFENSE_LIMIT)||!i(r.finishedAt,8,s.time)||s.defenseNextDay!==Math.floor(r.finishedAt/24)+2||!r.delivered||typeof r.delivered!=='object'||Array.isArray(r.delivered))return false;
 return Object.entries(r.delivered).every(([k,v])=>r.won&&Object.hasOwn(DEFENSE_REWARD,k)&&i(v,0,DEFENSE_REWARD[k as keyof Stock]))&&(!r.won||s.defenseWins>0);
}
