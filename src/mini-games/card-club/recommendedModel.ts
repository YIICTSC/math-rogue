import type {Action} from './model';
/** Public per-recipient copy. Never place hidden stock, opposing hands, a
 * secret rule or another seat's unfinished arrangement into this object. */
export type RecommendedCopy=readonly [japanese:string,english:string,hiragana?:string];
export interface RecommendedView {
 phase?:RecommendedCopy;
 rows?:readonly {label:RecommendedCopy;cards:readonly number[];selectable?:boolean}[];
 notes?:readonly {label:RecommendedCopy;value:string}[];
 actionLabels?:readonly {key:string;label:RecommendedCopy}[];
 multiSelect?:boolean;
 handStrength?:readonly {card:number;strength:number}[];
 /** Optional precise selection templates for vast legal meld groups. The host
  * still checks a submitted command using the extension's validate(). */
 selectionCommands?:readonly {action:Omit<Action,'cards'>;min:number;max:number;label:RecommendedCopy}[];
}
export const RECOMMENDED_NEW_IDS=["fipsen","500","bridge","hombre","solow","vira","piquet","sheepshead","skat2","ulti","spady","belote","coinche","mittlere","botifarra","cansellation","99","mizerka","jamaicankaluki","500rummy","canasta","cuarenta","doudizhu","newmarket","poker","eleusis"] as const;
export type RecommendedGameId=typeof RECOMMENDED_NEW_IDS[number];
// Preserve the original 39-game teaching sequence and its stable lesson numbers.
export const RECOMMENDED_CURRICULUM_IDS=["nap","fipsen","500","bridge","hombre","solow","vira","piquet","put","sheepshead","skat2","schnapsen","ulti","spady","belote","coinche","mittlere","botifarra","pitch","heart2","cansellation","99","mizerka","spar","cribbage","ginrummy","jamaicankaluki","500rummy","canasta","scopone","cuarenta","daihinmin","doudizhu","newmarket","poker","pontoon","speculation","golf","eleusis"] as const;
// Additional curated picks already have their own complete conversation guides.
// They are recommendations, not new numbered lessons or engine extensions.
export const RECOMMENDED_ADDITIONAL_IDS=['blacklady','yaniv','royalcassino'] as const;
// The legacy 39 sequence is immutable for historical curriculum and speech routing.
// New recommendation ordering is independent of the legacy voice/tutorial audit.
export type RecommendedClubId=typeof RECOMMENDED_CURRICULUM_IDS[number]|typeof RECOMMENDED_ADDITIONAL_IDS[number];
export type RecommendedGenreGroup={category:string;label:readonly [string,string,string];ids:readonly RecommendedClubId[]};
export const RECOMMENDED_GENRE_GROUPS=[
 {
  "category": "トリックテイキング",
  "label": [
   "トリックテイキング",
   "Trick-taking",
   "トリックテイキング"
  ],
  "ids": [
   "spar",
   "put",
   "heart2",
   "blacklady",
   "cansellation",
   "nap",
   "fipsen",
   "pitch",
   "500",
   "solow",
   "99",
   "mizerka",
   "schnapsen",
   "sheepshead",
   "mittlere",
   "piquet",
   "spady",
   "belote",
   "coinche",
   "botifarra",
   "hombre",
   "skat2",
   "ulti",
   "bridge",
   "vira"
  ]
 },
 {
  "category": "カシノ系のゲーム",
  "label": [
   "カシノ系のゲーム",
   "Fishing / capturing",
   "カシノけいの ゲーム"
  ],
  "ids": [
   "scopone",
   "cuarenta",
   "royalcassino"
  ]
 },
 {
  "category": "ラミー系のゲーム",
  "label": [
   "ラミー系のゲーム",
   "Rummy",
   "ラミーけいの ゲーム"
  ],
  "ids": [
   "ginrummy",
   "yaniv",
   "500rummy",
   "jamaicankaluki",
   "canasta"
  ]
 },
 {
  "category": "手札出しきりゲーム",
  "label": [
   "手札出しきりゲーム",
   "Shedding",
   "てふだ だしきり ゲーム"
  ],
  "ids": [
   "newmarket"
  ]
 },
 {
  "category": "大貧民の仲間",
  "label": [
   "大貧民の仲間",
   "Climbing / President",
   "だいひんみんの なかま"
  ],
  "ids": [
   "daihinmin",
   "doudizhu"
  ]
 },
 {
  "category": "クリベッジの仲間",
  "label": [
   "クリベッジの仲間",
   "Cribbage",
   "クリベッジの なかま"
  ],
  "ids": [
   "cribbage"
  ]
 },
 {
  "category": "ポーカーの仲間",
  "label": [
   "ポーカーの仲間",
   "Poker",
   "ポーカーの なかま"
  ],
  "ids": [
   "poker"
  ]
 },
 {
  "category": "レイアウトゲーム",
  "label": [
   "レイアウトゲーム",
   "Layout / patience",
   "レイアウトゲーム"
  ],
  "ids": [
   "golf",
   "eleusis"
  ]
 },
 {
  "category": "加算ゲーム",
  "label": [
   "加算ゲーム",
   "Adding / totals",
   "かさんゲーム"
  ],
  "ids": [
   "pontoon"
  ]
 },
 {
  "category": "マネージメントゲーム",
  "label": [
   "マネージメントゲーム",
   "Management",
   "マネージメントゲーム"
  ],
  "ids": [
   "speculation"
  ]
 }
] as const satisfies readonly RecommendedGenreGroup[];
export const RECOMMENDED_CLUB_IDS:readonly RecommendedClubId[]=RECOMMENDED_GENRE_GROUPS.flatMap(g=>[...g.ids]);
export const isRecommendedClubGame=(id:string)=>RECOMMENDED_CLUB_IDS.some(g=>g===id);
export function recommendedGenrePosition(id:string){
 for(const group of RECOMMENDED_GENRE_GROUPS){
  const index=(group.ids as readonly string[]).indexOf(id);
  if(index>=0)return {group,index:index+1,count:group.ids.length,recommendedIndex:RECOMMENDED_CLUB_IDS.findIndex(g=>g===id)+1};
 }
 return undefined;
}
