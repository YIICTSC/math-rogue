export const GEOLOGY = {
 angular:{names:['角ばった岩のかけら','Angular rock chip','かどの ある いわの かけら'],where:['岩のそば','Beside a boulder','いわの そば'],
  features:['ごつごつした縁と、平らな面を探そう。','Look for sharp edges and flat faces.','ごつごつした ふちと、たいらな めんを さがそう。'],
  reasoning:['岩が割れてできたばかりのかけらには、鋭い角が残っていることがあります。','A fragment from a recently broken rock can have sharp corners.','われて すぐの いわの かけらには、とがった かどが のこることが あるよ。'],
  color:'#a89c85'},
 pebble:{names:['川の丸い小石','Rounded river pebble','かわの まるい こいし'],where:['川岸','Riverbank','かわぎし'],
  features:['指でなぞるつもりで、角が少ないことを確かめよう。','Trace the outline and look for the lack of sharp corners.','ふちを なぞる つもりで、とがった かどが すくないか みよう。'],
  reasoning:['川で運ばれる石は、ほかの石とぶつかったり、こすれたりして丸みを帯びることがあります。石の硬さや元の形も影響します。','Stones carried by rivers can round as they bump and rub against other stones. Hardness and original shape also matter.','かわを ながれる いしが、ぶつかったり こすれたりして まるくなることが あるよ。いしの かたさや もとの かたちも かんけいするよ。'],
  color:'#7e98a1'},
 sand:{names:['砂浜の砂つぶ','Beach sand grains','すなはまの すなつぶ'],where:['海に接した砂浜','Sandy shore beside the sea','うみに つづく すなはま'],
  features:['いくつもの小さな粒が集まっています。小石と大きさを見比べよう。','Many small grains make up the sample. Compare their size with a pebble.','ちいさな つぶが たくさん あつまっているよ。こいしと おおきさを くらべよう。'],
  reasoning:['砂と小石は粒の大きさで区別できます。砂の色や材料は場所によって違います。','Sand and pebbles can be distinguished by grain size. Sand varies in color and material from place to place.','すなと こいしは つぶの おおきさで わけられるよ。すなの いろや ざいりょうは ばしょで ちがうよ。'],
  color:'#e7bd7a'},
} as const;
export type GeologyId=keyof typeof GEOLOGY;
export const GEOLOGY_IDS=Object.keys(GEOLOGY) as GeologyId[];
export const GEOLOGY_ENTRY={x:3,z:5};
export const GEOLOGY_DESK={x:3,z:1};
export const GEOLOGY_CASES={angular:{x:1,z:2},pebble:{x:5,z:2},sand:{x:1,z:4}} as const;
export const GEOLOGY_MODEL={x:5,z:4};
export type GeologyLedger={version:1;specimens:Partial<Record<GeologyId,'held'|'displayed'>>};
export const isGeologyId=(x:unknown):x is GeologyId=>typeof x==='string'&&Object.hasOwn(GEOLOGY,x);
export function parseGeology(raw:unknown):GeologyLedger|undefined{
 if(!raw||typeof raw!=='object'||Array.isArray(raw))return;
 const d=raw as Partial<GeologyLedger>,rows=d.specimens;
 if(d.version!==1||!rows||typeof rows!=='object'||Array.isArray(rows))return;
 const specimens:GeologyLedger['specimens']={};
 for(const [id,v] of Object.entries(rows)){
  if(!isGeologyId(id)||(v!=='held'&&v!=='displayed'))return;
  specimens[id]=v;
 }
 return Object.keys(specimens).length?{version:1,specimens}:undefined;
}
export const geologyMatches=(a:GeologyLedger|undefined,b:GeologyLedger|undefined)=>
 GEOLOGY_IDS.every(id=>a?.specimens[id]===b?.specimens[id]);
