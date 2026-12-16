/** Omitted on existing saves so their already-available tools and layouts stay usable. */
export type ConstructionTutorial=Readonly<{version:1;completed:0|1|2|3|4;accepted?:true}>;
export const newConstructionTutorial=():ConstructionTutorial=>({version:1,completed:0});

export function parseConstructionTutorial(raw:unknown):ConstructionTutorial|undefined {
 if(!raw||typeof raw!=='object'||Array.isArray(raw))return;
 const v=raw as Record<string,unknown>;
 if(v.version!==1||typeof v.completed!=='number'||!Number.isInteger(v.completed)||v.completed<0||v.completed>4||
   Object.keys(v).some(k=>k!=='version'&&k!=='completed'&&k!=='accepted')||
   (Object.hasOwn(v,'accepted')&&(v.accepted!==true||v.completed===4)))return;
 return {version:1,completed:v.completed as ConstructionTutorial['completed'],...(v.accepted===true?{accepted:true as const}:{})};
}
export const sameConstructionTutorial=(a?:ConstructionTutorial,b?:ConstructionTutorial)=>
 a===b||Boolean(a&&b&&a.completed===b.completed&&a.accepted===b.accepted);

export const CONSTRUCTION_TUTORIAL_RESIDENTS=['mameta','yuzuha','komugi','shion'] as const;
export const CONSTRUCTION_TOOL_LEVEL={paths:1,bridges:2,outdoor:2,ponds:3,channel:3,highlands:4,terrainPlan:4} as const;
export type ConstructionTool=keyof typeof CONSTRUCTION_TOOL_LEVEL;
export const islandConstructionToolUnlocked=(tutorial:ConstructionTutorial|undefined,tool:ConstructionTool)=>
 !tutorial||tutorial.completed>=CONSTRUCTION_TOOL_LEVEL[tool];
