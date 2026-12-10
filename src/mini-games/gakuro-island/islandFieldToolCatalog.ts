export const FIELD_TOOL_WAVE_TWO={
 fieldRouteBoard:{names:['みちしるべ図板','Trail route board','みちしるべ ずばん'],price:43,cost:{wood:3,stone:1}},
 fieldLevel:{names:['高低差の水準器','Terrain spirit level','たかさの すいじゅんき'],price:34,cost:{wood:1,stone:2,shell:1}},
 fieldLoupe:{names:['採集ルーペ','Foraging loupe','さいしゅう ルーペ'],price:36,cost:{wood:1,stone:1,shell:2}},
 fieldCropLedger:{names:['作物の栽培札','Crop calendar stake','さくもつの さいばいふだ'],price:42,cost:{wood:3,shell:1}},
 fieldBinoculars:{names:['島歩きの双眼鏡','Island trail binoculars','しまあるきの そうがんきょう'],price:44,cost:{wood:2,stone:1,shell:2}},
 fieldAbacus:{names:['学習そろばん','Learning abacus','がくしゅう そろばん'],price:39,cost:{wood:3,stone:1,shell:1}},
} as const;
/** Portable field instruments. IDs stay stable in the ordinary inventory save. */
export const FIELD_TOOLS={
 fieldCompass:{names:['島のコンパス','Island compass','しまの コンパス'],price:24,cost:{wood:1,stone:2}},
 fieldTape:{names:['建設メジャー','Survey tape','けんせつ メジャー'],price:28,cost:{wood:2,shell:1}},
 fieldBarometer:{names:['お天気計','Weather meter','おてんきけい'],price:32,cost:{wood:2,stone:1,shell:1}},
 fieldSounder:{names:['水辺プローブ','Shoreline probe','みずべ プローブ'],price:29,cost:{wood:2,stone:1}},
 fieldSoilMeter:{names:['畑の水分計','Soil moisture meter','はたけの すいぶんけい'],price:35,cost:{wood:1,stone:2,shell:1}},
 ...FIELD_TOOL_WAVE_TWO,
} as const;
export type FieldToolId=keyof typeof FIELD_TOOLS;
export const FIELD_TOOL_IDS=Object.keys(FIELD_TOOLS) as FieldToolId[];
export const isFieldTool=(id:string):id is FieldToolId=>Object.hasOwn(FIELD_TOOLS,id);
export const FIELD_TOOL_ITEMS=Object.fromEntries(FIELD_TOOL_IDS.map(id=>[id,{name:FIELD_TOOLS[id].names[0],price:FIELD_TOOLS[id].price}])) as Record<FieldToolId,{name:string;price:number}>;
export const FIELD_TOOL_RECIPES=Object.fromEntries(FIELD_TOOL_IDS.map(id=>[id,{name:FIELD_TOOLS[id].names[0],cost:FIELD_TOOLS[id].cost,output:id}])) as {[K in FieldToolId]:{name:string;cost:typeof FIELD_TOOLS[K]['cost'];output:K}};
