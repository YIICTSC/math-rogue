import {MAP_WIDTH,MAP_HEIGHT} from '../worldDimensions';
/** Bounded local creative experiment; not the streamed global world. Data is frozen in its own save. */
export type EarthTerrain={version:1;regionId?:string;lat:number;lon:number;source:'standard'|'detail';baseElevation:number;heights:number[];features:number[];buildingHeights:number[]};
const N=MAP_WIDTH*MAP_HEIGHT;
export function earthRegionId(lat:number,lon:number){if(!Number.isFinite(lat)||Math.abs(lat)>85||!Number.isFinite(lon)||Math.abs(lon)>180)throw Error('Invalid region');return (Math.round(lat*1e7)/1e7).toFixed(7)+','+(Math.round(lon*1e7)/1e7).toFixed(7);}
export function validEarthTerrain(value:unknown):value is EarthTerrain{
 const v=value as EarthTerrain;
 return !!v&&v.version===1&&Number.isFinite(v.lat)&&Math.abs(v.lat)<=85&&Number.isFinite(v.lon)&&Math.abs(v.lon)<=180&&(v.regionId===undefined||v.regionId===earthRegionId(v.lat,v.lon))&&['standard','detail'].includes(v.source)&&Number.isInteger(v.baseElevation)&&Math.abs(v.baseElevation)<=10000&&Array.isArray(v.heights)&&v.heights.length===N&&v.heights.every(h=>Number.isInteger(h)&&h>=0&&h<=64)&&Array.isArray(v.features)&&v.features.length===N&&v.features.every(h=>Number.isInteger(h)&&h>=0&&h<=4)&&Array.isArray(v.buildingHeights)&&v.buildingHeights.length===N&&v.buildingHeights.every(h=>Number.isInteger(h)&&h>=0&&h<=48);
}
const index=(x:number,z:number)=>Number.isInteger(x)&&Number.isInteger(z)&&x>=0&&x<MAP_WIDTH&&z>=0&&z<MAP_HEIGHT?z*MAP_WIDTH+x:-1;
export function earthHeight(t:EarthTerrain,x:number,z:number){const i=index(x,z);return i<0?0:t.heights[i];}
export function earthBlock(t:EarthTerrain,x:number,y:number,z:number){
 const i=index(x,z);if(i<0)return null;
 const h=t.heights[i],f=t.features[i],roof=t.buildingHeights[i];
 if(y<=-18)return 'bedrock' as const;
 if(y<h)return y===h-1&&f===1?'stonebrick' as const:y===h-1&&f===2?'gravel' as const:y>=h-3?'dirt' as const:'stone' as const;
 if(roof>0&&y<h+roof&&(f===3||y===h+roof-1))return 'brick' as const;
 return null;
}
export function earthMapColor(t:EarthTerrain,x:number,z:number){const i=index(x,z);if(i<0)return '#314047';const f=t.features[i],h=t.heights[i];return f===3||f===4?'#b3957c':f===1?'#b5b4a5':f===2?'#8e8b86':`hsl(${112-h*.55} 30% ${38+h*.45}%)`;}
