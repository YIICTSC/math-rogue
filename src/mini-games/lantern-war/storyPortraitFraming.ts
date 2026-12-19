import METRICS from './storyPortraitMeasurements.json';
import type {Line} from './types';

export type StoryPortraitSource='shared'|'voyage'|'vacation';
type Samples=readonly (readonly number[])[];
const measurements=METRICS as Readonly<Record<StoryPortraitSource,Readonly<Record<string,Samples>>>>;
const compactStance:Readonly<Record<string,number>>={"nagi":8,"mio":12,"sena":16};
const sharedZoom:Readonly<Record<string,number>>={"dungeons2-aurene":1.14,"magic-mirai":1.11,"dungeons2-orion":1.05,"high-school-mage":1.05,"high-school-bard":1.04};
const shortBusts=new Set(["dungeons2-aurene","magic-mirai","magic-hiyori","dungeons2-flora","dungeons2-noctia","high-school-mage","dungeons2-orion","magic-madoka","high-school-caretaker","high-school-bard","nagi","mio","sena","dungeons2-celis","magic-koharu","dungeons2-ignis","magic-akari"]);
const vacationZoom:Readonly<Record<string,number>>={"magic-riku":1.16,"magic-leon":1.13,"magic-ren":1.11,"magic-yamato":1.1,"magic-elliot":1.055,"high-school-warrior":1.045,"magic-akari":1.04,"magic-soma":1.04};
const voyageFrame: Readonly<Record<string,{scale:number;y:number}>> = {
 'end-vesper':{scale:.87,y:18},'end-sable':{scale:.87,y:23},
 'end-hikari':{scale:.83,y:22},'end-ren':{scale:.89,y:20},
};

export function storyPortraitMeasurement(source:StoryPortraitSource,id:string,frame:number){
 return measurements[source][id]?.[frame];
}

/** Always keep original proportions and use the same zoom for all expressions. The
 * per-expression crop only feathers the edge of already cropped upper-body art.
 */
export function conversationPortraitFrame(source:StoryPortraitSource,id:string,frame:number,story:boolean){
 const measurement=storyPortraitMeasurement(source,id,frame);
 const frameSet=measurements[source][id];
 const average=frameSet?frameSet.reduce((n,f)=>n+f[3],0)/frameSet.length:224;
 const scale=story&&source==='shared'?(sharedZoom[id]??1):story&&source==='vacation'?(vacationZoom[id]??1):1;
 // Center the face rather than the whole silhouette (hat/long hair/accessory can
 // otherwise leave the visible face near the edge of a phone screen).
 const anchorX=story&&source==='vacation'?224+(average-224)*.36:224;
 const offX=story&&source==='vacation'?224+(average-224)*.36-average:0;
 const zoom=scale!==1||offX!==0?`translate(${anchorX} 32) scale(${scale}) translate(${-(anchorX-offX)} -32)`:undefined;
 const {scale:voyageScale,y}=(story?source==='voyage'&&voyageFrame[id]||undefined:undefined)??{scale:.75,y:28};
 const width=448*voyageScale,height=704*voyageScale;
 const inner=source==='voyage'?{x:(448-width)/2,y,width,height}:{width:448,height:704};
 // Generic short half-body exports leave a hard horizontal edge. The fade follows
 // that edge but never alters a face, nor the dimensions of the rendered image.
 const compact=story&&source==='shared'&&shortBusts.has(id)&&measurement?
  {stance:compactStance[id]??0,fadeEnd:Math.round((32+(measurement[1]-32)*scale)/704*1000)/10}:undefined;
 return {zoom,inner,compact};
}

type SpeakerInput={hero:string;line:Line;lines:readonly Line[];support?:{a:string;b:string};guest?:string};
export function selectStoryPortraitActors({hero,line,lines,support,guest}:SpeakerInput,known:ReadonlySet<string>){
 const available=(id?:string)=>id&&known.has(id)?id:undefined;
 const speaker=line.who==='$hero'?hero:line.who;
 const left=available(line.cast?.[0])??available(support?.a)??hero;
 const right=available(line.cast?.[1])??available(guest)??available(support?.b)??available(speaker===hero?undefined:speaker)
  ??lines.map(l=>available(l.who)).find(id=>id&&id!==left)??'high-school-warrior';
 return {left,right,speaker};
}
