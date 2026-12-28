import type { Biome, Text } from './content';
import { addressKey, hash, townAt, type Address } from './world';

// Actual cross-region historical themes; every destination is a seeded town,
// rather than a separate generated quest map or a teleport.
const relatives: Record<Biome,{biome:Biome; clue:Text}> = {
 academy:{biome:'alpine',clue:['古い光の合図は雪道まで届いた。峠の刻印に同じ仕組みが残っているか確かめよう。','The old light signals reached snowy trails. Compare the pass inscriptions.','ひかりの あいずは ゆきみちまで とどいた。とうげの こくいんを くらべよう。']},
 alpine:{biome:'academy',clue:['峠を照らした鏡は学園街の合図とよく似ている。鐘楼の記録と照合しよう。','The pass mirrors resemble the academy signals. Compare the bell records.','とうげの かがみと がくえんがいの あいずを くらべよう。']},
 grove:{biome:'alpine',clue:['干ばつの年に種が峠へ運ばれたという。雪道の古い記録にも旅人の足跡が残る。','Seeds crossed the pass in a drought. Compare the old trail records.','ひでりの としに たねは とうげへ。ふるい みちの きろくを くらべよう。']},
 coast:{biome:'sky',clue:['船を導いた旗は風読みの旅人から伝わった。空の航路の刻印を調べよう。','The harbor flags came from a wind-reader. Compare the sky-route inscriptions.','みなとの はたは かぜよみの たびびとから。そらの こうろを しらべよう。']},
 sky:{biome:'coast',clue:['星明かりの道は地上の港にもつながる。潮の記録に帰路の手掛かりを探そう。','Starlight routes connect to harbors. Look for a homeward clue in tidal records.','ほしあかりの みちは みなとへ。しおの きろくを しらべよう。']},
 ember:{biome:'academy',clue:['炉の部品寸法を公開した工匠たち。学園街の公開記録にも同じ思想がある。','Smiths shared furnace dimensions. Compare the academy’s public records.','ろの ぶひんを こうかいした。がくえんがいの きろくを くらべよう。']},
};
export function historyLink(place:Address): {destination:Address;clue:Text}|undefined {
 const relation=relatives[townAt(place).biome];
 const choices:Address[]=[];
 for(let dx=-4;dx<=4;dx++)for(let dy=-4;dy<=4;dy++){
  const d=Math.abs(dx)+Math.abs(dy);
  if(d<2||d>4)continue;
  const candidate={...place,x:place.x+dx,y:place.y+dy};
  if(Number.isSafeInteger(candidate.x)&&Number.isSafeInteger(candidate.y)&&townAt(candidate).biome===relation.biome)choices.push(candidate);
 }
 choices.sort((a,b)=>hash(addressKey(place)+'/history-link/'+addressKey(a))-hash(addressKey(place)+'/history-link/'+addressKey(b)));
 return choices.length?{destination:choices[0],clue:relation.clue}:undefined;
}
