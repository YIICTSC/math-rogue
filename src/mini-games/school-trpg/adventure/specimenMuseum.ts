import {GOODS,FOES,type Text} from './content';
import {CANOPY_HABITATS,canopyHarvestPlan,REGION_DEFS,REGION_IDS,type RegionId} from './expeditionRegions';
import {advance,awardExperience,awardInspiration,note,spendGoods,type Action,type Adventure} from './state';
import {townAt,type Address} from './world';

export const SPECIMENS={
 ore:['鉱石標本','Mineral sample','こうせき ひょうほん'],
 timber:['木材標本','Wood sample','もくざい ひょうほん'],
 herb:['薬草標本','Herb specimen','やくそう ひょうほん'],
 seed:['種子標本','Seed specimen','しゅし ひょうほん'],
 grain:['穀物標本','Grain specimen','こくもつ ひょうほん'],
 fish:['魚類標本','Fish specimen','ぎょるい ひょうほん'],
 berry:['木苺標本','Berry specimen','きいちご ひょうほん'],
 relic:['遺物標本','Relic specimen','いぶつ ひょうほん'],
} satisfies Record<string,Text>;
export type SpecimenId=keyof typeof SPECIMENS;
export const SPECIMEN_IDS=Object.keys(SPECIMENS) as SpecimenId[];
export type SpecimenProof={place:Address;at:number;kind:'field'|'region'|'landmark';region?:RegionId;canopy?:{cell:number;quantity:number}};
export type ExhibitMode='grant'|'research';
export type Exhibit={at:number;mode:ExhibitMode;comparison?:number};
export type SpecimenMuseum={samples:Partial<Record<SpecimenId,SpecimenProof>>;exhibits:Partial<Record<SpecimenId,Exhibit>>};
export type MuseumAction={type:'museum-exhibit';id:SpecimenId;mode:ExhibitMode;revision:number};
const picked=(o:unknown):o is Record<string,unknown>=>!!o&&typeof o==='object'&&!Array.isArray(o);
const bounded=(n:unknown,time:number)=>Number.isSafeInteger(n)&&Number(n)>=0&&Number(n)<=time;
const exact=(o:Record<string,unknown>,keys:readonly string[])=>Object.keys(o).every(k=>keys.includes(k));
export const museumEligible=(s:Adventure)=>s.character.calling==='scholar';
export function validMuseum(book:unknown,time:number,validAddress:(a:Address)=>boolean,studied:readonly number[]):book is SpecimenMuseum{
 if(!picked(book)||!exact(book,['samples','exhibits'])||!picked(book.samples)||!picked(book.exhibits))return false;
 for(const [id,v] of Object.entries(book.samples)){
  if(!Object.hasOwn(SPECIMENS,id)||!picked(v)||!exact(v,['place','at','kind','region','canopy'])||!v.place||!validAddress(v.place as Address)||!bounded(v.at,time)||!['field','region','landmark'].includes(String(v.kind)))return false;
  if(v.kind==='region'){
    if(!REGION_IDS.includes(v.region as RegionId))return false;
    if(v.region==='canopy'){
      // A seasonal habitat is not a static one-good deposit. Recompute its
      // legal yield at the actual collection hour and origin, not at load time.
      if(!picked(v.canopy)||!exact(v.canopy,['cell','quantity'])||!Number.isSafeInteger(v.canopy.cell)||!Object.hasOwn(CANOPY_HABITATS,Number(v.canopy.cell))||!Number.isSafeInteger(v.canopy.quantity)||Number(v.at)<1||!['grove','sky'].includes(townAt(v.place as Address).biome))return false;
      const plan=canopyHarvestPlan({location:v.place as Address},Number(v.canopy.cell),Number(v.at)-1);
      if(!plan||plan.reason||plan.good!==id||plan.quantity<1||plan.quantity!==v.canopy.quantity)return false;
    }else if(v.canopy!==undefined||REGION_DEFS[v.region as RegionId].good!==id)return false;
  }else if(v.region!==undefined||v.canopy!==undefined)return false;
 }
 for(const [id,v] of Object.entries(book.exhibits)){
  const sample=book.samples[id];
  if(!Object.hasOwn(SPECIMENS,id)||!picked(v)||!exact(v,['at','mode','comparison'])||!picked(sample)||!bounded(v.at,time)||Number(v.at)<Number(sample.at)||!['grant','research'].includes(String(v.mode)))return false;
  if(v.mode==='research'){if(!Number.isSafeInteger(v.comparison)||!studied.includes(Number(v.comparison)))return false;}
  else if(v.comparison!==undefined)return false;
 }
 return true;
}
// Called only by the successful adventure reducer. A purchase/craft/gift or
// starter bag cannot mint provenance. The first actual field acquisition is
// retained even if the ordinary material is subsequently spent or sold.
export function observeMuseumSample(before:Adventure,next:Adventure,action:Action){
 if(!museumEligible(next)||next.defeats>before.defeats||next.fallenAt!==null)return;
 const region=action.type==='region-gather'?before.regionExpedition?.kind:undefined;
 const habitat=region==='canopy'?before.regionExpedition?.cell:undefined;
 const canopyPlan=habitat===undefined?undefined:canopyHarvestPlan(before,habitat,before.time);
 if(region==='canopy'&&(!canopyPlan||canopyPlan.reason||canopyPlan.quantity<=0||next.time!==before.time+1))return;
 const field=(action.type==='life'&&['gather','forage','fish'].includes(action.activity))||(action.type==='ecology'&&action.choice==='harvest')||action.type==='subregion-harvest'||(action.type==='rare-harvest'&&['careful','full'].includes(action.choice));
 const landmark=action.type==='life'&&action.activity==='survey'||action.type==='landmark'&&action.operation==='supplies';
 if(!region&&!field&&!landmark)return;
 for(const id of SPECIMEN_IDS){
  if(next.goods[id]<=before.goods[id]||next.journey.museum?.samples[id])continue;
  // Region sampling has an explicit resource. Never attribute unrelated
  // state deltas to a regional deposit.
  if(region){
    const resource=region==='canopy'?canopyPlan!:REGION_DEFS[region];
    if(resource.good!==id||next.goods[id]-before.goods[id]!==resource.quantity)continue;
  }
  const book=next.journey.museum??={samples:{},exhibits:{}};
  book.samples[id]={place:{...before.location},at:next.time,kind:region?'region':landmark?'landmark':'field',...(region?{region}:{}),...(habitat!==undefined&&canopyPlan?{canopy:{cell:habitat,quantity:canopyPlan.quantity}}:{})};
  note(next,[SPECIMENS[id][0]+'の産地を記録した。','Recorded the provenance of '+SPECIMENS[id][1]+'.',(SPECIMENS[id][2]??SPECIMENS[id][0])+'の さんちを きろくした。'],'good');
 }
}
export const grantValue=(id:SpecimenId)=>Math.min(8,Math.ceil(GOODS[id].price*0.75)+2);
export function specimenComparison(s:Adventure,id:SpecimenId){
 const studied=s.journey.combatResearch?.insight??[],sample=s.journey.museum?.samples[id];
 const biome=sample&&townAt(sample.place).biome;
 return studied.find(index=>FOES[index]?.theme===biome)??studied[0];
}
export function canExhibit(s:Adventure,id:SpecimenId,mode:ExhibitMode){
 return Object.hasOwn(SPECIMENS,id)&&['grant','research'].includes(mode)&&museumEligible(s)&&!s.delve&&!s.surfaceTrip&&!s.regionExpedition&&!s.landmarkTrail&&!s.ecologyTrail&&!s.travelerTrail&&!s.shelterTrail&&
  Boolean(s.journey.museum?.samples[id])&&!s.journey.museum?.exhibits[id]&&s.goods[id]>=1&&(mode==='grant'||specimenComparison(s,id)!==undefined);
}
export function exhibitSpecimen(s:Adventure,a:MuseumAction){
 if(a.revision!==s.revision||!canExhibit(s,a.id,a.mode))return false;
 const comparison=a.mode==='research'?specimenComparison(s,a.id):undefined;
 if(!spendGoods(s,{[a.id]:1}))return false;
 advance(s,2);
 const info=s.journey.museum!;
 info.exhibits[a.id]={at:s.time,mode:a.mode,...(comparison!==undefined?{comparison}:{})};
 if(a.mode==='grant'){
  const gold=grantValue(a.id);s.gold+=gold;
  note(s,[SPECIMENS[a.id][0]+'を展示。奨励金+'+gold+'G。','Exhibited '+SPECIMENS[a.id][1]+'. Grant +'+gold+'G.',(SPECIMENS[a.id][2]??SPECIMENS[a.id][0])+'を てんじ。'+gold+'Gを もらった。'],'good');
 }else{
  const before=s.inspiration;awardInspiration(s);awardExperience(s,3);const gain=s.inspiration-before;
  note(s,[SPECIMENS[a.id][0]+'と'+FOES[comparison!].name[0]+'を比較。ひらめき+'+gain+'、経験値+3。','Compared '+SPECIMENS[a.id][1]+' with '+FOES[comparison!].name[1]+'. Inspiration +'+gain+', XP +3.',(SPECIMENS[a.id][2]??SPECIMENS[a.id][0])+'を まものの きろくと くらべた。ひらめき+'+gain+'、けいけんち+3。'],'good');
 }
 return true;
}
