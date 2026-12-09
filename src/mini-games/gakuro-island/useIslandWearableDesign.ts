import {useEffect,useState} from 'react';
import type {DesignIdentity} from './islandDesignCanvasData';
import {loadWearableDesigns,wearableKey,WEARABLE_EVENT,type WearableDesigns} from './islandWearableDesignData';
const EMPTY:WearableDesigns=Object.freeze({patterns:Object.freeze({}),umbrellaOpen:false});
function read(identity:DesignIdentity){
 try{return loadWearableDesigns(window.localStorage,identity).designs;}catch{return EMPTY;}
}
export function useWearableDesign(identity:DesignIdentity){
 const {mode,seed,createdAt}=identity,key=wearableKey(identity);
 const [state,setState]=useState(()=>({key,designs:read(identity)}));
 useEffect(()=>{
  const update=()=>setState({key,designs:read({mode,seed,createdAt})});
  const changed=(e:StorageEvent)=>{if(e.key===key||e.key===null)update();};
  window.addEventListener(WEARABLE_EVENT,update);window.addEventListener('storage',changed);
  update();
  return()=>{window.removeEventListener(WEARABLE_EVENT,update);window.removeEventListener('storage',changed);};
 },[key,mode,seed,createdAt]);
 return state.key===key?state.designs:EMPTY;
}
