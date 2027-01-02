import {type DistrictSave,type DistrictSpot,createDistrictSave,readDistrictSave,getDistrictPosition,stepDistrict,getDistrictSpot,enterDistrictRoom,exitDistrictRoom,arriveDistrict,nearestDistrictSpot,spotDistance} from './districtWorld.ts';
/** Original School CLASH academic action RPG systems. No external graphics,
 * audio, characters, narrative, or implementation were reproduced.
 * All commands validate before mutation and use a seeded generator. */
export type Text=readonly [string,string,string];
const t=(ja:string,en:string,kana:string):Text=>[ja,en,kana];
export const RPG_VERSION=1;
export const RPG_COLLECTIBLES=[t('星のキーホルダー','Star keyring','ほしの キーホルダー'),t('部活マスコット','Club mascot','ぶかつ マスコット'),t('記念色紙','Signed card','きねん しきし'),t('文化祭缶バッジ','Festival badge','ぶんかさい かんバッジ'),t('模型ロケット','Model rocket','もけい ロケット'),t('限定しおり','Limited bookmark','げんてい しおり'),t('研究ノート','Research notebook','けんきゅう ノート')];

export const RPG_AREAS=[
 {id:'club',chapter:0,name:t('部室・活動拠点','Club headquarters','ぶしつ・かつどうきょてん'),x:8,y:55,kind:'hub'},
 {id:'road',chapter:0,name:t('夕暮れの通学路','Sunset road','ゆうぐれの つうがくろ'),x:29,y:60,kind:'field'},
 {id:'gym',chapter:0,name:t('体育館の練習場','Gym practice floor','たいいくかんの れんしゅうじょう'),x:27,y:24,kind:'field'},
 {id:'station',chapter:1,name:t('星見駅','Starview station','ほしみえき'),x:47,y:15,kind:'hub'},
 {id:'arcade',chapter:1,name:t('雨の商店街','Rainy arcade','あめの しょうてんがい'),x:49,y:53,kind:'field'},
 {id:'gallery',chapter:1,name:t('展示回廊','Exhibition gallery','てんじ かいろう'),x:69,y:37,kind:'field'},
 {id:'garden',chapter:2,name:t('天文庭園','Astronomy garden','てんもん ていえん'),x:75,y:73,kind:'hub'},
 {id:'academy',chapter:2,name:t('星灯りの旧校舎','Starlit academy','ほしあかりの きゅうこうしゃ'),x:91,y:20,kind:'field'},
 {id:'roof',chapter:2,name:t('文化祭・屋上ステージ','Festival rooftop','ぶんかさい・おくじょう ステージ'),x:93,y:55,kind:'field'},
] as const;
export type AreaId=typeof RPG_AREAS[number]['id'];
export const MAIN_AREAS:readonly AreaId[]=['road','arcade','academy'];
export const RPG_LINKS:readonly (readonly [AreaId,AreaId])[]=[['club','road'],['club','gym'],['gym','road'],['road','station'],['station','arcade'],['station','gallery'],['arcade','gallery'],['arcade','garden'],['gallery','garden'],['garden','academy'],['garden','roof'],['academy','roof']];
export const RPG_FOES=[
 {id:'sprinter',name:t('陸上部の挑戦者','Track challenger','りくじょうぶの ちょうせんしゃ'),hp:30,attack:8,guard:1,speed:1.3,xp:9,credits:2,style:'rush'},
 {id:'captain',name:t('運動部キャプテン','Sport captain','うんどうぶ キャプテン'),hp:42,attack:12,guard:4,speed:.9,xp:14,credits:3,style:'guard'},
 {id:'performer',name:t('舞台部の挑戦者','Stage challenger','ぶたいぶの ちょうせんしゃ'),hp:34,attack:9,guard:2,speed:1.2,xp:11,credits:3,style:'aerial'},
 {id:'builder',name:t('工作部の挑戦者','Workshop challenger','こうさくぶの ちょうせんしゃ'),hp:40,attack:10,guard:5,speed:.8,xp:13,credits:3,style:'prop'},
 {id:'scholar',name:t('研究部の挑戦者','Research challenger','けんきゅうぶの ちょうせんしゃ'),hp:38,attack:11,guard:3,speed:.95,xp:13,credits:3,style:'focus'},
 {id:'leader',name:t('地区代表','District representative','ちく だいひょう'),hp:64,attack:15,guard:6,speed:1.1,xp:26,credits:6,style:'elite'},
 {id:'champion',name:t('決勝クラスの代表','Finalist representative','けっしょう クラスの だいひょう'),hp:100,attack:19,guard:8,speed:1.1,xp:45,credits:12,style:'boss'},
] as const;
export type FoeId=typeof RPG_FOES[number]['id'];
export const RPG_GEAR=[
 {id:'wrist',slot:'hands',cost:0,level:1,power:0,guard:0,speed:0,focus:0,trait:'none',name:t('練習リストバンド','Practice wristband','れんしゅう リストバンド')},
 {id:'foam',slot:'hands',cost:9,level:1,power:3,guard:0,speed:0,focus:0,trait:'none',name:t('フォームグローブ','Foam gloves','フォーム グローブ')},
 {id:'padded',slot:'hands',cost:20,level:3,power:5,guard:2,speed:0,focus:0,trait:'none',name:t('競技グローブ','Tournament gloves','きょうぎ グローブ')},
 {id:'practice',slot:'hands',cost:10,level:2,power:-2,guard:1,speed:0,focus:0,trait:'xp',name:t('鍛錬バンド','Training band','たんれん バンド')},
 {id:'meteor',slot:'hands',cost:34,level:6,power:10,guard:-3,speed:0,focus:0,trait:'strain',name:t('流星グローブ','Meteor gloves','りゅうせい グローブ')},
 {id:'prism',slot:'hands',cost:45,level:8,power:8,guard:3,speed:0,focus:8,trait:'none',name:t('プリズムガード','Prism guard','プリズム ガード')},
 {id:'jacket',slot:'uniform',cost:0,level:1,power:0,guard:1,speed:0,focus:0,trait:'none',name:t('学園ジャケット','Academy jacket','がくえん ジャケット')},
 {id:'quilt',slot:'uniform',cost:10,level:1,power:0,guard:4,speed:-.03,focus:0,trait:'none',name:t('キルティング裏地','Quilted lining','キルティング うらじ')},
 {id:'wind',slot:'uniform',cost:20,level:3,power:0,guard:3,speed:.08,focus:0,trait:'none',name:t('風切りジャージ','Wind jersey','かぜきり ジャージ')},
 {id:'star',slot:'uniform',cost:32,level:5,power:1,guard:8,speed:0,focus:4,trait:'none',name:t('星章の裏地','Star crest lining','せいしょうの うらじ')},
 {id:'weight',slot:'uniform',cost:28,level:5,power:2,guard:11,speed:-.18,focus:0,trait:'none',name:t('加重トレーニング服','Weighted training uniform','かじゅう トレーニングふく')},
 {id:'canvas',slot:'shoes',cost:0,level:1,power:0,guard:0,speed:0,focus:0,trait:'none',name:t('通学スニーカー','School sneakers','つうがく スニーカー')},
 {id:'court',slot:'shoes',cost:10,level:1,power:0,guard:1,speed:.08,focus:0,trait:'none',name:t('コートシューズ','Court shoes','コート シューズ')},
 {id:'dash',slot:'shoes',cost:22,level:3,power:0,guard:0,speed:.16,focus:0,trait:'none',name:t('ダッシュシューズ','Dash shoes','ダッシュ シューズ')},
 {id:'wing',slot:'shoes',cost:38,level:7,power:0,guard:1,speed:.25,focus:0,trait:'none',name:t('白翼のシューズ','Wing shoes','はくよくの シューズ')},
 {id:'pin',slot:'charm',cost:0,level:1,power:0,guard:0,speed:0,focus:0,trait:'none',name:t('部章バッジ','Club pin','ぶしょう バッジ')},
 {id:'library',slot:'charm',cost:19,level:3,power:0,guard:0,speed:0,focus:14,trait:'xp',name:t('図書館のお守り','Library pin','としょかんの おまもり')},
 {id:'quiet',slot:'charm',cost:15,level:2,power:0,guard:0,speed:0,focus:5,trait:'quiet',name:t('静寂のチャーム','Quiet charm','せいじゃくの チャーム')},
 {id:'festival',slot:'charm',cost:40,level:7,power:2,guard:2,speed:0,focus:12,trait:'luck',name:t('文化祭の記念章','Festival medal','ぶんかさいの きねんしょう')},
] as const;
export type GearId=typeof RPG_GEAR[number]['id'];export type GearSlot=typeof RPG_GEAR[number]['slot'];
export const RPG_ITEMS=[
 {id:'tea',cost:3,hp:15,mp:0,kind:'restore',name:t('麦茶','Barley tea','むぎちゃ')},
 {id:'rice',cost:6,hp:35,mp:0,kind:'restore',name:t('おにぎりセット','Rice-ball set','おにぎり セット')},
 {id:'lunch',cost:12,hp:999,mp:0,kind:'restore',name:t('特製学食弁当','Cafeteria lunch','とくせい がくしょく べんとう')},
 {id:'mint',cost:4,hp:0,mp:25,kind:'restore',name:t('ミント飴','Mint candy','ミント あめ')},
 {id:'juice',cost:8,hp:12,mp:55,kind:'restore',name:t('フルーツジュース','Fruit juice','フルーツ ジュース')},
 {id:'meal',cost:16,hp:999,mp:999,kind:'restore',name:t('部活応援プレート','Club meal','ぶかつ おうえん プレート')},
 {id:'pass',cost:6,hp:0,mp:0,kind:'return',name:t('帰路パス','Return pass','きろ パス')},
 {id:'silence',cost:5,hp:0,mp:0,kind:'quiet',name:t('集中のアロマ','Focus charm','しゅうちゅうの アロマ')},
 {id:'repair',cost:5,hp:0,mp:0,kind:'repair',name:t('道具のお手入れセット','Prop care set','どうぐの おていれ セット')},
 {id:'capsule',cost:4,hp:0,mp:0,kind:'collect',name:t('文化祭記念カプセル','Festival capsule','ぶんかさい きねん カプセル')},
] as const;
export type ItemId=typeof RPG_ITEMS[number]['id'];
export const RPG_PROPS=[
 {id:'softbat',durability:6,power:7,reach:1.26,hands:1,throwable:true,name:t('スポンジバトン','Foam baton','スポンジ バトン')},
 {id:'pad',durability:8,power:4,reach:1,hands:1,throwable:false,name:t('練習ミット','Practice pad','れんしゅう ミット')},
 {id:'ball',durability:3,power:6,reach:1.45,hands:1,throwable:true,name:t('クッションボール','Cushion ball','クッション ボール')},
 {id:'flag',durability:5,power:5,reach:1.4,hands:2,throwable:false,name:t('応援フラッグ','Cheering flag','おうえん フラッグ')},
 {id:'mat',durability:4,power:9,reach:1.12,hands:2,throwable:true,name:t('体操マット','Gym mat','たいそう マット')},
 {id:'shield',durability:9,power:3,reach:1,hands:2,throwable:false,name:t('舞台用シールド','Stage shield','ぶたいよう シールド')},
] as const;
export type PropId=typeof RPG_PROPS[number]['id'];
export const RPG_ARTS=[
 {id:'breathe',level:2,cost:8,kind:'heal',amount:20,duration:0,name:t('集中呼吸','Focused breath','しゅうちゅう こきゅう')},
 {id:'stride',level:2,cost:10,kind:'speed',amount:.22,duration:600,name:t('疾風の足運び','Fleet footwork','しっぷうの あしはこび')},
 {id:'brace',level:3,cost:10,kind:'guard',amount:.22,duration:600,name:t('守りの構え','Guard stance','まもりの かまえ')},
 {id:'drive',level:3,cost:12,kind:'power',amount:.22,duration:600,name:t('闘志の集中','Fighting focus','とうしの しゅうちゅう')},
 {id:'surge',level:5,cost:18,kind:'speed',amount:.38,duration:600,name:t('流星ステップ','Meteor step','りゅうせい ステップ')},
 {id:'fortify',level:5,cost:18,kind:'guard',amount:.38,duration:600,name:t('鉄壁の心','Iron resolve','てっぺきの こころ')},
 {id:'renew',level:6,cost:18,kind:'heal',amount:50,duration:0,name:t('リフレッシュ','Refresh','リフレッシュ')},
 {id:'exchange',level:7,cost:8,kind:'exchange',amount:0,duration:0,name:t('心身の調和','Body and mind','しんしんの ちょうわ')},
 {id:'slow',level:7,cost:15,kind:'slow',amount:.3,duration:780,name:t('静かな間合い','Quiet tempo','しずかな まあい')},
 {id:'nap',level:8,cost:3,kind:'rest',amount:0,duration:240,name:t('ひと息休憩','Quiet break','ひといき きゅうけい')},
 {id:'blaze',level:9,cost:22,kind:'power',amount:.48,duration:600,name:t('全力の気迫','Full resolve','ぜんりょくの きはく')},
 {id:'restore',level:10,cost:28,kind:'heal',amount:80,duration:0,name:t('起死回生の深呼吸','Renewed breath','きしかいせいの しんこきゅう')},
 {id:'insight',level:11,cost:30,kind:'guard',amount:.58,duration:600,name:t('見切りの境地','Clear insight','みきりの きょうち')},
 {id:'starburst',level:12,cost:35,kind:'power',amount:.65,duration:600,name:t('星光の闘志','Starlight resolve','せいこうの とうし')},
 {id:'fortune',level:12,cost:30,kind:'luck',amount:.45,duration:900,name:t('願いの星','Wish upon a star','ねがいの ほし')},
] as const;
export type ArtId=typeof RPG_ARTS[number]['id'];export type EffectKind='speed'|'guard'|'power'|'slow'|'luck'|'rest'|'quiet';
export const RPG_TECHNIQUES=[
 {id:'finish',level:2,name:t('連撃フィニッシュ','Combo finisher','れんげき フィニッシュ')},
 {id:'air-arc',level:3,name:t('空中アーク','Aerial arc','くうちゅう アーク')},
 {id:'recover',level:4,name:t('受け身回避','Recovery dodge','うけみ かいひ')},
 {id:'ground',level:5,name:t('追撃の構え','Follow-up stance','ついげきの かまえ')},
 {id:'sweep',level:6,name:t('ワイドスイープ','Wide sweep','ワイド スイープ')},
 {id:'charge',level:7,name:t('溜めストライク','Charge strike','ため ストライク')},
 {id:'vault',level:8,name:t('エアターン','Air turn','エア ターン')},
 {id:'rapid',level:9,name:t('ラピッドコンボ','Rapid combo','ラピッド コンボ')},
 {id:'pin',level:10,name:t('組み技カウンター','Grapple counter','くみわざ カウンター')},
 {id:'carry',level:11,name:t('連携スロー','Link throw','れんけい スロー')},
 {id:'master',level:12,name:t('星章フィニッシュ','Star crest finisher','せいしょう フィニッシュ')},
] as const;
export type TechniqueId=typeof RPG_TECHNIQUES[number]['id'];
export const RPG_QUESTS=[
 {id:'posters',area:'club',chapter:0,target:2,foe:'sprinter',reward:8,item:'rice',name:t('掲示係の依頼','Poster committee','けいじがかりの いらい'),intro:t('練習の相手を探しているよ。陸上部と交流試合を二回しよう。','Join two track-club practice bouts.','りくじょうぶと れんしゅうじあいを 2かいしよう。')},
 {id:'equipment',area:'gym',chapter:0,target:2,foe:'captain',reward:12,item:'repair',name:t('体育館の交流会','Gym exchange','たいいくかんの こうりゅうかい'),intro:t('体育館で代表と二回の模擬試合。','Practice twice with the sports captain.','たいいくかんの だいひょうと 2かい もぎじあい。')},
 {id:'show',area:'station',chapter:1,target:2,foe:'performer',reward:16,item:'juice',name:t('舞台部の準備','Stage club preparations','ぶたいぶの じゅんび'),intro:t('舞台部の演技に付き合って。二回勝てば準備完了。','Win two stage-club exhibition bouts.','ぶたいぶと 2かい たたかおう。')},
 {id:'tools',area:'gallery',chapter:1,target:2,foe:'builder',reward:17,item:'repair',name:t('工作部の道具点検','Workshop equipment check','こうさくぶの どうぐ てんけん'),intro:t('安全な練習道具を使って二回試合をしよう。','Test two practice bouts with safe props.','れんしゅう どうぐで 2かい じあい。')},
 {id:'starlight',area:'garden',chapter:2,target:2,foe:'scholar',reward:22,item:'meal',name:t('星見会の招待','Stargazing invitation','ほしみかいの しょうたい'),intro:t('天文庭園で研究部と二回の交流試合。','Join two research-club bouts in the garden.','けんきゅうぶと 2かい こうりゅうじあい。')},
 {id:'finale',area:'roof',chapter:2,target:1,foe:'leader',reward:28,item:'capsule',name:t('文化祭のアンコール','Festival encore','ぶんかさいの アンコール'),intro:t('地区代表と公開練習を一回。','Win one exhibition with the district representative.','ちく だいひょうと 1かい こうかいれんしゅう。')},
] as const;
export type QuestId=typeof RPG_QUESTS[number]['id'];
export type QuestStatus={branch:'help'|'practice';progress:number;claimed:boolean};
export type RpgEncounter={id:number;area:AreaId;foes:FoeId[];source:'walk'|'practice'|'quest'};
export type ArcadeMode='sequence'|'prize'|'reflection';
export type ArcadeSession={mode:ArcadeMode;pattern:number[];cursor:number;hits:number;attempts:number;current:number;revealed:boolean;done:boolean;rewarded:boolean};
export type SchoolRpgState={version:1;district?:DistrictSave;arcade:ArcadeSession|null;mode:'story'|'rogue';seed:number;area:AreaId;visited:AreaId[];unlocked:number;completed:number[];xp:number;level:number;credits:number;hp:number;focus:number;owned:GearId[];gear:Record<GearSlot,GearId>;items:Partial<Record<ItemId,number>>;prop:{id:PropId;durability:number}|null;effects:Partial<Record<EffectKind,{value:number;until:number}>>;tick:number;steps:number;encounter:RpgEncounter|null;nextEncounter:number;settled:number[];mainAwards:string[];quests:Partial<Record<QuestId,QuestStatus>>;collectibles:string[];checkpointArea:AreaId;day:number;clock:number;relationship:number;talked:AreaId[];travelKey:boolean;wishUsed:boolean;newTechniques:TechniqueId[]};
const clamp=(v:number,a:number,b:number)=>Math.max(a,Math.min(b,v));const int=(v:unknown,a:number,b:number)=>typeof v==='number'&&Number.isFinite(v)?clamp(Math.floor(v),a,b):a;
const find=<T extends {id:string}>(a:readonly T[],id:unknown)=>a.find(v=>v.id===id);
const mix=(x:number)=>{x=Math.imul(x^(x>>>16),0x45d9f3b);x=Math.imul(x^(x>>>16),0x45d9f3b);return (x^(x>>>16))>>>0;};
function rng(s:SchoolRpgState){s.seed=(Math.imul(s.seed,1664525)+1013904223)>>>0;return s.seed/4294967296;}
const xpAt=(l:number)=>8*(l-1)*(l+2);
export const nextLevelXp=(s:SchoolRpgState)=>s.level>=12?null:xpAt(s.level+1);
export const hasTechnique=(s:SchoolRpgState,id:TechniqueId)=>s.level>=(find(RPG_TECHNIQUES,id)?.level??99);
const active=(s:SchoolRpgState,id:EffectKind)=>{const v=s.effects[id];return v&&v.until>s.tick?v.value:0;};
export function rpgStats(s:SchoolRpgState){const gear=Object.values(s.gear).map(id=>find(RPG_GEAR,id)!);const sum=(k:'power'|'guard'|'speed'|'focus')=>gear.reduce((n,g)=>n+g[k],0);return {maxHp:100+(s.level-1)*9,maxFocus:100+(s.level-1)*5+sum('focus'),power:Math.max(.65,1+(s.level-1)*.035+sum('power')*.018+active(s,'power')),defense:clamp(1-(s.level-1)*.015-sum('guard')*.012-active(s,'guard'),.25,1.3),speed:clamp(1+sum('speed')+active(s,'speed'),.68,1.8),enemySpeed:1-active(s,'slow'),luck:Math.min(.75,active(s,'luck')+(gear.some(g=>g.trait==='luck')?.18:0)),xpRate:gear.some(g=>g.trait==='xp')?1.45:1,quiet:Math.min(.9,active(s,'quiet')+(gear.some(g=>g.trait==='quiet')?.2:0)),strained:gear.some(g=>g.trait==='strain')};}
export function createSchoolRpg(mode:'story'|'rogue',seed=123456):SchoolRpgState{return {version:1,arcade:null,mode,seed:seed>>>0,area:'club',visited:['club'],unlocked:0,completed:[],xp:0,level:1,credits:14,hp:100,focus:60,owned:['wrist','jacket','canvas','pin'],gear:{hands:'wrist',uniform:'jacket',shoes:'canvas',charm:'pin'},items:{tea:1,mint:1,pass:1},prop:null,effects:{},tick:0,steps:0,encounter:null,nextEncounter:1,settled:[],mainAwards:[],quests:{},collectibles:[],checkpointArea:'club',day:1,clock:14,relationship:0,talked:[],travelKey:false,wishUsed:false,newTechniques:[]};}
function capVital(s:SchoolRpgState){const st=rpgStats(s);s.hp=clamp(s.hp,0,st.maxHp);s.focus=clamp(s.focus,0,st.maxFocus);}
export function setRpgVital(s:SchoolRpgState,hp:number,focus:number){if(!Number.isFinite(hp)||!Number.isFinite(focus))return false;s.hp=hp;s.focus=focus;capVital(s);return true;}
function add(s:SchoolRpgState,id:ItemId,n=1){s.items[id]=Math.min(99,(s.items[id]||0)+n);}
function take(s:SchoolRpgState,id:ItemId){const value=s.items[id]||0;if(value<1)return false;if(value===1)delete s.items[id];else s.items[id]=value-1;return true;}
export function addRpgXp(s:SchoolRpgState,amount:number){const old=s.level,prior=rpgStats(s);s.xp=clamp(s.xp+Math.round(int(amount,0,10000)*prior.xpRate),0,999999);while(s.level<12&&s.xp>=xpAt(s.level+1))s.level++;if(s.level>old){const after=rpgStats(s);s.hp=Math.min(after.maxHp,s.hp+after.maxHp-prior.maxHp);s.focus=Math.min(after.maxFocus,s.focus+after.maxFocus-prior.maxFocus);s.newTechniques.push(...RPG_TECHNIQUES.filter(m=>m.level>old&&m.level<=s.level).map(m=>m.id));}return s.level-old;}
export const areaOpen=(s:SchoolRpgState,id:AreaId)=>(find(RPG_AREAS,id)?.chapter??99)<=s.unlocked;
export const exits=(s:SchoolRpgState)=>RPG_LINKS.flatMap(([a,b])=>a===s.area&&areaOpen(s,b)?[b]:b===s.area&&areaOpen(s,a)?[a]:[]);
export function advanceRpgTime(s:SchoolRpgState,ticks:number,combat=false){s.tick=Math.min(1e9,s.tick+int(ticks,0,3600));for(const key of Object.keys(s.effects) as EffectKind[]){const e=s.effects[key];if(!e)continue;if(key==='rest'&&combat){delete s.effects.rest;continue;}if(e.until<=s.tick){if(key==='rest'&&!combat){s.hp=rpgStats(s).maxHp;s.focus=Math.min(rpgStats(s).maxFocus,s.focus+15);}delete s.effects[key];}}}
function visit(s:SchoolRpgState,id:AreaId){if(id!==s.area&&s.arcade?.done)s.arcade=null;s.area=id;if(!s.visited.includes(id))s.visited.push(id);s.steps++;if(s.steps%3===0){s.clock++;if(s.clock>21){s.clock=14;s.day++;}}advanceRpgTime(s,120);}
export function moveRpg(s:SchoolRpgState,id:AreaId,mode:'walk'|'rail'|'express'='walk'){if(s.encounter||s.arcade&&!s.arcade.done||!areaOpen(s,id)||s.area===id)return false;const here=find(RPG_AREAS,s.area)!,there=find(RPG_AREAS,id)!;if(mode==='walk'&&!exits(s).includes(id))return false;if(mode==='rail'&&(here.kind!=='hub'||there.kind!=='hub'||Math.abs(here.chapter-there.chapter)>1))return false;if(mode==='express'&&(!s.travelKey||!s.visited.includes(id)))return false;const from=s.area;visit(s,id);if(s.district)arriveDistrict(s.district,from,id);return true;}
export function completeChapter(s:SchoolRpgState,chapter:number){if(!Number.isInteger(chapter)||chapter<0||chapter>2||chapter>s.unlocked||s.completed.includes(chapter)||s.encounter)return false;s.completed.push(chapter);s.unlocked=Math.min(2,Math.max(s.unlocked,chapter+1));s.travelKey=chapter>=1||s.travelKey;s.credits+=12+chapter*8;addRpgXp(s,35+chapter*20);add(s,chapter===2?'meal':'rice');return true;}
export function startEncounter(s:SchoolRpgState,source:RpgEncounter['source']='walk',quest?:QuestId):RpgEncounter|null{const area=find(RPG_AREAS,s.area)!;if(s.encounter||s.arcade&&!s.arcade.done||area.kind==='hub'&&source==='walk')return null;if(source==='quest'){const q=find(RPG_QUESTS,quest),status=q&&s.quests[q.id];if(!q||q.area!==s.area||!status||status.claimed||status.progress>=q.target)return null;}const level=area.chapter;const candidate=source==='quest'?[find(RPG_QUESTS,quest)!.foe]:level===0?['sprinter','captain','performer']:level===1?['performer','builder','scholar','leader']:['builder','scholar','leader','champion'];const count=source==='quest'?1:source==='practice'?2:1+Math.floor(rng(s)*3);const foes=Array.from({length:count},()=>candidate[Math.floor(rng(s)*candidate.length)] as FoeId);s.encounter={id:s.nextEncounter++,area:s.area,foes,source};return s.encounter;}
export function exploreRpg(s:SchoolRpgState){if(s.encounter||s.arcade&&!s.arcade.done)return 'busy';const area=find(RPG_AREAS,s.area)!;if(area.kind!=='field')return 'safe';visit(s,s.area);const encounterChance=clamp(.35+area.chapter*.05+(s.clock>=19?.15:0)-rpgStats(s).quiet,.05,.85);if(rng(s)<encounterChance){startEncounter(s);return 'encounter';}if(rng(s)<.40){const prop=RPG_PROPS[Math.floor(rng(s)*RPG_PROPS.length)];if(!s.prop){s.prop={id:prop.id,durability:prop.durability};return 'prop';}}if(rng(s)<.25){add(s,'tea');return 'item';}return 'safe';}
export function finishEncounter(s:SchoolRpgState,id:number,won:boolean){const e=s.encounter;if(!e||e.id!==id||s.settled.includes(id))return false;s.encounter=null;s.settled.push(id);if(s.settled.length>64)s.settled.shift();if(!won){const from=s.area;s.area=s.checkpointArea;if(s.district)arriveDistrict(s.district,from,s.area);s.hp=rpgStats(s).maxHp;s.focus=rpgStats(s).maxFocus;delete s.effects.rest;return true;}for(const foe of e.foes){const f=find(RPG_FOES,foe)!;s.credits+=f.credits;addRpgXp(s,f.xp);const chance=.2+rpgStats(s).luck;if(rng(s)<chance)add(s,(['tea','mint','rice','repair','silence'] as ItemId[])[Math.floor(rng(s)*5)]);for(const q of RPG_QUESTS){const qst=s.quests[q.id];if(qst&&!qst.claimed&&q.foe===foe)qst.progress=Math.min(q.target,qst.progress+1);}}return true;}
export function awardStoryFoe(s:SchoolRpgState,foe:FoeId,eventId:string){const f=find(RPG_FOES,foe);if(!f||typeof eventId!=='string'||eventId.length>96||!eventId||s.mainAwards.includes(eventId)||s.mainAwards.length>=256)return false;s.mainAwards.push(eventId);s.credits+=f.credits;addRpgXp(s,f.xp);if(rng(s)<.13+rpgStats(s).luck)add(s,'tea');return true;}
const safe=(s:SchoolRpgState)=>!s.encounter&&find(RPG_AREAS,s.area)?.kind==='hub';
export function saveRpgAt(s:SchoolRpgState,remote=false){if(s.encounter||(!remote&&!safe(s)))return false;s.checkpointArea=remote?s.checkpointArea:s.area;return true;}
export function restRpg(s:SchoolRpgState){if(!safe(s))return false;const st=rpgStats(s);s.hp=st.maxHp;s.focus=st.maxFocus;s.clock=14;s.day++;s.effects={};return true;}
export const rpgPrice=(s:SchoolRpgState,cost:number)=>Math.max(cost?1:0,Math.floor(cost*(s.relationship>=8?.80:s.relationship>=4?.90:1)));
export const RPG_RUMORS:Record<AreaId,Text>={
 club:t('掲示係：依頼に協力すると、次の地区の売店でも割引を受けられるよ。','Poster committee: helping clubs earns shop discounts across districts.','いらいに きょうりょくすると、ばいてんが わりびきに なるよ。'),
 road:t('陸上部：周囲の探索で練習道具を見つけることがある。夜は挑戦者が増えるそうだよ。','Track club: explore for practice props. More challengers visit in the evening.','たんさくで どうぐが みつかるよ。よるは あいてが ふえるよ。'),
 gym:t('用具係：両手道具を持っているとジャンプできない。手入れセットで修理してね。','Equipment staff: two-handed props prevent jumping; use a repair kit.','りょうての どうぐでは ジャンプ できないよ。おていれで なおしてね。'),
 station:t('駅員：続く地区に進むなら駅からが便利。二つの地区を制覇すると訪問地への急行が開くよ。','Station attendant: express service opens after conquering two districts.','ふたつの ちくを クリアすると、きゅうこうで いどうできるよ。'),
 arcade:t('ゲーム係：腕試しは無料。記憶・反応・計算で記念品や経験値がもらえるよ。','Arcade attendant: free memory, reflex and arithmetic challenges award keepsakes.','きおく・はんのう・けいさんの ゲームは むりょうだよ。'),
 gallery:t('工作部：強敵は防御のすきを見よう。キャプテンが青く光ったら投げも有効。','Workshop club: wait for a guard opening; throw during a captain’s blue guard.','あおく ひかる まもりには なげも つかえるよ。'),
 garden:t('天文部：記念品を五つ集めると、一度だけ好きな応援を受けられるよ。','Astronomy club: five keepsakes grant one choice of festival reward.','きねんひんを 5つ あつめると、いちどだけ おうえんを うけられるよ。'),
 academy:t('研究部：離れた相手には距離の長い技を。強敵の構えを見極めて。','Research club: use long-reach techniques against distant rivals.','とおい あいてには ながく とどく わざを つかおう。'),
 roof:t('舞台係：各地区を制覇した君なら、最後の公開練習もきっと楽しめる。','Stage staff: the final exhibition is open to experienced district challengers.','さいごの こうかいれんしゅうも たのしんでね。'),
};
export function talkRpgResident(s:SchoolRpgState){if(s.encounter||s.talked.includes(s.area))return false;s.talked.push(s.area);s.relationship=Math.min(50,s.relationship+1);if(s.area==='station')add(s,'pass');else if(s.area==='garden')add(s,'juice');else if(s.area==='roof'&&s.relationship>=8)add(s,'capsule');return true;}
export function buyRpgItem(s:SchoolRpgState,id:ItemId){const item=find(RPG_ITEMS,id);if(s.encounter||!['club','station','arcade','garden'].includes(s.area)||!item||s.credits<rpgPrice(s,item.cost)||(s.items[id]||0)>=99)return false;s.credits-=rpgPrice(s,item.cost);add(s,id);return true;}
export function buyRpgGear(s:SchoolRpgState,id:GearId){const g=find(RPG_GEAR,id);if(s.encounter||!['club','station','arcade','garden'].includes(s.area)||!g||s.level<g.level||s.owned.includes(id)||s.credits<rpgPrice(s,g.cost))return false;s.credits-=rpgPrice(s,g.cost);s.owned.push(id);return true;}
export function equipRpgGear(s:SchoolRpgState,id:GearId){const g=find(RPG_GEAR,id);if(!g||s.encounter||s.level<g.level||!s.owned.includes(id))return false;s.gear[g.slot]=id;capVital(s);return true;}
/** The return pass must obey the same unfinished-round lock as normal travel. */
export const rpgArcadeActive=(s:SchoolRpgState)=>!!s.arcade&&!s.arcade.done;
export function rpgReturnBlock(s:SchoolRpgState,combat=false):'arcade'|'combat'|'already-there'|null{
 if(rpgArcadeActive(s))return 'arcade';
 if(combat||s.encounter)return 'combat';
 if(s.area===s.checkpointArea)return 'already-there';
 return null;
}
export function useRpgItem(s:SchoolRpgState,id:ItemId,combat=false){const item=find(RPG_ITEMS,id);if(!item||!(s.items[id]||0))return false;if(item.kind==='return'&&rpgReturnBlock(s,combat)!==null)return false;if(item.kind==='repair'&&(!s.prop||s.prop.durability>=find(RPG_PROPS,s.prop.id)!.durability))return false;if(item.kind==='collect'&&(combat||s.encounter))return false;const st=rpgStats(s);if(item.kind==='restore'&&(!(item.hp>0)||s.hp>=st.maxHp)&&(!(item.mp>0)||s.focus>=st.maxFocus))return false;if(!take(s,id))return false;if(item.kind==='restore'){s.hp=Math.min(st.maxHp,s.hp+item.hp);s.focus=Math.min(st.maxFocus,s.focus+item.mp);}else if(item.kind==='return'){const from=s.area;visit(s,s.checkpointArea);if(s.district)arriveDistrict(s.district,from,s.area);}else if(item.kind==='quiet')s.effects.quiet={value:.5,until:s.tick+1200};else if(item.kind==='repair')s.prop!.durability=find(RPG_PROPS,s.prop!.id)!.durability;else if(item.kind==='collect'){const pool=RPG_COLLECTIBLES.map(c=>c[0]);const item=pool.find(x=>!s.collectibles.includes(x));if(item)s.collectibles.push(item);else s.credits+=2;}return true;}
export function acceptQuest(s:SchoolRpgState,id:QuestId,branch:QuestStatus['branch']){const q=find(RPG_QUESTS,id);if(!q||s.encounter||s.area!==q.area||s.quests[id]||!areaOpen(s,q.area))return false;if(branch!=='help'&&branch!=='practice')return false;s.quests[id]={branch,progress:0,claimed:false};s.relationship+=branch==='help'?2:0;return true;}
export function claimQuest(s:SchoolRpgState,id:QuestId){const q=find(RPG_QUESTS,id),st=s.quests[id];if(!q||!st||s.encounter||q.area!==s.area||st.claimed||st.progress<q.target)return false;st.claimed=true;s.credits+=q.reward+(st.branch==='practice'?4:0);addRpgXp(s,16+q.chapter*10);add(s,q.item);if(st.branch==='help')s.relationship+=2;return true;}
export function useRpgArt(s:SchoolRpgState,id:ArtId,combat=false){const a=find(RPG_ARTS,id);if(!a||s.level<a.level||s.focus<a.cost||a.kind==='rest'&&(combat||s.encounter))return false;const st=rpgStats(s);if(a.kind==='heal'&&s.hp>=st.maxHp)return false;s.focus-=a.cost;if(a.kind==='heal')s.hp=Math.min(st.maxHp,s.hp+a.amount);else if(a.kind==='exchange'){const hp=s.hp/st.maxHp,m=s.focus/st.maxFocus;s.hp=Math.max(1,Math.round(m*st.maxHp));s.focus=Math.round(hp*st.maxFocus);}else s.effects[a.kind]={value:a.amount,until:s.tick+a.duration};return true;}
export function pickupProp(s:SchoolRpgState,id:PropId){const p=find(RPG_PROPS,id);if(!p||s.prop)return false;s.prop={id,durability:p.durability};return true;}
export function dropProp(s:SchoolRpgState){if(!s.prop)return false;s.prop=null;return true;}
export function propAttack(s:SchoolRpgState,thrown=false){const p=s.prop&&find(RPG_PROPS,s.prop.id);if(!p||thrown&&!p.throwable)return null;const result={power:p.power,reach:p.reach,thrown,twoHanded:p.hands===2};if(thrown||!--s.prop!.durability)s.prop=null;return result;}
export const canRpgJump=(s:SchoolRpgState)=>!s.prop||find(RPG_PROPS,s.prop.id)?.hands!==2;
export function rpgWish(s:SchoolRpgState,kind:'growth'|'items'|'credits'){if(!safe(s)||s.wishUsed||s.collectibles.length<5)return false;s.wishUsed=true;if(kind==='growth')addRpgXp(s,90);else if(kind==='items'){add(s,'meal',2);add(s,'repair',2);}else if(kind==='credits')s.credits+=45;else{s.wishUsed=false;return false;}return true;}
export function rpgCombatProfile(s:SchoolRpgState,{airborne=false,combo=0,charged=false,downed=false,grapple=false,throwing=false,perfect=false}:{airborne?:boolean;combo?:number;charged?:boolean;downed?:boolean;grapple?:boolean;throwing?:boolean;perfect?:boolean}={}){const st=rpgStats(s);return {...st,damage:st.power*(1+(combo>=2&&hasTechnique(s,'finish')?.12:0)+(airborne&&hasTechnique(s,'air-arc')?.14:0)+(charged&&hasTechnique(s,'charge')?.24:0)+(downed&&hasTechnique(s,'ground')?.1:0)+(grapple&&hasTechnique(s,'pin')?.18:0)+(throwing&&hasTechnique(s,'carry')?.2:0)+(perfect&&hasTechnique(s,'master')?.24:0)),reach:1+(hasTechnique(s,'sweep')?.08:0),canJump:canRpgJump(s),recover:perfect&&hasTechnique(s,'recover'),airTurn:airborne&&hasTechnique(s,'vault'),rapid:combo>=2&&hasTechnique(s,'rapid')};}
/** Checkpoint reader validates every bounded scalar and ID rather than
 * trusting JSON or sharing a reference with an earlier save. */
export function readSchoolRpg(raw:unknown):SchoolRpgState|null{
 try{
  const x=typeof raw==='string'?JSON.parse(raw):raw as any;
  if(!x||x.version!==1||!['story','rogue'].includes(x.mode)||!find(RPG_AREAS,x.area))return null;
  const s=createSchoolRpg(x.mode,int(x.seed,0,0xffffffff));s.area=x.area;s.unlocked=int(x.unlocked,0,2);
  if(!areaOpen(s,s.area))return null;
  const list=(v:unknown):unknown[]=>Array.isArray(v)?v:[];
  s.visited=[...new Set(list(x.visited).filter(id=>!!find(RPG_AREAS,id)&&areaOpen(s,id as AreaId)) as AreaId[])];if(!s.visited.includes(s.area))s.visited.push(s.area);
  s.completed=[...new Set(list(x.completed).filter(v=>typeof v==='number'&&Number.isInteger(v)&&v>=0&&v<=s.unlocked) as number[])];
  if(s.completed.some((v,i)=>v!==i)||s.unlocked!==Math.min(2,s.completed.length))return null;
  s.xp=int(x.xp,0,999999);while(s.level<12&&s.xp>=xpAt(s.level+1))s.level++;
  s.credits=int(x.credits,0,999999);
  for(const id of list(x.owned)){if(find(RPG_GEAR,id)&&!s.owned.includes(id as GearId))s.owned.push(id as GearId);}
  for(const slot of Object.keys(s.gear) as GearSlot[]){const g=find(RPG_GEAR,x.gear?.[slot]);if(g&&g.slot===slot&&s.owned.includes(g.id)&&g.level<=s.level)s.gear[slot]=g.id;}
  s.items={};for(const item of RPG_ITEMS){const n=int(x.items?.[item.id],0,99);if(n)s.items[item.id]=n;}
  const prop=find(RPG_PROPS,x.prop?.id);if(prop&&int(x.prop?.durability,0,prop.durability)>0)s.prop={id:prop.id,durability:int(x.prop.durability,1,prop.durability)};
  s.tick=int(x.tick,0,1e9);s.steps=int(x.steps,0,999999);
  for(const key of ['speed','guard','power','slow','luck','rest','quiet'] as const){const e=x.effects?.[key],limit=key==='power'?.65:key==='speed'?.38:key==='guard'?.58:key==='slow'?.30:key==='luck'?.45:key==='quiet'?.5:0;if(e&&typeof e.value==='number'&&Number.isFinite(e.value)&&e.value>=0&&e.value<=limit&&Number.isInteger(e.until)&&e.until>s.tick&&e.until<=s.tick+1200)s.effects[key]={value:e.value,until:e.until};}
  const stats=rpgStats(s);s.hp=int(x.hp,0,stats.maxHp);s.focus=int(x.focus,0,stats.maxFocus);
  s.nextEncounter=int(x.nextEncounter,1,1000000);s.settled=[...new Set(list(x.settled).filter(n=>Number.isInteger(n)&&Number(n)>0&&Number(n)<s.nextEncounter) as number[])].slice(-64);
  s.mainAwards=[...new Set(list(x.mainAwards).filter(n=>typeof n==='string'&&n.length>0&&n.length<=96) as string[])].slice(0,256);
  if(x.encounter){const e=x.encounter;if(!Number.isInteger(e.id)||e.id<=0||e.id>=s.nextEncounter||s.settled.includes(e.id)||e.area!==s.area||!['walk','practice','quest'].includes(e.source)||!Array.isArray(e.foes)||!e.foes.length||e.foes.length>3||e.foes.some((f:unknown)=>!find(RPG_FOES,f)))return null;s.encounter={id:e.id,area:e.area,source:e.source,foes:[...e.foes]};}
  for(const q of RPG_QUESTS){const p=x.quests?.[q.id];if(p&&['help','practice'].includes(p.branch)&&q.chapter<=s.unlocked)s.quests[q.id]={branch:p.branch,progress:int(p.progress,0,q.target),claimed:!!p.claimed&&p.progress>=q.target};}
  const pool=RPG_COLLECTIBLES.map(c=>c[0]);
  s.collectibles=pool.filter(id=>list(x.collectibles).includes(id));
  const checkpoint=find(RPG_AREAS,x.checkpointArea);s.checkpointArea=checkpoint?.kind==='hub'&&areaOpen(s,checkpoint.id)?checkpoint.id:'club';
  s.day=int(x.day,1,100000);s.clock=int(x.clock,14,21);s.relationship=int(x.relationship,0,50);s.talked=[...new Set(list(x.talked).filter(id=>!!find(RPG_AREAS,id)&&s.visited.includes(id as AreaId)) as AreaId[])];s.travelKey=s.completed.includes(1)&&!!x.travelKey;s.wishUsed=!!x.wishUsed&&s.collectibles.length>=5;
  if(x.arcade){const a=x.arcade;if(!['sequence','prize','reflection'].includes(a.mode)||!Array.isArray(a.pattern)||a.pattern.length!==5||a.pattern.some((v:unknown)=>!Number.isInteger(v)||Number(v)<0||Number(v)>4)||!Number.isInteger(a.cursor)||a.cursor<0||a.cursor>5||!Number.isInteger(a.hits)||a.hits<0||a.hits>a.cursor||!Number.isInteger(a.attempts)||a.attempts!==a.cursor||!Number.isInteger(a.current)||a.current<0||a.current>4||!!a.done!==(a.cursor===5)||!!a.rewarded!==!!a.done||typeof a.revealed!=='boolean')return null;
   if(s.area==='arcade')s.arcade={...a,pattern:[...a.pattern]};
   else{
    // A v15/v16 return pass could leave an unfinished arcade record at its
    // saved hub after actually consuming the pass. Cancel that stale practice
    // round only. Do not move the player, give the pass back, or award rewards.
    // Other out-of-area or malformed arcade records still fail validation.
    if(a.done!==false||a.rewarded!==false||s.encounter||x.checkpointArea!==s.checkpointArea||s.area!==s.checkpointArea||!s.visited.includes('arcade')||!areaOpen(s,'arcade'))return null;
   }
  }
  if(x.district!==undefined){const district=readDistrictSave(x.district);if(!district)return null;for(const id of Object.keys(district.positions) as AreaId[])if(!areaOpen(s,id))delete district.positions[id];s.district=district;}
  s.newTechniques=[...new Set(list(x.newTechniques).filter(id=>!!find(RPG_TECHNIQUES,id)&&hasTechnique(s,id as TechniqueId)) as TechniqueId[])];
  return s;
 }catch{return null;}
}
/** School-festival arcade: ability exercises without betting or chance
 * purchases. Reward actual successful inputs once (no currency stake). */
export function startRpgArcade(s:SchoolRpgState,mode:ArcadeMode){if(s.area!=='arcade'||s.encounter||s.arcade&&!s.arcade.done||!['sequence','prize','reflection'].includes(mode))return false;s.arcade={mode,pattern:Array.from({length:5},()=>Math.floor(rng(s)*5)),cursor:0,hits:0,attempts:0,current:0,revealed:mode!=='sequence',done:false,rewarded:false};return true;}
export function stepRpgArcade(s:SchoolRpgState,mark:number){const a=s.arcade;if(s.area!=='arcade'||s.encounter||!a||a.done||!a.revealed||!Number.isInteger(mark)||mark<0||mark>4||a.mode==='prize'&&mark!==a.current)return false;const goal=a.pattern[a.cursor];if(mark===goal)a.hits++;a.current=mark;a.attempts++;a.cursor++;if(a.cursor===a.pattern.length){a.done=true;if(!a.rewarded){a.rewarded=true;if(a.mode==='sequence')addRpgXp(s,a.hits*4);else if(a.mode==='prize'&&a.hits>=3)add(s,'capsule');else if(a.mode==='reflection')s.effects.luck={value:a.hits*.07,until:s.tick+900};}}return true;}
export function closeRpgArcade(s:SchoolRpgState){if(!s.arcade)return false;s.arcade=null;return true;}

export function hideRpgArcadePattern(s:SchoolRpgState){const a=s.arcade;if(!a||a.mode!=='sequence'||a.revealed||a.done)return false;a.revealed=true;return true;}
export function advanceRpgArcadeMarker(s:SchoolRpgState){const a=s.arcade;if(!a||a.mode!=='prize'||a.done)return false;a.current=(a.current+1)%5;return true;}

/** v15 physical exploration is lazily added, so every v14 checkpoint remains valid. */
export const getSchoolDistrict=(s:SchoolRpgState)=>s.district??(s.district=createDistrictSave());
export function walkSchoolDistrict(s:SchoolRpgState,dx:number,dz:number,run=false){if(s.encounter||s.arcade&&!s.arcade.done)return 0;const map=getSchoolDistrict(s),before=Math.floor(map.distance/240),moved=stepDistrict(map,s.area,dx,dz,run,rpgStats(s).speed);if(Math.floor(map.distance/240)>before)visit(s,s.area);return moved;}
export function schoolDistrictSpot(s:SchoolRpgState){const map=getSchoolDistrict(s);return nearestDistrictSpot(map,s.area);}
export const districtSpotAvailable=(s:SchoolRpgState,spot:DistrictSpot,chapter:number)=>spot.kind==='portal'?!!spot.to&&areaOpen(s,spot.to):spot.kind==='gate'?MAIN_AREAS[chapter]===s.area:spot.kind==='cache'?!getSchoolDistrict(s).claimed.includes(s.area+':'+spot.id):true;
export function districtEncounterContact(s:SchoolRpgState){const d=getSchoolDistrict(s),p=getDistrictPosition(d,s.area),near=nearestDistrictSpot(d,s.area);if(!near||near.kind!=='challenge'||d.encounters.includes(s.area+':'+near.id)||spotDistance(p,near)>32)return null;return near;}
export type DistrictActionResult='denied'|'travel'|'room'|'resident'|'shop'|'rest'|'cache'|'save'|'arcade'|'rail'|'gate'|'encounter';
export function interactDistrict(s:SchoolRpgState,id:string,chapter:number,automatic=false):DistrictActionResult{
 const d=getSchoolDistrict(s),spot=getDistrictSpot(d,s.area,id);if(!spot||s.encounter||!districtSpotAvailable(s,spot,chapter))return 'denied';
 switch(spot.kind){
  case 'portal':return spot.to&&moveRpg(s,spot.to,'walk')?'travel':'denied';
  case 'door':return enterDistrictRoom(d,s.area,id)?'room':'denied';
  case 'exit':return exitDistrictRoom(d,s.area,id)?'room':'denied';
  case 'resident':talkRpgResident(s);return 'resident';
  case 'shop':return 'shop';
  case 'rest':return restRpg(s)?'rest':'denied';
  case 'save':return saveRpgAt(s,!safe(s))?'save':'denied';
  case 'arcade':return 'arcade';
  case 'rail':return 'rail';
  case 'gate':return 'gate';
  case 'practice':case 'challenge':{
    const key=s.area+':'+id,used=d.encounters.includes(key);if(automatic&&(spot.kind!=='challenge'||used||spotDistance(getDistrictPosition(d,s.area),spot)>32))return 'denied';
    if(!startEncounter(s,spot.kind==='challenge'&&!used?'walk':'practice'))return 'denied';if(spot.kind==='challenge'&&!used)d.encounters.push(key);return 'encounter';
  }
  case 'cache':{if(spot.prop){if(!pickupProp(s,spot.prop))return 'denied';}else if(spot.item){if((s.items[spot.item]??0)>=99)return 'denied';add(s,spot.item);}else return 'denied';d.claimed.push(s.area+':'+id);return 'cache';}
 }
}
