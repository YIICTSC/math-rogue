import type {VectorShape} from './vectorAtlas';
type Tags=VectorShape['tags'];
const word=(value:unknown)=>String(value??'').toLowerCase();
const clamp=(x:number)=>Math.max(0,Math.min(1,x));

type MetricFootprint={width:number;depth:number;area:number};

/** A residential-sized unclassified footprint may be a house. Infer
 * only its rough envelope; mapped heights, levels and roofs still win. */
export function earthHumanBuildingEnvelope(tags:Tags,style:number,height:number,baseOffset:number,requestedRoof:number,footprint?:MetricFootprint){
 const use=word(tags.building);
 const identity=[use,tags.amenity,tags.shop,tags.office].map(word).join(' ');
 const home=/house|detached|semidetached|bungalow|cabin|cottage|farm(?: |$)/.test(identity);
 const outbuilding=/garage|shed|hut|carport|bunker|toilets/.test(identity);
 const styleHeight=[3,2.8,3.5,2.9,4.3,3.55,3.3,3][style]??3;
 const levels=Number(tags['building:levels']);
 const min=footprint?Math.min(footprint.width,footprint.depth):0;
 const max=footprint?Math.max(footprint.width,footprint.depth):0;
 const area=footprint?.area??0;
 const unknownResidence=style!==2&&style!==4&&style!==5&&style!==6&&['','yes','building','residential'].includes(use)&&
   ![tags.amenity,tags.shop,tags.office].some(value=>value&&value!=='no')&&min>=4&&max<=28&&max/min<=3.6&&area>=30&&area<=230;
 const residence=!outbuilding&&(home||unknownResidence);
 const defaultLevels=outbuilding||/bungalow|cabin|cottage/.test(identity)?1:
   residence?(footprint&&area<45?1:2):style===2?2:style===3||style===5?3:1;
 const floorCount=levels>0&&levels<=250?levels:defaultLevels;
 const floorHeight=outbuilding?2.5:residence?2.8:styleHeight;
 const explicitShape=word(tags['roof:shape']);
 const shape=explicitShape||((residence||style===6||style===7)?'gabled':'flat');
 const pitched=['gabled','hipped','pyramidal','skillion'].includes(shape);
 const known=height>0?height-Math.max(0,baseOffset):NaN;
 const pitch=pitched?(requestedRoof>0?requestedRoof:known>0?Math.min(2,known/4):outbuilding?.6:1.3):0;
 return {total:Math.max(2,Math.round(known>0?known:floorCount*floorHeight+pitch)), shape, pitch};
}

/** Height is the total envelope, not the wall height. Roof shape changes the profile within it. */
export function earthRoofProfile(tags:Tags,style:number,total:number,requested:number,fx:number,fz:number,wide:boolean,light:boolean){
 const shape=word(tags['roof:shape'])||([1,6,7].includes(style)?'gabled':'flat');
 if(light||!['gabled','hipped','pyramidal','skillion'].includes(shape)||total<=2)return total;
 const pitch=Math.min(total-2,12,Math.max(1,Number.isFinite(requested)&&requested>0?requested:Math.min(4,total/3)));
 const ux=clamp(fx),uz=clamp(fz),cross=wide?uz:ux,along=wide?ux:uz;
 const ridge=1-Math.abs(2*cross-1);
 const factor=shape==='skillion'?cross:shape==='pyramidal'?Math.min(ridge,1-Math.abs(2*along-1)):
   shape==='hipped'?Math.min(ridge,Math.min(1,4*Math.min(along,1-along))):ridge;
 return Math.max(2,Math.min(total,Math.round(total-pitch+pitch*factor)));
}

/** Signed side uses the OSM way direction. Do not invent a sidewalk from sidewalk=no. */
export function earthRoadDetail(tags:Tags,width:number,distance:number,side:number,along:number){
 const highway=word(tags.highway),sidewalk=word(tags.sidewalk);
 // X is east and Z is south, so positive cross-product means right of travel.
 const left=side<0,right=side>0;
 const allowed=sidewalk==='yes'||sidewalk==='both'||left&&sidewalk==='left'||right&&sidewalk==='right'||
   left&&word(tags['sidewalk:left'])==='yes'||
   right&&word(tags['sidewalk:right'])==='yes';
 if(allowed&&width/2-distance<=1&&width>=4)return 'footpath' as const;
 const lanes=Number(tags.lanes);
 const oneway=['yes','1','-1','true'].includes(word(tags.oneway));
 const motor=/^(motorway|trunk|primary|secondary|tertiary|residential|unclassified)(?:_link)?$/.test(highway);
 if(!motor||width<5||word(tags.markings)==='no'||lanes===1||oneway&&!(lanes>1))return 'road' as const;
 const count=Number.isInteger(lanes)&&lanes>=2&&lanes<=8?lanes:2;
 // Distances are measured across the centreline. Lane stripes are world-aligned dashed markings.
 const cross=side<0?-distance:distance;
 for(let i=1;i<count;i++)if(Math.abs(cross-(-width/2+width*i/count))<.48&&((Math.floor(along)%7+7)%7)<3)return 'marking' as const;
 return 'road' as const;
}

/** Grid supercover for a segment, clipped by querying only the current chunk's cells.
 * A corner crossing retains side cells in either traversal direction.
 * Unlike a distance-only raster, this retains a cardinal connection on diagonal railways. */
export function railTouchesCell(a:{x:number;z:number},b:{x:number;z:number},x:number,z:number){
 const dx=b.x-a.x,dz=b.z-a.z;
 if(dx===0&&dz===0)return Math.floor(a.x)===x&&Math.floor(a.z)===z;
 let lo=0,hi=1;
 for(const [start,delta,min] of [[a.x,dx,x],[a.z,dz,z]]){
  if(delta===0){if(start<min||start>=min+1)return false;continue;}
  const t0=(min-start)/delta,t1=(min+1-start)/delta;
  lo=Math.max(lo,Math.min(t0,t1));hi=Math.min(hi,Math.max(t0,t1));
  if(lo>hi+1e-10)return false;
 }
 // Include both side cells at exact corners; the existing railway graph can traverse either.
 return lo<=hi+1e-10;
}
