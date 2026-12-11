import type {IslandPoint,IslandState} from './engine';
import {atIslandFacility} from './islandFacilityApproach';
import {freePositionAllowed,movementCell} from './freeMovement';

type Words=readonly [string,string,string];
const exhibit=(title:Words,detail:Words,question:Words,options:readonly [Words,Words,Words],correct:0|1|2)=>({title,detail,question,options,correct});
export const SPACE_EXHIBITS={
 daylight:exhibit(['昼と夜の地球','Earth by day and night','ひると よるの ちきゅう'],
  ['太陽のほうを向いた側が昼です。地球が自転すると、同じ場所が昼と夜を交互に迎えます。','The side facing the Sun has daylight. As Earth spins, the same place moves into daylight and then into night.','たいようを むいた がわが ひる。ちきゅうが まわると、おなじ ばしょに ひると よるが くるよ。'],
  ['同じ場所に昼と夜が来るのはなぜ？','What causes day and night in the same place?','おなじ ばしょに ひると よるが くる わけは？'],
  [['太陽が消えるから','The Sun switches off','たいようが きえるから'],['地球が自転するから','Earth spins on its axis','ちきゅうが じてん するから'],['月が空を全部おおうから','The Moon covers the whole sky','つきが そらを ぜんぶ かくすから']],1),
 worlds:exhibit(['岩石の惑星と巨大惑星','Rocky planets and giants','いわの わくせいと おおきな わくせい'],
  ['地球や火星には岩石の地面があります。木星・土星は主にガスでできた巨大惑星です。天王星・海王星は氷の巨大惑星と呼ばれます。','Earth and Mars have rocky surfaces. Jupiter and Saturn are gas giants; Uranus and Neptune are known as ice giants.','ちきゅうや かせいには いわで できた じめんが あるよ。もくせいと どせいは ガスの きょだい わくせい。てんのうせいと かいおうせいは こおりの きょだい わくせいと よばれるよ。'],
  ['岩石の地面がある惑星を選ぼう。','Which planet has a rocky surface?','いわで できた じめんの ある わくせいは？'],
  [['火星','Mars','かせい'],['木星','Jupiter','もくせい'],['土星','Saturn','どせい']],0),
 orbit:exhibit(['太陽からの並び','Order from the Sun','たいようからの ならび'],
  ['太陽から近い順に、水星、金星、地球、火星、木星、土星、天王星、海王星。展示の大きさや間隔は実際の縮尺ではありません。','The order from the Sun is Mercury, Venus, Earth, Mars, Jupiter, Saturn, Uranus, Neptune. The display is not to scale.','たいように ちかい じゅんに、すいせい、きんせい、ちきゅう、かせい、もくせい、どせい、てんのうせい、かいおうせい。もけいの おおきさや あいだは ほんものと おなじでは ないよ。'],
  ['地球のすぐ外側を回る惑星は？','Which planet orbits just beyond Earth?','ちきゅうの すぐ そとがわを まわる わくせいは？'],
  [['金星','Venus','きんせい'],['木星','Jupiter','もくせい'],['火星','Mars','かせい']],2),
} as const;
export type SpaceId=keyof typeof SPACE_EXHIBITS;
export const SPACE_IDS=Object.keys(SPACE_EXHIBITS) as SpaceId[];
export const SPACE_STANDS=SPACE_IDS.map((id,i)=>({id,x:1+i*2,z:1}));
export const SPACE_ENTRY={x:3,z:5};
export const SPACE_PLANETS=[
 ['水星','Mercury','すいせい','#afa9a1'],['金星','Venus','きんせい','#e5a85e'],['地球','Earth','ちきゅう','#65bbc8'],
 ['火星','Mars','かせい','#d97e57'],['木星','Jupiter','もくせい','#ddb28c'],['土星','Saturn','どせい','#e5cb86'],
 ['天王星','Uranus','てんのうせい','#8dd7d7'],['海王星','Neptune','かいおうせい','#7c97e1'],
] as const;
export type SpaceLog=Readonly<{version:1;seen:readonly SpaceId[]}>;
const valid=(id:unknown):id is SpaceId=>typeof id==='string'&&Object.hasOwn(SPACE_EXHIBITS,id);
export function parseSpaceLog(v:unknown):SpaceLog|undefined{
 if(!v||typeof v!=='object'||Array.isArray(v))return;
 const r=v as Partial<SpaceLog>;
 if(Object.keys(r).length!==2||r.version!==1||!Array.isArray(r.seen)||r.seen.length===0||r.seen.length>3||!r.seen.every(valid)||new Set(r.seen).size!==r.seen.length)return;
 return {version:1,seen:SPACE_IDS.filter(k=>r.seen!.includes(k))};
}
export const sameSpaceLog=(a?:SpaceLog,b?:SpaceLog)=>a?.seen.join()===b?.seen.join();
export const spaceWalkable=(p:IslandPoint)=>Number.isInteger(p.x)&&Number.isInteger(p.z)&&p.x>=0&&p.x<7&&p.z>=0&&p.z<6&&!SPACE_STANDS.some(q=>p.x===q.x&&p.z===q.z);
export const besideSpaceStand=(p:IslandPoint,q:IslandPoint)=>{const c=movementCell(p);return freePositionAllowed(p,spaceWalkable)&&Math.abs(c.x-q.x)+Math.abs(c.z-q.z)===1;};
export type SpaceCode='saved'|'already'|'wrong'|'far'|'unavailable'|'stale'|'save-failed';
export function recordSpace(s:IslandState,p:IslandPoint,id:SpaceId,answer:number):{code:SpaceCode;next?:IslandState}{
 if(!valid(id)||s.bambooExpedition.active||!atIslandFacility(s,'facility-museum')||s.spaceLog&&!parseSpaceLog(s.spaceLog))return {code:'unavailable'};
 if(!besideSpaceStand(p,SPACE_STANDS.find(q=>q.id===id)!))return {code:'far'};
 if(s.spaceLog?.seen.includes(id))return {code:'already'};
 if(SPACE_EXHIBITS[id].correct!==answer)return {code:'wrong'};
 return {code:'saved',next:{...s,spaceLog:{version:1,seen:SPACE_IDS.filter(k=>k===id||s.spaceLog?.seen.includes(k))}}};
}
