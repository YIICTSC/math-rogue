/** Original furniture for occupied urban homes: hybrid work, quiet reading and clutter control. */
const product=(names:readonly[string,string,string],icon:string,coin:number,stand:0|1|2)=>({names,icon,coin,stand});
export const INDOOR_FURNITURE_WAVE_TWENTY_ONE_A={
 hybridFoldawayWorkstation:product(["壁際の折り畳み仕事机","Fold-away apartment workstation","かべぎわの おりたたみ しごとづくえ"],'💻',144,0),
 hybridStandingWorkDesk:product(["高さ違いの立ち仕事テーブル","Home standing desk with keyboard ledge","たかさちがいの たちしごとテーブル"],'⌨️',151,1),
 hybridMonitorBridge:product(["充電スペースのあるモニター台","Monitor bridge with charging cubby","じゅうでんスペースの ある モニターだい"],'🖥️',135,2),
 hybridVideoCornerLight:product(["オンライン会議のカメラ灯スタンド","Video-call lamp and camera stand","オンラインかいぎの カメラとうスタンド"],'🎥',132,0),
 hybridKneelTaskSeat:product(["小机向けのひざ当て椅子","Kneeling chair for a compact desk","こづくえむけの ひざあていす"],'🪑',124,1),
 hybridUnderDeskFileCart:product(["ファイルをしまう机下ワゴン","Under-desk file cart","ファイルを しまう つくえしたワゴン"],'🗃️',112,2),
 hybridCurtainBackdrop:product(["仕事背景を整える布パネル","Home-office curtain backdrop","しごとはいけいを ととのえる ぬのパネル"],'🪟',120,0),
 hybridHeadphoneStandDrawer:product(["ヘッドホン掛けの小引出し","Headphone valet charging stand","ヘッドホンかけの こひきだし"],'🎧',99,1),
 homereadWingChair:product(["耳付きの包まれる読書椅子","Quiet-room wingback reader chair","みみつきの つつまれる どくしょいす"],'🪑',149,2),
 homereadBookCouchCaddy:product(["ソファ肘のブックポケット台","Sofa-arm book-pocket caddy","ソファひじの ブックポケットだい"],'📚',110,0),
 homereadRutgerTaskLight:product(["二関節の手元読書ランプ","Two-joint home reading lamp","ふたつかんせつの てもと どくしょランプ"],'💡',122,1),
 homereadRecessBookPillow:product(["窓台の本読みクッション","Window-seat book reading cushion","まどだいの ほんよみクッション"],'📖',91,2),
 homereadNestingBookTray:product(["本と飲み物を分ける入れ子小卓","Nesting book-and-drink trays","ほんと のみものを わける いれこだく"],'☕',132,0),
 homereadGlideBookChair:product(["新聞を差せる揺り木肘椅子","Rocker with newspaper pocket","しんぶんを させる ゆりひじいす"],'📰',143,1),
 homereadSoftCubeShelf:product(["座れる低い読みかけ本棚","Sit-on low reading cubbies","すわれる ひくい よみかけほんだな"],'📚',116,2),
 homereadPageStorageBasket:product(["読み進めた本を分ける仕切り籠","Divided reading basket","よみすすめた ほんを わける かご"],'🧺',97,0),
 entrySplitDrawerBench:product(["家族別持ちもの仕分けベンチ","Family drop-zone drawer bench","かぞくべつ もちもの しわけベンチ"],'🗃️',133,1),
 entryChargePost:product(["玄関の棚つき鍵と充電の柱","Entry power and key valet tower","げんかんの カギと じゅうでんの はしら"],'🔑',127,2),
 entryVacuumDockScreen:product(["掃除機を隠す縦格子ボード","Slatted vacuum dock screen","そうじきを かくす たてごうしボード"],'🧹',140,0),
 entryStashPedestal:product(["郵便物を振り分ける回転台","Mail sorting carousel","ゆうびんぶつを ふりわける かいてんだい"],'✉️',108,1),
 entryLeashCupboard:product(["犬の散歩道具を隠せる棚","Dog-walk cupboard with leash hooks","いぬの さんぽどうぐを かくせるたな"],'🐕',128,2),
 entryUmbrellaDrawer:product(["傘とレイン小物の水受け棚","Drip-tray rain gear cabinet","かさと レインこものの みずうけだな"],'☔',119,0),
 entryHiddenHamper:product(["通気窓のある仕分け洗濯箱","Two-bin ventilated hamper","つうきまどの ある しわけせんたくばこ"],'🧺',134,1),
 entryStackCrateShoe:product(["組み重ねたオープン靴箱","Open modular shoe cubbies","くみかさねた オープンくつばこ"],'👟',112,2),
 urbanFoldMirrorBoard:product(["薄型鏡つきアイロン台","Fold-down ironing mirror station","うすがたかがみつき アイロンだい"],'🪞',145,0),
 urbanBreakfastBenchFold:product(["壁の軽食台つきひとりベンチ","One-seat apartment breakfast ledge","かべの けいしょくだいつき ひとりベンチ"],'🍞',132,1),
 urbanCableHideDivider:product(["配線隠しと棚がある間仕切り","Cable-hiding apartment divider","はいせんかくしと たなが ある まじきり"],'🔌',138,2),
 urbanMiniPantrySlide:product(["すき間の引き出し式食品棚","Slide-out apartment pantry tower","すきまの ひきだししき しょくひんだな"],'🫙',139,0),
 urbanDrawerTrundleBench:product(["下段引き出しのあるお昼寝台","Apartment nap chaise with drawer","げだんひきだしの ある おひるねだい"],'🛋️',154,1),
 urbanHouseholdBroomSeat:product(["玄関で座れる掃除道具棚","Entry utility seat and broom holder","げんかんで すわれる そうじどうぐだな"],'🧹',120,2),
 urbanRollingRepairStation:product(["家電と小物の簡易修理ワゴン","Apartment household repair trolley","かでんと こものの しゅうりワゴン"],'🛠️',139,0),
 urbanScootFoldDock:product(["折り畳み自転車の室内置き","Folded commuter-bike floor dock","おりたたみじてんしゃの しつないおき"],'🚲',145,1),
} as const;
export type IndoorFurnitureWaveTwentyOneA=keyof typeof INDOOR_FURNITURE_WAVE_TWENTY_ONE_A;
export const isIndoorFurnitureWaveTwentyOneA=(id:string):id is IndoorFurnitureWaveTwentyOneA=>Object.hasOwn(INDOOR_FURNITURE_WAVE_TWENTY_ONE_A,id);
type Piece=(c:string,x:number,y:number,z:number,w:number,h:number,d:number)=>{rotation:{x:number;y:number;z:number}};

export function buildIndoorFurnitureWaveTwentyOneA(id:IndoorFurnitureWaveTwentyOneA,b:Piece,o:Piece){
 const w='#b08461',d='#52606a',p='#efe5d0',r='#b87474',g='#809c8a',t='#719eab',k='#394758',m='#b1bbba',y='#d6a55c';
 const legs=(c:string,h:number,x:number,z:number)=>{
  for(const i of [-x,x])for(const j of [-z,z])b(c,i,h/2,j,.051,h,.052);
 };
 const rod=(c:string,x:number,y:number,z:number,X:number,Y:number,Z:number,thickness:number)=>{
  const dx=X-x,dy=Y-y,dz=Z-z,length=Math.hypot(dx,dy,dz);
  const piece=b(c,(x+X)/2,(y+Y)/2,(z+Z)/2,thickness,length,thickness);
  piece.rotation.x=Math.atan2(dz,dy);
  piece.rotation.z=-Math.asin(dx/length);
 };
 switch(id){
 case 'hybridFoldawayWorkstation':
  b(d,0,.399,-.153,.64,.796,.071);
  b(w,0,.507,.043,.661,.052,.397);
  for(const x of [-.254,.254])rod(m,x,.218,-.104,x,.48,.219,.03);
  b(t,-.111,.564,.098,.272,.035,.19);
  b(d,-.112,.668,-.019,.284,.199,.035).rotation.x=-.18;
  b(k,-.111,.673,.007,.249,.151,.024).rotation.x=-.18;
  o(p,.216,.563,.081,.109,.06,.107);
  return;
 case 'hybridStandingWorkDesk':
  for(const x of [-.275,.275]){b(m,x,.052,.03,.094,.101,.427);
  b(m,x,.445,-.075,.055,.78,.064);}b(w,0,.858,-.04,.718,.063,.441);
  b(w,-.071,.739,.179,.524,.05,.192);
  b(d,-.108,.769,.205,.326,.031,.11);
  b(m,.127,.943,-.115,.066,.157,.089);
  b(d,.127,1.034,-.093,.384,.207,.048);
  b(t,.127,1.036,-.061,.342,.165,.022);
  return;
 case 'hybridMonitorBridge':
  b(w,0,.071,0,.649,.141,.447);
  for(const x of [-.272,.269])b(w,x,.334,-.021,.064,.484,.39);
  b(w,0,.583,-.005,.682,.069,.412);
  b(k,.041,.976,-.076,.459,.276,.053);
  b(t,.042,.976,-.036,.411,.235,.023);
  b(d,.021,.774,-.094,.068,.204,.073);
  b(d,-.072,.293,.147,.358,.093,.184);
  for(let i=-2;i<=2;i++)b(g,i*.061-.06,.316,.248,.025,.018,.011);
  return;
 case 'hybridVideoCornerLight':
  for(const s of [-1,1])rod(d,0,.23,-.01,s*.239,.018,.137,.039);
  rod(d,0,.23,-.01,0,.019,-.21,.039);
  b(m,0,.596,-.009,.05,.774,.052);
  for(let i=0;i<14;i++){const a=i*Math.PI/7,A=(i+1)*Math.PI/7;
  rod(p,.137*Math.sin(a),1.011+.137*Math.cos(a),.015,.137*Math.sin(A),1.011+.137*Math.cos(A),.015,.038);}b(k,0,1.012,.039,.138,.085,.073);
  o(t,.024,1.01,.081,.048,.047,.028);
  return;
 case 'hybridKneelTaskSeat':
  for(const x of [-.176,.177]){rod(w,x,.035,-.215,x,.423,.115,.052);
  rod(w,x,.034,.236,x,.346,-.151,.058);
  o(m,x,.245,.01,.066,.073,.067);}b(d,0,.433,-.085,.425,.093,.268).rotation.x=.265;
  b(t,0,.495,-.071,.411,.104,.242).rotation.x=.265;
  o(g,0,.275,.166,.389,.117,.207).rotation.x=-.48;
  return;
 case 'hybridUnderDeskFileCart':
  b(w,0,.38,-.031,.532,.623,.353);
  for(const x of [-.213,.214])for(const z of [-.139,.14])o(d,x,.071,z,.109,.143,.067);
  for(const y of [.221,.402,.583]){b(g,0,y,.161,.492,.153,.056);
  b(m,0,y+.035,.197,.158,.038,.037);}b(w,0,.706,0,.56,.048,.426);
  b(p,.119,.751,.051,.178,.038,.138);
  return;
 case 'hybridCurtainBackdrop':
  for(const x of [-.311,.311]){b(w,x,.053,0,.125,.106,.336);
  b(m,x,.572,-.041,.046,1.045,.048);}b(m,0,1.108,-.04,.692,.037,.046);
  for(let i=-6;i<=6;i++){const x=i*.045;
  b(i%2?g:p,x,.637,-.043+(i%2)*.025,.055,.899-Math.abs(i)*.007,.053);}b(d,-.249,.263,.041,.131,.063,.052).rotation.z=.25;
  return;
 case 'hybridHeadphoneStandDrawer':
  b(w,0,.103,0,.536,.206,.366);
  b(g,0,.094,.194,.481,.128,.039);
  b(m,0,.107,.221,.101,.031,.031);
  b(d,-.066,.435,-.041,.053,.471,.059);
  b(d,-.066,.68,-.039,.236,.043,.111);
  for(let i=0;i<8;i++){const a=i*Math.PI/7,A=(i+1)*Math.PI/7;
  rod(k,-.064+.153*Math.cos(a),.492+.155*Math.sin(a),.039,-.064+.153*Math.cos(A),.492+.155*Math.sin(A),.039,.031);}for(const x of [-.213,.085])o(t,x,.438,.044,.098,.165,.117);
  return;
 case 'homereadWingChair':
  legs(w,.148,.244,.159);
  b(d,0,.274,0,.571,.246,.432);
  o(t,0,.402,.03,.535,.113,.375);
  o(t,0,.616,-.183,.503,.438,.151).rotation.x=-.12;
  for(const x of [-.239,.239]){o(t,x,.71,-.126,.194,.328,.195);
  b(g,x,.482,.031,.103,.15,.309);};
  return;
 case 'homereadBookCouchCaddy':
  for(const x of [-.223,.223])b(w,x,.315,-.02,.053,.629,.373);
  b(w,0,.638,0,.512,.06,.431);
  o(p,-.123,.697,.048,.129,.082,.119);
  b(d,.162,.457,.121,.141,.271,.149);
  for(const [x,c] of [[.102,r],[.165,t],[.225,p]] as const)b(c,x,.508,.199,.044,.197,.106).rotation.z=x*.54;
  o(g,-.129,.426,.184,.244,.119,.071);
  return;
 case 'homereadRutgerTaskLight':
  o(w,0,.052,0,.418,.105,.387);
  o(m,0,.131,-.034,.107,.18,.092);
  rod(d,0,.16,-.03,-.193,.474,-.11,.043);
  rod(d,-.193,.474,-.11,.121,.691,-.028,.04);
  o(m,-.192,.471,-.095,.084,.086,.075);
  o(k,.135,.691,-.007,.217,.126,.201).rotation.z=-.213;
  o(p,.141,.65,.014,.166,.027,.159).rotation.z=-.213;
  b(g,.134,.089,.119,.072,.035,.041);
  return;
 case 'homereadRecessBookPillow':
  b(w,0,.052,0,.707,.104,.455);
  o(t,0,.164,.005,.644,.176,.419);
  o(p,-.18,.243,-.046,.273,.157,.239).rotation.z=.21;
  b(w,.132,.242,.045,.296,.062,.306).rotation.x=-.18;
  b(p,.133,.295,.059,.242,.022,.258).rotation.x=-.18;
  rod(d,.133,.304,-.063,.133,.354,.168,.011);
  o(r,-.24,.247,.144,.069,.052,.059);
  return;
 case 'homereadNestingBookTray':
  for(const x of [-.273,-.017])for(const z of [-.139,.116])b(m,x,.224,z,.041,.447,.041);
  for(const x of [.022,.286])for(const z of [-.138,.155])b(d,x,.154,z,.039,.307,.04);
  b(w,-.144,.459,0,.418,.049,.415);
  b(g,.149,.328,.024,.435,.047,.39);
  b(p,-.133,.499,.064,.237,.043,.161).rotation.y=.21;
  o(r,.128,.386,.097,.115,.085,.103);
  o(p,.13,.434,.099,.092,.024,.085);
  return;
 case 'homereadGlideBookChair':
  for(const x of [-.243,.243]){for(let i=-3;i<=3;i++)b(w,x,.064+i*i*.007,i*.083,.06,.045,.096).rotation.x=i*.12;
  rod(w,x,.091,.162,x,.349,.108,.048);
  rod(w,x,.088,-.121,x,.344,-.123,.045);
  b(w,x,.493,-.024,.057,.049,.43);}o(g,0,.379,.004,.438,.111,.349);
  o(p,0,.635,-.184,.402,.404,.122).rotation.x=-.2;
  b(d,.271,.313,.035,.031,.175,.269);
  b(p,.296,.414,.052,.026,.157,.203);
  return;
 case 'homereadSoftCubeShelf':
  b(w,0,.058,0,.693,.115,.425);
  b(w,0,.367,0,.69,.067,.427);
  for(const x of [-.313,-.104,.105,.314])b(w,x,.213,-.005,.05,.277,.39);
  for(let i=0;i<4;i++)b([t,p,r,g][i],-.274+i*.044,.182,.12,.04,.164,.146).rotation.z=-.107;
  o(r,.202,.189,.062,.14,.137,.169);
  o(g,-.085,.438,.016,.449,.094,.372);
  return;
 case 'homereadPageStorageBasket':
  b(w,0,.068,0,.603,.136,.384);
  b(w,0,.222,-.164,.585,.274,.034);
  b(g,0,.179,.162,.593,.218,.035);
  for(const x of [-.275,0,.275])b(w,x,.221,0,.041,.32,.351);
  for(let i=0;i<6;i++)b([p,g,r,t][i%4],-.214+i*.083,.269,.029,.075,.291,.098).rotation.z=(i-3)*.009;
  for(let i=-4;i<=4;i++)b(w,i*.059,.178,.182,.024,.177,.012);
  return;
 case 'entrySplitDrawerBench':
  b(w,0,.193,0,.733,.386,.411);
  b(w,0,.414,.009,.733,.058,.435);
  o(g,0,.467,.01,.643,.068,.368);
  for(const [x,c] of [[-.228,t],[0,r],[.228,g]] as const){b(p,x,.206,.217,.21,.288,.042);
  b(c,x,.28,.242,.101,.048,.017);
  b(m,x,.144,.252,.085,.055,.038);};
  return;
 case 'entryChargePost':
  b(w,0,.055,0,.565,.109,.367);
  b(g,0,.558,-.148,.454,1.001,.059);
  b(w,0,.38,.043,.536,.056,.306);
  b(w,0,.637,.037,.578,.051,.278);
  b(d,-.134,.688,.057,.116,.061,.155).rotation.y=.23;
  for(const x of [-.118,.024,.165])o(m,x,.791,-.104,.048,.064,.06);
  b(y,.028,.714,-.068,.053,.132,.02);
  b(d,.148,.434,.023,.177,.043,.131);
  return;
 case 'entryVacuumDockScreen':
  b(w,0,.065,0,.549,.13,.418);
  b(w,0,1.09,-.047,.548,.059,.232);
  for(const x of [-.249,.244])b(w,x,.578,-.053,.041,1.017,.058);
  for(let i=-4;i<=4;i++)b(w,i*.055,.677,-.064,.036,.823,.031);
  rod(m,.081,.243,.097,.121,.812,.048,.046);
  b(t,.116,.861,.031,.137,.184,.101);
  b(d,.08,.179,.131,.283,.087,.133);
  b(g,-.128,.176,.095,.119,.194,.109);
  return;
 case 'entryStashPedestal':
  o(w,0,.053,0,.518,.106,.412);
  b(m,0,.238,0,.078,.404,.08);
  o(w,0,.463,0,.567,.067,.475);
  for(let i=0;i<4;i++){const a=i*Math.PI/2;
  b([r,p,t,g][i],.12*Math.sin(a),.595,.113*Math.cos(a),.225,.18,.059).rotation.y=a;
  b(p,.162*Math.sin(a),.639,.168*Math.cos(a),.11,.085,.024).rotation.y=a+.1;}o(d,0,.718,0,.113,.11,.108);
  return;
 case 'entryLeashCupboard':
  b(w,0,.419,-.063,.577,.837,.382);
  b(g,-.127,.422,.146,.265,.742,.046);
  b(w,.117,.402,.151,.262,.739,.042).rotation.y=-.26;
  b(y,-.033,.411,.181,.047,.1,.037);
  for(const x of [.058,.182]){o(m,x,.691,.215,.053,.086,.035);
  for(let i=0;i<7;i++){const a=i*.897,A=(i+1)*.897;
  rod(r,x+.059*Math.cos(a),.526+.114*Math.sin(a),.212,x+.059*Math.cos(A),.526+.114*Math.sin(A),.212,.024);}};
  return;
 case 'entryUmbrellaDrawer':
  b(t,0,.078,0,.638,.155,.437);
  b(w,-.074,.39,-.158,.513,.63,.059);
  b(w,-.174,.393,.022,.053,.617,.373);
  for(const y of [.235,.394,.56]){b(p,.117,y,.004,.322,.048,.358);
  b(w,.117,y+.057,.168,.323,.09,.052);}for(const x of [-.286,-.216]){rod(m,x,.133,.101,x+.014,.829,-.075,.028);
  o(r,x+.013,.701,-.043,.071,.171,.086);};
  return;
 case 'entryHiddenHamper':
  b(w,0,.273,0,.643,.544,.467);
  for(const [x,c] of [[-.157,t],[.158,g]] as const){b(c,x,.268,.254,.281,.423,.083).rotation.x=.135;
  b(m,x,.396,.303,.11,.028,.045);
  for(let i=0;i<5;i++)b(d,x+(i-2)*.043,.18,.293,.02,.107,.025);}b(p,0,.573,-.026,.661,.056,.456);
  o(p,-.173,.619,.084,.199,.063,.177);
  b(r,.184,.609,.04,.168,.033,.155);
  return;
 case 'entryStackCrateShoe':
  for(const [x,y,z] of [[-.152,.155,.03],[.148,.155,.035],[.071,.461,-.06]]){b(w,x,y-.125,z,.294,.057,.348);
  b(w,x,y+.129,z,.294,.055,.348);
  for(const dx of [-.127,.126])b(p,x+dx,y,z,.047,.277,.342);
  b(g,x,y,z-.145,.267,.263,.04);
  o(x<0?r:t,x-.048,y-.046,z+.073,.074,.079,.156);
  o(d,x+.047,y-.046,z+.076,.071,.077,.153);};
  return;
 case 'urbanFoldMirrorBoard':
  b(w,0,.561,-.144,.532,1.122,.071);
  b(k,0,.781,-.095,.403,.514,.042);
  b(t,0,.783,-.061,.369,.468,.029);
  o(p,0,.432,.1,.449,.067,.596);
  for(const x of [-.12,.12])rod(m,x,.061,.311,-x,.421,.138,.035);
  o(r,.079,.512,.221,.164,.097,.147);
  b(d,.083,.573,.227,.074,.056,.099);
  return;
 case 'urbanBreakfastBenchFold':
  b(w,0,.329,-.151,.693,.658,.064);
  b(w,0,.469,.116,.612,.062,.256);
  for(const x of [-.24,.24])rod(d,x,.235,-.082,x,.449,.195,.036);
  legs(d,.163,.248,.136);
  b(g,0,.205,.055,.566,.083,.305);
  o(r,0,.266,.069,.49,.075,.253);
  o(p,-.12,.525,.169,.155,.041,.131);
  o(t,.137,.537,.133,.101,.073,.095);
  return;
 case 'urbanCableHideDivider':
  for(const x of [-.307,.307]){b(w,x,.054,0,.121,.107,.382);
  b(w,x,.509,-.019,.052,.934,.056);}b(p,0,.665,-.018,.584,.597,.061);
  b(w,0,.356,-.036,.687,.054,.331);
  b(g,0,.178,.046,.524,.26,.115);
  for(let i=-2;i<=2;i++)o(d,i*.07,.171,.113,.037,.035,.02);
  b(t,.137,.43,.059,.177,.11,.14);
  o(y,-.133,.459,.009,.131,.135,.124);
  return;
 case 'urbanMiniPantrySlide':
  b(w,0,.481,-.126,.586,.963,.052);
  for(const x of [-.269,.269])b(w,x,.496,-.001,.045,.98,.302);
  for(const h of [.175,.374,.595,.818]){b(g,0,h,.012,.574,.047,.466);
  b(w,0,h+.042,.249,.566,.074,.055);}for(const [x,y0,c] of [[-.163,.277,t],[.066,.473,y],[.171,.473,r],[-.139,.677,p]] as const){o(c,x,y0,.11,.151,.144,.133);
  o(d,x,y0+.08,.11,.137,.037,.118);};
  return;
 case 'urbanDrawerTrundleBench':
  b(w,0,.189,0,.731,.377,.531);
  o(p,0,.43,.018,.706,.13,.475);
  b(t,-.163,.191,.279,.284,.225,.062);
  b(g,.142,.202,.32,.281,.215,.153).rotation.x=.14;
  b(m,.142,.223,.412,.104,.039,.037);
  o(r,-.232,.511,-.058,.258,.129,.256).rotation.z=-.12;
  b(w,-.343,.468,0,.049,.228,.526);
  return;
 case 'urbanHouseholdBroomSeat':
  legs(w,.171,.279,.15);
  b(w,0,.203,0,.687,.065,.416);
  o(g,-.116,.275,.025,.447,.085,.352);
  b(w,.221,.499,-.129,.2,.61,.071);
  b(d,.228,.59,-.058,.135,.027,.092);
  rod(d,.234,.293,.062,.213,.82,-.06,.03);
  o(y,.239,.27,.077,.163,.109,.067);
  b(p,-.138,.106,.003,.314,.046,.311);
  o(t,-.154,.149,.091,.139,.049,.162);
  return;
 case 'urbanRollingRepairStation':
  for(const x of [-.244,.244])for(const z of [-.152,.152]){o(d,x,.071,z,.111,.151,.068);
  b(m,x,.332,z,.036,.471,.037);}for(const y of [.229,.508])b(w,0,y,0,.624,.064,.408);
  b(g,-.139,.566,.045,.261,.067,.239);
  rod(d,-.226,.608,-.089,.036,.599,.104,.023);
  rod(r,.132,.58,-.087,.273,.598,.061,.038);
  o(y,.164,.565,.125,.141,.038,.103);
  b(g,.275,.622,-.146,.049,.183,.084);
  return;
 case 'urbanScootFoldDock':
  b(w,0,.055,0,.659,.109,.438);
  for(const x of [-.188,.188]){o(d,x,.269,.074,.287,.31,.093);
  o(m,x,.268,.128,.212,.233,.047);
  o(y,x,.267,.16,.077,.081,.054);}rod(t,-.184,.278,.003,.139,.46,.019,.057);
  rod(t,.139,.459,.019,.193,.285,.011,.047);
  rod(m,.139,.437,.017,.102,.707,.006,.033);
  b(d,.1,.716,.022,.22,.037,.062);
  b(d,-.169,.533,-.01,.163,.056,.099);
  return;
 }
}
