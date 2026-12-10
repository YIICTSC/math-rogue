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
 spiderLily:[
  stem(.333,.67),leaf(-.136,.172,0,.071,.304,.067,.73),leaf(.143,.183,-.028,.065,.326,.071,-.64),
  ...petals(6,.689,.065,.158,.055,.055,-.72,.14),
  ...Array.from({length:6},(_,i)=>{
   const a=i*Math.PI/3+.14,c=Math.cos(a),s=Math.sin(a);
   return [piece('petal',.154*c,.741,.154*s,.143,.033,.033,0,-a,.77),
    piece('#dc9c69',.220*c,.835,.220*s,.125,.032,.030,0,-a,.63)];
  }).flat(),
  piece('#e5b56c',0,.703,0,.052,.054,.054),
 ],
 mothOrchid:[
  stem(.269,.54,-.118,.021,-.19),stem(.412,.34,-.056,.034,-.56),
  leaf(-.122,.139,-.041,.269,.088,.142,.32),leaf(.104,.153,-.031,.273,.085,.132,-.38),
  leaf(-.075,.106,.122,.135,.069,.230,.21),
  ...[[-.125,.630,.087,.79],[.110,.512,.106,.65]].flatMap(([x,y,z,k])=>[
   stem(y*.77,y*.49,x*.58,z*.51,x<0?.32:-.65),
   piece('petal',x-.089*k,y+.019,z,.173*k,.125*k,.065,.04,0,-.52),
   piece('petal',x+.089*k,y+.019,z,.173*k,.125*k,.065,.04,0,.52),
   piece('petal',x,y+.062*k,z-.007,.087*k,.123*k,.064,0,0,.14),
   piece('#f8d5c3',x,y-.024*k,z+.039,.087*k,.092*k,.071,.26),
   piece('#b54f79',x,y-.043*k,z+.068,.048*k,.052*k,.043,.22),
  ]),
 ],
 globeThistle:[
  stem(.284,.57),leaf(-.114,.184,.064,.247,.084,.123,-.53),leaf(.147,.242,-.052,.263,.078,.113,.41),
  leaf(-.105,.291,-.038,.166,.089,.127,-.45),piece('#667b92',0,.615,0,.233,.240,.230),
  ...Array.from({length:14},(_,i)=>{
   const y=(i+.5)/7-1,a=i*2.39996,r=Math.sqrt(1-y*y);
   return piece('petal',.123*Math.cos(a)*r,.615+.123*y,.123*Math.sin(a)*r,.052,.055,.050,0,-a,1.1*y);
  }),
 ],
 passionflower:[
  stem(.194,.393),leaf(-.123,.227,.03,.201,.042,.134,-.24),leaf(.148,.248,-.073,.214,.052,.173,.21),
  ...petals(6,.404,.152,.237,.056,.109,-.18,.22),
  ...Array.from({length:10},(_,i)=>{
   const a=i*Math.PI/5;
   return piece(i%2?'#824f91':'#d3a8ba',.105*Math.cos(a),.452,.105*Math.sin(a),.155,.026,.033,0,-a,-.16);
  }),
  piece('#636e4a',0,.467,0,.078,.063,.070),stem(.514,.105),
  ...Array.from({length:3},(_,i)=>{const a=i*Math.PI*2/3;return piece('#e8b45b',.052*Math.cos(a),.554,.052*Math.sin(a),.074,.023,.039,0,-a);}),
 ],
 morningGlory:[
  leaf(.094,.34,-.057,.039,.677,.048,-.12,'#8c7758'),
  stem(.174,.234,-.016,-.037,-.45),stem(.351,.251,.040,-.028,.36),stem(.536,.221,.036,.048,-.48),
  leaf(-.124,.305,.029,.184,.090,.135,-.34),leaf(.168,.405,-.021,.185,.082,.144,.29),
  leaf(-.087,.520,-.012,.167,.079,.141,-.48),
  ...Array.from({length:5},(_,i)=>{
   const a=i*Math.PI*2/5;
   return piece('petal',.059+.097*Math.cos(a),.680+.026*Math.cos(a),.059+.097*Math.sin(a),.173,.132,.121,0,-a,.63);
  }),
  piece('#9673b5',.044,.600,.051,.092,.151,.094,0,0,-.18),
  piece('#fff3bd',.059,.691,.059,.058,.034,.055),
 ],
 wisteria:[
  stem(.370,.74,-.19,.021,-.18),
  stem(.710,.283,-.080,.01,-1.28),stem(.741,.255,.143,.01,-1.70),
  leaf(-.225,.542,.006,.204,.081,.132,-.25),leaf(-.113,.663,-.050,.190,.087,.120,.35),
  ...[[-.107,.651,.062],[.036,.686,.052],[.180,.690,-.026]].flatMap(([x,y,z],j)=>[
   stem(y-.046,.164,x,z),
   ...Array.from({length:5},(_,i)=>{
    const a=i*2.06+j*.47,d=.097-i*.014;
    return piece(i<2?'petal':'#a384b3',x+Math.cos(a)*d*.43,y-.067-i*.054,z+Math.sin(a)*d*.42,d,.075-i*.008,d*.72,0,-a,.14);
   }),
  ]),
 ],
 kingProtea:[
  stem(.19,.38),leaf(-.132,.154,.042,.254,.105,.134,-.24),leaf(.125,.245,-.032,.232,.093,.144,.32),
  leaf(-.091,.293,-.012,.175,.085,.120,-.36),piece('#a67371',0,.421,0,.227,.214,.216),
  ...petals(9,.462,.139,.163,.165,.077,-.84,.22),
  ...petals(6,.582,.085,.122,.143,.058,-1.02,.51),
  piece('#c4a07a',0,.620,0,.153,.105,.147),piece('#fff0da',0,.666,0,.107,.058,.103),
 ],
 waterHyacinth:[
  ...[-1,1].flatMap((s,i)=>[
   leaf(s*.121,.171,.045*i,.115,.225,.109,s*.46),
   leaf(s*.159,.308,.035*i,.196,.109,.185,s*.48,'#5f996a'),
  ]),
  leaf(-.046,.133,-.120,.128,.171,.122,.30),leaf(-.062,.232,-.153,.171,.076,.153,.25),
  stem(.307,.613,.024,.012,-.09),
  ...[[-.037,.525,.029],[.085,.588,.035],[.031,.677,-.005]].flatMap(([x,y,z],j)=>[
   ...Array.from({length:4},(_,i)=>{const a=i*Math.PI/2+.41;return piece('petal',x+.046*Math.cos(a),y+.046*Math.sin(a),z,.11-j*.009,.065,.058,.12,0,a);}),
   piece('#e6b464',x,y+.012,z+.034,.034,.034,.027),
  ]),
 ],
} satisfies Partial<Record<GardenSpecies,BloomPiece[]>>;
export type NewFlower=keyof typeof ISLAND_NEW_BLOOMS;
export function originalBloom(species:GardenSpecies|undefined):readonly BloomPiece[]|undefined{
 return species&&Object.hasOwn(ISLAND_NEW_BLOOMS,species)?ISLAND_NEW_BLOOMS[species as NewFlower]:undefined;
}
export const BLOOM_PIECE_LIMIT=Math.max(...Object.values(ISLAND_NEW_BLOOMS).map(x=>x.length));
