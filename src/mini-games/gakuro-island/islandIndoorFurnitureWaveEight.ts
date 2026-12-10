/** Original antiques, classroom props, magical furnishings and orbital equipment. */
const item=(names:readonly[string,string,string],icon:string,coin:number,stand:0|1|2)=>({names,icon,coin,stand});
export const INDOOR_FURNITURE_WAVE_EIGHT={
 antiqueRolltopDesk:item(['アンティークの蛇腹文机','Antique rolltop desk','アンティークの じゃばらづくえ'],'🪶',138,0),
 antiqueBellowsCamera:item(['蛇腹の木製カメラ','Antique bellows camera','じゃばらの もくせいカメラ'],'📷',126,1),
 antiqueWatchDisplay:item(['懐中時計の見本台','Pocket watch display','かいちゅうどけいの みほんだい'],'⌚',97,2),
 schoolBeamBalance:item(['理科室のてんびん','Classroom beam balance','りかしつの てんびん'],'⚖️',97,0),
 schoolAbacusBoard:item(['算数室の大型そろばん','Classroom abacus','さんすうしつの おおきな そろばん'],'🧮',94,1),
 schoolSkeletonStand:item(['理科室の骨格模型','Classroom skeleton model','りかしつの こっかくもけい'],'🦴',135,2),
 magicBroomRack:item(['魔女のほうき立て','Witch’s broom stand','まじょの ほうきたて'],'🧹',116,0),
 magicScryingMirror:item(['魔法の占い鏡','Scrying mirror','まほうの うらないかがみ'],'🪞',149,1),
 magicScrollCabinet:item(['魔法の巻物整理棚','Wizard’s scroll cabinet','まほうの まきものの たな'],'📜',131,2),
 orbitalRoverConsole:item(['月面探査車の管制卓','Lunar rover control console','げつめんたんさしゃの かんせいだい'],'🎛️',155,0),
 orbitalSampleArm:item(['軌道ラボの標本ロボットアーム','Orbital lab sample arm','きどうラボの ひょうほん ロボットアーム'],'🦾',148,1),
 orbitalAirRecycler:item(['宇宙船の空気再生装置','Starship air recycler','うちゅうせんの くうきさいせいそうち'],'🫧',139,2),
} as const;
export type IndoorFurnitureWaveEight=keyof typeof INDOOR_FURNITURE_WAVE_EIGHT;
export const isIndoorFurnitureWaveEight=(id:string):id is IndoorFurnitureWaveEight=>Object.hasOwn(INDOOR_FURNITURE_WAVE_EIGHT,id);
type Piece=(c:string,x:number,y:number,z:number,w:number,h:number,d:number)=>{rotation:{x:number;y:number;z:number}};
export function buildIndoorFurnitureWaveEight(id:IndoorFurnitureWaveEight,b:Piece,o:Piece){
 const oak='#b48860',oakDark='#855d53',ivory='#f4e0bd',ink='#423c52',brass='#c8a05d',silver='#9aaebd',mint='#6eaa9a',rose='#d7828f',blue='#648db5',aqua='#a5e2de',white='#e6eddd',violet='#7f63a2';
 // Connector in the XY plane, used on the articulated tripod and sample arm.
 const link=(c:string,x1:number,y1:number,x2:number,y2:number,z:number,w:number)=>{const dx=x2-x1,dy=y2-y1;return b(c,(x1+x2)/2,(y1+y2)/2,z,w,Math.hypot(dx,dy),w).rotation.z=-Math.atan2(dx,dy);};
 switch(id){
  case 'antiqueRolltopDesk':
   for(const x of [-.279,.279])for(const z of [-.207,.178])b(oakDark,x,.225,z,.075,.42,.08).rotation.z=-x*.19;
   b(oakDark,0,.461,0,.668,.091,.548);b(oak,0,.525,.045,.709,.067,.531);
   b(oakDark,0,.695,-.215,.682,.353,.061);
   for(const x of [-.302,.302]){
    b(oak,x,.698,-.079,.065,.352,.292);
    o(ink,x,.876,-.129,.069,.098,.207);
   }
   for(let i=0;i<8;i++){const t=i/7;
    b(i%2?oak:oakDark,0,.858-.158*t*t,-.198+.211*t,.638,.042,.035).rotation.x=-.35-t*.85;
   }
   b(brass,0,.685,.025,.087,.023,.029);b(ivory,-.127,.566,.192,.244,.016,.163).rotation.y=.18;
   b(ink,.13,.577,.196,.112,.017,.021).rotation.y=.659;return;
  case 'antiqueBellowsCamera':
   link(oakDark,-.064,.65,-.287,.037,.104,.065);
   link(oakDark,.064,.65,.287,.037,.104,.065);
   b(oakDark,0,.326,-.127,.061,.636,.06).rotation.x=-.384;
   b(brass,0,.652,0,.376,.08,.297);
   b(oak,0,.848,-.184,.405,.303,.105);b(oakDark,0,.83,.137,.304,.265,.085);
   for(let i=0;i<7;i++)b(i%2?'#665374':ink,0,.844,-.151+i*.047,.345-i*.008,.267-i*.006,.043);
   o(brass,0,.842,.213,.199,.193,.071);o(ink,0,.842,.253,.137,.13,.04);
   o(blue,.014,.856,.275,.085,.071,.02);b(brass,-.196,.949,-.178,.064,.045,.045);return;
  case 'antiqueWatchDisplay':
   b(oakDark,0,.067,0,.632,.126,.558);b(oak,0,.164,0,.599,.067,.497);
   b(ink,0,.269,-.102,.416,.157,.111).rotation.x=-.22;
   o(brass,0,.440,.014,.324,.32,.1).rotation.x=-.244;
   o(ivory,0,.452,.061,.266,.265,.032).rotation.x=-.244;
   o(brass,0,.622,-.013,.08,.068,.057);o(ink,0,.459,.086,.029,.029,.016);
   b(ink,-.028,.486,.083,.017,.085,.014).rotation.z=.53;b(ink,.031,.455,.088,.076,.015,.014).rotation.z=-.25;
   for(let i=0;i<12;i++){const t=i*Math.PI/6;const y=Math.cos(t)*.102;
    b(oakDark,Math.sin(t)*.102,.452+y,.086-.243*y,.014,.023,.012).rotation.z=-t;
   }
   for(let i=0;i<12;i++)o(brass,.109+i*.012,.64-i*.027,-.043+i*.014,.034,.031,.032);return;
  case 'schoolBeamBalance':
   b(ink,0,.068,0,.613,.128,.424);b(oak,0,.156,0,.561,.081,.371);
   b(brass,0,.4,0,.06,.443,.058);o(brass,0,.665,0,.125,.08,.115);
   b(ink,0,.712,0,.638,.043,.056).rotation.z=.089;
   for(const x of [-.281,.281]){
    const y=.712+x*.09;
    for(const dx of [-.093,.093])link(ink,x,y,x+dx,y-.24,.002,.012);
    o(brass,x,y-.265,0,.224,.048,.223);o('#e8bc70',x,y-.239,0,.186,.018,.184);
   }
   for(const x of [.08,.147,.208])o(silver,x,.213,.118,.054,.083-x*.085,.054);
   b(ink,.051,.454,.028,.026,.175,.018).rotation.z=-.27;return;
  case 'schoolAbacusBoard':
   b(oak,0,.067,0,.684,.125,.318);
   for(const x of [-.301,.301])b(oakDark,x,.619,0,.058,1.086,.084);
   for(const y of [.21,1.144])b(oak,0,y,0,.649,.07,.111);
   for(let i=0;i<7;i++){
    const y=.31+i*.12;b(brass,0,y,0,.594,.02,.02);
    for(let j=0;j<6;j++){
     const x=j<3?-.245+j*.068+i*.01:.049+(j-3)*.071+i*.004;
     o(i<2?rose:i<4?mint:i<6?blue:ivory,x,y,0,.054,.077,.077);
    }
   }return;
  case 'schoolSkeletonStand':
   o(ink,0,.066,0,.48,.124,.43);b(silver,.023,.585,-.058,.055,1.051,.058);
   o(ivory,0,1.02,.002,.181,.191,.164);o(ivory,0,.932,.032,.129,.087,.122);
   for(const x of [-.038,.038])o(ink,x,1.025,.082,.042,.048,.018);
   for(let j=0;j<8;j++)o(ivory,0,.472+j*.053,.024,.066,.047,.071);
   for(let i=0;i<5;i++)for(const x of [-1,1])o(ivory,x*(.068-i*.004),.773-i*.051,.04,.162-i*.009,.037,.111-i*.004).rotation.y=-x*.2;
   for(const x of [-1,1]){
    o(ivory,x*.088,.495,.029,.113,.104,.088).rotation.z=x*.24;
    link(ivory,x*.094,.469,x*.14,.286,.029,.041);link(ivory,x*.14,.286,x*.113,.149,.039,.037);o(ivory,x*.114,.123,.065,.074,.048,.132);
    link(ivory,x*.149,.842,x*.233,.697,.033,.031);link(ivory,x*.233,.697,x*.226,.556,.051,.029);o(ivory,x*.226,.527,.052,.044,.07,.061);
   }return;
  case 'magicBroomRack':
   b(ink,0,.074,0,.64,.139,.493);b(oakDark,0,.442,-.178,.051,.699,.057);
   b(oak,0,.689,-.103,.631,.059,.231);b(violet,0,.735,-.181,.53,.083,.078);
   for(const [x,y,tilt,c] of [[-.207,.614,.245,brass],[.038,.64,-.12,rose],[.219,.606,-.20,mint]] as const){
    b(oak,x,y,.05,.031,.746,.038).rotation.z=tilt;
    for(let k=-2;k<=2;k++)b('#d8a55e',x+k*.026+Math.sin(tilt)*.26,.263,.05+k*.013,.027,.205,.039).rotation.z=tilt+k*.093;
    o(c,x+Math.sin(tilt)*.29,.327,.051,.153,.066,.101);
   }
   for(const x of [-.24,.24])o(violet,x,.135,.151,.091,.087,.09);return;
  case 'magicScryingMirror':
   b(ink,0,.072,.083,.622,.138,.483);
   for(const x of [-.19,.19])link(violet,x,.131,x*.52,.535,-.122,.058);
   b(violet,0,.332,-.118,.074,.474,.061);o(brass,0,.755,0,.576,.722,.17);
   o('#5360a2',0,.761,.071,.497,.645,.075);o('#85bad3',.024,.793,.107,.35,.444,.034).rotation.z=-.34;
   for(let i=0;i<7;i++){const t=i*Math.PI/6;o(pinkLike(i),Math.cos(t)*.261,.749+Math.sin(t)*.327,.103,.054,.056,.041);}
   o('#e8f6ec',-.105,.899,.130,.064,.067,.018);o('#d5e9fa',.103,.664,.134,.058,.055,.017);
   o(brass,0,1.114,0,.077,.112,.071);return;
  case 'magicScrollCabinet':
   b(ink,0,.083,0,.662,.159,.492);b(violet,0,.533,-.203,.609,.861,.083);
   for(const x of [-.288,.288])b(ink,x,.535,0,.072,.857,.491);
   for(const y of [.199,.40,.592,.78,.961])b(violet,0,y,0,.648,.061,.495);
   for(let i=0;i<4;i++)for(let j=0;j<3;j++){
    const x=(j-1)*.15,y=.273+i*.189,tilt=(i-j)*.072;
    o(j===1?ivory:'#d1a087',x,y,.025,.102,.104,.365).rotation.y=tilt;
    o(ink,x+.017,y,.209,.046,.049,.014);o(i%2?rose:brass,x,y+.051,.019,.059,.025,.063);
   }
   o(brass,0,1.01,-.014,.098,.071,.087);return;
  case 'orbitalRoverConsole':
   b(ink,0,.071,0,.71,.133,.563);
   for(const x of [-.259,.259])b(silver,x,.326,-.07,.112,.477,.257);
   b(blue,0,.531,.016,.694,.111,.512);b(ink,0,.601,.109,.625,.044,.288).rotation.x=-.18;
   for(const x of [-.179,.179]){
    b(ink,x,.822,-.147,.306,.297,.091).rotation.x=-.195;
    b('#6aaabb',x,.828,-.086,.257,.232,.024).rotation.x=-.195;
    for(let j=-1;j<=1;j++)b(j===0?aqua:blue,x+j*.063,.823-.047*j,-.064-.008*j,.034,.109+.027*j,.012).rotation.x=-.195;
   }
   b(silver,-.202,.691,.181,.027,.143,.026).rotation.x=-.17;
   o(rose,-.202,.766,.174,.062,.064,.064);
   for(let j=0;j<5;j++)b(j%2?brass:aqua,j*.052-.025,.641,.209,.04,.024,.051);return;
  case 'orbitalSampleArm':
   b(ink,0,.064,0,.642,.123,.586);o(blue,-.107,.168,.021,.291,.167,.254);
   for(const [x,y] of [[-.107,.256],[-.248,.575],[.045,.856],[.226,.751]]){
    o(silver,x,y,.021,.142,.142,.117);o(ink,x,y,.086,.072,.073,.025);
   }
   link(blue,-.107,.256,-.248,.575,.021,.081);link(silver,-.248,.575,.045,.856,.021,.081);link(blue,.045,.856,.226,.751,.021,.076);
   b(ink,.226,.661,.021,.108,.137,.055);
   for(const x of [.179,.273])link(ink,x,.663,x*.96,.588,.021,.022);
   o(mint,.218,.552,.023,.075,.072,.07);b(silver,.214,.159,.033,.219,.076,.192);return;
  case 'orbitalAirRecycler':
   b(ink,0,.075,0,.605,.149,.546);b(blue,0,.517,-.128,.528,.787,.229);
   for(const x of [-.148,.148]){
    b(silver,x,.484,.054,.219,.568,.188);
    o(silver,x,.772,.054,.219,.193,.189);o(silver,x,.203,.054,.219,.157,.192);
    for(const y of [.347,.635])b(ink,x,y,.151,.192,.071,.045);
    b(mint,x,.509,.16,.101,.119,.027);b(brass,x,.895,.036,.064,.15,.058);
   }
   b(ink,0,.971,.04,.548,.104,.243);
   b('#6d9bb2',0,.972,.169,.421,.084,.037);o(aqua,-.106,.975,.194,.065,.044,.018);
   for(let j=0;j<4;j++)o(white,.044+j*.031,.975,.196,.015,.026,.015);
   return;
 }
 function pinkLike(i:number){return i%2?rose:aqua;}
}
