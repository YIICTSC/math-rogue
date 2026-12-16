import type {IslandConditions} from './engine';
import type {Festival,W} from './islandFestivalEvents';
import {residentLifeContext,type ResidentLifeMood} from './residentLifeContext';

type Season=IslandConditions['season'];
type Host='komugi'|'yuzuha'|'mameta'|'shion'|'natsume'|'shizuku'|'kokage'|'azuki';
type Slot={season:Season;host:Host;week:'even'|'odd';hours:readonly [number,number]};
export type ResidentFestival=Festival&Slot;
export type ResidentFestivalContext=Pick<IslandConditions,'day'|'hour'|'season'|'weather'>&{
 seed:string;
 weekday:number;
 canMeet:(id:string)=>boolean;
};
const w=(...words:W):W=>words;
const morning=[8,12] as const,afternoon=[13,16] as const,evening=[17,20] as const;
const row=(id:string,season:Season,host:Host,week:Slot['week'],hours:Slot['hours'],name:W,icon:string,kind:Festival['kind'],...steps:W[]):ResidentFestival=>
 ({id:'resident-'+id,month:0,season,host,week,hours,name,icon,kind,steps});
export const RESIDENT_FESTIVALS:readonly ResidentFestival[]=[
 row('spring-seeds','spring','komugi','even',morning,w('朝の種まき会','Morning seed circle','あさの たねまきかい'),'🌱','order',
  w('土をならす','Level the soil','つちを ならす'),w('種をまく','Sow seeds','たねを まく'),w('水をやる','Water the seeds','みずを やる')),
 row('spring-petals','spring','kokage','odd',afternoon,w('木陰の花びら図鑑','Petals in the shade','こかげの はなびら ずかん'),'🌸','memory',
  w('桜','Cherry blossom','さくら'),w('れんげ','Milk vetch','れんげ'),w('すみれ','Violet','すみれ')),
 row('summer-shells','summer','shion','even',afternoon,w('浜辺の貝がら標本会','Beach specimen club','はまべの かいがら ひょうほんかい'),'🐚','memory',
  w('巻き貝','Spiral shell','まきがい'),w('白い二枚貝','White clam','しろい にまいがい'),w('しま貝','Striped shell','しまがい')),
 row('summer-ripples','summer','shizuku','odd',evening,w('夕涼みの水音楽会','Evening ripple music','ゆうすずみの みずおんがくかい'),'🌊','music',
  w('しずく','Droplet','しずく'),w('小波','Ripple','こなみ'),w('涼風','Cool breeze','すずかぜ')),
 row('autumn-leaves','autumn','natsume','even',afternoon,w('落ち葉の色見本会','Fallen-leaf palette','おちばの いろみほんかい'),'🍁','memory',
  w('赤いもみじ','Red maple','あかい もみじ'),w('黄色いいちょう','Yellow ginkgo','きいろい いちょう'),w('茶色いかしわ','Brown oak','ちゃいろい かしわ')),
 row('autumn-lanterns','autumn','azuki','odd',evening,w('収穫の灯り並べ','Harvest lantern circle','しゅうかくの あかりならべ'),'🏮','order',
  w('台を並べる','Arrange the stands','だいを ならべる'),w('灯りを置く','Set down lanterns','あかりを おく'),w('明かりをともす','Light the lanterns','あかりを ともす')),
 row('winter-prints','winter','mameta','even',morning,w('朝の動物の足あと会','Morning animal tracks','あさの どうぶつの あしあとかい'),'🐾','memory',
  w('うさぎ','Rabbit','うさぎ'),w('きつね','Fox','きつね'),w('小鳥','Little bird','ことり')),
 row('winter-chimes','winter','yuzuha','odd',evening,w('冬空のこだま演奏会','Winter sky chimes','ふゆぞらの こだま えんそうかい'),'🔔','music',
  w('低い鈴','Low chime','ひくい すず'),w('高い鈴','High chime','たかい すず'),w('拍手','Clap','はくしゅ')),
];
export const RESIDENT_FESTIVAL_HOSTS:Readonly<Record<Host,W>>={
 komugi:w('こむぎ','Komugi','こむぎ'),yuzuha:w('ゆずは','Yuzuha','ゆずは'),mameta:w('まめた','Mameta','まめた'),shion:w('しおん','Shion','しおん'),
 natsume:w('なつめ','Natsume','なつめ'),shizuku:w('しずく','Shizuku','しずく'),kokage:w('こかげ','Kokage','こかげ'),azuki:w('あずき','Azuki','あずき'),
};
const events=new Map(RESIDENT_FESTIVALS.map(e=>[e.id,e]));
export const residentFestival=(id:string)=>events.get(id);
export const RESIDENT_FESTIVAL_MOODS=['bright','curious','quiet','tired'] as const;
export const RESIDENT_FESTIVAL_VARIANT_MAX=400003;
export function residentFestivalSession(e:ResidentFestival,c:ResidentFestivalContext){
 if(!c.canMeet(e.host)||c.season!==e.season||c.weekday%2!==(e.week==='even'?0:1)||c.hour<e.hours[0]||c.hour>=e.hours[1])return;
 const {mood}=residentLifeContext(c.seed,e.host,c);
 return {mood,variant:c.day*4+RESIDENT_FESTIVAL_MOODS.indexOf(mood)};
}
export function residentFestivalPattern(e:ResidentFestival,variant:number):readonly number[]{
 if(e.kind==='order')return [0,1,2];
 const day=Math.floor(variant/4),mood=RESIDENT_FESTIVAL_MOODS[variant%4];
 const a=(day+(mood==='curious'?2:mood==='quiet'?1:0))%3,b=(a+1)%3,c=(a+2)%3;
 return e.kind==='music'?(mood==='bright'?[a,b,c,b,a]:mood==='curious'?[a,c,b,c,a]:mood==='quiet'?[a,b,a,c]:[a,c,a]):mood==='curious'?[a,c,b,a]:mood==='quiet'?[c,b,a]:mood==='tired'?[a,c]:[a,b,c];
}
export const RESIDENT_FESTIVAL_MOOD_LINE:Readonly<Record<ResidentLifeMood,W>>={
 bright:w('「今日は元気いっぱい！ 一緒にやろう」','“I’m full of energy today! Join me.”','「きょうは げんきいっぱい！ いっしょに やろう」'),
 curious:w('「今日はちょっと工夫してみよう」','“Shall we try something a little different today?”','「きょうは ちょっと くふうしてみよう」'),
 quiet:w('「今日は静かに楽しみたいな」','“Let’s enjoy a quiet round today.”','「きょうは しずかに たのしみたいな」'),
 tired:w('「今日はのんびりでいいよ」','“We can take it easy today.”','「きょうは のんびりで いいよ」'),
};
