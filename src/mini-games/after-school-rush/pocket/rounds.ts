import { THEMES, type Entry } from '../catalog';
import { loc, n, piece, type Original } from '../originals/model';
import { POCKET_MOTION_ROUNDS } from './motion';
import { POCKET_RUSH_PUZZLES } from './puzzles';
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
];
