import {HERO_SLUGS,isClashHero} from './roster.ts';
import expansionPairs from './pairAssistExpansion.json' with {type:'json'};
// Each lead has an authored rivalry ladder. A partner is never a rival.
// Strongest personal rival is saved for the finale, two distinct foils precede them.
const PRIORITY:readonly (readonly number[])[]=[
 [3,1,2,4,5], // rebel: power challenge, elusive transfer, cerebral captain
 [0,3,5,2,4], // transfer: directness, athletic speed, broadcaster
 [4,5,0,1,3], // chemistry captain: biology peer, sound, instinct
 [0,1,4,2,5], // ace: fiery competitor, agility, discipline
 [2,0,3,5,1], // senior: research peer, recklessness, athletic determination
 [1,2,3,0,4]  // director: silence vs sound, method, rhythm
];
export const RIVAL_IDS=HERO_SLUGS;
// Legacy pair rivalry ladders remain identical; crossover teams have their own authored foils.
const CROSS_PRIORITY:readonly (readonly number[])[]=[
 [10,6,8,9,3,1,2,4,5,7,11], [8,9,10,6,5,0,3,2,4,7,11], [9,11,7,6,4,5,0,1,3,8,10], [8,10,6,9,0,1,4,2,5,7,11], [7,11,6,9,2,0,3,5,1,8,10], [11,6,7,9,1,2,3,0,4,8,10],
 [10,9,0,8,7,11,2,4,3,5,1], [11,4,9,6,10,8,2,5,0,1,3], [9,1,10,0,6,3,7,11,2,4,5], [8,2,10,6,11,7,1,0,3,4,5], [6,8,0,9,11,7,1,2,3,4,5], [7,6,9,10,4,5,8,2,0,1,3]
];
export type Narrative={version:1;won:number;attempt:number};
export function rivalOrder(hero:number,ally:number):readonly number[]{
 if(!isClashHero(hero)||!isClashHero(ally)||hero===ally)return [];
 const candidates=(hero<6&&ally<6?PRIORITY[hero]:CROSS_PRIORITY[hero]).filter(n=>n!==ally&&n!==hero);return [candidates[1],candidates[2],candidates[0]];
}
export const freshNarrative=():Narrative=>({version:1,won:0,attempt:0});
export const portraitPairPath=(hero:number,ally:number,scene:'opening'|'ending')=>'sprites/school-clash/pair-stories/'+[RIVAL_IDS[hero],RIVAL_IDS[ally]].sort().join('-')+'-'+scene+'.webp';
export const pairVoicePath=(hero:number,ally:number,scene:'opening'|'ending',line:number)=>'sfx/school-clash-pair-stories/'+RIVAL_IDS[hero]+'-'+RIVAL_IDS[ally]+'-'+scene+'-'+(line+1)+'.ogg';
export const RIVAL_TAUNT=[
 ['正面から来い。招待状を守る覚悟を見せてみろ！','Come straight at me. Show me you can protect the invitation!','しょうめんから こい。しょうたいじょうを まもる かくごを みせてみろ！'],
 ['君の一歩を見切れるかな？ 一対一で試そう。','Can I read your next step? Let us test it one on one.','きみの いっぽを みきれるかな？ いちたいいちで ためそう。'],
 ['次の対決は条件をそろえよう。一対一の実験だ。','Equal conditions this time. A one-on-one experiment.','つぎの たいけつは じょうけんを そろえよう。いちたいいちの じっけんだ。'],
 ['ここは一人ずつの勝負だ！ 全力で行くぞ！','This is a solo challenge! Give me everything you have!','ここは ひとりずつの しょうぶだ！ ぜんりょくで いくぞ！'],
 ['君自身の強さを見せて。仲間はここで待っていてね。','Show me your own strength. Your friend can wait here.','きみじしんの つよさを みせて。なかまは ここで まっていてね。'],
 ['本日の特別試合！ 最後まで最高のリズムで！','Today’s special match! Keep your rhythm to the end!','ほんじつの とくべつしあい！ さいごまで さいこうの リズムで！'],
 ['仲間の願いも背負って、全力で勝負しよう！','Let us fight with all our friends’ wishes!','なかまの ねがいも せおって、ぜんりょくで しょうぶしよう！'],
 ['傷つけるのではなく、大切な強さを見せてね。','Show me the strength to protect, not hurt.','きずつけるのではなく、たいせつな つよさを みせてね。'],
 ['風を読んでみろ。今度は一対一だ！','Read the wind. This time, one on one!','かぜを よんでみろ。こんどは いちたいいちだ！'],
 ['条件は公平だ。氷律の秩序を越えてみせよ。','Conditions are fair. Surpass the frost order.','じょうけんは こうへいだ。ひょうりつの ちつじょを こえてみせよ。'],
 ['星紋に誓い、正々堂々と勝負します！','By my star crest, I promise a fair match!','せいもんに ちかい、せいせいどうどうと しょうぶします！'],
 ['曙光の試練です。あなたの力を見せてください。','This is the dawnlight trial. Show me your strength.','しょこうの しれんです。あなたの ちからを みせてください。']
] as const;
// Original relationship motifs for each possible two-person challenge.
// The same rivals have different opponents and therefore different stakes.
const RELATION:Record<string,readonly [string,string,string]>={
 'assassin-warrior':['正面突破と影の一手','Head-on challenge versus silent strategy','しょうめんとっぱと かげの いって'],
 'mage-warrior':['直感と計算の勝負','Instinct versus calculation','ちょっかんと けいさんの しょうぶ'],
 'dodgeball-warrior':['力と闘志の真っ向勝負','Strength versus fighting spirit','ちからと とうしの まっこうしょうぶ'],
 'caretaker-warrior':['突進と守り抜く強さ','Charging versus protecting','とっしんと まもりぬく つよさ'],
 'bard-warrior':['勢いとリズムのぶつかり合い','Momentum versus rhythm','いきおいと リズムの ぶつかりあい'],
 'assassin-mage':['静かな足運びと鋭い観察','Quiet footwork versus keen observation','しずかな あしはこびと するどい かんさつ'],
 'assassin-dodgeball':['速さと運動能力の対決','Speed versus athleticism','はやさと うんどうのうりょくの たいけつ'],
 'assassin-caretaker':['一人の知恵と支え合う強さ','Solo ingenuity versus mutual support','ひとりの ちえと ささえあう つよさ'],
 'assassin-bard':['静寂と響きの表現','Silence versus sound','せいじゃくと ひびきの ひょうげん'],
 'dodgeball-mage':['運動量と分析力の勝負','Athletic force versus analysis','うんどうりょうと ぶんせきりょくの しょうぶ'],
 'caretaker-mage':['生物と化学、二つの研究会','Biology versus chemistry clubs','せいぶつと かがく、ふたつの けんきゅうかい'],
 'bard-mage':['音響の技と科学の知恵','Acoustics versus scientific insight','おんきょうの わざと かがくの ちえ'],
 'caretaker-dodgeball':['熱い攻めと冷静な守備','Fiery attack versus calm defense','あつい せめと れいせいな しゅび'],
 'bard-dodgeball':['応援のリズムとエースの技','Cheering rhythm versus the ace’s skill','おうえんの リズムと エースの わざ'],
 'bard-caretaker':['声の力と見守る心','Power of voice versus quiet care','こえの ちからと みまもる こころ']
};
export const rivalRelation=(hero:number,rival:number):readonly [string,string,string]|undefined=>{const old=RELATION[[RIVAL_IDS[hero],RIVAL_IDS[rival]].sort().join('-')];if(old)return old;const row=expansionPairs.find(p=>p.members.includes(hero)&&p.members.includes(rival));return row?[row.name[0],row.name[1],row.name[2]]:undefined;};
