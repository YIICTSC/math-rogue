import type { Point } from './world.ts';

type Copy=readonly [ja:string,easy:string,en:string];
export const SCORE_TOOLS={
 prismQuill:{name:['光の音筆','ひかりの おとふで','Light Quill'],hands:1,capacity:6,color:0xf9dea2,range:172,detail:['譜面片を1枚使用。斜めにじっくり溜めると2体まで貫く。','ふめんを 1まい つかう。ためると 2たいまで とおる。','Uses one sheet. Charge it to pierce two field creatures.']},
 reboundFan:{name:['響返しの扇','ひびきかえしの おうぎ','Echo Fan'],hands:1,capacity:4,color:0x97dccb,range:126,detail:['譜面片を1枚使用。近くの通常弾を押し返し、いなければ短い音の弧を放つ。','ふめん 1まいで ちかくの たまを はねかえす。','Uses one sheet to return a nearby field projectile or send a short echo.']},
 restLyre:{name:['時休めの竪琴','ときやすめの たてごと','Rest Lyre'],hands:2,capacity:3,color:0xbdc7fb,range:152,detail:['両手で持つ。譜面片を1枚使用し、通常の敵1体を短時間止める。重ね掛け不可。','りょうてで もち、ふめん 1まいで てきを すこし とめる。','Two-handed. One sheet briefly stops one field creature. Cannot stack.']},
} as const satisfies Record<string,{name:Copy;hands:number;capacity:number;color:number;range:number;detail:Copy}>;
export const SCORE_ITEMS={
 inkCloth:{name:['清め布','きよめぬの','Cleaning cloth'],label:['インク汚れを解除','インクよごれを おとす','Removes ink stain']},
 unbindRibbon:{name:['ほどき紐','ほどきひも','Release ribbon'],label:['譜縛を解除','ふばくを ほどく','Removes binding']},
 toneWafer:{name:['澄音の小片','すみねの こへん','Clear-tone wafer'],label:['沈音を解除','ちんおんを とく','Removes hush']},
 berryTart:{name:['朱実のタルト','あかみの タルト','Red berry tart'],label:['体力を2つ回復','たいりょくを 2つ かいふく','Restores two hearts']},
} as const satisfies Record<string,{name:Copy;label:Copy}>;
export const SCORE_ABILITIES={
 leap:['二段跳び','にだんとび','Double jump'],
 wallKick:['壁蹴り','かべけり','Wall kick'],
 phaseDash:['すり抜け','すりぬけ','Phase dash'],
 frostStep:['氷歩き','こおりあるき','Ice tread'],
} as const satisfies Record<string,Copy>;
export type ToolId=keyof typeof SCORE_TOOLS;
export type ItemId=keyof typeof SCORE_ITEMS;
export type OptionalAbility=keyof typeof SCORE_ABILITIES;
export type ToolHand='left'|'right';
/** Optional score tools have a support-hand spread or a main-hand reach.
 * Two-handed play is symmetric. The hero's signature weapon and techniques are untouched. */
export function scoreGrip(tool:ToolId,hand:ToolHand){
 const baseWidth=tool==='reboundFan'?9:3;
 if(SCORE_TOOLS[tool].hands===2)return {range:SCORE_TOOLS[tool].range,spread:baseWidth,forward:14,height:17};
 return hand==='left'
  ?{range:Math.round(SCORE_TOOLS[tool].range*.83),spread:baseWidth+5,forward:11,height:21}
  :{range:Math.round(SCORE_TOOLS[tool].range*1.1),spread:baseWidth,forward:16,height:17};
}
export type ScorePack={
  owned:ToolId[];hands:Record<ToolHand,ToolId|null>;sheets:Record<ToolId,number>;items:Record<ItemId,number>;disabled:OptionalAbility[];
};
export type ScorePackHolder={scorePack?:ScorePack} & Partial<Record<OptionalAbility,boolean>>;
const toolIds=Object.keys(SCORE_TOOLS) as ToolId[],itemIds=Object.keys(SCORE_ITEMS) as ItemId[],abilityIds=Object.keys(SCORE_ABILITIES) as OptionalAbility[];
export const isTool=(value:unknown):value is ToolId=>typeof value==='string'&&Object.hasOwn(SCORE_TOOLS,value);
export const isPackItem=(value:unknown):value is ItemId=>typeof value==='string'&&Object.hasOwn(SCORE_ITEMS,value);
const limit=(v:unknown,max:number)=>typeof v==='number'&&Number.isInteger(v)?Math.min(max,Math.max(0,v)):0;
export const emptyScorePack=():ScorePack=>({owned:[],hands:{left:null,right:null},sheets:{prismQuill:0,reboundFan:0,restLyre:0},
 items:{inkCloth:0,unbindRibbon:0,toneWafer:0,berryTart:0},disabled:[]});
export function restoreScorePack(raw:unknown):ScorePack {
 const pack=emptyScorePack();if(!raw||typeof raw!=='object')return pack;
 const v=raw as Partial<ScorePack>;
 if(Array.isArray(v.owned))pack.owned=toolIds.filter(id=>v.owned!.includes(id));
 for(const id of pack.owned)pack.sheets[id]=limit(v.sheets?.[id],SCORE_TOOLS[id].capacity);
 for(const id of itemIds)pack.items[id]=limit(v.items?.[id],3);
 for(const side of ['left','right'] as const){
  const id=v.hands?.[side];if(isTool(id)&&pack.owned.includes(id))pack.hands[side]=id;
 }
 if(pack.hands.right&&SCORE_TOOLS[pack.hands.right].hands===2){pack.hands.left=pack.hands.right;pack.hands.right=null;}
 if(pack.hands.left&&SCORE_TOOLS[pack.hands.left].hands===2)pack.hands.right=null;
 if(pack.hands.left===pack.hands.right)pack.hands.right=null;
 if(Array.isArray(v.disabled))pack.disabled=abilityIds.filter(id=>v.disabled!.includes(id));
 return pack;
}
export const scorePackOf=(p:ScorePackHolder):ScorePack=>p.scorePack??(p.scorePack=emptyScorePack());
export const scoreToolIn=(p:ScorePackHolder,hand:ToolHand)=>p.scorePack?.hands[hand]??null;
export const abilityActive=(p:ScorePackHolder,id:OptionalAbility)=>!!p[id]&&!p.scorePack?.disabled.includes(id);
export function previewScoreEquip(p:ScorePackHolder,hand:ToolHand,id:ToolId|null){
 const pack=p.scorePack??emptyScorePack(),next={...pack.hands};
 if(id&&!pack.owned.includes(id))return null;
 if(id&&SCORE_TOOLS[id].hands===2){next.left=id;next.right=null;}
 else {
  if(hand==='right'&&next.left&&SCORE_TOOLS[next.left].hands===2)next.left=null;
  const other=hand==='left'?'right':'left';if(id&&next[other]===id)next[other]=null;
  next[hand]=id;
 }
 return {next,removed:[...new Set(Object.values(pack.hands).filter((old):old is ToolId=>!!old&&!Object.values(next).includes(old)))]};
}
export function equipScoreTool(p:ScorePackHolder,hand:ToolHand,id:ToolId|null,replace=false){
 const offer=previewScoreEquip(p,hand,id);
 if(!offer||offer.removed.length&&!replace||Object.keys(offer.next).every(k=>offer.next[k as ToolHand]===scorePackOf(p).hands[k as ToolHand]))return false;
 scorePackOf(p).hands=offer.next;return true;
}
export function toggleScoreAbility(p:ScorePackHolder,id:OptionalAbility,enable:boolean,atSafeShelf:boolean){
 if(!abilityIds.includes(id)||!p[id]||!enable&&!atSafeShelf)return false;
 const v=scorePackOf(p),had=v.disabled.includes(id);
 if(enable===!had)return false;
 v.disabled=enable?v.disabled.filter(a=>a!==id):[...v.disabled,id];return true;
}

const SUPPLIES=[
 {room:'library',x:487,y:600,tools:['prismQuill','reboundFan'],sheets:['prismQuill','reboundFan'],items:['inkCloth','berryTart']},
 {room:'resonanceWalk',x:507,y:344,tools:['restLyre'],sheets:['prismQuill','reboundFan','restLyre'],items:['inkCloth','unbindRibbon','toneWafer','berryTart']},
 {room:'teaLanternCourt',x:920,y:560,tools:[],sheets:['prismQuill','reboundFan','restLyre'],items:['inkCloth','unbindRibbon','toneWafer','berryTart']},
] as const satisfies readonly (Point&{room:string;tools:readonly ToolId[];sheets:readonly ToolId[];items:readonly ItemId[]})[];
export const scoreSupplyIn=(room:string)=>SUPPLIES.find(s=>s.room===room);
export const scoreSupplyAt=(room:string,at:Point)=>SUPPLIES.find(s=>s.room===room&&Math.abs(at.x-s.x)<=30&&Math.abs(at.y-s.y)<=30);
export function collectScoreSupply(p:ScorePackHolder,room:string,at:Point){
 const shelf=scoreSupplyAt(room,at);if(!shelf)return false;
 const pack=scorePackOf(p);let changed=false;
 for(const id of shelf.tools)if(!pack.owned.includes(id)){pack.owned.push(id);changed=true;}
 for(const id of shelf.sheets)if(pack.owned.includes(id)&&pack.sheets[id]<SCORE_TOOLS[id].capacity){pack.sheets[id]=SCORE_TOOLS[id].capacity;changed=true;}
 for(const id of shelf.items)if(pack.items[id]<2){pack.items[id]=2;changed=true;}
 return changed;
}
