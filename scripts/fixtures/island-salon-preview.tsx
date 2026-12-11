import React,{useState} from 'react';
import {createRoot} from 'react-dom/client';
import {IslandSalon} from '../../src/mini-games/gakuro-island/IslandSalon';
import {createIslandWithFacilityPlan,getIslandForState,canWalk,readIslandSave,writeIslandSave,type IslandState} from '../../src/mini-games/gakuro-island/engine';
import {constructionChoice,listConstructionParcels,prepareFacilityConstruction} from '../../src/mini-games/gakuro-island/islandFacilityConstructionActions';
import {DISH_IDS} from '../../src/mini-games/gakuro-island/farmCatalog';
import {confirmSalon} from '../../src/mini-games/gakuro-island/islandSalonActions';
import {SALON} from '../../src/mini-games/gakuro-island/islandSalonData';
import '../../src/mini-games/gakuro-island/island.css';

const slot='salon-preview-fixture';
const locale=new URLSearchParams(location.search).get('lang')==='en'?1:0;
function fresh():IslandState{
 const state=createIslandWithFacilityPlan({seed:'ribbon-river',mode:'real',name:'Salon Test Island',playerName:'Tester',avatar:'magic-minato'},new Date(2026,11,3,11).valueOf());
 const world=getIslandForState(state),hall=world.entities.find(v=>v.id==='hall')!;
 const {x,z}=world.tiles.find(p=>canWalk(world,p)&&Math.abs(p.x-hall.x)+Math.abs(p.z-hall.z)===1)!;
 const ready={...state,position:{x,z},coins:100,gathered:Object.fromEntries(world.entities.filter(v=>v.item).slice(0,6).map(v=>[v.id,1])),recipeJournal:{version:1 as const,made:DISH_IDS.slice(0,6)}};
 const s=listConstructionParcels(ready,SALON).map(({lot})=>prepareFacilityConstruction(ready,constructionChoice(ready,SALON,lot))).find(v=>v.code==='built');
 if(!s?.next||!s.door)throw Error('Unable to prepare real salon entrance');
 return {...s.next,position:s.door};
}
function Demo(){
 const [state,set]=useState(()=>{const raw=localStorage.getItem(slot);return raw&&readIslandSave(raw)||fresh();});
 return <div className="island-sheet gakuro-island" style={{position:'fixed',inset:0}} data-island-phase="field">
  <IslandSalon state={state} lang={locale} paused={false} sound={false} onSave={(p,k,v)=>{
   const r=confirmSalon(state,p,k,v);if(r.next)try{localStorage.setItem(slot,writeIslandSave(r.next));set(r.next);}catch{return 'save-failed';}
   return r.code;
  }}/>
 </div>;
}
createRoot(document.querySelector('#root')!).render(<Demo/>);
