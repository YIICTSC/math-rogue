import type {GardenSpecies} from './flowerGardenData';

export type BloomPiece={
 x:number;y:number;z:number;width:number;height:number;depth:number;
 ink:string;xRot:number;yRot:number;zRot:number;
};
const piece=(ink:string,x:number,y:number,z:number,width:number,height:number,depth:number,xRot=0,yRot=0,zRot=0):BloomPiece=>
 ({ink,x,y,z,width,height,depth,xRot,yRot,zRot});
const petals=(n:number,y:number,r:number,width:number,height:number,depth:number,tilt=0,phase=0)=>Array.from({length:n},(_,i)=>{
 const a=i*2*Math.PI/n+phase;
 return piece('petal',r*Math.cos(a),y,r*Math.sin(a),width,height,depth,0,-a,tilt);
});
const leaf=(x:number,y:number,z:number,width:number,height:number,depth:number,rot=0,ink='#699e59')=>piece(ink,x,y,z,width,height,depth,0,0,rot);
const stem=(y:number,height:number,x=0,z=0,rot=0)=>leaf(x,y,z,.053,height,.053,rot,'#537f49');

/** Flower part plans are silhouettes, not color variants. y is measured from the soil surface. */
export const ISLAND_NEW_BLOOMS={
 sunflower:[
  stem(.38,.78),leaf(-.14,.27,0,.25,.11,.15,-.38),leaf(.16,.43,0,.28,.13,.15,.42),
  piece('#623d2c',0,.77,.14,.28,.27,.106,.12),
  ...Array.from({length:11},(_,i)=>{
   const a=i*2*Math.PI/11;
   return piece('petal',.214*Math.cos(a),.77+.20*Math.sin(a),.116,.179,.086,.073,.12,0,a);
  }),
  ...[-.063,.063].flatMap(x=>[-.061,.061].map(y=>piece('#bd9050',x,.77+y,.198,.045,.043,.027))),
 ],
 lily:[
  stem(.22,.45),leaf(-.14,.20,0,.27,.072,.089,-.54),leaf(.142,.28,0,.26,.061,.092,.36),
  ...petals(6,.52,.172,.32,.10,.111,-.34,.22),...petals(3,.472,.07,.123,.14,.12,-.25),
  ...Array.from({length:5},(_,i)=>{const a=i*2*Math.PI/5;return piece('#e0a35a',.06*Math.cos(a),.615,.065*Math.sin(a),.039,.113,.036,.22,-a,.25);}),
 ],
 lavender:[
  ...[-1,0,1].flatMap((side,j)=>{
   const x=side*.137,y=.56+(j===1?.18:0),z=side*.049;
   return [stem(y/2,y,x,z,-.17*side),leaf(x+side*.045,.22,z,.135,.061,.064,-side*.52),
    ...Array.from({length:4},(_,i)=>piece('petal',x+(i%2?.019:-.019),y-.079+i*.075,z+(i%2?.016:-.018),.09-i*.007,.105-i*.007,.105-i*.01))];
  }),
 ],
 poppy:[
  stem(.27,.56),leaf(-.109,.25,.012,.24,.074,.085,-.58),leaf(.10,.34,-.017,.16,.061,.093,.54),
  ...petals(4,.55,.134,.285,.064,.215,-.25,Math.PI/4),
  piece('#4b283d',0,.591,0,.174,.067,.167),
  ...Array.from({length:6},(_,i)=>{const a=i*Math.PI/3;return piece('#cfac63',.068*Math.cos(a),.633,.068*Math.sin(a),.031,.058,.039);}),
  stem(.21,.37,.195,.123,-.29),piece('#749b54',.245,.405,.123,.10,.133,.09,0,0,-.35),
 ],
 iris:[
  stem(.32,.64),leaf(-.095,.235,0,.072,.442,.075,.45),leaf(.102,.277,.05,.065,.52,.073,-.44),
  leaf(-.155,.197,-.062,.055,.365,.089,.72),
  ...petals(3,.677,.063,.117,.267,.12,.27,Math.PI/6),
  ...petals(3,.535,.158,.275,.085,.142,.44,Math.PI/6),
  ...Array.from({length:3},(_,i)=>{const a=Math.PI/6+i*2*Math.PI/3;return piece('#e9b550',.129*Math.cos(a),.576,.129*Math.sin(a),.12,.026,.037,0,-a,.23);}),
 ],
 daisy:[
  ...[-1,1].flatMap((side,i)=>{
   const x=side*.13,y=.31+i*.09,z=side*.116;
   return [stem(y/2,y,x,z,-.23*side),leaf(x+side*.067,.13,z,.177,.063,.09,side*.38),
   piece('#e9bb43',x,y+.017,z,.111,.067,.101),
   ...Array.from({length:8},(_,j)=>{const a=j*Math.PI/4;return piece('petal',x+.086*Math.cos(a),y,z+.086*Math.sin(a),.139,.038,.067,0,-a);})];
  }),
 ],
 bellflower:[
  stem(.249,.49),stem(.39,.42,.105,-.042,-.48),stem(.367,.35,-.13,.061,.64),
  leaf(-.142,.245,.013,.212,.055,.106,-.41),leaf(.115,.181,-.024,.21,.059,.101,.45),
  ...[[-.222,.49,.065],[.205,.58,-.044],[.03,.415,.155]].flatMap(([x,y,z])=>[
   piece('petal',x,y,z,.106,.159,.112,0,0,.22),
   piece('petal',x,y-.063,z,.151,.081,.141),
   ...Array.from({length:4},(_,i)=>{const a=i*Math.PI/2;return piece('petal',x+.055*Math.cos(a),y-.10,z+.055*Math.sin(a),.057,.071,.051,.22,-a);}),
  ]),
 ],
 lotus:[
  stem(.21,.42),leaf(-.143,.071,.042,.292,.058,.246,0,'#64965b'),leaf(.169,.087,-.045,.217,.047,.211,0,'#83a966'),
  ...petals(8,.403,.179,.207,.092,.107,-.19),
  ...petals(6,.47,.116,.186,.099,.102,-.57,Math.PI/6),
  ...petals(5,.517,.075,.131,.101,.083,-.79,.2),
  piece('#f3bd60',0,.527,0,.101,.068,.107),
 ],
} satisfies Partial<Record<GardenSpecies,BloomPiece[]>>;
export type NewFlower=keyof typeof ISLAND_NEW_BLOOMS;
export function originalBloom(species:GardenSpecies|undefined):readonly BloomPiece[]|undefined{
 return species&&Object.hasOwn(ISLAND_NEW_BLOOMS,species)?ISLAND_NEW_BLOOMS[species as NewFlower]:undefined;
}
export const BLOOM_PIECE_LIMIT=Math.max(...Object.values(ISLAND_NEW_BLOOMS).map(x=>x.length));
