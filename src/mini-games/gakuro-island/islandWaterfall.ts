import type {IslandPoint} from './engine';
export type IslandWaterfallView=Readonly<IslandPoint&{dx:number;dz:number}>;
export const sameWaterfallPoint=(a:IslandPoint|undefined|null,b:IslandPoint|undefined|null)=>
 !a&&!b||!!a&&!!b&&a.x===b.x&&a.z===b.z;

/** Store only an endpoint; flow direction is always derived from the channel. */
export function islandChannelWaterfall(channel:readonly IslandPoint[]|undefined,input:unknown):IslandWaterfallView|undefined{
 if(!channel||channel.length<2||!input||typeof input!=='object'||Array.isArray(input))return;
 const {x,z}=input as Partial<IslandPoint>;
 if(!Number.isSafeInteger(x)||!Number.isSafeInteger(z))return;
 const first=channel[0],last=channel[channel.length-1];
 const at=first.x===x&&first.z===z?0:last.x===x&&last.z===z?channel.length-1:-1;
 if(at<0)return;
 const point=channel[at],inside=channel[at===0?1:at-1];
 const dx=inside.x-point.x,dz=inside.z-point.z;
 if(Math.abs(dx)+Math.abs(dz)!==1)return;
 return {x:point.x,z:point.z,dx,dz};
}
export function normalizeIslandWaterfall(channel:readonly IslandPoint[]|undefined,input:unknown){
 const view=islandChannelWaterfall(channel,input);
 if(view)return Object.freeze({x:view.x,z:view.z});
}
