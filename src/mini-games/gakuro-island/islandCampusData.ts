export const CAMPUS_BUILDINGS=['facility-school','facility-gym'] as const;
export type CampusFacilityId=(typeof CAMPUS_BUILDINGS)[number];
export const CAMPUS_SITES={
 courtyard:[[6,-2],[9,-2]],
 terrace:[[5,-4],[12,-4]],
 meadow:[[5,-1],[10,4]],
 harbor:[[2,-4],[2,2]],
} as const;
export type CampusSite=keyof typeof CAMPUS_SITES|'deferred';
export const DEFAULT_CAMPUS_SITE:CampusSite='courtyard';
export const CAMPUS_NAMES={
 'facility-school':['潮風まなび舎','Sea Breeze School','しおかぜ まなびや'],
 'facility-gym':['かけっこ体育館','Island Relay Gym','かけっこ たいいくかん'],
} as const satisfies Readonly<Record<CampusFacilityId,readonly[string,string,string]>>;
export const HOURS:Readonly<Record<CampusFacilityId,readonly [number,number]>>={
 'facility-school':[8,17],'facility-gym':[9,19],
};
export function isCampusSite(x:unknown):x is CampusSite{
 return typeof x==='string'&&(x==='deferred'||Object.hasOwn(CAMPUS_SITES,x));
}
export const SCHOOL_TOPICS=['landmarks','supplies','walks'] as const;
export type SchoolTopic=(typeof SCHOOL_TOPICS)[number];
export const GYM_MAX_MS=120_000;
export const GYM_MIN_MS=2_000;
export type CampusLedger=Readonly<{version:1;stamps:readonly SchoolTopic[];gym?:Readonly<{best:number;last:number;rounds:number}>}>;
const object=(raw:unknown):raw is Record<string,unknown>=>raw!==null&&typeof raw==='object'&&!Array.isArray(raw);
export function validGymTime(t:unknown):t is number{
 return typeof t==='number'&&Number.isSafeInteger(t)&&t>=GYM_MIN_MS&&t<=GYM_MAX_MS;
}
export function parseCampusLedger(raw:unknown):CampusLedger|undefined{
 if(!object(raw)||raw.version!==1||!Array.isArray(raw.stamps)||raw.stamps.length>3||
  raw.stamps.some(s=>!SCHOOL_TOPICS.some(k=>k===s))||new Set(raw.stamps).size!==raw.stamps.length||
  Object.keys(raw).some(k=>k!=='version'&&k!=='stamps'&&k!=='gym'))return;
 const stamps=Object.freeze(SCHOOL_TOPICS.filter(s=>(raw.stamps as readonly unknown[]).includes(s)));
 const g=raw.gym;
 if(g!==undefined){
  if(!object(g)||Object.keys(g).length!==3||!validGymTime(g.best)||!validGymTime(g.last)||g.best>g.last||
    typeof g.rounds!=='number'||!Number.isSafeInteger(g.rounds)||g.rounds<1||g.rounds>9999)return;
  return Object.freeze({version:1,stamps,gym:Object.freeze({best:g.best,last:g.last,rounds:g.rounds})});
 }
 if(stamps.length)return Object.freeze({version:1,stamps});
}
export function sameCampusLedger(a:CampusLedger|undefined,b:CampusLedger|undefined){
 return a?.stamps.join()===b?.stamps.join()&&a?.gym?.best===b?.gym?.best&&a?.gym?.last===b?.gym?.last&&a?.gym?.rounds===b?.gym?.rounds;
}
type Text=readonly[string,string,string];
type Lesson=Readonly<{title:Text;clue:Text;question:Text;answers:readonly[Text,Text,Text];correct:0|1|2;explanation:Text}>;
export const SCHOOL_MAP_LESSONS={
 landmarks:{
  title:['地図の目印','Map landmarks','ちずの めじるし'],
  clue:['地図の緑の本は図書館、茶色い封筒は郵便局、青い月は天文台。','On the map, the green book is the library, the brown envelope is the post office, and the blue moon is the observatory.','みどりの ほんは としょかん。ちゃいろの ふうとうは ゆうびんきょく。あおい つきは てんもんだい。'],
  question:['本を返しに行くとき、地図で探す目印は？','Which symbol should you look for to return a book?','ほんを かえしに いくとき、どの めじるしを さがす？'],
  answers:[['茶色い封筒','Brown envelope','ちゃいろの ふうとう'],['緑の本','Green book','みどりの ほん'],['青い月','Blue moon','あおい つき']],
  correct:1,
  explanation:['行き先と地図の記号を照らし合わせると、初めての場所でも探せます。','Matching symbols and destinations helps you find unfamiliar places.','めじるしと いきさきを くらべると、はじめての ばしょも さがせるよ。'],
 },
 supplies:{
  title:['班で使う道具','Supplies for groups','はんで つかう どうぐ'],
  clue:['図工作品を作る3つの班に、紙を2枚ずつ配ります。','Three art groups need two sheets of paper each.','ずこうを する 3つの はんに、かみを 2まいずつ くばるよ。'],
  question:['紙は全部で何枚必要？','How many sheets of paper are needed in all?','かみは ぜんぶで なんまい いる？'],
  answers:[['5枚','5 sheets','5まい'],['8枚','8 sheets','8まい'],['6枚','6 sheets','6まい']],
  correct:2,
  explanation:['2枚ずつが3つで、2＋2＋2＝6枚。','Three groups of two sheets make 2 + 2 + 2 = 6 sheets.','2まいずつが 3つ。2＋2＋2＝6まいだね。'],
 },
 walks:{
  title:['案内のことば','Directions','あんないの ことば'],
  clue:['道案内の練習：「校舎を出て、時計のある交差点で右に曲がってね」','Practice directions: “Leave the school and turn right at the crossing with the clock.”','みちあんないの れんしゅう。「がっこうを でて、とけいの ある こうさてんで みぎへ まがってね。」'],
  question:['時計のある交差点でどうする？','What should you do at the crossing with the clock?','とけいの ある こうさてんで どうする？'],
  answers:[['右に曲がる','Turn right','みぎに まがる'],['左に曲がる','Turn left','ひだりに まがる'],['まっすぐ進む','Go straight','まっすぐ すすむ']],
  correct:0,
  explanation:['どこで何をするかを一緒に伝えると、道案内が分かりやすくなります。','Directions are clearer when they say both where and what to do.','どこで なにを するかを いっしょに いうと、みちが わかりやすいね。'],
 },
} as const satisfies Record<SchoolTopic,Lesson>;
