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
 snowdrop:[
  stem(.23,.46), stem(.473,.22,.054,0,-.56),stem(.52,.117,.146,0,-1.64),
  leaf(-.1,.207,-.035,.062,.41,.077,.39),leaf(.10,.17,.047,.052,.35,.068,-.56),
  stem(.322,.081,.199,0),piece('#73964d',.199,.449,0,.082,.078,.083),
  ...Array.from({length:3},(_,i)=>{const a=i*2*Math.PI/3;return piece('petal',.199+.059*Math.cos(a),.365,.059*Math.sin(a),.074,.185,.081,0,-a,.29);}),
  ...[-1,0,1].map(i=>piece('#c2d8a0',.199+i*.025,.332,.052,.031,.04,.025)),
 ],
 columbine:[
  stem(.277,.55),leaf(-.125,.202,0,.231,.071,.17,-.27),leaf(.12,.33,.037,.25,.068,.145,.33),
  ...petals(5,.606,.12,.229,.106,.074,-.42,.25),
  ...Array.from({length:5},(_,i)=>{const a=i*2*Math.PI/5+.25,c=Math.cos(a),s=Math.sin(a);return [
   piece('petal',.153*c,.663,.153*s,.147,.053,.053,0,-a,.75),
   piece('#ac6b9e',.20*c,.735,.20*s,.076,.041,.045,0,-a,.40),
  ];}).flat(),
  ...Array.from({length:4},(_,i)=>{const a=i*Math.PI/2;return piece('#ffe6b1',.046*Math.cos(a),.62,.046*Math.sin(a),.085,.06,.09);}),
 ],
 foxglove:[
  stem(.455,.91),leaf(-.125,.21,.02,.261,.122,.113,-.4),leaf(.14,.115,.01,.24,.095,.149,.22),
  ...Array.from({length:7},(_,i)=>{const y=.317+i*.087,r=.112-i*.009,dir=i%2?-1:1;
   return [piece('petal',dir*(.10-i*.007),y,.064,r*1.68,r*1.46,r*1.39,.2,0,dir*.45),
    piece('#764561',dir*(.163-i*.006),y-.027,.118,r*.70,r*.49,r*.48,.18,0,dir*.43)];
  }).flat(),
  ...[-1,1].map(i=>piece('#8ca65e',i*.036,.942,.049,.045,.087,.049,0,0,i*.27)),
 ],
 dahlia:[
  stem(.198,.40),leaf(-.12,.213,.02,.245,.087,.15,-.61),leaf(.107,.304,0,.20,.068,.12,.56),
  ...petals(9,.412,.176,.255,.089,.136,-.27,.20),
  ...petals(7,.496,.115,.191,.095,.103,-.49,.43),
  ...petals(4,.562,.061,.128,.087,.081,-.72,.6),
  piece('#e5ad51',0,.58,0,.074,.056,.084),
 ],
 birdOfParadise:[
  stem(.337,.67,-.065,.039,-.13),
  leaf(-.158,.322,.13,.154,.569,.078,.73),leaf(.144,.235,-.02,.136,.435,.075,-.76),
  stem(.43,.58,.125,.113,-.32),leaf(.192,.579,.098,.137,.325,.068,-.61),
  piece('#557e65',.091,.687,0,.394,.106,.126,0,0,.27),
  piece('#43546e',.255,.732,.016,.169,.056,.067,0,0,.25),
  piece('petal',-.042,.801,.01,.117,.351,.078,0,0,-.35),
  piece('petal',.045,.836,.019,.089,.339,.071,.08,0,-.72),
  piece('petal',.135,.829,.017,.08,.291,.064,.09,0,-1.00),
  piece('#65799e',.141,.741,.085,.241,.055,.06,0,0,.49),
  piece('#f0a751',.21,.848,.022,.096,.145,.059,0,0,-1.03),
 ],
 redHotPoker:[
  stem(.36,.73),...[-1,0,1].flatMap((side,i)=>[
   leaf(side*.117,.193,-.12,.069,.399,.065,.58*side),leaf(side*.143,.179,.126,.062,.361,.060,.74*side+i*.09),
  ]),
  ...Array.from({length:5},(_,i)=>{const y=.545+i*.066,r=.115-i*.012;return [
   piece(i<2?'#e8bd55':'petal',0,y,0,r*2.03,.110-i*.006,r*1.94),
   ...[-1,1].map((side)=>piece(i<2?'#f2cc73':'petal',side*r*.61,y-.027,side*r*.38,r*.73,.12-i*.008,r*.65,0,0,side*.21)),
  ];}).flat(),
 ],
 bleedingHeart:[
  stem(.25,.51,-.23,.02,-.20),
  leaf(-.17,.243,.065,.15,.246,.10,.35),leaf(-.11,.204,-.041,.214,.09,.18,-.50),
  stem(.55,.22,-.14,.02,-.94),stem(.601,.151,.012,.02,-1.59),stem(.59,.192,.166,.02,-1.84),
  ...[[-.112,.502],[.015,.51],[.155,.503],[.263,.452]].flatMap(([x,y])=>[
   piece('petal',x-.028,y,.044,.052,.101,.071,0,0,-.51),
   piece('petal',x+.028,y,.044,.052,.101,.071,0,0,.51),
   piece('#ffe4d8',x,y-.065,.05,.035,.073,.046,0,0,.05),
  ]),
 ],
 anthurium:[
  stem(.319,.625,-.053,.014,-.22),
  stem(.223,.43,-.125,-.128,.21),leaf(-.156,.361,-.12,.245,.106,.235,-.36),
  stem(.17,.345,.12,.1,-.32),leaf(.161,.287,.12,.227,.104,.207,.43),
  piece('petal',-.089,.648,.021,.242,.244,.106,-.06,0,-.38),
  piece('petal',.088,.657,.021,.242,.246,.103,-.10,0,.36),
  piece('petal',.012,.568,.031,.251,.203,.086,0,0,-.13),
  piece('#dd9965',-.032,.673,.112,.057,.171,.067,.77,0,.50),
  piece('#f4c85b',-.064,.725,.171,.054,.136,.066,.77,0,.50),
  piece('#ffdfa1',-.1,.766,.214,.052,.068,.063,.77,0,.50),
  piece('#b17379',.058,.628,.091,.032,.149,.021,0,0,-.31),
 ],
} satisfies Partial<Record<GardenSpecies,BloomPiece[]>>;
export type NewFlower=keyof typeof ISLAND_NEW_BLOOMS;
export function originalBloom(species:GardenSpecies|undefined):readonly BloomPiece[]|undefined{
 return species&&Object.hasOwn(ISLAND_NEW_BLOOMS,species)?ISLAND_NEW_BLOOMS[species as NewFlower]:undefined;
}
export const BLOOM_PIECE_LIMIT=Math.max(...Object.values(ISLAND_NEW_BLOOMS).map(x=>x.length));
