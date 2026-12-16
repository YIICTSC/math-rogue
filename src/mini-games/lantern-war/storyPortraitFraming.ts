/** Framing in Story only. Values are in the existing 448×704 artwork coordinates.
 * Standard portraits are already normalized to the leads' head scale. The three
 * compact source images end at the bust, so preserve their slightly lower stance
 * without the previous large screen-dependent drop; feather the source cut.
 */
const COMPACT_STORY_PORTRAITS: Readonly<Record<string,{stance:number;fadeEnd:number}>> = {
 nagi:{stance:8,fadeEnd:58},mio:{stance:12,fadeEnd:53},sena:{stance:16,fadeEnd:48},
};
// The 4 warm-weather expressions of these actors were consistently below the
// protagonists' face scale. Use one bounded magnification per actor so a change
// in expression cannot cause a jump. Keep / do not shrink the larger portraits.
const VACATION_STORY_SCALE: Readonly<Record<string,number>> = {
 'magic-riku':1.16,'magic-leon':1.13,'magic-ren':1.11,'magic-yamato':1.10,'magic-elliot':1.055,
};
// The bespoke voyage atlas had a single 75% inset. Keep enough room for hats,
// armor, and weapons; move the head line back near the shared margin.
const VOYAGE_STORY_FRAME: Readonly<Record<string,{scale:number;y:number}>> = {
 'end-vesper':{scale:.87,y:18},'end-sable':{scale:.87,y:23},
 'end-hikari':{scale:.83,y:22},'end-ren':{scale:.89,y:20},
};
export const compactStoryPortrait=(id:string)=>COMPACT_STORY_PORTRAITS[id];
export const vacationStoryScale=(id:string)=>VACATION_STORY_SCALE[id]??1;
export function voyageStoryFrame(id:string,story:boolean){
 const {scale,y}=(story?VOYAGE_STORY_FRAME[id]:undefined)??{scale:.75,y:28};
 const width=448*scale,height=704*scale;
 return {x:(448-width)/2,y,width,height};
}
