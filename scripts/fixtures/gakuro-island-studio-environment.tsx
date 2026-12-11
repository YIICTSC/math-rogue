import React from 'react';
import {createRoot} from 'react-dom/client';
import {IslandVacationVilla} from '../../src/mini-games/gakuro-island/IslandVacationVilla';
import {IslandClinic} from '../../src/mini-games/gakuro-island/IslandClinic';
import type {IslandState} from '../../src/mini-games/gakuro-island/engine';
import {newStudio,readStudio,saveStudio} from '../../src/mini-games/gakuro-island/islandDesignStudio.ts';

const params=new URLSearchParams(location.search);
const state={mode:'real',seed:'ribbon-river',createdAt:8110,avatar:params.get('hero')??'islander'} as IslandState;
const clinic=params.has('clinic'),job=clinic?'clinic':'yuzuha',old=readStudio(state,job),snow=params.has('snow');
const base=newStudio();
const plan={...base,finished:true,options:{...base.options,site:snow?2:1,wall:1,floor:1,light:2,season:snow?3:1,time:snow?2:1,weather:snow?2:1},pieces:clinic?{bed:16,lamp:7}:{flower:16,rug:7}};
if(!params.has('reload')&&!saveStudio(state,job,old.raw,plan))throw Error('Room plan fixture did not save');
const props={state,lang:0 as const,lowQuality:params.has('low'),paused:false};
createRoot(document.getElementById('root')!).render(clinic?<IslandClinic {...props}/>:<IslandVacationVilla allowAmbience id="facility-villa-yuzuha" {...props} onExit={()=>{}}/>);
