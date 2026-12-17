import {useEffect,useMemo,useRef,useState} from 'react';
import {IslandHostHousingRoomPanel} from './IslandHostHousingRoomPanel';
import {islandFieldStationWorld} from './islandFieldStations';
import {createIslandVisitPeerAdapter} from './islandVisitPeerTransport';
import {createIslandVisitHostPreview,type IslandVisitPreview} from './islandVisitPreview';
import {islandVisitNativeHousingSite} from './islandVisitNativeHousingSite';
import {canWalk,writeIslandSave,type IslandPoint,type IslandState} from './engine';
import {canStepOnIslandSurface} from './islandHighlandRamp';
import {createIslandLodgeTraversal} from './islandLodgeRuntimeSafety';
import {islandVisitSignalOptions} from './islandVisitSignalConfig';

type Props={lang:0|1|2;mode:'host'|'join';prepareHost:()=>IslandState|null;readHost:()=>IslandState|null;onClose:()=>void};
type Options=NonNullable<Parameters<typeof createIslandVisitPeerAdapter>[0]['options']>;
function project(state:IslandState){
 if(state.mode!=='real'||state.bambooExpedition.active||state.voyages?.active)return null;
 const {width,height,tiles}=islandFieldStationWorld(state);
 return createIslandVisitHostPreview({width,height,tiles:tiles.map(({x,z,terrain})=>({x,z,terrain}))},'whole');
}
function sameTerrain(a:IslandVisitPreview|null,b:IslandVisitPreview){
 return a!==null&&a.width===b.width&&a.height===b.height&&a.terrain.every((tile,index)=>tile===b.terrain[index]);
}
// Locally compare collision-affecting edits while this invitation is active.
 // Never put this signature or any native owner data on the wire.
function travelTopology(s:IslandState){
 return JSON.stringify([s.seed,s.homeSite,s.homeLevel,s.districtLayout,s.facilityConstruction,s.shopLayout,
  s.lodgeConstruction,s.outdoorFixtures,s.customBridges,s.customPaths,s.customPonds,s.customChannel,s.raisedTerrain,s.highlandRamp,
  Boolean(s.bambooExpedition.active),Boolean(s.voyages?.active)]);
}
export function createNativeIslandHousingAdapter({prepareHost,readHost,options,factory,db,changed}:Pick<Props,'prepareHost'|'readHost'>&{
 options:Options;factory?:Parameters<typeof createIslandVisitPeerAdapter>[0]['factory'];
 db:IDBFactory;changed?:NonNullable<Parameters<typeof createIslandVisitPeerAdapter>[0]['housing']>['changed'];
}){
 let generation:string|undefined,pendingSave:string|undefined;
 return createIslandVisitPeerAdapter({
  options,factory,cooperativeEnabled:false,
  project:()=>{
   const state=readHost();
   const preview=state?project(state):null;
   generation=undefined;
   pendingSave=state&&preview?writeIslandSave(state):undefined;
   return preview;
  },
  prepareLiveHost:()=>{
   // Begin enrollment only once the public signaling socket is connected.
   const current=readHost();
   if(!current||!pendingSave||writeIslandSave(current)!==pendingSave)return false;
   pendingSave=undefined;
   const state=prepareHost();
   generation=state?.cottageSaveGeneration;
   return Boolean(generation);
  },
  housing:{db,changed,fullMap:map=>{
   const expected=generation,base=readHost();
   if(!expected||base?.cottageSaveGeneration!==expected||!sameTerrain(project(base),map))return null;
   const topology=travelTopology(base);
   const world=islandFieldStationWorld(base);
   const lodge=base.lodgeConstruction?createIslandLodgeTraversal(base):undefined;
   const placed=new Set((base.outdoorFixtures??[]).map(p=>p.x+','+p.z));
   const walk=(p:IslandPoint)=>canWalk(world,p)&&!lodge?.blocks(p)&&!placed.has(p.x+','+p.z);
   return {generation:expected,spawn:world.spawn,step:(from:IslandPoint,to:IslandPoint)=>canStepOnIslandSurface(base,from,to,walk),active:()=>{const current=readHost();return current?.cottageSaveGeneration===expected&&travelTopology(current)===topology;},site:(x,z,others)=>{
    const live=readHost();
    // Native map edits/reset in another tab must invalidate placement for this invitation.
    if(live?.cottageSaveGeneration!==expected||!sameTerrain(project(live),map))return false;
    return islandVisitNativeHousingSite(live,others)(x,z);
   }};
  }},
 });
}

export default function IslandHostHousingEntry(props:Props){
 const live=useRef(props);live.current=props;
 const dialog=useRef<HTMLDialogElement>(null);
 const [housing,setHousing]=useState<{update:number;status?:string}>({update:0});
 const adapter=useMemo(()=>{
  const options=islandVisitSignalOptions(import.meta.env);
  if(!options)return null;
  try{return createNativeIslandHousingAdapter({prepareHost:()=>live.current.prepareHost(),readHost:()=>live.current.readHost(),
   options,db:window.indexedDB,changed:(view,status)=>setHousing(old=>({update:old.update+1,status:status??(view?old.status:undefined)}))});}catch{return null;}
 },[]);
 useEffect(()=>{
  const el=dialog.current;
  if(el&&!el.open)el.showModal();
  return()=>{adapter?.clear();if(el?.open)el.close();};
 },[adapter]);
 return <dialog ref={dialog} className="island-host-housing-entry" onCancel={event=>{event.preventDefault();props.onClose();}}>
  {adapter?<IslandHostHousingRoomPanel lang={props.lang} adapter={adapter} mode={props.mode} onClose={props.onClose} housingUpdate={housing.update} housingStatus={housing.status}/>
  :<div role="status"><p>{['この環境ではホスト通信に接続できません。','Host communication is unavailable here.','ここでは ホストと つうしんできないよ。'][props.lang]}</p><button type="button" onClick={props.onClose}>{['閉じる','Close','とじる'][props.lang]}</button></div>}
  <style>{'.island-host-housing-entry{box-sizing:border-box;width:min(760px,calc(100% - 22px));max-height:calc(100dvh - 22px);overflow:auto;overscroll-behavior:contain;padding:14px;border:2px solid #92c594;border-radius:14px;background:#f7ffef;color:#173523}.island-host-housing-entry::backdrop{background:#0a261abe}'}</style>
 </dialog>;
}
