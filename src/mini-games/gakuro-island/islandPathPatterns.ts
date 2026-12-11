// Lightweight procedural counterparts of the wave 11 path artwork. Coordinates
// are local to one tile; the border fits the existing stone/wood 0.90 footprint.
export type PatternPathStyle='brick'|'dirt'|'seaglass'|'sproutMosaic';
type P=[x:number,z:number];
type PathDetail={points:P[];color:string};
export const patternBase:Record<PatternPathStyle,string>={brick:'#a96d56',dirt:'#d3a373',seaglass:'#729da0',sproutMosaic:'#b3ae7a'};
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
const seaglass:PathDetail[]=[
 {points:[[-.39,-.28],[-.18,-.41],[-.07,-.24],[-.21,-.04],[-.40,-.08]],color:'#b5e2d2'},
 {points:[[.03,-.40],[.32,-.32],[.41,-.12],[.14,-.15]],color:'#4894a5'},
 {points:[[-.16,.035],[.043,-.16],[.24,.013],[.14,.23],[-.11,.21]],color:'#d5ebd3'},
 {points:[[-.40,.07],[-.26,.16],[-.12,.41],[-.36,.37]],color:'#5ab6aa'},
 {points:[[.32,.017],[.42,.19],[.35,.38],[.096,.39],[.21,.22]],color:'#99cdbc'},
];
const sproutMosaic:PathDetail[]=[
 {points:rect(-.42,-.42,.42,-.33),color:'#d6cf9f'},
 {points:rect(-.42,.33,.42,.42),color:'#d6cf9f'},
 {points:[[-.035,.24],[-.025,-.19],[.057,-.24],[.043,.25]],color:'#507044'},
 {points:[[-.018,.022],[-.25,-.034],[-.39,-.285],[-.146,-.28],[-.01,-.14]],color:'#6e9b58'},
 {points:[[.02,.17],[.14,-.105],[.39,-.215],[.34,.055],[.23,.17]],color:'#4f835b'},
 {points:[[-.31,.22],[-.23,.15],[-.14,.23],[-.22,.30]],color:'#e0cf84'},
];
export const pathPattern:Record<PatternPathStyle,PathDetail[]>={brick,dirt,seaglass,sproutMosaic};
export const patternStyles=['brick','dirt','seaglass','sproutMosaic'] as const;
export const isPatternPath=(v:string):v is PatternPathStyle=>Object.hasOwn(patternBase,v);
export function pathRotation(style:PatternPathStyle,x:number,z:number){
 return style==='dirt'||style==='seaglass'?((x*3+z*5)%4+4)%4*Math.PI/2:0;
}
