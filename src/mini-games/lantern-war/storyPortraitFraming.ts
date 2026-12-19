import METRICS from './storyPortraitMeasurements.json';
import type {Line} from './types';

export type StoryPortraitSource='shared'|'voyage'|'vacation';
type Samples=readonly (readonly number[])[];
const measurements=METRICS as Readonly<Record<StoryPortraitSource,Readonly<Record<string,Samples>>>>;
const compactStance:Readonly<Record<string,number>>={"nagi":8,"mio":12,"sena":16};
const sharedZoom:Readonly<Record<string,number>>={"dungeons2-aurene":1.14,"magic-mirai":1.11,"dungeons2-orion":1.05,"high-school-mage":1.05,"high-school-bard":1.04};
const vacationZoom:Readonly<Record<string,number>>={"magic-riku":1.16,"magic-leon":1.13,"magic-ren":1.11,"magic-yamato":1.1,"magic-elliot":1.055,"high-school-warrior":1.045,"magic-akari":1.04,"magic-soma":1.04};
const voyageFrame: Readonly<Record<string,{scale:number;y:number}>> = {
 'end-vesper':{scale:.87,y:18},'end-sable':{scale:.87,y:23},
 'end-hikari':{scale:.83,y:22},'end-ren':{scale:.89,y:20},
};

export function storyPortraitMeasurement(source:StoryPortraitSource,id:string,frame:number){
 return measurements[source][id]?.[frame];
}

/** Keep the source proportions and the same framing across expressions. */
export function conversationPortraitFrame(source:StoryPortraitSource,id:string,story:boolean){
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
 const stance=story&&source==='shared'?compactStance[id]:undefined;
 // Project the first authored lower edge through the same framing as the art.
 // Use the minimum across expressions so smiling/rereading doesn't move the seam.
 const sourceBottom=story&&frameSet?.length?Math.min(...frameSet.map(sample=>sample[1])):undefined;
 const lowerEdge=sourceBottom===undefined?undefined:source==='voyage'?y+sourceBottom*voyageScale:32+(sourceBottom-32)*scale;
 return {zoom,inner,stance,lowerEdge};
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
