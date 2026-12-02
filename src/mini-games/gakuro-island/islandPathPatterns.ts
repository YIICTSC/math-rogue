// Lightweight procedural counterparts of the wave 11 path artwork. Coordinates
// are local to one tile; the border fits the existing stone/wood 0.90 footprint.
export type PatternPathStyle='brick'|'dirt';
type P=[x:number,z:number];
type PathDetail={points:P[];color:string};
export const patternBase:Record<PatternPathStyle,string>={brick:'#a96d56',dirt:'#d3a373'};
const rect=(left:number,near:number,right:number,far:number):P[]=>[[left,near],[right,near],[right,far],[left,far]];
const brickColors=['#c86d57','#c16c56','#d37d64','#bb634f','#d18264'];
const brick=Array.from({length:4},(_,row)=>{
 const edges=row%2?[-.43,-.29,0,.29,.43]:[-.43,-.145,.145,.43];
 const z=-.425+row*.214;
 return edges.slice(1).map((edge,i)=>({points:rect(edges[i]+.010,z,edge-.010,z+.192),color:brickColors[(row*3+i)%brickColors.length]}));
}).flat();
const dirt:PathDetail[]=[
 {points:[[-.391,-.31],[-.196,-.35],[-.114,-.23],[-.227,-.164],[-.37,-.205]],color:'#c99a6c'},
 {points:[[.08,-.352],[.293,-.302],[.368,-.165],[.246,-.143],[.123,-.208]],color:'#dfaf81'},
 {points:[[-.198,.112],[-.089,.031],[.028,.082],[.123,.221],[-.011,.277],[-.179,.246]],color:'#cca072'},
 {points:[[.11,.28],[.318,.218],[.386,.32],[.286,.385],[.145,.357]],color:'#deaf84'},
 {points:[[-.415,.267],[-.307,.241],[-.235,.326],[-.31,.391],[-.396,.361]],color:'#dbae80'},
];
export const pathPattern:Record<PatternPathStyle,PathDetail[]>={brick,dirt};
export const patternStyles=['brick','dirt'] as const;
export function pathRotation(style:PatternPathStyle,x:number,z:number){
 return style==='dirt'?((x*3+z*5)%4+4)%4*Math.PI/2:0;
}
