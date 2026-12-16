export const PATH_STYLES={
  stone:{names:['石畳','Stone paving','いしだたみ'],material:'stone',color:'#a4a9af'},
  wood:{names:['木の小道','Wood path','きの こみち'],material:'wood',color:'#ad7c53'},
  brick:{names:['赤レンガ','Red brick','あかレンガ'],material:'stone',color:'#c86d57'},
  dirt:{names:['土の小道','Dirt path','つちの こみち'],material:null,color:'#d3a373'},
  seaglass:{names:['海色ガラスの小道','Sea-glass path','うみいろガラスの こみち'],material:'stone',color:'#6aa7a4'},
  sproutMosaic:{names:['若葉モザイクの小道','Leaf mosaic path','わかばモザイクの こみち'],material:'stone',color:'#8da467'},
} as const;
export type PathStyle=keyof typeof PATH_STYLES;
export const PATH_STYLE_IDS=Object.keys(PATH_STYLES) as PathStyle[];
export const isPathStyle=(value:unknown):value is PathStyle=>typeof value==='string'&&Object.hasOwn(PATH_STYLES,value);
