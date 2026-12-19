/** Optional field only. No room gates, boss HP tables or boss inputs depend on Field Ecology. */
import {getEquippedItem,type FieldGear} from './fieldEquipment.ts';
export const FORMS=['rimeLace','marbleHare','lensCrab','flyMask'] as const;
export type EcoForm=typeof FORMS[number];export type EcoElement='plain'|'gleam'|'stream'|'chime';
export type EcoKind='nibkin'|'foldhare'|'wisp'|'bellback'|'skimmer'|'kilnrook';
type Local=[string,string,string];export const ECO_ELEMENTS:Record<EcoElement,Local>={plain:['無属性','むぞくせい','Neutral'],gleam:['灯','ひ','Gleam'],stream:['水流','すいりゅう','Stream'],chime:['響き','ひびき','Chime']};
export const ECO_FAMILY:Record<EcoKind,{weak:EcoElement;resists:EcoElement;attack:EcoElement;note:Local}>={
 nibkin:{weak:'stream',resists:'chime',attack:'chime',note:['短い合図の後、足場に沿って走る。','あいずのあと あしばを はしる。','Scampers along its ledge after a short cue.']},
 foldhare:{weak:'gleam',resists:'stream',attack:'stream',note:['身を縮めて、弧を描いて跳ぶ。','みを ちぢめて とぶ。','Crouches before leaping in an arc.']},
 wisp:{weak:'stream',resists:'gleam',attack:'gleam',note:['空中で静止し、直線に光を放つ。','そらで とまり ひかりを はなつ。','Hovers, then sends a straight light pulse.']},
 bellback:{weak:'chime',resists:'stream',attack:'chime',note:['構え中の正面は硬い。背と休みが隙。','かまえの しょうめんは かたい。','Braces its front; its back and resting phase remain open.']},
 skimmer:{weak:'chime',resists:'stream',attack:'stream',note:['水辺の足場で低く跳ねる。','みずべで ひくく はねる。','Makes low hops on waterside ledges.']},
 kilnrook:{weak:'stream',resists:'gleam',attack:'gleam',note:['長く構えてから重い突進をする。','ながく かまえて つっこむ。','Takes its time before a heavy rush.']}
};
export const ECO_FORMS:Record<EcoForm,{id:string;kind:EcoKind;name:Local;note:Local;weak:EcoElement;resists:EcoElement;attack:EcoElement;tint:number}>={
 rimeLace:{id:'drift-echo',kind:'wisp',name:['霜レース蛾','しもれーすが','Rimelace Moth'],note:['冷たい空洞で羽を広げ、細く遅い霜光を放つ。灯で薄い氷が割れる。','ひょうけつどうで ゆっくり しもを はなつ。','Glides in the drift hollow and casts slower frost; gleam cracks its ice.'],weak:'gleam',resists:'stream',attack:'stream',tint:0xa5e9ff},
 marbleHare:{id:'marbled-fold',kind:'foldhare',name:['墨雲ながみみ','すみぐもながみみ','Marblebrush Hare'],note:['雲紋の本棚で長く伏せ、普通の折本うさぎより高く跳ぶ。','たなに ふせて たかく とぶ。','Lies low among the marbled stacks, then springs higher than its cousins.'],weak:'chime',resists:'gleam',attack:'gleam',tint:0xe3a8d5},
 lensCrab:{id:'cairn-sentinel',kind:'bellback',name:['鏡晶ツノヤドリ','きょうしょうつのやどり','Lenshorn Hermit'],note:['透明な殻を傾けて守る。突進後は長く休む。','からで まもり あとで ながく やすむ。','Tilts its lens shell to brace; it rests longer after a rush.'],weak:'gleam',resists:'chime',attack:'stream',tint:0xc8ddf7},
 flyMask:{id:'fly-loft-paper',kind:'nibkin',name:['幕つぎ仮面','まくつぎかめん','Stagehand Mask'],note:['舞台の巻上げ場で足音を止め、二度に分けて走る。','まくの うえで ふたたび はしる。','Pauses mid-run in the fly loft, then dashes a second time.'],weak:'chime',resists:'gleam',attack:'chime',tint:0xf3b492}
};
const ids=new Map(FORMS.map(k=>[ECO_FORMS[k].id,k]));export const localForm=(id:string)=>ids.get(id);
export const getEcology=(kind:EcoKind,form?:EcoForm)=>form?ECO_FORMS[form]:ECO_FAMILY[kind];
type Gear={fieldGear?:FieldGear};export function strikingElement(p:Gear):EcoElement{const charm=getEquippedItem(p,'charm')?.id;
 return charm==='reedSeal'?'stream':charm==='lanternSeed'?'gleam':getEquippedItem(p,'weapon')?.id==='tuningPin'?'chime':'plain'}
export function wardElement(p:Gear):EcoElement{const armor=getEquippedItem(p,'armor')?.id;
 return armor==='ceramicCape'?'gleam':armor==='folioVest'?'chime':getEquippedItem(p,'charm')?.id==='reedSeal'?'stream':'plain'}
export function elementalImpact(base:number,element:EcoElement,kind:EcoKind,form?:EcoForm){const e=getEcology(kind,form);
 const rating=element==='plain'?0:element===e.weak?1:element===e.resists?-1:0;
 return {rating,damage:Math.max(1,base+(rating===1?2:rating))}}
export function fieldDefense(p:Gear,element:EcoElement,base:number){const ward=wardElement(p);return ward!=='plain'&&ward===element?{power:Math.max(1,base-1),extraGrace:12}:{power:base,extraGrace:0};}
export const formTell=(f:EcoForm|undefined,base:number)=>f==='marbleHare'?48:f==='rimeLace'?40:f==='flyMask'?20:base;
export const formHeight=(f:EcoForm|undefined,base:number)=>f==='marbleHare'?68:base;
export const formStride=(f:EcoForm|undefined,time:number,base:number)=>f==='flyMask'?(time>21?3.8:time>12?0:4.6):base;
export const formRest=(f:EcoForm|undefined)=>f==='lensCrab'?74:44;
export const formShotSpeed=(f:EcoForm|undefined)=>f==='rimeLace'?1.65:2.4;
export type RecordedEco={seenForms?:EcoForm[]};
/** Keep first-sighting order in saves; reject unknowns and store each known discovery once. */
export function restoreDiscoveries<T extends string>(raw:unknown,known:readonly T[]):T[]{
 const kept=new Set<T>();
 if(Array.isArray(raw))for(const k of raw){if(known.includes(k)){kept.add(k);if(kept.size===known.length)break}}
 return [...kept];
}
export function restoreEco(raw:unknown):EcoForm[]{return restoreDiscoveries(raw,FORMS)}
export function noteForm(book:RecordedEco|undefined,k?:EcoForm){if(!k||!book||book.seenForms?.includes(k))return false;(book.seenForms??=[]).push(k);return true}
