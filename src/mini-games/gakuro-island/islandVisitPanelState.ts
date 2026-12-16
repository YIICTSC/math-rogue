import type {CottageCommand,CottageView} from './islandVisitCottages';
import type {IslandVisitPreview,IslandVisitTerrain} from './islandVisitPreview';
import {readIslandVisitWire,type IslandVisitSeat,type IslandVisitCoopAction,type IslandVisitCoopView,type IslandVisitTreasureAction,type IslandVisitTreasureView,type IslandVisitBuildAction,type IslandVisitBuildView,type IslandVisitPondAction,type IslandVisitPondView,type IslandVisitFarmAction,type IslandVisitFarmView,type IslandVisitCookAction,type IslandVisitCookView} from './islandVisitWire';

/** UI-facing adapter contract; no network transport, player save, names, or recovery secrets. */
import type {VisitGiftAction,VisitGiftResult,VisitGiftSnapshot} from './islandVisitGiftProtocol';
export const VISIT_TERRAIN_COLORS={
 grass:'#88bd79',sand:'#ead19b',sea:'#6fa9c4',river:'#4b8eaf',bridge:'#ae805b',plaza:'#d2c3a3',path:'#d6ae83',
} as const satisfies Record<IslandVisitTerrain,string>;
export type VisitViewMap=IslandVisitPreview;
type LiveSession=Readonly<{expiresAt:number}>;
type VisitCoop=Readonly<{cottages?:CottageView;cooperative?:IslandVisitCoopView;treasure?:IslandVisitTreasureView;building?:IslandVisitBuildView;pond?:IslandVisitPondView;farm?:IslandVisitFarmView;cook?:IslandVisitCookView;gift?:{snapshot:VisitGiftSnapshot;outcome?:VisitGiftResult|'sending'}}>;
export type IslandVisitPanelSnapshot=
 | Readonly<{phase:'idle'|'opening'|'requesting'|'denied'|'ended'|'expired'}>
 | (LiveSession&VisitCoop&Readonly<{phase:'hosting';code:string;guests:readonly IslandVisitSeat[]}>)
 | (LiveSession&Readonly<{phase:'waiting'}>)
 | (LiveSession&VisitCoop&Readonly<{phase:'viewing';map:VisitViewMap}>)
 | (LiveSession&Readonly<{phase:'paused';role:'host'|'guest';canResume:boolean;reconnect?:'connecting'|'retry'}>);

export type IslandVisitPanelAdapter=Readonly<{
 /** Return the same immutable snapshot until it changes. No map while pending/paused/closed. */
 getSnapshot:()=>IslandVisitPanelSnapshot;
 subscribe:(notify:()=>void)=>()=>void;
 /** Adapter obtains explicit base geometry projection independently from this view. */
 open:(input:Readonly<{confirmed:true}>)=>void;
 request:(code:string)=>void;
 decide:(choice:'approve'|'decline'|'revoke',seat:number)=>void;
 /** Present only in the independent local exercise build. */
 cottages?:(command:CottageCommand)=>void;
 cooperate?:(action:IslandVisitCoopAction)=>void;
 treasure?:(action:IslandVisitTreasureAction)=>void;
 building?:(action:IslandVisitBuildAction)=>void;
 pond?:(action:IslandVisitPondAction)=>void;
 farm?:(action:IslandVisitFarmAction)=>void;
 cook?:(action:IslandVisitCookAction)=>void;
 gift?:(action:VisitGiftAction|'retry')=>void;
 /** Restarts a session from an adapter-held same-page credential, not a code alone. */
 resume:()=>void;
 /** Release/cancel any current session, discard credentials, map references and pending callbacks, then publish idle. Idempotent. */
 clear:()=>void;
}>;

export const ISLAND_VISIT_IDLE=Object.freeze({phase:'idle'} as const);
export const ISLAND_VISIT_EXPIRED=Object.freeze({phase:'expired'} as const);
export function currentIslandVisitPanelSnapshot(snapshot:IslandVisitPanelSnapshot,now:number):IslandVisitPanelSnapshot{
 if('expiresAt' in snapshot&&(!Number.isFinite(snapshot.expiresAt)||snapshot.expiresAt<=now))return ISLAND_VISIT_EXPIRED;
 return snapshot;
}

/** UI only consumes the documented terrain fields. Adapter must still authenticate/validate each message. */
export function islandVisitTerrainPaths(input:unknown){
 const map=readIslandVisitWire(input);
 if(!map)return null;
 const paths:Partial<Record<IslandVisitTerrain,string>>={};
 for(let i=0;i<map.terrain.length;i++){
  const tag=map.terrain[i];
  paths[tag]=(paths[tag]??'')+`M${i%map.width} ${Math.floor(i/map.width)}h1v1h-1z`;
 }
 return {map,paths};
}
