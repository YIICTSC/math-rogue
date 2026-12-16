import type {Season} from './engine';
export const AIR_SITE='facility-airport' as const;
export const AIR_NAME=['青空ひこう場','Blue Sky Airfield','あおぞら ひこうじょう'] as const;
export const AIR_HOURS=[7,19] as const;
export const AIR_SEASONS=['spring','summer','autumn','winter'] as const;
export const AIR_STATIONS=[['飛行案内','Route desk','ひこう あんない'],['荷物のはかり','Luggage scales','にもつの はかり'],['見送りデッキ','Viewing deck','みおくり デッキ']] as const;
export const AIR_ROUTES=[
 ['桜並木の丘','Blossom ridge','さくらなみきの おか'],
 ['青波の浜','Bluewave beach','あおなみの はま'],
 ['紅葉の谷','Maple valley','もみじの たに'],
 ['雪灯りの岬','Snowlight cape','ゆきあかりの みさき'],
] as const;
export const AIR_CARGO=[
 {id:'mail',name:['島の郵便袋','Island mailbag','しまの ゆうびんぶくろ'],weight:2},
 {id:'camera',name:['観察カメラ','Observation camera','かんさつ カメラ'],weight:3},
 {id:'blanket',name:['旅の毛布','Travel blanket','たびの もうふ'],weight:4},
] as const;
export const AIR_TARGET=[5,6,7,5] as const;
export type AirCargo=(typeof AIR_CARGO)[number]['id'];
export type AirPassport=Readonly<{version:1;postcards:readonly Season[]}>;
export function readAirPassport(raw:unknown):AirPassport|undefined{
 if(!raw||typeof raw!=='object'||Array.isArray(raw)||Object.keys(raw).length!==2)return;
 const {version,postcards}=raw as Partial<AirPassport>;
 if(version!==1||!Array.isArray(postcards)||!postcards.length||new Set(postcards).size!==postcards.length||postcards.some(s=>!AIR_SEASONS.includes(s)))return;
 return Object.freeze({version:1,postcards:Object.freeze(AIR_SEASONS.filter(s=>postcards.includes(s)))});
}
export const sameAirPassport=(a:AirPassport|undefined,b:AirPassport|undefined)=>AIR_SEASONS.every(s=>!!a?.postcards.includes(s)===!!b?.postcards.includes(s));
