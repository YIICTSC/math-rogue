/** Original miniature furnishings: every SKU is a different object, not a palette swap. */
const item=(names:readonly[string,string,string],icon:string,coin:number,stand:0|1|2)=>({names,icon,coin,stand});
export const INDOOR_FURNITURE_WAVE_SIX={
 schoolOHP:item(['教室の投影機','Classroom overhead projector','きょうしつの とうえいき'],'📽️',121,0),
 schoolPencilSharpener:item(['手回し鉛筆削り','Hand-crank pencil sharpener','てまわし えんぴつけずり'],'✏️',58,0),
 schoolBasketHoop:item(['体育館のバスケットゴール','Gym basketball hoop','たいいくかんの バスケットゴール'],'🏀',132,0),
 magicPotionStill:item(['魔法の蒸留器','Potion still','まほうの じょうりゅうき'],'⚗️',148,1),
 magicRuneArch:item(['魔法の石門','Rune arch','まほうの せきもん'],'🌀',151,1),
 magicCrystalBall:item(['占いの水晶玉','Fortune crystal ball','うらないの すいしょうだま'],'🔮',115,1),
 orbitalRepairDrone:item(['軌道工房の修理ドローン','Orbital repair drone','きどうこうぼうの しゅうりドローン'],'🤖',143,2),
 orbitalCryopod:item(['宇宙船の休眠カプセル','Starship stasis pod','うちゅうせんの きゅうみんカプセル'],'🛰️',156,2),
 orbitalAntenna:item(['深宇宙の受信アンテナ','Deep-space receiver','しんうちゅうの じゅしんアンテナ'],'📡',130,2),
 antiqueTypewriter:item(['旅行作家のタイプライター','Travel writer’s typewriter','りょこうさっかの タイプライター'],'⌨️',102,0),
 antiqueSewingMachine:item(['足踏みミシン','Treadle sewing machine','あしぶみ ミシン'],'🪡',124,1),
 parkFortuneBooth:item(['遊園地のおみくじ人形','Park fortune teller','ゆうえんちの おみくじ にんぎょう'],'🎟️',127,2),
 nordicMagazineSling:item(['北欧の雑誌ラック','Nordic magazine sling','ほくおうの ざっしラック'],'📰',72,0),
 coastalSurfRack:item(['海辺のサーフボード棚','Coastal surf rack','うみべの サーフボードだな'],'🏄',112,1),
 japaneseTeaBrazier:item(['和室の火鉢','Tatami charcoal brazier','わしつの ひばち'],'🍵',93,2),
} as const;
export type IndoorFurnitureWaveSix=keyof typeof INDOOR_FURNITURE_WAVE_SIX;
export const isIndoorFurnitureWaveSix=(id:string):id is IndoorFurnitureWaveSix=>Object.hasOwn(INDOOR_FURNITURE_WAVE_SIX,id);
type Piece=(c:string,x:number,y:number,z:number,w:number,h:number,d:number)=>{rotation:{x:number;y:number;z:number}};
export function buildIndoorFurnitureWaveSix(id:IndoorFurnitureWaveSix,b:Piece,o:Piece){
 const wood='#ad7854',walnut='#554044',copper='#b66c4d',brass='#d2a953',ivory='#f1dfb9',
  slate='#39475d',blue='#5a83a5',aqua='#92e9df',pink='#e38bb0',grey='#63738d',white='#dfebec';
 switch(id){
  case 'schoolOHP':
   b(slate,0,.085,0,.67,.17,.69);
   b(white,0,.19,0,.63,.13,.65);b('#9ad9d4',0,.266,.026,.47,.027,.46);
   b(grey,-.262,.511,-.246,.055,.54,.054);b(slate,-.13,.753,-.218,.32,.048,.059);
   b(slate,.028,.728,-.14,.24,.095,.19).rotation.x=.32;
   o(white,.028,.766,-.134,.141,.035,.119).rotation.x=.32;
   b(slate,.244,.235,.25,.052,.052,.052);return;
  case 'schoolPencilSharpener':
   b(wood,0,.086,0,.57,.17,.52);b('#ab4e4b',0,.352,-.031,.42,.48,.35);
   o(walnut,0,.458,.158,.206,.206,.062);o('#231c2b',0,.458,.197,.093,.093,.045);
   b('#eec768',.035,.492,.287,.039,.039,.26).rotation.y=.21;
   b(brass,.24,.43,-.047,.075,.034,.038);b(slate,.276,.387,-.058,.034,.137,.036);
   o(walnut,.304,.334,-.06,.099,.067,.069);b(ivory,0,.203,.128,.268,.088,.093);return;
  case 'schoolBasketHoop':
   b(slate,0,.074,-.14,.48,.148,.54);b(grey,0,.583,-.306,.061,1.07,.067);
   b(white,0,1.064,-.265,.69,.33,.051);b('#d5e9e3',0,1.065,-.229,.39,.235,.024);
   for(const x of [-.14,.14])b('#c35b59',x,1.049,-.207,.024,.141,.016);
   b('#c35b59',0,1.122,-.207,.28,.024,.016);b('#c35b59',0,.979,-.207,.28,.024,.016);
   for(let i=0;i<16;i++){const t=i*Math.PI/8,x=Math.sin(t)*.166,z=-.045+Math.cos(t)*.166;
    b('#d57843',x,.938,z,.066,.026,.028).rotation.y=t;
    b(white,x*.75,.835,-.045+(z+.045)*.75,.013,.19,.013).rotation.z=-x*.41;
   }o('#e77745',.248,.12,.173,.24,.24,.24);return;
  case 'magicPotionStill':
   for(const x of [-.22,.22])b(walnut,x,.084,0,.095,.16,.38);
   b(copper,0,.15,0,.63,.075,.48);o('#744675',-.083,.38,-.027,.49,.43,.44);
   o('#f1a379',-.083,.546,-.027,.39,.096,.377);o(copper,-.079,.606,-.027,.224,.13,.219);
   const points=[[-.08,.716],[.028,.777],[.145,.784],[.243,.715],[.277,.596]];
   for(let i=1;i<points.length;i++){const [x0,y0]=points[i-1],[x1,y1]=points[i];b(brass,(x1+x0)/2,(y1+y0)/2,-.027,.049,Math.hypot(x1-x0,y1-y0)+.027,.046).rotation.z=-Math.atan2(x1-x0,y1-y0);}
   o('#75d9c8',.276,.39,-.028,.193,.26,.191);b('#a887a5',.276,.534,-.028,.078,.073,.076);
   o(pink,-.127,.687,-.067,.056,.058,.056);return;
  case 'magicRuneArch':
   for(const x of [-.286,.286]){
    b(slate,x,.07,0,.174,.14,.42);
    for(let j=0;j<5;j++)b('#6d6998',x+(j%2?.014:0),.196+j*.111,0,.15,.106,.31);
    for(let j=0;j<4;j++){b(aqua,x,.226+j*.12,.168,.019,.064,.018).rotation.z=j%2?.68:-.65;}
   }
   for(let i=-3;i<=3;i++){const x=i*.083;b('#7979aa',x,.802-.96*x*x,0,.094,.158,.277).rotation.z=-i*.16;}
   o(pink,0,.808,.163,.117,.123,.038);o('#fff0f2',0,.834,.189,.042,.046,.017);return;
  case 'magicCrystalBall':
   for(let i=0;i<3;i++){const t=i*2*Math.PI/3;b(walnut,Math.sin(t)*.178,.13,Math.cos(t)*.178,.083,.245,.071).rotation.y=t;}
   o('#6f4d76',0,.264,0,.57,.148,.57);o(brass,0,.344,0,.36,.09,.357);
   o('#7775bd',0,.532,0,.399,.397,.398);
   o('#bfc0f4',.062,.618,.132,.213,.126,.069).rotation.z=-.4;
   o(white,.102,.678,.142,.068,.067,.035);o(pink,-.134,.481,.138,.05,.056,.039);
   return;
  case 'orbitalRepairDrone':
   for(const [x,z] of [[-.235,.235],[.235,.235]])b(slate,x,.074,z,.146,.148,.22);
   b(grey,0,.191,.19,.545,.108,.149);
   o(white,0,.473,-.027,.408,.317,.35);b(slate,0,.504,.133,.244,.14,.061);
   b(aqua,0,.506,.17,.164,.042,.03);
   for(const x of [-.285,.285]){
    b(grey,x*.82,.449,-.045,.199,.055,.065);
    o(blue,x,.405,-.042,.148,.23,.163);o(aqua,x,.282,-.042,.087,.022,.09);
   }
   b(grey,.08,.687,-.066,.021,.147,.023).rotation.z=-.25;
   o(pink,.1,.758,-.066,.056,.056,.052);return;
  case 'orbitalCryopod':
   b(slate,0,.098,0,.519,.196,.758);o(grey,0,.316,0,.566,.384,.757);
   o('#7caab0',0,.472,-.024,.474,.301,.641);
   o('#c2f7eb',-.116,.55,-.085,.1,.096,.368).rotation.x=-.1;
   for(const x of [-.243,.243])b(white,x,.323,.067,.046,.067,.565);
   b(slate,0,.271,.362,.254,.133,.072);b(aqua,-.044,.286,.402,.123,.049,.019);
   o(pink,.065,.278,.41,.044,.045,.016);return;
  case 'orbitalAntenna':
   b(slate,0,.065,-.024,.49,.13,.51);b(white,0,.372,-.034,.088,.544,.086);
   b(grey,0,.608,-.061,.31,.092,.126);o(blue,0,.803,-.025,.647,.172,.608).rotation.x=.61;
   o(white,0,.858,.02,.571,.095,.559).rotation.x=.61;
   for(let i=0;i<3;i++){const t=i*2*Math.PI/3;const x=Math.cos(t)*.163,z=Math.sin(t)*.12;
    b(grey,x,.95,.089+z,.025,.293,.024).rotation.z=x*2.9;
   }
   o(aqua,0,1.079,.113,.115,.117,.119);return;
  case 'antiqueTypewriter':
   b(wood,0,.066,0,.595,.132,.565);b(slate,0,.16,0,.501,.125,.492);
   b('#49918a',0,.217,.038,.453,.069,.36).rotation.x=-.16;
   b(walnut,0,.297,-.144,.472,.106,.16);o(slate,0,.36,-.17,.462,.113,.105);
   b(ivory,0,.475,-.211,.307,.222,.02).rotation.x=-.19;
   for(let j=0;j<3;j++)for(let i=-3;i<=3;i++)o(j===2?white:ivory,i*.055,.262-j*.012,.014+j*.057,.033,.031,.035);
   b(ivory,0,.257,.177,.217,.025,.041);return;
  case 'antiqueSewingMachine':
   for(const x of [-.241,.241]){
    b(walnut,x,.307,-.106,.046,.581,.06);b(walnut,x,.307,.142,.046,.581,.06);
    b(walnut,x,.089,.015,.067,.056,.364);
   }
   b(wood,0,.594,0,.604,.084,.475);
   b(slate,0,.675,0,.385,.068,.208);
   b(slate,.132,.826,-.057,.102,.254,.129);b(slate,.02,.932,-.057,.329,.084,.13);
   b(slate,-.139,.873,-.057,.1,.136,.124);b(brass,-.142,.778,-.029,.017,.073,.017);
   o(walnut,.207,.854,-.047,.061,.161,.167);o(brass,.246,.853,-.042,.032,.103,.105);
   b(pink,-.143,.724,.05,.19,.026,.189);b(walnut,0,.14,.018,.263,.049,.161).rotation.x=.3;return;
  case 'parkFortuneBooth':
   b(slate,0,.395,-.041,.546,.79,.403);b('#684973',0,.228,.17,.478,.366,.06);
   b(wood,0,.512,.06,.548,.073,.478);
   for(const x of [-.231,.231])b('#ae686f',x,.748,.125,.067,.519,.062);
   b('#8d525e',0,1.027,.033,.621,.135,.489);
   for(let i=-3;i<=3;i++)b(i%2?ivory:pink,i*.083,1.075,.183,.083,.071,.242).rotation.x=.18;
   o('#544d88',0,.676,.10,.226,.261,.202);o('#dfad83',0,.821,.12,.16,.163,.12);
   o(ivory,0,.912,.11,.217,.066,.173);o(aqua,0,.578,.22,.114,.114,.115);
   b(brass,0,.315,.205,.133,.03,.038);return;
  case 'nordicMagazineSling':
   for(const x of [-.236,.236]){
    b(wood,x,.247,0,.044,.548,.046).rotation.x=.54;
    b(wood,x,.247,0,.044,.548,.045).rotation.x=-.54;
   }
   for(const z of [-.126,.126])b(wood,0,.477,z,.507,.053,.046);
   for(let i=0;i<7;i++)b('#b38368',0,.313+Math.abs(i-3)*.036,(i-3)*.034,.44,.041,.038);
   for(const [x,c,tilt] of [[-.129,'#b87967',.26],[.022,aqua,-.23],[.147,ivory,.15]] as const){
    b(c,x,.43,0,.071,.225,.174).rotation.z=tilt;
   }return;
  case 'coastalSurfRack':
   b(wood,0,.07,0,.56,.14,.559);for(const x of [-.231,.231])b(walnut,x,.429,-.166,.05,.721,.054);
   b(wood,0,.605,-.143,.513,.07,.147);
   for(const [x,c,h,tilt] of [[-.145,'#dd8055',.9,.165],[.14,'#55a79c',1.02,-.105]] as const){
    o(c,x,.525,.022,.189,h,.097).rotation.z=tilt;
    b(ivory,x,.53,.068,.036,.479,.023).rotation.z=tilt;
    o(slate,x,.24,-.037,.056,.128,.085).rotation.z=tilt;
   }return;
  case 'japaneseTeaBrazier':
   for(const x of [-.157,.157])b(walnut,x,.063,0,.076,.126,.39);
   o('#7e625a',0,.229,0,.617,.336,.587);
   o('#c4906d',0,.356,0,.58,.13,.556);
   o('#453949',0,.415,0,.418,.053,.405);
   for(const [x,z,tilt] of [[-.068,-.082,-.61],[.063,.025,.44],[-.083,.086,.14]]){
    b('#615055',x,.436,z,.087,.069,.116).rotation.y=tilt;
    b('#e17a59',x,.473,z,.06,.023,.077).rotation.y=tilt;
   }
   o(slate,0,.553,0,.29,.161,.269);o('#75809a',0,.638,0,.172,.052,.177);
   o(brass,0,.677,0,.045,.042,.046);b(slate,.159,.569,0,.104,.071,.079).rotation.z=.54;
   return;
 }
}
