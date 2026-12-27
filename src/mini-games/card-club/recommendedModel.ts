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
export const RECOMMENDED_CLUB_IDS=[...RECOMMENDED_CURRICULUM_IDS,...RECOMMENDED_ADDITIONAL_IDS] as const;
export const isRecommendedClubGame=(id:string)=>RECOMMENDED_CLUB_IDS.some(g=>g===id);
