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
 // Calla: one curled spathe wrapped around a single waxy spadix.
 callaLily:[
  stem(.28,.568),stem(.242,.484,-.098,.095,.22),leaf(-.139,.292,.107,.266,.159,.075,-.49),leaf(.141,.234,-.040,.28,.145,.088,.74),
  piece('petal',0,.577,.006,.087,.131,.096),
  ...[-2,-1,0,1,2].map(i=>{const a=i*.79;return piece('petal',.088*Math.sin(a),.616-.006*Math.abs(i),-.091*Math.cos(a),.131,.197-.013*Math.abs(i),.040,.02,-a,.25*a);}),
  piece('petal',.107,.548,.097,.073,.119,.074,.25,.09,-.61),
  piece('#e5b252',-.009,.653,.013,.040,.156,.043,.16,0,.13),
  piece('#e7ca6a',-.014,.733,.001,.035,.060,.038,.16,0,.18),
 ],
 // Kangaroo paw: forked, fuzzy tubular flowers with a split "paw" tip.
 kangarooPaw:[
  stem(.326,.648),stem(.442,.426,-.101,.016,.49),stem(.479,.386,.104,-.022,-.54),
  leaf(-.129,.208,.012,.074,.384,.066,.69),leaf(.120,.211,-.035,.065,.407,.064,-.63),
  ...[[-.178,.585,.022],[-.084,.648,.055],[.037,.735,-.028],[.178,.658,.046]].flatMap(([x,y,z],i)=>[
   piece('petal',x,y,z,.068,.144,.063,.14,.13,(-1+i*.61)*.60),
   piece('petal',x+.024,y+.064,z+.020,.097,.065,.073,.23,.12,-.46),
   piece('#ced47c',x+.036,y+.085,z+.033,.072,.028,.026,.28,.27,-.46),
  ]),
 ],
 // Venus flytrap: three hinged pairs of leaf lobes plus a small stalk flower.
 venusFlytrap:[
  ...[[-.186,.124,.041,-.7],[.142,.112,.124,.64],[.087,.132,-.149,.11]].flatMap(([x,y,z,a])=>[
   leaf(x*.6,y*.64,z*.56,.207,.046,.074,a*.53),
   piece('#759851',x-.027,y,z,.110,.048,.137,.34,a,.44),
   piece('#ae7167',x-.027,y+.022,z,.082,.024,.096,.34,a,.44),
   piece('#7da15b',x+.049,y,z,.114,.048,.139,-.22,a,-.54),
   piece('#aa776e',x+.049,y+.020,z,.083,.024,.097,-.22,a,-.54),
   ...[-1,1].map(s=>piece('#bdc68a',x+s*.089,y+.042,z+s*.018,.023,.056,.020,.24,a,-s*.34)),
  ]),
  stem(.281,.549,-.057,-.021,.14),piece('petal',-.063,.552,-.021,.147,.053,.110),
  piece('#e7cc78',-.064,.579,-.019,.051,.036,.044),
 ],
 // Cape sundew: a rosette of narrow sticky leaves, bearing distinct dew tips.
 capeSundew:[
  stem(.28,.56,.031,.028,-.16),piece('petal',.089,.56,.036,.115,.045,.103),piece('#eec893',.086,.587,.040,.043,.044,.034),
  stem(.235,.47,-.043,-.037,.21),piece('petal',-.081,.472,-.038,.091,.042,.083),
  ...Array.from({length:6},(_,i)=>{const a=i*Math.PI/3+.23,c=Math.cos(a),s=Math.sin(a);return [
   piece('#6ca36e',.108*c,.114,.108*s,.231,.043,.055,0,-a,.29),
   piece('#a66d66',.195*c,.152,.195*s,.117,.041,.073,0,-a,.23),
   piece('#e9bbb8',.223*c,.186,.223*s,.047,.046,.043,0,-a,.15),
  ];}).flat(),
 ],
 // Globe amaranth: separate round dry bract heads atop three slim stems.
 globeAmaranth:[
  leaf(-.122,.201,.016,.247,.060,.105,-.40),leaf(.137,.266,-.025,.24,.066,.113,.36),leaf(.02,.332,.118,.13,.061,.147,-.27),
  ...[[-.153,.452,.019],[.115,.613,.067],[.022,.724,-.089]].flatMap(([x,y,z],i)=>[
   stem(y/2,y,x,z,(1-i)*.16),piece('petal',x,y,z,.134,.137,.132),
   ...Array.from({length:4},(_,j)=>{const a=j*Math.PI/2;return piece('petal',x+.044*Math.cos(a),y+(j%2?.037:-.021),z+.045*Math.sin(a),.085,.081,.083,0,-a,.18);}),
  ]),
 ],
 // Saffron: low goblet with three separate red stigma branches.
 saffronCrocus:[
  ...[-1,1].flatMap(s=>[leaf(s*.087,.153,-.027,.044,.304,.044,-s*.36),leaf(s*.117,.134,.053,.045,.267,.053,-s*.57)]),
  stem(.171,.349),piece('#e3c761',0,.357,0,.075,.114,.071),
  ...petals(6,.362,.075,.097,.174,.091,-.29,.13),
  ...Array.from({length:3},(_,i)=>{const a=.22+i*2*Math.PI/3;return piece('#bd4d4a',.043*Math.cos(a),.446,.043*Math.sin(a),.025,.15,.026,0,-a,-.28);}),
 ],
 // Cockscomb: linked zig-zag crest, flat from front and ridged from above.
 cockscomb:[
  stem(.301,.599),leaf(-.137,.22,.025,.245,.070,.091,-.48),leaf(.118,.311,.045,.247,.090,.098,.44),leaf(.081,.359,-.074,.204,.076,.084,.72),
  piece('petal',0,.544,0,.218,.112,.108),piece('petal',0,.613,0,.263,.099,.102),
  ...Array.from({length:9},(_,i)=>{
   const x=-.192+i*.048,y=.63+.091*Math.cos((i-4)*.29)+.022*(i%2?-1:1);
   return piece('petal',x,y,.017*(i%2?-1:1),.078,.066,.088,.15,.3,-.2);
  }),
  ...[-1,1].map(s=>piece('#b67079',s*.131,.625,.050,.127,.032,.040,0,0,s*.40)),
 ],
 // Cyclamen: two lowered flower centers, each with reflexed upright petals.
 cyclamen:[
  ...Array.from({length:5},(_,i)=>{const a=i*Math.PI*2/5;return piece(i%2?'#7e9e75':'#609468',.133*Math.cos(a),.117,.13*Math.sin(a),.200,.079,.147,.1,-a,-.24);}),
  stem(.247,.509,-.102,.022,.16),stem(.271,.554,.105,-.035,-.20),
  ...[[-.124,.477,.040],[.129,.538,-.038]].flatMap(([x,y,z])=>[
   piece('#a87083',x,y,z,.082,.068,.086),
   ...Array.from({length:5},(_,i)=>{const a=i*Math.PI*2/5;return piece('petal',x+.053*Math.cos(a),y+.080,z+.049*Math.sin(a),.059,.155,.058,0,-a,.39);}),
  ]),
 ],
 // Round parasol leaves with visible centers and an offset funnel and spur.
 nasturtium:[
  ...[[-.178,.142,.075],[.159,.191,.092],[.034,.223,-.159]].flatMap(([x,y,z])=>[
   stem(y*.53,y,x*.8,z*.82,-x*.77),piece('#78a566',x,y,z,.202,.049,.202,.16,0,x*.89),
   piece('#a6c77b',x,y+.028,z,.043,.018,.041,.16),
  ]),
  stem(.226,.46,.070,.021,-.23),piece('#d19155',.126,.445,.058,.086,.067,.106,-.23),
  ...Array.from({length:5},(_,i)=>{
   const a=i*2*Math.PI/5-.11;
   return piece('petal',.124+.091*Math.cos(a),.49+.073*Math.sin(a),.133,.138,.089,.049,.17,0,a);
  }),piece('#d68b47',.129,.489,.143,.069,.054,.036),piece('#dcaf68',.108,.442,.002,.042,.122,.045,.77),
 ],
 // Nodding bell with contrasting check marks, narrow upright leaves.
 snakeHeadFritillary:[
  stem(.322,.643),stem(.637,.154,.059,.006,1.10),stem(.569,.122,.125,.015,.31),
  ...[-1,1].flatMap(k=>[leaf(k*.081,.203,-.019,.045,.326,.058,k*-.49),leaf(k*.111,.294,.048,.044,.252,.049,k*-.61)]),
  piece('petal',.127,.552,.013,.115,.127,.108),
  ...Array.from({length:5},(_,i)=>{
   const a=i*2*Math.PI/5+.31;return piece('petal',.127+.061*Math.cos(a),.463,.014+.061*Math.sin(a),.084,.187,.069,.03,-a,.31);
  }),
  ...Array.from({length:8},(_,i)=>{
   const a=(i%4)*Math.PI/2+.27,dy=i>=4?.043:-.032;
   return piece(i>=4?'#caaea4':'#7b5875',.127+.092*Math.cos(a+.21*(i>=4?1:-1)),.463+dy,.014+.092*Math.sin(a+.21*(i>=4?1:-1)),.040,.042,.024,0,-a,.12);
  }),
 ],
 // Slender climbing vine with paired leaflets, curls and ruffled pea flowers.
 sweetPea:[
  stem(.302,.596,-.111,-.055,-.20),stem(.495,.469,.048,.038,.27),
  ...[[-.121,.213,.011],[.056,.357,.035],[-.074,.513,-.034]].flatMap(([x,y,z])=>[
   leaf(x-.066,y,z,.127,.061,.083,-.35),leaf(x+.062,y+.018,z,.133,.068,.081,.42),
  ]),
  ...Array.from({length:5},(_,i)=>{
   const a=i*.92-.8;return leaf(.121+.053*Math.cos(a),.669+.053*Math.sin(a),.027,.055,.027,.041,a,'#a4ba7e');
  }),
  ...[[-.157,.493,.088],[.041,.643,.097]].flatMap(([x,y,z])=>[
   piece('petal',x,y+.044,z,.160,.102,.058,-.15,0,.22),
   piece('petal',x-.043,y-.017,z+.047,.094,.074,.053,.29,.04,-.35),
   piece('petal',x+.052,y-.024,z+.063,.105,.061,.043,.20,-.02,.39),
   piece('#e9c6af',x+.013,y-.037,z+.092,.056,.047,.026),
  ]),
 ],
 // Woody fork with two true brush heads; thin projecting filaments end in dots.
 bottlebrush:[
  piece('#836e52',-.088,.289,-.019,.059,.574,.057,0,0,-.25),
  piece('#836e52',.031,.444,.041,.049,.420,.042,0,0,-.49),
  ...[-1,1].flatMap(k=>[leaf(.118*k,.193,.028,.07,.227,.057,-.78*k),leaf(.131*k,.332,-.020,.057,.225,.054,-.95*k)]),
  ...[[-.144,.552,-.049,-.62],[.156,.622,.071,.84]].flatMap(([x,y,z,tilt])=>[
   piece('#876245',x,y,z,.058,.263,.052,0,0,-tilt),
   ...Array.from({length:7},(_,i)=>{
    const a=i*2*Math.PI/7,off=(i-3)*.033;
    return piece('petal',x+off*Math.sin(tilt)+.061*Math.cos(a),y+off*Math.cos(tilt),z+.061*Math.sin(a),.167,.022,.022,.16,-a,.14);
   }),
  ]),
 ],
 // Broad flattened cactus stems, fine sepals and a high white inner rosette.
 nightCereus:[
  ...[-1,1].flatMap(s=>Array.from({length:3},(_,i)=>
   piece(i%2?'#729b66':'#618857',s*(.032+i*.061),.113+i*.109,.025+s*.076,.139,.209,.043,.13,s*.38,s*-.46))),
  stem(.275,.372,.067,.061,-.23),
  ...petals(8,.523,.158,.220,.042,.036,-.22,.28),
  ...petals(6,.577,.119,.217,.066,.078,-.42,.05),
  piece('#edcf93',0,.629,.001,.080,.092,.08),
 ],
 // Upright raceme with a crown of green bracts above the small florets.
 pineappleLily:[
  stem(.337,.680),
  ...Array.from({length:5},(_,i)=>{const a=i*2*Math.PI/5+.2;return piece('#7c9d55',.135*Math.cos(a),.181,.137*Math.sin(a),.31,.084,.069,.09,-a,.51);}),
  ...Array.from({length:10},(_,i)=>{
   const a=i*2.397, y=.37+i*.035,r=.075-i*.002;
   return piece('petal',r*Math.cos(a),y,r*Math.sin(a),.129-i*.002,.055,.059,0,-a,-.09);
  }),
  ...Array.from({length:5},(_,i)=>{const a=i*2*Math.PI/5;return piece('#8bb65e',.064*Math.cos(a),.748,.064*Math.sin(a),.132,.065,.052,0,-a,-.75);}),
 ],
 // Four flowers arc up on one side; long stamens sweep out like spider legs.
 spiderFlower:[
  stem(.356,.706),
  ...[-1,1].flatMap(s=>Array.from({length:3},(_,i)=>leaf(s*(.067+i*.045),.272+i*.031,.029-i*.056,.131,.057,.061,s*(.11+i*.47)))),
  ...Array.from({length:5},(_,i)=>{const a=i*2*Math.PI/5+.48;return piece('petal',.124*Math.cos(a),.725+.027*(i%2),.123*Math.sin(a),.156,.110,.066,.17,-a,-.45);}),
  ...Array.from({length:7},(_,i)=>{const a=i*2*Math.PI/7+.28;return piece('#995679',.157*Math.cos(a),.655,.157*Math.sin(a),.245,.018,.018,.08,-a,-.38);}),
  piece('#e6b398',0,.702,0,.085,.057,.081),
 ],
 // Flat top of tiny clustered flowers on forked branches over fern-like leaves.
 yarrow:[
  stem(.29,.579),
  ...[-1,1].flatMap(s=>Array.from({length:4},(_,i)=>leaf(s*(.032+i*.035),.193+i*.027,.043-.022*i,.089,.031,.039,s*.72))),
  ...[[-.125,.619,-.089],[.105,.646,-.092],[.148,.655,.087],[-.109,.645,.108],[.003,.676,.019]].flatMap(([x,y,z],i)=>[
   stem(.49,.31,x*.57,z*.60,-x*2.7),
   piece('petal',x,y,z,.145,.059,.126),
   piece('#ead290',x+.016*(i%2?1:-1),y+.027,z+.014,.054,.022,.048),
  ]),
 ],
 // Woolly star bracts with a low alpine rosette.
 edelweiss:[
  stem(.25,.51),...[-1,1].flatMap(i=>[leaf(i*.12,.095,.055,.24,.059,.095,i*.29),leaf(i*.094,.24,-.044,.172,.051,.074,i*.56)]),
  ...petals(7,.517,.119,.204,.049,.081,-.29,.13),
  ...petals(4,.548,.053,.094,.054,.044,-.26,.58),
  ...Array.from({length:5},(_,i)=>piece('#d3bb6d',.041*Math.cos(i*1.257),.577,.041*Math.sin(i*1.257),.051,.037,.052)),
 ],
 // Claws hang from two curved green racemes, not upright petals.
 jadeVine:[
  stem(.36,.73),stem(.667,.29,.105,0,-.68),stem(.656,.27,-.098,.044,.71),
  leaf(-.127,.386,0,.273,.08,.128,-.56),leaf(.12,.458,.028,.243,.077,.122,.49),
  ...[-1,1].flatMap(i=>Array.from({length:4},(_,j)=>{
   const x=i*(.166+j*.023),y=.728-j*.076,z=i*.045+j*.026;
   return [piece('petal',x,y,z,.093,.114,.067,.15,0,-i*.36),piece('petal',x-i*.028,y-.054,z+.032,.051,.085,.047,-.53,0,i*.50)];
  }).flat()),
 ],
 // Two large bat-shaped bracts and fine hanging whiskers.
 batFlower:[
  stem(.287,.58),leaf(-.146,.126,.033,.275,.066,.148,-.36),leaf(.143,.232,-.032,.25,.065,.141,.40),
  ...[-1,1].flatMap(i=>[
   piece('petal',i*.139,.610,.038,.254,.188,.088,.14,0,i*.51),
   piece('petal',i*.083,.655,.002,.169,.159,.072,.1,0,i*.62),
   ...Array.from({length:4},(_,j)=>piece('#61364f',i*(.072+.044*j),.472-j*.019,.093+j*.029,.024,.244-.025*j,.022,.14,0,i*(.28+j*.197))),
  ]),
  ...[-1,0,1].map(i=>piece('#ad7d81',i*.044,.576,.108,.052,.056,.045)),
 ],
 // Jug bodies, flared lips and raised lids read as traps from the front.
 pitcherPlant:[
  ...[-1,1].flatMap(i=>[
   leaf(i*.105,.09,-i*.044,.206,.051,.089,i*.39),
   stem(.195,.35,i*.083,-.073,-i*.38),
   piece('#8fb363',i*.161,.204,.054,.134,.295,.127,.12,0,i*.10),
   piece('petal',i*.168,.342,.062,.148,.052,.141,-.08),
   piece('#6a3643',i*.168,.367,.067,.094,.022,.094,-.08),
   stem(.402,.093,i*.169,.009),piece('petal',i*.165,.454,.005,.148,.048,.106,.40),
   piece('#b66c6c',i*.19,.236,.112,.035,.15,.023,.12),
  ]),
 ],
 // Pairs of split stones, with one flower emerging from the seam.
 lithops:[
  ...[[-.152,-.077,.226],[.137,-.056,.199],[.029,.124,.256]].flatMap(([x,z,h])=>[-1,1].flatMap(i=>[
   piece('#a99a76',x+i*.052,h*.51,z,.104,h,.153,0,0,i*.09),
   piece('#c7b996',x+i*.054,h*.91,z+.012,.079,.042,.112,0,0,i*.09),
  ])),
  ...Array.from({length:8},(_,i)=>{
   const a=i*Math.PI/4;return piece('petal',.029+.074*Math.cos(a),.29,.124+.076*Math.sin(a),.132,.029,.037,0,-a,-.27);
  }),
  piece('#edb255',.029,.301,.124,.065,.042,.065),
 ],
 // Inflated angular buds beside the open five-point flowers.
 balloonFlower:[
  stem(.33,.66),stem(.263,.36,-.139,.04,.38),stem(.265,.34,.134,.04,-.42),
  ...[-1,1].flatMap(i=>[leaf(i*.119,.204,.044,.215,.058,.087,i*.52),piece('petal',i*.187,.466,.072,.132,.145,.128,0,.78,i*.17),piece('#fff0db',i*.187,.508,.113,.029,.062,.026,0,0,i*.1)]),
  ...petals(5,.677,.127,.214,.055,.105,-.15,.18),
  ...petals(4,.686,.053,.084,.025,.031,-.09,.32),
  piece('#ead481',0,.711,0,.063,.047,.065),
 ],
 // Segmented succulent arms with a single thick, mottled star.
 stapelia:[
  ...[-1,0,1].flatMap(i=>[piece('#589254',i*.126,.164,-.052,.112,.331,.102,.11,0,-i*.29),piece('#87ab68',i*.15,.283,-.016,.062,.189,.059,.08,0,-i*.32)]),
  stem(.308,.19,0,.078,-.15),
  ...Array.from({length:5},(_,i)=>{
   const a=i*Math.PI*.4,c=Math.cos(a),s=Math.sin(a);
   return [piece('petal',.115*c,.429,.069+.116*s,.222,.068,.129,.13,-a,-.27),piece('#864d55',.166*c,.462,.069+.166*s,.109,.029,.052,.11,-a,-.20)];
  }).flat(),
  piece('#6f3a53',0,.473,.069,.104,.058,.105),piece('#c19d5f',0,.505,.069,.051,.034,.053),
 ],
 // Three soft ovoid seedheads and narrow, arcing grassblades.
 hareTailGrass:[
  ...[-1,0,1].flatMap(i=>{
   const x=i*.135,y=.62+(i===0?.217:i>0?.041:0),z=i*.044;
   return [
    stem(y*.46,y*.91,x*.57,z,-i*.14),leaf(x*.88,.211,z,.055,.377,.045,-i*.39),
    leaf(x*.64-.046,.336,z+.037,.041,.292,.041,-i*.39-.27),
    piece('petal',x,y,z,.118,.192,.113,.13,0,-i*.15),
    piece('petal',x-.012,y+.063,z,.078,.110,.082,.13,0,-i*.15),
    piece('#e4d2a0',x+.027,y+.033,z+.045,.052,.139,.043,.15,0,-i*.22),
   ];
  }),
 ],
 // Dark jointed bamboo canes and narrow angular leaf fans.
 blackBamboo:[
  ...[-1,0,1].flatMap(i=>{
   const x=i*.137,z=-i*.066,h=i===0?.91:i<0?.71:.79,ink=i===0?'#3b343b':'#53504b';
   return [piece(ink,x,h*.5,z,.066,h,.063,0,0,-i*.10),
    ...[.28,.54,.78].map(f=>piece('#b7a479',x+i*.09*f,h*f,z,.073,.022,.071,0,0,-i*.10)),
    ...[-1,1].map(j=>leaf(x+j*.079,h*(j===1?.82:.68),z+j*.028,.188,.037,.078,j*.35,'#73965b')),
    piece('petal',x+i*.072,h*.92,z+.025,.116,.034,.068,.15,0,-i*.34)];
  }),
 ],
 // Tiered opposing rows of folding leaflets and two pink puff heads.
 sensitivePlant:[
  stem(.233,.47),...[-1,1].flatMap(i=>[
   stem(.266,.388,i*.115,.023,-i*.55),
   ...Array.from({length:6},(_,k)=>{
    const x=i*(.063+Math.floor(k/2)*.061),y=.16+Math.floor(k/2)*.041;
    return piece(k%2?'#80a65d':'#57864e',x,y,k%2?.063:-.061,.094,.033,.106,.30,0,i*.35);
   }),
   piece('petal',i*.091,i===1?.51:.43,i*.081,.113,.11,.108),
   piece('petal',i*.083,i===1?.54:.468,i*.081+.035,.076,.065,.074),
  ]),
 ],
 // Large thin, translucent-looking oval seed discs on forked stems.
 lunaria:[
  stem(.36,.72),leaf(-.128,.138,.048,.241,.091,.135,-.47),leaf(.141,.199,-.054,.232,.093,.163,.43),
  ...[[-.157,.49,.071,-.26],[.154,.586,-.071,.33],[-.097,.701,-.062,-.37],[.090,.791,.051,.27]].flatMap(([x,y,z,rot])=>[
   stem(y*.76,y*.49,x*.56,z*.7,-Math.sign(x)*.48),
   piece('#b2a487',x,y,z,.132,.21,.021,0,.38,rot),
   piece('petal',x,y,z+.019,.102,.171,.016,0,.38,rot),
   piece('#fff3c9',x,y,z+.030,.018,.13,.015,0,.38,rot),
  ]),
 ],
 // A compact waxy hive rising from tropical blades.
 beehiveGinger:[
  stem(.36,.72),...[-1,1].flatMap(i=>[leaf(i*.152,.259,i*.071,.27,.106,.148,i*.48),leaf(i*.124,.371,-i*.05,.244,.079,.131,i*.58)]),
  ...Array.from({length:5},(_,i)=>{
   const r=.111-i*.012,y=.449+i*.081;
   return Array.from({length:3},(_,j)=>{const a=j*2*Math.PI/3+i*.39;return piece('petal',r*Math.cos(a),y,r*Math.sin(a),.126-i*.012,.093,.092,0,-a,-.37);});
  }).flat(),
  piece('#eccf7d',0,.852,0,.071,.055,.068),
 ],
 // Low alpine mat with two tall open, angular trumpets.
 alpineGentian:[
  ...[-1,1].flatMap(i=>{const x=i*.109,y=i===1?.487:.392,z=i*.067;return [
   stem(.16,.32,x*.66,z,-i*.33),leaf(x-i*.038,.092,z,.219,.06,.102,i*.32),
   piece('petal',x,y-.093,z,.109,.207,.093,.13,0,-i*.18),
   ...Array.from({length:5},(_,j)=>{const a=j*1.257;return piece('petal',x+.053*Math.cos(a),y,z+.053*Math.sin(a),.113,.091,.062,.18,-a,.55);}),
   piece('#324967',x,y-.036,z,.068,.042,.068),
  ];}),
 ],
 // Shield frond at the base and two recognizable forked antler fronds.
 staghornFern:[
  piece('#a8b672',0,.121,.021,.241,.192,.157,.22),
  ...[-1,1].flatMap(i=>[
   leaf(i*.081,.284,i*.045,.084,.353,.114,-i*.42),
   leaf(i*.146,.483,i*.064,.089,.273,.082,-i*.25),
   leaf(i*.188,.611,i*.071,.066,.221,.064,-i*.47),
   leaf(i*.249,.674,i*.081,.059,.179,.054,-i*.78),
   leaf(i*.111,.623,i*.057,.048,.177,.057,i*.48),
   leaf(i*.183,.762,i*.079,.049,.193,.052,i*.10),
   leaf(i*.067,.424,-i*.070,.066,.201,.062,i*.43),
  ]),
  piece('petal',.003,.206,.112,.16,.038,.047,.39),
 ],
 // Two purple triplets on thin stems, alongside pale overhead blossoms.
 purpleOxalis:[
  ...[-1,1].flatMap(i=>[
   stem(.153,.301,i*.092,i*.099,-i*.36),
   ...Array.from({length:3},(_,j)=>{const a=2.094*j+.31*i;return piece('#825080',i*.115+.071*Math.cos(a),.302+i*.027,i*.080+.071*Math.sin(a),.142,.036,.094,.18,-a,.34);}),
  ]),
  stem(.271,.54,0,-.07),stem(.282,.42,.126,.042,-.34),
  ...petals(5,.547,.054,.092,.039,.054,-.28,.14),
  ...Array.from({length:4},(_,j)=>{const a=j*1.571;return piece('petal',.154+.041*Math.cos(a),.506,.058+.041*Math.sin(a),.077,.035,.047,.2,-a,.32);}),
  piece('#d3c870',0,.56,.01,.045,.036,.045),
 ],
 // Tree-like branching stem, overlapping rounded succulent leaves and tiny buds.
 jadeTree:[
  piece('#93715a',0,.25,.001,.082,.49,.081),
  ...[-1,1].flatMap(i=>[
   piece('#a88265',i*.082,.357,i*.025,.053,.29,.052,0,0,-i*.68),
   ...[.28,.38,.48,.57,.66].map((y,j)=>leaf(i*(.070+(j%3)*.060),y,i*.055+((j%2)*.074),.172,.084,.119,i*(.22+j*.09),'#75a466')),
   piece('petal',i*.139,.681,i*.04,.046,.044,.043),piece('petal',i*.081,.709,i*.09,.047,.043,.045),
  ]),
 ],
 // Successive oval padded segments with small pale areoles and a top bloom.
 pricklyPear:[
  piece('#689861',0,.205,0,.239,.388,.120,.06),
  ...[-1,1].flatMap(i=>[
   piece('#76a46d',i*.124,.415,i*.037,.177,.302,.093,.1,0,-i*.51),
   piece('#93ae6e',i*.190,.563,i*.050,.133,.227,.077,.1,0,-i*.45),
   ...[.235,.393,.502,.571].map((y,j)=>piece('#e0d0a2',i*(.069+.036*j),y,.065+i*.011,.026,.021,.013)),
  ]),
  ...Array.from({length:5},(_,j)=>{const a=j*1.257;return piece('petal',.209+.045*Math.cos(a),.681,.066+.043*Math.sin(a),.081,.071,.049,0,-a,-.38);}),
  piece('#f7d575',.209,.726,.066,.048,.036,.044),
 ],
 // Pendants with swept sepals, a separate skirt and protruding stamens.
 fuchsia:[
  stem(.34,.68),...[-1,1].flatMap(i=>{
   const x=i*.16,y=i===1?.627:.541,z=i*.073;
   return [stem(y-.013,.279,x*.63,z*.48,-i*.61),leaf(i*.13,.294,z*.44,.232,.086,.131,i*.46),
    piece('#b94f6a',x,y,z,.067,.139,.065,0,0,-i*.15),
    ...Array.from({length:4},(_,j)=>{const a=j*1.571;return piece('#e08195',x+.051*Math.cos(a),y-.055,z+.052*Math.sin(a),.115,.045,.055,.25,-a,.55);}),
    piece('petal',x,y-.101,z,.135,.109,.124),
    piece('petal',x,y-.146,z,.101,.068,.101),
    piece('#f4bf8d',x,y-.20,z,.023,.094,.022),
   ];
  }),
 ],
 // A trailing mat of striped elongated leaves, with an off-centre cluster.
 inchPlant:[
  ...[-1,1].flatMap(i=>[
   stem(.113,.232,0,i*.07,-i*.55),
   ...Array.from({length:4},(_,j)=>{const x=i*(.046+j*.06),z=i*.024+(j%2===0?-.057:.057),y=.267-j*.038;return [
    leaf(x,y,z,.165,.054,.093,i*(.24+j*.09),'#675572'),piece('#a8b9ae',x,y+.023,z,.140,.016,.034,0,0,i*(.24+j*.09)),
   ];}).flat(),
  ]),
  piece('petal',.056,.315,.074,.095,.048,.073),piece('petal',.104,.313,.022,.081,.045,.062),piece('petal',.147,.284,.067,.072,.045,.072),
 ],
 // Two unmistakably one-sided fan corollas above broad beach leaves.
 fanFlower:[
  ...[-1,1].flatMap(i=>{
   const x=i*.115,y=i===1?.553:.456,z=.071*i;
   return [stem(.206,.42,x*.68,z*.48,-i*.21),
    leaf(x-i*.054,.198,z,.242,.076,.115,-i*.42),leaf(x+i*.056,.124,z,.195,.067,.124,i*.42),
    ...Array.from({length:5},(_,j)=>{const a=-.54+j*.56;return piece('petal',x+.082*Math.cos(a),y+.037*Math.sin(a),z+.077*Math.sin(a),.131,.05,.071,0,-a,-.18);}),
    piece('#e9c780',x+.005,y-.016,z,.060,.05,.052),
   ];
  }),
 ],
} satisfies Partial<Record<GardenSpecies,BloomPiece[]>>;
export type NewFlower=keyof typeof ISLAND_NEW_BLOOMS;
export function originalBloom(species:GardenSpecies|undefined):readonly BloomPiece[]|undefined{
 return species&&Object.hasOwn(ISLAND_NEW_BLOOMS,species)?ISLAND_NEW_BLOOMS[species as NewFlower]:undefined;
}
export const BLOOM_PIECE_LIMIT=Math.max(...Object.values(ISLAND_NEW_BLOOMS).map(x=>x.length));
