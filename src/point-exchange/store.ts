import { countForUnit, normalizeUnitCorrectCounts, readLegacyUnitCorrectCounts } from '../utils/unitRotation';
import {packPointReceipts, POINT_RECEIPT_LIMIT, readPointReceipts} from './receiptArchive';
import {debugRewardsUnlocked} from './debug';
import {BACKGROUNDS,PRODUCTS,TRACKS} from './catalog';
export const POINT_KEY='pixel_spire_point_exchange_v1',POINT_EVENT='learning-points-changed';
export type Mood='neutral'|'joy'|'concern'|'resolve';
export interface TheaterLine {actor:string;side:'left'|'right';mood:Mood;text:string;pause:number;voice?:string;}
export interface Project {id:string;name:string;background:string;left:string;right:string;vacation:boolean;costumes?:{left:boolean;right:boolean};lines:TheaterLine[];}
export interface PointState {version:1;earned:number;spent:number;owned:string[];receipts:string[];unitCorrectCounts:Record<string,number>;history:{id:string;price:number;at:string}[];background:string;favorites:string[];shuffle:boolean;shade:number;blur:number;bgm:string;projects:Project[];draft?:Project;}
const empty=():PointState=>({version:1,earned:0,spent:0,owned:[],receipts:[],unitCorrectCounts:readLegacyUnitCorrectCounts(),history:[],background:'',favorites:[],shuffle:false,shade:65,blur:0,bgm:'',projects:[]});
const bg=(id:unknown)=>typeof id==='string'&&BACKGROUNDS.some(b=>b.id===id);
export function validProject(p:unknown):p is Project {if(!p||typeof p!=='object')return false;const a=p as Project;return typeof a.id==='string'&&a.id.length<=80&&typeof a.name==='string'&&a.name.trim().length>0&&a.name.length<=80&&(a.background===''||bg(a.background))&&typeof a.left==='string'&&a.left.length<=80&&typeof a.right==='string'&&a.right.length<=80&&typeof a.vacation==='boolean'&&(a.costumes===undefined||!!a.costumes&&typeof a.costumes.left==='boolean'&&typeof a.costumes.right==='boolean')&&Array.isArray(a.lines)&&a.lines.length>0&&a.lines.length<=100&&a.lines.every(l=>l&&typeof l.actor==='string'&&l.actor.length<=80&&['left','right'].includes(l.side)&&['neutral','joy','concern','resolve'].includes(l.mood)&&typeof l.text==='string'&&l.text.trim().length>0&&l.text.length<=500&&(l.voice===undefined||typeof l.voice==='string'&&/^[a-f0-9]{20}$/.test(l.voice))&&Number.isFinite(l.pause)&&l.pause>=0&&l.pause<=5);}
const debugView=(s:PointState,enabled:boolean)=>enabled&&debugRewardsUnlocked()?{...s,owned:PRODUCTS.map(p=>p.id)}:s;
function decodePoints(raw:string|null,includeDebug:boolean):PointState {if(!raw)return debugView(empty(),includeDebug);const {receiptArchive,...s}=JSON.parse(raw);if(s.version!==1||!Number.isSafeInteger(s.earned)||!Number.isSafeInteger(s.spent)||s.earned<0||s.spent<0||s.spent>s.earned||!Array.isArray(s.owned)||!Array.isArray(s.receipts)||!Array.isArray(s.projects))throw Error('invalid points');const d=empty();return debugView({...d,...s,unitCorrectCounts:s.unitCorrectCounts===undefined?d.unitCorrectCounts:normalizeUnitCorrectCounts(s.unitCorrectCounts),owned:s.owned.filter((x:unknown)=>PRODUCTS.some(p=>p.id===x)),receipts:readPointReceipts(s.receipts,receiptArchive),history:Array.isArray(s.history)?s.history.filter((h:unknown)=>!!h&&typeof h==='object'&&typeof (h as {id?:unknown}).id==='string'&&Number.isSafeInteger((h as {price?:unknown}).price)&&Number((h as {price?:unknown}).price)>=0):[],shuffle:!!s.shuffle,background:bg(s.background)&&(s.owned.includes('bg:'+s.background)||debugRewardsUnlocked())?s.background:'',favorites:Array.isArray(s.favorites)?s.favorites.filter((x:unknown)=>bg(x)&&(s.owned.includes('bg:'+x)||debugRewardsUnlocked())):[],bgm:TRACKS.some(t=>t.id===s.bgm)&&(s.owned.includes('bgm:'+s.bgm)||debugRewardsUnlocked())?s.bgm:'',shade:Math.max(25,Math.min(90,Number(s.shade)||65)),blur:Math.max(0,Math.min(12,Number(s.blur)||0)),draft:validProject(s.draft)?s.draft:undefined,projects:s.projects.filter(validProject).slice(0,24)},includeDebug);}
export function readPoints(includeDebug=true):PointState {try{return decodePoints(localStorage.getItem(POINT_KEY),includeDebug);}catch{return debugView(empty(),includeDebug);}}
let queue:Promise<unknown>=Promise.resolve();
export function changePoints(edit:(s:PointState)=>boolean):Promise<boolean>{
 const fail=()=>{window.dispatchEvent(new CustomEvent('learning-points-error'));return false;};
 const work=async()=>{
  try{
   const raw=localStorage.getItem(POINT_KEY),s=decodePoints(raw,false);
   if(!edit(s))return false;
   const archived=raw?.includes('"receiptArchive"')||s.receipts.length>=1024;
   const packed=archived?packPointReceipts(s.receipts):undefined;
   try{localStorage.setItem(POINT_KEY,JSON.stringify(packed?{...s,...packed}:s));}
   catch(error){
    // Retry only a quota rejection and never discard legitimate user data.
    if(packed||(error as {name?:string}|undefined)?.name!=='QuotaExceededError')return fail();
    const fallback=packPointReceipts(s.receipts);
    if(!fallback)return fail();
    localStorage.setItem(POINT_KEY,JSON.stringify({...s,...fallback}));
   }
   window.dispatchEvent(new CustomEvent(POINT_EVENT));
   return true;
  }catch{return fail();}
 };
 const run=()=>typeof navigator!=='undefined'&&navigator.locks?navigator.locks.request(POINT_KEY,work):work();
 const next=queue.then(run,run);queue=next.catch(()=>false);return next;
}
export function awardAnswer(answer:{correct:boolean;pointReceipt?:string;mode?:string;problemKey?:string;problemId?:string;question?:string;answeredAt?:string;elapsedMs?:number}){if(!answer.correct||typeof window==='undefined')return Promise.resolve(false);const receipt=answer.pointReceipt||JSON.stringify([answer.mode,answer.problemKey||answer.problemId||answer.question,answer.answeredAt,answer.elapsedMs]);return changePoints(s=>{if(s.receipts.includes(receipt))return false;s.receipts.push(receipt);s.receipts=s.receipts.slice(-POINT_RECEIPT_LIMIT);s.earned++;if(answer.mode && /^[A-Z0-9_]{1,96}$/.test(answer.mode) && answer.mode!=='ASSIGNMENT_CUSTOM'){s.unitCorrectCounts[answer.mode]=countForUnit(s.unitCorrectCounts,answer.mode)+1;}return true;}).then(ok=>{if(ok)window.dispatchEvent(new CustomEvent('learning-point-earned'));return ok;});}
export const buyProduct=(id:string)=>changePoints(s=>{const p=PRODUCTS.find(p=>p.id===id);if(!p||s.owned.includes(id)||s.earned-s.spent<p.price)return false;s.spent+=p.price;s.owned.push(id);s.history.push({id,price:p.price,at:new Date().toISOString()});return true;});
export const setBackground=(id:string)=>changePoints(s=>{if(id!==''&&(!bg(id)||!debugRewardsUnlocked()&&!s.owned.includes('bg:'+id)))return false;s.background=id;s.shuffle=false;return true;});
export const saveProject=(p:Project)=>changePoints(s=>{if((!s.owned.includes('theater')&&!debugRewardsUnlocked())||!validProject(p))return false;const i=s.projects.findIndex(x=>x.id===p.id);if(i<0){if(s.projects.length>=24)return false;s.projects.push(p);}else s.projects[i]=p;return true;});
