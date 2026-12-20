export const auroraRings=raw=>raw.split(';').filter(Boolean).map(r=>r.split(',').map(Number));
const nearest=(to,from)=>((to-from+128)&255)-128;
export function auroraSteer(distance,heading,rings){
 const g=rings.find(([at,kind,,status])=>at>distance&&kind!==0&&status===0);
 if(!g)return {mask:0,frames:6};
 const [at,kind,center]=g;
 let targets=kind===1?[176]:kind===2?[64,192]:[0];
 const diff=targets.map(a=>nearest((center+a)&255,heading)).sort((a,b)=>Math.abs(a)-Math.abs(b))[0];
 const mask=(Math.abs(diff)<=3?0:diff<0?1:2)|(at-distance<74&&Math.abs(diff)>20?16:0);
 return {mask,frames:Math.abs(diff)<=3?6:Math.min(5,Math.max(1,Math.floor(Math.abs(diff)/4)))};
}
