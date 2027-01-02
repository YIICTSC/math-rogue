/** Original two-person tournament techniques. Canonical A/B identity is independent of
 * controller lead order. All values are fixed-step ticks, not animation callbacks. */
import {HERO_SLUGS} from './roster.ts';
import {createExpandedPairProfiles} from './expandedPairProfiles.ts';
export const PAIR_IDS=HERO_SLUGS;
export type PairStrike={at:number;window:number;damage:number;reach:number;travel?:number;lane?:number;knock?:number};
export type PairProfile={id:string;members:readonly [number,number];name:readonly [string,string,string];style:'combo'|'wave'|'launcher'|'spiral';duration:number;cost:number;advance:number;strikes:readonly PairStrike[];colors:readonly [string,string];lines:readonly [string,string];captions?:readonly [readonly [string,string,string],readonly [string,string,string]];composed?:boolean};
const hit=(at:number,damage:number,reach:number,window=5,knock=.10,lane=.24):PairStrike=>({at,damage,reach,window,knock,lane});
const wave=(at:number,damage:number,reach:number,travel=.22,lane=.38):PairStrike=>({at,damage,reach,travel,window:24,knock:.22,lane});
// A speech is played first, B follows its actual completion. The finisher is staged
// later than the first exchange, approximately when the second voice answers.
const callSeconds:Record<string,number>={'warrior-assassin':1.80,'warrior-mage':2.12,'warrior-dodgeball':1.64,'warrior-caretaker':1.84,'warrior-bard':2.04,'assassin-mage':1.96,'assassin-dodgeball':1.64,'assassin-caretaker':1.76,'assassin-bard':1.96,'mage-dodgeball':2.12,'mage-caretaker':1.76,'mage-bard':2.20,'dodgeball-caretaker':2.12,'dodgeball-bard':1.32,'caretaker-bard':2.52};
const pair=(a:number,b:number,name:PairProfile['name'],style:PairProfile['style'],base:readonly PairStrike[],colors:PairProfile['colors'],lines:PairProfile['lines'],advance=0):PairProfile=>{
 const id=PAIR_IDS[a]+'-'+PAIR_IDS[b],first=base[0].at,last=base.at(-1)!,finish=Math.max(96,Math.round(callSeconds[id]*60)-10),strikes=base.map(st=>({...st,at:Math.round(first+(st.at-first)*(finish-first)/(last.at-first))}));
 return{id,members:[a,b],name,style,duration:finish+last.window+20,cost:35,advance,strikes,colors,lines};
};
export const PAIR_ASSISTS:readonly PairProfile[]=[
 pair(0,1,['暁影交差','Dawnshadow Cross','あかつき かげこうさ'],'combo',[hit(26,5,1.7),hit(38,6,1.85),hit(50,6,2),hit(64,13,2.35,7,.36)],['#ff714f','#b195ff'],['一気に決めるぞ！','影まで重ねよう。'],44),
 pair(0,2,['黎明プリズム','Dawn Prism','れいめい プリズム'],'wave',[hit(28,6,1.75),wave(55,25,6.1,.26)],['#ff714f','#52dfff'],['この一撃を託す！','光を収束、放て！']),
 pair(0,3,['烈火アリウープ','Blaze Alley-Oop','れっか アリウープ'],'launcher',[hit(26,8,1.7),hit(40,8,2.1,7,.13),hit(61,16,2.55,8,.44)],['#ff714f','#ffca53'],['上へつなぐぞ！','任せろ、決める！'],36),
 pair(0,4,['朝風疾連','Morning Gale Rush','あさかぜ しつれん'],'spiral',[hit(24,5,1.85),hit(36,5,2.05),hit(49,7,2.35),wave(62,13,3.6,.18,.32)],['#ff714f','#78f8a0'],['風に乗せてくれ！','追い風、いきます！'],30),
 pair(0,5,['熱響アンセム','Blazing Anthem','ねっきょう アンセム'],'combo',[hit(25,5,1.8),hit(38,5,1.9),hit(51,6,2.2),wave(64,15,3.8,.20,.29)],['#ff714f','#ff87ce'],['この鼓動に合わせろ！','最高の拍子で！'],24),
 pair(1,2,['影晶屈折','Shadow Refraction','えいしょう くっせつ'],'wave',[hit(25,5,1.8),wave(40,10,4.1,.22,.31),wave(64,17,5.4,.26,.40)],['#b195ff','#52dfff'],['角度は任せた。','光の角度、見えた！']),
 pair(1,3,['彗星リレー','Comet Relay','すいせい リレー'],'launcher',[hit(23,5,1.55),hit(34,5,1.7),hit(47,8,2.1),hit(63,14,2.6,8,.40)],['#b195ff','#ffca53'],['速さをつなごう。','よし、ゴールまで！'],47),
 pair(1,4,['木漏れ影舞','Forest Shadow Dance','こもれび かげまい'],'spiral',[hit(24,6,2.0,6,.05,.34),hit(39,6,2.35),hit(50,6,2.35),wave(64,12,3.8,.19,.37)],['#b195ff','#78f8a0'],['影から行くよ。','翠の道を開きます！'],25),
 pair(1,5,['瞬響シンコペーション','Flash Syncopation','しゅんきょう シンコペーション'],'combo',[hit(23,4,1.65),hit(32,4,1.85),hit(42,5,2),hit(52,5,2.15),wave(64,13,3.8,.20,.27)],['#b195ff','#ff87ce'],['拍の隙を狙う。','裏拍で、いくよ！'],42),
 pair(2,3,['光環スラム','Prism Slam','こうかん スラム'],'launcher',[hit(28,7,1.85),hit(47,9,2.15,6,.16),wave(62,17,4.7,.24,.33)],['#52dfff','#ffca53'],['光球、準備完了！','フルパワーだ！'],20),
 pair(2,4,['翠晶共鳴','Verdant Crystal Resonance','すいしょう きょうめい'],'wave',[wave(30,7,3.0,.14,.38),wave(53,24,5.8,.25,.48)],['#52dfff','#78f8a0'],['反応を開始します！','生命の光を合わせて！']),
 pair(2,5,['七彩共振','Iridescent Resonance','しちさい きょうしん'],'wave',[wave(29,6,3.3,.18,.32),wave(46,7,4.5,.22,.38),wave(63,20,6.6,.29,.43)],['#52dfff','#ff87ce'],['音の波長、合った！','響け、七色の音！']),
 pair(3,4,['翠天ジャンプ','Verdant Sky Leap','すいてん ジャンプ'],'launcher',[hit(27,8,1.8),hit(45,10,2.1,7,.18),hit(64,15,2.65,9,.45,.35)],['#ffca53','#78f8a0'],['高く、もっと高く！','翠風で支えます！'],36),
 pair(3,5,['爆拍フィニッシュ','Beatburst Finish','ばくはく フィニッシュ'],'combo',[hit(26,6,1.85),hit(38,7,2),hit(51,7,2.25),wave(65,15,4.2,.23,.32)],['#ffca53','#ff87ce'],['ラストパスだ！','フィナーレ、行くよ！'],28),
 pair(4,5,['花響シンフォニー','Blossom Symphony','かきょう シンフォニー'],'spiral',[wave(29,7,3.0,.15,.40),wave(46,8,3.8,.18,.44),wave(64,16,5.1,.23,.48)],['#78f8a0','#ff87ce'],['花の光を、あなたに！','響き合わせよう！']),
 ...createExpandedPairProfiles(),
];
const lookup=new Map(PAIR_ASSISTS.map(p=>[p.id,p]));
export function pairProfile(hero:number,ally:number):PairProfile|null{if(!Number.isInteger(hero)||!Number.isInteger(ally)||hero===ally)return null;return lookup.get(PAIR_IDS[Math.min(hero,ally)]+'-'+PAIR_IDS[Math.max(hero,ally)])??null;}
export function pairPaths(p:PairProfile){const base='sprites/school-clash/pair-assists/'+p.id,voice='sfx/school-clash-pair-assists/'+p.id;return {sheet:base+'-sheet.webp',cutin:base+'-cutin.webp',a:voice+'-a.ogg',b:voice+'-b.ogg'};}
export const PAIR_FRAME_START=[0,12,25,39,50,62,79,94] as const;
export function pairFrame(age:number,p?:PairProfile){const final=p?.strikes.at(-1),first=p?.strikes[0],f=final?.at??62,early=first?.at??25,frames=p?[0,12,early,Math.round(early+(f-early)*.36),Math.round(early+(f-early)*.73),f,f+Math.min(12,final!.window),p.duration-12]:PAIR_FRAME_START;let n=0;while(n<7&&age>=frames[n+1])n++;return n;}
export function pairReach(st:PairStrike,age:number){return st.travel?Math.min(st.reach,1+(age-st.at)*st.travel):st.reach;}
export const PAIR_COOLDOWN=45;
export type PairActor={hero:number;ally:number;move:string|null;age:number;meter:number;pairCooldown?:number;pairFace?:1|-1;pairHeld?:boolean};
export const pairAvailable=(a:PairActor,cost?:number)=>{const p=pairProfile(a.hero,a.ally);return !!p&&a.meter>=(cost??p.cost)&&!(a.pairCooldown&&a.pairCooldown>0);};
export function tickPair(a:PairActor,held:boolean){if((a.pairCooldown??0)>0)a.pairCooldown!--;const edge=held&&!a.pairHeld;if(held||a.pairHeld!==undefined)a.pairHeld=held;return edge;}

/** Explicit localized subtitles for the two exact Japanese recordings. Keep the
 * source Japanese unchanged for voice metadata, and never send a short line
 * through the generic page translator (which can become "Choose Option"). */
const PAIR_SUBTITLE_LOCALES:Record<string,readonly [readonly [string,string],readonly [string,string]]>={
 'warrior-assassin':[['Let’s finish this in one go!','Let our shadows strike together.'],['いっきに きめるぞ！','かげまで かさねよう。']],
 'warrior-mage':[['I’ll entrust you with this strike!','Focus the light, release!'],['この いちげきを たくす！','ひかりを しゅうそく、はなて！']],
 'warrior-dodgeball':[['I’ll send it upward!','Leave it to me, I’ll score!'],['うえへ つなぐぞ！','まかせろ、きめる！']],
 'warrior-caretaker':[['Carry it on the wind!','Here comes the tailwind!'],['かぜに のせてくれ！','おいかぜ、いきます！']],
 'warrior-bard':[['Match this heartbeat!','To our greatest rhythm!'],['この こどうに あわせろ！','さいこうの ひょうしで！']],
 'assassin-mage':[['I’ll leave the angle to you.','I can see the angle of the light!'],['かくどは まかせた。','ひかりの かくど、みえた！']],
 'assassin-dodgeball':[['Let’s link our speed.','All right, to the goal!'],['はやさを つなごう。','よし、ゴールまで！']],
 'assassin-caretaker':[['I’ll go from the shadows.','I’ll open the verdant path!'],['かげから いくよ。','みどりの みちを ひらきます！']],
 'assassin-bard':[['Aim for the gap in the beat.','On the offbeat, here we go!'],['はくの すきを ねらう。','うらはくで、いくよ！']],
 'mage-dodgeball':[['Light orb ready!','Full power!'],['こうきゅう、じゅんび かんりょう！','フルパワーだ！']],
 'mage-caretaker':[['Initiating the reaction!','Combine the light of life!'],['はんのうを かいし します！','せいめいの ひかりを あわせて！']],
 'mage-bard':[['The sound wavelengths match!','Resound in seven colors!'],['おとの はちょう、あった！','ひびけ、なないろの おと！']],
 'dodgeball-caretaker':[['Higher, even higher!','I’ll support you with the green wind!'],['たかく、もっと たかく！','すいふうで ささえます！']],
 'dodgeball-bard':[['This is the final pass!','Here comes the finale!'],['ラストパスだ！','フィナーレ、いくよ！']],
 'caretaker-bard':[['The light of the flowers, for you!','Let’s resonate together!'],['はなの ひかりを、あなたに！','ひびき あわせよう！']],
};
export function pairSubtitle(p:PairProfile,line:0|1,lang:number):string{
 if(lang===0)return p.lines[line];
 if(p.captions)return p.captions[line][lang===2?2:1];
 const locale=PAIR_SUBTITLE_LOCALES[p.id];
 return locale?.[lang===2?1:0][line]??p.lines[line];
}
