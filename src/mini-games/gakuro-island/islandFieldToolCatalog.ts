/** Portable field instruments. IDs stay stable in the ordinary inventory save. */
export const FIELD_TOOLS={
 fieldCompass:{names:['島のコンパス','Island compass','しまの コンパス'],price:24,cost:{wood:1,stone:2}},
 fieldTape:{names:['建設メジャー','Survey tape','けんせつ メジャー'],price:28,cost:{wood:2,shell:1}},
 fieldBarometer:{names:['お天気計','Weather meter','おてんきけい'],price:32,cost:{wood:2,stone:1,shell:1}},
 fieldSounder:{names:['水辺プローブ','Shoreline probe','みずべ プローブ'],price:29,cost:{wood:2,stone:1}},
 fieldSoilMeter:{names:['畑の水分計','Soil moisture meter','はたけの すいぶんけい'],price:35,cost:{wood:1,stone:2,shell:1}},
} as const;
export type FieldToolId=keyof typeof FIELD_TOOLS;
export const FIELD_TOOL_IDS=Object.keys(FIELD_TOOLS) as FieldToolId[];
export const isFieldTool=(id:string):id is FieldToolId=>Object.hasOwn(FIELD_TOOLS,id);
export const FIELD_TOOL_ITEMS=Object.fromEntries(FIELD_TOOL_IDS.map(id=>[id,{name:FIELD_TOOLS[id].names[0],price:FIELD_TOOLS[id].price}])) as Record<FieldToolId,{name:string;price:number}>;
export const FIELD_TOOL_RECIPES=Object.fromEntries(FIELD_TOOL_IDS.map(id=>[id,{name:FIELD_TOOLS[id].names[0],cost:FIELD_TOOLS[id].cost,output:id}])) as {[K in FieldToolId]:{name:string;cost:typeof FIELD_TOOLS[K]['cost'];output:K}};
