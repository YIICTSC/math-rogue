import {FANTASIA_ROADS,type FantasiaSnapshot} from './fantasiaEngine';

export const RUIN_SENTINEL_ID='ruin-sentinel' as const;
export type RuinVictory=typeof RUIN_SENTINEL_ID;
export type RuinVictoryStatus='saved'|'previous'|'failed'|'foreign';
export const normalizeRuinVictory=(value:unknown):RuinVictory|undefined=>value===RUIN_SENTINEL_ID?value:undefined;

const [x,z]=FANTASIA_ROADS[1][3];
export const RUIN_ENCOUNTER_POINT=Object.freeze({x,z,reach:1.3});
export function canOpenRuinEncounter(pose:Pick<FantasiaSnapshot,'position'|'location'|'moving'|'grounded'>|null):boolean{
 return !!pose&&pose.location==='ruin'&&pose.grounded&&!pose.moving&&
  Math.hypot(pose.position.x-x,pose.position.z-z)<=RUIN_ENCOUNTER_POINT.reach;
}
export const ruinEncounterWords={
 enter:['遺跡の番人に挑む','Face the ruin sentinel','いせきの ばんにんに ちょうせん'],
 title:['石門の番人','Sentinel of the Stone Gate','いしもんの ばんにん'],
 body:['石門を守る石の番人が動き出した。挑みますか？ 終えたらこの場所に戻ります。',
  'A stone sentinel stirs at the gate. Face it? You will return to this spot when you leave.',
  'いしもんを まもる いしの ばんにんが うごきだしたよ。ちょうせんする？ おえたら ここに もどるよ。'],
 begin:['対決を始める','Begin encounter','たいけつを はじめる'],
 pause:['対決を一時停止しました。','Encounter paused.','たいけつを いちじていし しました。'],
 resume:['対決を再開','Resume encounter','たいけつを さいかい'],
 brief:['門の前を守る石の番人。光る予告範囲を避けるか、盾で受けよう。',
  'A stone sentinel guards the gate. Step clear of the glowing warning or guard against it.',
  'もんを まもる いしの ばんにん。ひかる はんいから でるか、たてで うけよう。'],
 won:['石門の番人をしずめました。','The stone sentinel has fallen silent.','いしもんの ばんにんが しずかに なったよ。'],
 lost:['番人はまだ門を守っています。探索へ戻るか、もう一度挑めます。','The sentinel still guards the gate. Return to exploration or try again.','ばんにんは まだ もんを まもっているよ。たんけんに もどるか、もういちど ちょうせんできるよ。'],
 saved:['初勝利をこの端末に記録しました。','First victory recorded on this device.','はじめての しょうりを このたんまつに きろくしたよ。'],
 previous:['初勝利は記録済みです。','The first victory is already recorded.','はじめての しょうりは きろくずみだよ。'],
 failed:['勝利を保存できませんでした。このまま保存をやり直せます。','The victory could not be saved. You can retry saving here.','しょうりを ほぞんできなかったよ。ここで もういちど ほぞんできるよ。'],
 foreign:['別の画面でセーブが変わったため、勝利は保存していません。','The save changed in another screen, so this victory was not recorded.','べつの がめんで セーブが かわったので、しょうりは ほぞんしていないよ。'],
 retry:['勝利を保存し直す','Retry saving victory','しょうりを ほぞんしなおす'],
 tool:['木の杖','Wooden staff','きの つえ'],
 keys:['WASD／矢印：移動 · J：木の杖 · K：光の魔法 · L：盾 · Space：回避',
  'WASD / arrows: Move · J: Wooden staff · K: Spark · L: Guard · Space: Dodge',
  'WASD／やじるし：いどう · J：きの つえ · K：ひかりの まほう · L：たて · Space：かいひ'],
} as const;
