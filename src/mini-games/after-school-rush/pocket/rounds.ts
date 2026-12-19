import { THEMES, type Entry } from '../catalog';
import { loc, n, piece, type Original } from '../originals/model';
import { POCKET_ROUTE_ROUNDS } from './spotlightRoutes';
import { POCKET_SERVICE_ROUNDS } from './serviceRounds';
import { POCKET_MOTION_ROUNDS } from './motion';
import { POCKET_RUSH_PUZZLES } from './puzzles';
import type { PocketCampaignPack } from './campaignModel';
import type { RushCategory } from '../rushRotation';

const num=(seed:number)=>(seed^seed>>>12)>>>0;
const hop:Original={
 id:'rooftop-tray-leap',title:loc('屋上トレー渡り','Rooftop Tray Leap','おくじょう トレーわたり'),
 cue:loc('いまの列から、となりの足場へ。トレーを3つ回収！','Leap one lane at a time. Collect three trays!','となりの あしばへ とんで トレーを 3つ あつめよう！'),
 genre:'logic',icon:'orange',seconds:8,mechanic:{
  layout:'track',direct:true,initial:[0,1,0,0],initialFor:(seed,level)=>[num(seed),1,0,level],
  display(s){
   const row=(s[0] >>> (s[2]*2))%2, target=s[1]===1?row*2:1;
   return {props:[piece(n(s[2]+'/3'),'good'),piece(loc('現在：'+(s[1]+1),'LANE '+(s[1]+1),'いま：'+(s[1]+1)))],
    buttons:[0,1,2].map(i=>({art:i===target?'orange':i===s[1]?'coin':'wind',text:i===target?loc('トレー','TRAY','トレー'):i===s[1]?loc('現在地','YOU','いま ここ'):loc('空中','GAP','くうちゅう'),mark:i===target?'good':'muted'}))};
  },
  tap(s,i){const target=s[1]===1?((s[0]>>>(s[2]*2))%2)*2:1;if(i!==target)return 'mistake';return s[2]>=2?'clear':[s[0],i,s[2]+1,s[3]];},
 }
};
const rhythm:Original={
 id:'gym-mop-signal',title:loc('体育館モップ','Gym Mop Signals','たいいくかん モップ'),
 cue:loc('線に重なったら、バケツはジャンプ、タオルはしゃがむ。','At the line, jump buckets and duck towels.','せんに きたら バケツは ジャンプ、タオルは しゃがむ！'),
 genre:'rhythm',icon:'wind',seconds:9,mechanic:{
  layout:'track',initial:[0,0],initialFor:seed=>[num(seed),0],
  display(s,c){
   const contact=(s[1]+1)*1720, action=(s[0]>>>s[1])&1;
   const progress=Math.min(1,Math.max(0,1-(contact-c.now)/1720));
   return {marker:progress,zone:[.80,1],props:[piece(n(s[1]+'/4'),'good'),
    piece(action?loc('タオル','TOWEL','タオル'):loc('バケツ','BUCKET','バケツ'),c.now>=contact-345?'good':'warn')],
    buttons:[piece(loc('ジャンプ','JUMP','ジャンプ')),piece(loc('しゃがむ','DUCK','しゃがむ'))]};
  },
  tap(s,i,c){const hit=(s[1]+1)*1720;if(c.now<hit-345||c.now>hit+230||i!==((s[0]>>>s[1])&1))return 'mistake';return s[1]===3?'clear':[s[0],s[1]+1];},
  tick(s,c){if(c.now>(s[1]+1)*1720+230)return 'mistake';},
 }
};
/** New originals are separate from story chapters. Each contributes to a normal special slot. */
export const POCKET_RUSH_ROUNDS:readonly {category:Exclude<RushCategory,'action'>;entry:Entry}[]=[
 {category:'planning',entry:{chapter:8,key:THEMES[8].id+'/'+hop.id,game:hop}},
 {category:'timing',entry:{chapter:6,key:THEMES[6].id+'/'+rhythm.id,game:rhythm}},
 ...POCKET_RUSH_PUZZLES,
 ...POCKET_MOTION_ROUNDS,
 ...POCKET_ROUTE_ROUNDS,
 ...POCKET_SERVICE_ROUNDS,
];

const runs=[['屋上への一歩','First Step','おくじょうへの いっぽ'],['左回りの配達','Left Circuit','ひだりまわりの はいたつ'],['右回りの配達','Right Circuit','みぎまわりの はいたつ'],['雨上がりの屋上','After the Rain','あめあがりの おくじょう'],['最後の渡り廊下','The Last Catwalk','さいごの わたりろうか'],['校舎の鐘まで','The Rooftop Bell','こうしゃの かねまで']] as const;
const blocks=[['初めての片づけ','First Cleanup','はじめての かたづけ'],['倉庫のバケツ','Storehouse Buckets','そうこの バケツ'],['タオルの通り道','Towel Passage','タオルの とおりみち'],['見送る合図','Let It Pass','みおくる あいず'],['つぎつぎ片づけ','Rapid Cleanup','つぎつぎ かたづけ'],['閉館前の総仕上げ','Final Cleanup','へいかんまえの そうしあげ']] as const;
const leftTrip=[[1,0,1,2],[1,2,1,0,1],[1,0,1,0,1,2],[1,2,1,2,1,0],[1,0,1,2,1,0,1,2],[1,2,1,0,1,2,1,0,1,2]];
const signals=[[0,1,0,1],[0,0,1,0,0],[1,1,0,1,1],[2,0,1,2,0,1],[1,0,2,1,0,2,1],[0,1,2,1,2,0,1,2,0]];
export const POCKET_STARTER_CAMPAIGNS:PocketCampaignPack={
 'roof/rooftop-tray-leap':{stages:runs.map((title,stage)=>({
 title,seed:310+stage,summary:stage===0?loc('最初はラッシュと同じ3回のジャンプ。','Start with the three-jump Rush scene.','はじめは ラッシュと おなじ 3かいの ジャンプ。'):
 loc(stage>=3?'濡れた足場は滑る！ 靴印の足場を選んで奥へ。':'一段ずつ、トレーを取りながら渡ろう。','Stay on firm platforms and follow the tray route.','すべらない あしばを えらぼう。'),
 ...(stage===0?{}:{configure:(base:Entry)=>{
 const route=leftTrip[stage],goal=route.length-1;
 return {...base,game:{...base.game,seconds:stage>=4?17:12,cue:loc('足場を渡り、最後のトレーへ！','Cross the platforms and reach the last tray!','あしばを わたって、さいごの トレーへ！'),
 mechanic:{...hop.mechanic,initial:[0],initialFor:()=>[0],display(s){
 const i=Math.min(s[0],goal),lane=route[i],target=route[i+1];
 return {props:[piece(n(i+'/'+goal),'good'),piece(loc('現在地：'+(lane+1),'LANE '+(lane+1),'いま：'+(lane+1)))],
 buttons:[0,1,2].map(j=>({art:j===target?'orange':j===lane?'coin':stage>=3?'crystal':'wind',text:j===target?loc('着地点','LAND HERE','ここへ とぶ'):j===lane?loc('現在地','YOU','いま ここ'):stage>=3?loc('濡れた足場','SLIPPERY','ぬれた あしば'):loc('空中','GAP','くうちゅう'),mark:j===target?'good':'muted'}))};
 },tap(s,index){if(index!==route[s[0]+1])return 'mistake';return [s[0]+1];},result:s=>s[0]===goal?'clear':undefined}}};
 }})
 }))},
 'gym/gym-mop-signal':{stages:blocks.map((title,stage)=>({
 title,seed:178+stage,summary:stage===0?loc('ラッシュと同じ4つの合図。','Start with the four Rush signals.','ラッシュと おなじ 4つの あいず。'):
 loc(stage>=3?'床の線だけのときはボタンを押さない。':'連続する道具を見極めよう。','Read the obstacles; for OPEN FLOOR, do not press.','ゆか だけの ときは おさない。'),
 ...(stage===0?{}:{configure:(base:Entry)=>{
 const pattern=signals[stage],gap=stage>=4?1320:1720,early=stage>=4?280:345,late=230;
 const ready=(i:number)=>gap*(i+1);
 return {...base,game:{...base.game,seconds:Math.ceil((ready(pattern.length-1)+late+650)/1000),cue:loc('バケツは跳ぶ、タオルはしゃがむ。空いた床は待つ。','Jump buckets; duck towels. Wait on open floor.','バケツは とぶ、タオルは しゃがむ。ゆかは まつ。'),
 mechanic:{...rhythm.mechanic,initial:[0],initialFor:()=>[0],display(s,c){
 const i=Math.min(s[0],pattern.length-1),hit=ready(i),action=pattern[i];
 return {marker:Math.min(1,Math.max(0,(c.now-hit+gap)/(gap+late))),zone:[(gap-early)/(gap+late),1],
 props:[piece(n(s[0]+'/'+pattern.length),'good'),piece(action===2?loc('空いた床','OPEN FLOOR','あいた ゆか'):action===1?loc('タオル','TOWEL','タオル'):loc('バケツ','BUCKET','バケツ'),c.now>=hit-early?'good':'warn')],
 buttons:rhythm.mechanic.display([0,0],c).buttons};
 },tap(s,index,c){const hit=ready(s[0]);return pattern[s[0]]===index&&c.now>=hit-early&&c.now<=hit+late?[s[0]+1]:'mistake';},
 tick(s,c){if(s[0]>=pattern.length)return; if(c.now>ready(s[0])+late)return pattern[s[0]]===2?[s[0]+1]:'mistake';},
 result:s=>s[0]===pattern.length?'clear':undefined}}};
 }})
 }))},
};
