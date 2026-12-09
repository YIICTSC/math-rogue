export const ISLAND_MISSION_IDS=['harvest','letter','garden','routes','shop'] as const;
export type IslandMissionId=typeof ISLAND_MISSION_IDS[number];
export type IslandMissionLedger=Readonly<{version:1;completed:readonly IslandMissionId[]}>;
export const MISSION_BONUS_ENERGY=2;
const isMission=(s:unknown):s is IslandMissionId=>ISLAND_MISSION_IDS.some(id=>id===s);

export const ISLAND_MISSIONS={
 harvest:{title:['収穫の数を調べよう','Count the harvest','しゅうかくの かずを しらべよう'],location:'farm',subject:'math', clue:['かごに分けた野菜を数えるとき、足し算やかけ算でまとめられます。','Add or multiply groups to count baskets of produce.','かごの やさいは、たしざんや かけざんで まとめて かぞえられるよ。']},
 letter:{title:['住人に届く言葉','Words for an island letter','じゅうにんに とどく ことば'],location:'post',subject:'language',clue:['手紙では、相手が知らないことも伝わるように、場所や順番を言葉にしましょう。','In a letter, describe places and events in order so the reader can picture them.','てがみでは、ばしょや じゅんばんを ことばで つたえよう。']},
 garden:{title:['植物の育ち方を観察','Observe how plants grow','しょくぶつの そだちかた'],location:'museum',subject:'science',clue:['同じ場所の葉や茎を、別の日に見比べると変化が分かります。','Compare leaves and stems in the same place on different days to see what changes.','おなじ ばしょの はや くきを、べつの ひに みくらべよう。']},
 routes:{title:['島の道と暮らし','Routes and island life','しまの みちと くらし'],location:'school',subject:'social',clue:['地図で、家から店や避難場所まで安全に行ける道を見つけましょう。','Use a map to find safe routes from homes to shops and shelters.','ちずで、いえから おみせや ひなんする ばしょへの みちを さがそう。']},
 shop:{title:['お店で英語を使おう','English at the island shop','おみせで えいごを つかおう'],location:'shop',subject:'english',clue:['“Can I buy this, please?” と聞くと、買いたいものを伝えられます。','Practise a shopping exchange: “Can I buy this, please?”','“Can I buy this, please?” で、これを かいたい と つたえられるよ。']},
} as const satisfies Record<IslandMissionId,{title:readonly [string,string,string];location:string;subject:string;clue:readonly [string,string,string]}>;
export function parseIslandMissionLedger(input:unknown):IslandMissionLedger|undefined {
 if(!input||typeof input!=='object')return;
 const {version,completed}=input as Partial<IslandMissionLedger>;
 if(version!==1||!Array.isArray(completed)||completed.length>ISLAND_MISSION_IDS.length||!completed.every(isMission)||new Set(completed).size!==completed.length)return;
 return {version:1,completed:ISLAND_MISSION_IDS.filter(id=>completed.includes(id))};
}

const elementaryArithmetic=new Set(['ADDITION','SUBTRACTION','MULTIPLICATION','DIVISION','MIXED','ADD_1DIGIT','ADD_1DIGIT_CARRY','SUB_1DIGIT','SUB_1DIGIT_BORROW']);
export function modeMatchesIslandMission(id:IslandMissionId,mode:string):boolean {
 if(!isMission(id)||typeof mode!=='string')return false;
 switch(ISLAND_MISSIONS[id].subject){
  case 'math':return elementaryArithmetic.has(mode)||/^(MATH_|NATIVE_MATH_|UPPER_MATH_)/.test(mode);
  case 'language':return /^(KOKUGO_|KANJI_|KANKEN_|HARD_KANJI_|NATIVE_ELA_|NATIVE_JAPANESE_|UPPER_ESSAY_)/.test(mode)||mode==='UPPER_MODERN_VOCAB'||mode==='UPPER_CLASSICS';
  case 'science':return /^(SCIENCE_|LIFE_|NATIVE_SCIENCE_|UPPER_SCIENCE_)/.test(mode);
  case 'social':return /^(SOCIAL_|NATIVE_SOCIAL_|UPPER_SOCIETY_|MAP_PREF_|PREFECTURE_)/.test(mode);
  case 'english':return /^(ENGLISH_|UPPER_ENGLISH(?:_|$))/.test(mode);
 }
}
type MissionState={mode:'real'|'play';energy:number;learningMissions?:IslandMissionLedger};
export function completeIslandMission<T extends MissionState>(state:T,id:IslandMissionId,answer:{mode:string;correct:boolean}|null):T|null {
 if(!isMission(id)||!answer?.correct||!modeMatchesIslandMission(id,answer.mode))return null;
 if(!Number.isSafeInteger(state.energy)||state.energy<0)return null;
 const prior=parseIslandMissionLedger(state.learningMissions);
 if(state.learningMissions!==undefined&&!prior||prior?.completed.includes(id))return null;
 const completed=ISLAND_MISSION_IDS.filter(candidate=>candidate===id||prior?.completed.includes(candidate));
 return {...state,learningMissions:{version:1,completed},energy:Math.min(Number.MAX_SAFE_INTEGER,state.energy+MISSION_BONUS_ENERGY)};
}
