import type {VectorShape} from './vectorAtlas';

export const GroundPaint={
 grass:1,meadow:2,wood:3,conifer:4,scrub:5,field:6,paddy:7,orchard:8,farmSoil:9,
 park:10,urban:11,industrial:12,asphalt:13,concrete:14,gravel:15,clay:16,sand:17,rock:18,
 wetland:19,river:20,lake:21,sea:22,sports:23,
} as const;
export const maxGroundPaint=GroundPaint.sports;
type GroundCode=typeof GroundPaint[keyof typeof GroundPaint];
const g=GroundPaint;
const label=(v:unknown)=>String(v??'').trim().toLowerCase();
const paved:Readonly<Record<string,GroundCode>>={
 asphalt:g.asphalt,concrete:g.concrete,'concrete:plates':g.concrete,paving_stones:g.concrete,cobblestone:g.gravel,
 fine_gravel:g.gravel,gravel:g.gravel,compacted:g.gravel,dirt:g.clay,ground:g.clay,clay:g.clay,sand:g.sand,
 grass:g.grass,grass_paver:g.meadow,artificial_turf:g.sports,tartan:g.clay,
};

// Derive color, independently of collision, terrain materials and road grading.
export function mappedGroundPaint(shape:VectorShape):{code:GroundCode;priority:number}|undefined {
 const t=shape.tags;
 const natural=label(t.natural),use=label(t.landuse),leisure=label(t.leisure),surface=label(t.surface);
 const leaf=label(t.leaf_type),crop=label(t.crop);
 if(shape.kind==='water'||shape.kind==='coast'){
  if(t.ocean===true||shape.kind==='coast')return {code:g.sea,priority:60};
  const type=label(t.water??t.waterway);
  return {code:/^(river|stream|canal|ditch|drain|riverbank)$/.test(type)?g.river:g.lake,priority:60};
 }
 if(shape.kind!=='land'&&shape.kind!=='parking'&&shape.kind!=='platform')return;
 if(Object.hasOwn(paved,surface))return {code:paved[surface],priority:50};
 if(shape.kind==='parking'||shape.kind==='platform')return {code:shape.kind==='parking'?g.asphalt:g.concrete,priority:40};
 if(/^(pitch|track|playground)$/.test(leisure))return {code:g.sports,priority:40};
 if(natural==='beach'||natural==='sand')return {code:g.sand,priority:35};
 if(natural==='bare_rock'||natural==='scree'||natural==='shingle')return {code:g.rock,priority:35};
 if(natural==='wetland'||use==='salt_pond')return {code:g.wetland,priority:35};
 if(natural==='wood'||use==='forest')return {code:leaf==='needleleaved'?g.conifer:g.wood,priority:30};
 if(natural==='scrub'||natural==='heath')return {code:g.scrub,priority:30};
 if(use==='paddy'||use==='farmland'&&/^(rice|rice_paddy|paddy)$/.test(crop))return {code:g.paddy,priority:35};
 if(use==='orchard'||use==='vineyard')return {code:g.orchard,priority:35};
 if(use==='farmyard'||use==='greenhouse_horticulture')return {code:g.farmSoil,priority:30};
 if(use==='farmland'||use==='allotments')return {code:g.field,priority:30};
 if(use==='meadow'||natural==='grassland')return {code:g.meadow,priority:25};
 if(/^(park|garden|golf_course|recreation_ground)$/.test(leisure))return {code:g.park,priority:20};
 if(use==='grass'||use==='village_green')return {code:g.grass,priority:15};
 if(/^(industrial|railway|garages|construction|quarry)$/.test(use))return {code:g.industrial,priority:9};
 if(/^(residential|commercial|retail|institutional|education)$/.test(use))return {code:g.urban,priority:8};
}

const base=[0,0x819362,0xa09c63,0x4b704f,0x425e4d,0x788259,0x8e825b,0x798655,0x6e8053,0xa09173,
 0x7d9968,0x909378,0x969187,0x727878,0xa8a59b,0xb7aa92,0xb5906c,0xd7c397,0x94918a,
 0x6f8062,0x618e91,0x537e8b,0x487d99,0x77935f];
const colors=base.map(rgb=>[-9,-5,0,5,9].map(shift=>{
 const byte=(n:number)=>Math.min(255,Math.max(0,n+shift)).toString(16).padStart(2,'0');
 return '#'+byte(rgb>>>16)+byte((rgb>>>8)&255)+byte(rgb&255);
}));
const noise=(x:number,z:number)=>{const h=Math.imul(x,374761393)^Math.imul(z,668265263);return ((Math.imul(h^(h>>>13),1274126177)>>>0)%1000)/999;};
const ease=(v:number)=>v*v*(3-2*v);
const mix=(a:number,b:number,t:number)=>a+(b-a)*t;
export function mappedGroundColor(code:number,x:number,z:number,detail=true){
 if(code<=0||code>maxGroundPaint)return;
 if(!detail)return colors[code][2];
 // Broad, subtle variation anchored to world metres, not the individual chunk.
 const gx=x/24,gz=z/24,bx=Math.floor(gx),bz=Math.floor(gz),tx=ease(gx-bx),tz=ease(gz-bz);
 const shade=Math.round(mix(mix(noise(bx,bz),noise(bx+1,bz),tx),mix(noise(bx,bz+1),noise(bx+1,bz+1),tx),tz)*4);
 return colors[code][shade];
}
