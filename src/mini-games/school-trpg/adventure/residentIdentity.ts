// Identity is independent from role art. Existing six NPC IDs/names/face IDs
// remain unchanged. Unique art can later be registered against identity.artKey.
import {BIOME_IDS,BIOMES,type Biome,type Text,type ResidentRole} from './content';
import {hash,townAt,type Address,type Resident} from './world';
const generations:readonly Text[]=[['青年','Young adult','せいねん'],['壮年','Adult','おとな'],['熟年','Older adult','としを かさねた おとな']];
const peoples:readonly Text[]=[['人族','Human folk','ひとぞく'],['星耳族','Star-eared folk','ほしみみぞく'],['角灯族','Lantern-horn folk','つのあかりぞく']];
const interests:readonly Text[]=[['料理を学ぶ','Learning recipes','りょうりを まなぶ'],['旅の記録','Travel journals','たびの きろく'],['音楽を聴く','Listening to music','おんがくを きく'],['工芸品を集める','Collecting crafts','こうげいひんを あつめる'],['庭を育てる','Growing a garden','にわを そだてる'],['古い物語を読む','Reading old stories','ふるい おはなしを よむ']];
const pick=<T>(id:string,k:string,items:readonly T[])=>items[hash(id+'/'+k)%items.length];
export function residentIdentity(resident:Resident,home:Address,background?:Biome){
 const id=resident.id;
 return {artKey:id,role:resident.role as ResidentRole,generation:pick(id,'generation',generations),people:pick(id,'people',peoples),culture:BIOMES[background??townAt(home).biome].name,interest:pick(id,'interest',interests),artFallback:resident.role};
}
export const identityRegions=BIOME_IDS;
