import type { ClassicState } from './classicModel';
import type { Action,ClubState,ClubView } from './model';
import type {RecommendedView} from './recommendedModel';

/** board, selections, cycle keys and classic layouts may contain private information. */
export interface ExtensionState {
  classic:ClassicState|null;
  /** Host-private, per-deal recommended-rule data. Never serialized in a view. */
  recommended?:Record<string,unknown>;
  /** Sanitized by the owning ruleset separately for each recipient. */
  recommendedView?:RecommendedView;
  step:string; points:number[]; multiplier:number; firstLeader:number;
  indicator:number; opening:number; firstTrick:boolean;
  selections:number[][]; board:number[]; visible:number[]; memory:Record<number,number>;
  melds:{owner:number;cards:number[]}[]; opened:boolean[]; openedBeforeTurn:boolean;
  piles:number[][];
  obligation:number; claimant:number; seen:string[]; iterations:number;
}
export const emptyExtension=(n:number):ExtensionState=>({classic:null,step:'play',points:Array(n).fill(0),multiplier:1,firstLeader:0,indicator:-1,opening:-1,firstTrick:true,selections:Array.from({length:n},()=>[]),board:[],visible:[],memory:{},melds:[],piles:[],opened:Array(n).fill(false),openedBeforeTurn:false,obligation:0,claimant:-1,seen:[],iterations:0});
export interface RuleExtension {
  start:(s:ClubState)=>void;
  actions:(s:ClubState)=>Action[];
  apply:(s:ClubState,a:Action)=>void;
  cpu?:(v:ClubView)=>Action|undefined;
  validate?:(s:ClubState,a:Action)=>boolean;
  nextStock?:(s:ClubState)=>number[]|undefined;
  nextDealer?:(s:ClubState)=>number;
  recommendedView?:(s:ClubState,index:number)=>RecommendedView;
  /** Optional recipient-aware hand visibility override, e.g. folded poker hands. */
  recommendedHand?:(s:ClubState,viewer:number,seat:number)=>number[]|undefined;
  /** A purely public-view selection preview. Host validate() still has final authority. */
  selectionValid?:(v:ClubView,a:Action)=>boolean;
}
