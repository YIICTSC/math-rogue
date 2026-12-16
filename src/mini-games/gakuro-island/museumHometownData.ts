import type {IslandPoint,IslandState} from './engine';
import {atIslandFacility} from './islandFacilityApproach';
import {freePositionAllowed,movementCell} from './freeMovement';

type Words=readonly[string,string,string];
const label=(title:Words,note:Words,question:Words,choices:readonly[Words,Words,Words],answer:number,url:string)=>({title,note,question,choices,answer,url});
export const HOMETOWN={
 watermelon:label(['富里スイカの畑','Tomisato watermelon fields','とみさとスイカの はたけ'],
  ['富里では、千葉県の試験場が火山灰の台地に合う品種「都1号」を作ったことをきっかけに、スイカの栽培が広がりました。','Watermelon growing spread in Tomisato after a Chiba research station developed Miyako No. 1, a variety suited to volcanic-ash uplands.','とみさとでは、かざんばいの だいちに あう「みやこ1ごう」が うまれて、スイカづくりが ひろがったよ。'],
  ['「都1号」の特徴はどれ？','What suited Miyako No. 1?','「みやこ1ごう」の とくちょうは？'],
  [['海水の中で育つ','It grows in seawater','うみの なかで そだつ'],['火山灰の台地に合う','It suited volcanic-ash uplands','かざんばいの だいちに あう'],['冬の雪の中だけで育つ','It grows only in snow','ゆきの なかだけで そだつ']],1,'https://www.city.tomisato.lg.jp/0000017506.html'),
 bank:label(['馬の牧と野馬土手','Horse pastures and embankments','うまの まきと のまどて'],
  ['江戸時代、富里の一帯には馬を育てる牧がありました。野馬土手は、馬が牧の外へ出ないように築いた土の境目です。','In the Edo period, the Tomisato area contained pastures for raising horses. Earthen embankments helped keep horses inside those pastures.','えどじだい、とみさとの あたりに うまの まきが あったよ。のまどては、うまが そとに でないように つくった つちの さかいめ。'],
  ['土手にはどんな役割があった？','What was the embankment for?','どては なんの ため？'],
  [['牧の境目を作る','To mark and enclose pasture','まきの さかいめを つくる'],['船を岸へつなぐ','To tie boats to the shore','ふねを きしに つなぐ'],['野菜を冷やす','To cool vegetables','やさいを ひやす']],0,'https://www.city.tomisato.lg.jp/cmsfiles/contents/0000012/12515/tomisato.tiikikeikaku.pdf#page=78'),
 suehiro:label(['末廣農場の工夫','Experiments at Suehiro Farm','すえひろのうじょうの くふう'],
  ['末廣農場では、当時は珍しかった機械や設備を使い、農業や牧畜を研究しました。模型は農場の工夫を説明するためのもので、建物の正確な復元ではありません。','Suehiro Farm explored farming and livestock methods with machinery and equipment unusual for its time. This miniature illustrates the ideas; it is not an exact reconstruction.','すえひろのうじょうでは、めずらしい きかいを つかって、さくもつや どうぶつの そだてかたを けんきゅうしたよ。もけいは ほんものと おなじ たてものでは ないよ。'],
  ['この農場では、何を試した？','What did this farm try?','なにを ためした のうじょうかな？'],
  [['海の底で野菜を育てる','Growing vegetables underwater','うみの そこで やさいを そだてる'],['牧を船で運ぶ','Moving pastures by boat','ふねで まきを はこぶ'],['機械や設備を使った新しい農法','New methods using machinery and equipment','きかいや どうぐを つかった のうほう']],2,'https://www.city.tomisato.lg.jp/0000009624.html'),
};
export type HometownId=keyof typeof HOMETOWN;
export const HOMETOWN_IDS=Object.keys(HOMETOWN) as HometownId[];
const isId=(x:unknown):x is HometownId=>typeof x==='string'&&Object.hasOwn(HOMETOWN,x);
export const HOMETOWN_ROOM=Object.freeze({width:11,depth:8,aisleZ:3});
export const HOMETOWN_DOOR={x:5,z:7};
// These are presentation coordinates only; persistent keys remain HometownId.
const HOMETOWN_ZONE_STYLE={
 watermelon:{label:['畑','Fields','はたけ'],floor:'#b9cda8',accent:'#5a875f'},
 bank:{label:['牧と土手','Pastures','まきと どて'],floor:'#dbc49d',accent:'#a27848'},
 suehiro:{label:['農場','Farm','のうじょう'],floor:'#e4bdab',accent:'#b5765b'},
} as const;
export const HOMETOWN_STANDS=Object.freeze(HOMETOWN_IDS.map((id,i)=>({id,x:1+i*4,z:1,number:i+1,...HOMETOWN_ZONE_STYLE[id]})));
export type HometownLog=Readonly<{version:1;donated:boolean;observed:readonly HometownId[]}>;
export function parseHometownLog(raw:unknown):HometownLog|undefined{
 if(!raw||typeof raw!=='object'||Array.isArray(raw))return;
 const r=raw as Partial<HometownLog>;
 if(Object.keys(r).some(k=>!['version','donated','observed'].includes(k))||r.version!==1||typeof r.donated!=='boolean'||
  !Array.isArray(r.observed)||r.observed.length>3||r.observed.some(id=>!isId(id))||new Set(r.observed).size!==r.observed.length||
  !r.donated&&r.observed.includes('watermelon')||!r.donated&&!r.observed.length)return;
 return Object.freeze({version:1,donated:r.donated,observed:Object.freeze(HOMETOWN_IDS.filter(id=>r.observed!.includes(id)))});
}
export const sameHometownLog=(a:HometownLog|undefined,b:HometownLog|undefined)=>a?.donated===b?.donated&&a?.observed.join()===b?.observed.join();
export const hometownWalkable=({x,z}:IslandPoint)=>Number.isInteger(x)&&Number.isInteger(z)&&x>=0&&x<HOMETOWN_ROOM.width&&z>=0&&z<HOMETOWN_ROOM.depth&&
 !HOMETOWN_STANDS.some(p=>p.x===x&&p.z===z);
export const nearHometown=(p:IslandPoint,q:IslandPoint)=>{
 const c=movementCell(p);
 return freePositionAllowed(p,hometownWalkable)&&Math.abs(c.x-q.x)+Math.abs(c.z-q.z)===1;
};
export type HometownAction={kind:'donate';id:'watermelon'}|{kind:'observe';id:HometownId;answer:number};
export type HometownCode='donated'|'observed'|'already'|'no-produce'|'locked'|'retry'|'far'|'unavailable'|'stale'|'save-failed';
export function actOnHometown(s:IslandState,p:IslandPoint,a:HometownAction):{code:HometownCode;next?:IslandState}{
 if(!isId(a.id)||!atIslandFacility(s,'facility-museum')||s.hometown&&!parseHometownLog(s.hometown))return {code:'unavailable'};
 if(!nearHometown(p,HOMETOWN_STANDS.find(x=>x.id===a.id)!))return {code:'far'};
 const donated=s.hometown?.donated??false,observed=s.hometown?.observed??[];
 if(a.kind==='donate'&&a.id==='watermelon'){
  if(donated)return {code:'already'};
  if(s.inventory.tomisatoWatermelon<1)return {code:'no-produce'};
  return {code:'donated',next:{...s,hometown:{version:1,donated:true,observed},inventory:{...s.inventory,tomisatoWatermelon:s.inventory.tomisatoWatermelon-1}}};
 }
 if(a.kind!=='observe')return {code:'unavailable'};
 if(a.id==='watermelon'&&!donated)return {code:'locked'};
 if(observed.includes(a.id))return {code:'already'};
 if(a.answer!==HOMETOWN[a.id].answer)return {code:'retry'};
 return {code:'observed',next:{...s,hometown:{version:1,donated,observed:HOMETOWN_IDS.filter(id=>id===a.id||observed.includes(id))}}};
}
