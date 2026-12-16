/** Original sea-resort interior catalog: breezy lounges, beach gear, suites and sheltered terraces. */
const product=(names:readonly[string,string,string],icon:string,coin:number,stand:0|1|2)=>({names,icon,coin,stand});
export const INDOOR_FURNITURE_WAVE_TWENTY_A={
 resortBreezeSling:product(["帆布を張った風通しのよい椅子","Breezy canvas sling chair","はんぷを はった かぜとおしのよいいす"],'🪑',143,0),
 resortBreezeFanPedestal:product(["木羽根の背高サーキュレーター","Tall timber-blade floor circulator","きばねの せいたか サーキュレーター"],'🌀',129,1),
 resortBreezeOttoman:product(["タオルを敷いた丸オットマン","Round towel-top ottoman","タオルを しいた まるオットマン"],'🪑',97,2),
 resortBreezeDayLounger:product(["波型の低い休憩チェア","Wave-profile low chaise","なみがたの ひくい きゅうけいチェア"],'⛱️',156,0),
 resortBreezeIceSideTable:product(["冷えた飲み物のサイド卓","Chilled-drink side table","ひえた のみものの サイドたく"],'🧊',114,1),
 resortBreezeSunScreen:product(["白木の角度つき日よけ衝立","Angled pale-wood louver screen","しらきの かくどつき ひよけついたて"],'🌤️',131,2),
 resortBreezeBookHammock:product(["梯子枠の室内ハンモック","A-frame indoor hammock lounger","はしごわくの しつないハンモック"],'🛟',157,0),
 resortBreezePoolReadingStool:product(["プール脇の本置きつき丸腰掛け","Poolside reading stool with book ledge","プールわきの ほんおきつき まるこしかけ"],'📘',111,1),
 resortGearSurfRack:product(["サーフボードの立て置き台","Standing surfboard rack","サーフボードの たておきだい"],'🏄',147,2),
 resortGearSwimFinBin:product(["フィンを分ける水切り箱","Ventilated swim-fin crate","フィンを わける みずきりばこ"],'🤿',110,0),
 resortGearWetsuitTree:product(["ウェットスーツを干す自立ラック","Freestanding wetsuit drying rack","ウェットスーツを ほす じりつラック"],'🩱',138,1),
 resortGearShellDrawer:product(["拾った貝をしまう小分け引出し","Shell collector’s divider drawers","ひろった かいを しまう こわけひきだし"],'🐚',126,2),
 resortGearTowelRollStation:product(["ロールタオルの補充ワゴン","Rolled-towel replenishment cart","ロールタオルの ほじゅうワゴン"],'🧺',139,0),
 resortGearWaterproofLocker:product(["防水袋と小物の縦ロッカー","Waterproof gear tower locker","ぼうすいぶくろと こものの たてロッカー"],'🎒',148,1),
 resortGearShadeCaddy:product(["浜辺パラソルの縦差し箱","Folded beach parasol caddy","はまべパラソルの たてざしばこ"],'⛱️',119,2),
 resortGearRinseStep:product(["足洗いタオル用の二段台","After-swim towel-and-rinse step","あしあらい タオルようの にだんだい"],'🚿',114,0),
 resortSuiteShutterHeadboard:product(["波窓ルーバーのシーサイドベッド","Sea suite shutter-headboard bed","なみまどルーバーの シーサイドベッド"],'🛏️',164,1),
 resortSuiteBeachBagBench:product(["ビーチバッグとクッションの窓ベンチ","Window bench with beach tote","ビーチバッグつき まどベンチ"],'🛋️',137,2),
 resortSuitePivotMirror:product(["支柱で向きが変えられる姿見","Pivoting beach-suite dressing mirror","しちゅうで むきが かわる すがたみ"],'🪞',142,0),
 resortSuiteSeasaltWash:product(["塩気を落とす二重ボウルの洗面卓","Sea-salt double-bowl washstand","しおけを おとす ふたつボウルの せんめんだい"],'🫧',151,1),
 resortSuiteRoomTrayDesk:product(["海図ティートレーのルームデスク","Suite desk with coastal-map tea tray","かいずティートレーの ルームデスク"],'🗺️',144,2),
 resortSuiteLouverTallboy:product(["潮風が抜ける縦長収納棚","Tall louvered coastal dresser","しおかぜが ぬける たてながしゅうのうだな"],'🗄️',150,0),
 resortSuiteTravelHookWall:product(["部屋キーと小バッグの収納台","Room-key and tote valet stand","へやキーと こバッグの しゅうのうだい"],'🔑',123,1),
 resortSuiteBreakfastStepper:product(["ルーム朝食の段違いワゴン","Offset room-service breakfast trolley","ルームちょうしょくの だんちがいワゴン"],'🍳',149,2),
 resortTerraceTwinSet:product(["オーニング裾のふたりテーブル","Awning-side terrace dining table","オーニングすその ふたりテーブル"],'🍽️',145,0),
 resortTerraceWeaveChair:product(["網目の軽いテラス椅子","Open-weave terrace chair","あみめの かるい テラスいす"],'🪑',116,1),
 resortTerraceUmbrellaTable:product(["日傘穴のテラス丸卓","Terrace pedestal parasol table","ひがさあなの テラスまるたく"],'🌂',153,2),
 resortTerraceShadeAdjuster:product(["角度を変えるテラスひさし台","Tilting terrace shade station","かくどを かえる テラスひさしだい"],'⛱️',152,0),
 resortTerraceLemonadeCooler:product(["テラスのレモネード冷水台","Lemonade cooler terrace cabinet","テラスの レモネード れいすいだい"],'🍋',137,1),
 resortTerraceHighRailBar:product(["海を望む手すり向き立ち卓","Seaview rail-facing standing bar","うみを のぞむ たちテーブル"],'🌊',143,2),
 resortTerraceFruitCart:product(["果物のおやつを運ぶテラス台","Terrace fruit snack cart","くだものの おやつを はこぶ テラスだい"],'🍉',135,0),
 resortTerraceWindbreakSeat:product(["背の高い風よけと長椅子","Windbreak-backed terrace bench","せの たかい かぜよけと ながいす"],'🛋️',155,1),
} as const;
export type IndoorFurnitureWaveTwentyA=keyof typeof INDOOR_FURNITURE_WAVE_TWENTY_A;
export const isIndoorFurnitureWaveTwentyA=(id:string):id is IndoorFurnitureWaveTwentyA=>Object.hasOwn(INDOOR_FURNITURE_WAVE_TWENTY_A,id);
type Piece=(c:string,x:number,y:number,z:number,w:number,h:number,d:number)=>{rotation:{x:number;y:number;z:number}};

export function buildIndoorFurnitureWaveTwentyA(id:IndoorFurnitureWaveTwentyA,b:Piece,o:Piece){
 const w='#b69369',d='#55544b',p='#f0e4ca',r='#c8756b',a='#80b2c5',g='#749a84',t='#4f9697',q='#a9baba',y='#d8ac59';
 const legs=(c:string,h:number,x:number,z:number)=>{
  for(const i of [-x,x])for(const j of [-z,z])b(c,i,h/2,j,.051,h,.052);
 };
 const rod=(c:string,x:number,y:number,z:number,X:number,Y:number,Z:number,thickness:number)=>{
  const dx=X-x,dy=Y-y,dz=Z-z,length=Math.hypot(dx,dy,dz);
  const piece=b(c,(x+X)/2,(y+Y)/2,(z+Z)/2,thickness,length,thickness);
  piece.rotation.x=Math.atan2(dz,dy);
  piece.rotation.z=-Math.asin(dx/length);
 };
 const ring=(c:string,x:number,y:number,z:number,r:number,segments:number)=>{
  for(let i=0;i<segments;i++){
   const a=i*Math.PI*2/segments, a1=(i+1)*Math.PI*2/segments;
   rod(c,x+r*Math.sin(a),y+r*Math.cos(a),z,x+r*Math.sin(a1),y+r*Math.cos(a1),z,.026);
  }
 };
 switch(id){
 case 'resortBreezeSling':
  for(const x of [-.258,.258]){rod(w,x,.018,.204,x,.672,-.18,.056);
  rod(w,x,.022,-.16,x,.432,.129,.052);
  b(w,x,.469,.017,.048,.045,.4);}for(let i=0;i<8;i++){const h=.241+i*.049,z=.146-i*.043;
  b(p,0,h,z,.503,.069,.059).rotation.x=i<3?.21:-.42;}o(t,-.081,.344,-.02,.293,.085,.215);
  return;
 case 'resortBreezeFanPedestal':
  o(w,0,.052,0,.437,.104,.42);
  b(d,0,.355,0,.076,.601,.078);
  o(t,0,.681,0,.468,.467,.112);
  o(d,0,.681,.06,.391,.391,.032);
  ring(q,0,.681,.087,.193,12);
  for(let i=0;i<4;i++){const a=i*Math.PI/2+.24;
  o(w,.113*Math.cos(a),.681+.113*Math.sin(a),.116,.214,.062,.035).rotation.z=a;}o(q,0,.682,.148,.092,.091,.035);
  return;
 case 'resortBreezeOttoman':
  o(w,0,.102,0,.522,.187,.436);
  o(t,0,.24,0,.579,.226,.49);
  o(p,0,.342,.041,.479,.068,.384);
  b(p,.039,.279,.201,.349,.131,.054);
  for(let i=-3;i<=3;i++)b(a,.04+i*.044,.228,.237,.017,.047,.015);
  for(const x of [-.164,.164])o(d,x,.04,.11,.074,.081,.087);
  return;
 case 'resortBreezeDayLounger':
  for(const x of [-.214,.214]){b(w,x,.068,0,.05,.135,.683);
  rod(w,x,.095,-.263,x,.508,-.181,.061);
  rod(w,x,.102,.237,x,.244,.074,.05);}for(let i=0;i<11;i++){const z=-.28+i*.056,y=.23+Math.pow(i/10-.7,2)*.42;
  b(t,0,y,z,.451,.067,.066).rotation.x=(i-7)*-.061;}o(p,0,.44,-.199,.373,.078,.147).rotation.x=-.4;
  return;
 case 'resortBreezeIceSideTable':
  o(d,0,.044,0,.416,.09,.367);
  for(const x of [-.139,.139])rod(w,x,.07,.018,x*.71,.387,-.025,.061);
  o(w,0,.414,.015,.589,.061,.451);
  o(q,-.118,.493,.038,.213,.118,.184);
  for(const x of [-.178,-.119,-.065])b(a,x,.551,.034,.045,.04,.051).rotation.y=x*5;
  o(p,.157,.498,.086,.092,.103,.093);
  o(r,.157,.554,.086,.098,.021,.099);
  return;
 case 'resortBreezeSunScreen':
  for(const x of [-.309,.309]){b(w,x,.055,0,.137,.11,.376);
  b(w,x,.557,-.07,.043,1.004,.051);}b(w,0,1.084,-.07,.666,.054,.078);
  for(let i=0;i<9;i++)b(p,0,.249+i*.087,-.055,.605,.056,.116).rotation.x=.462;
  b(g,0,.174,-.072,.625,.047,.072);
  return;
 case 'resortBreezeBookHammock':
  for(const s of [-1,1]){rod(w,s*.331,.026,.17,s*.296,.759,0,.055);
  rod(w,s*.331,.026,-.17,s*.296,.759,0,.055);
  b(w,s*.33,.108,0,.038,.046,.339);}for(let i=-5;i<=5;i++){const x=i*.052;
  b(i%2?p:a,x,.421+x*x*3.22,.017,.061,.045,.271).rotation.z=x*1.43;}o(g,.094,.49,.021,.157,.069,.215).rotation.z=.31;
  return;
 case 'resortBreezePoolReadingStool':
  for(let i=0;i<3;i++){const a=i*2.094;
  rod(w,.17*Math.cos(a),.031,.17*Math.sin(a),.118*Math.cos(a),.312,.118*Math.sin(a),.056);}o(t,0,.32,0,.4,.083,.387);
  rod(q,.118,.293,0,.242,.474,-.007,.052);
  o(p,.223,.494,.017,.271,.044,.231);
  b(a,.222,.528,.021,.173,.038,.139).rotation.y=.23;
  return;
 case 'resortGearSurfRack':
  b(w,0,.068,0,.619,.137,.41);
  for(const x of [-.266,.266])b(w,x,.39,-.141,.047,.651,.052);
  b(w,0,.714,-.14,.596,.058,.061);
  for(const [x,c] of [[-.157,t],[.159,r]] as const){o(c,x,.506,-.041,.232,.896,.064).rotation.z=x*.31;
  o(p,x,.636,-.007,.082,.515,.027).rotation.z=x*.33;
  b(w,x,.156,.076,.214,.087,.163);};
  return;
 case 'resortGearSwimFinBin':
  b(w,0,.061,0,.651,.122,.489);
  for(const x of [-.308,.308])b(p,x,.179,0,.039,.29,.482);
  for(const z of [-.201,.201])for(let i=0;i<4;i++)b(w,0,.135+i*.057,z,.659,.044,.04);
  for(const [x,c] of [[-.169,a],[.079,t],[.215,r]] as const){o(c,x,.316,.026,.142,.475,.075).rotation.x=-.22;
  b(d,x,.498,-.026,.092,.11,.047);};
  return;
 case 'resortGearWetsuitTree':
  b(w,0,.052,0,.574,.103,.414);
  for(const x of [-.249,.249])rod(q,x,.064,-.123,x,.987,-.123,.047);
  b(q,0,.994,-.12,.548,.036,.045);
  b(d,-.091,.699,-.043,.256,.382,.076);
  for(const x of [-.184,.005])b(d,x,.401,-.039,.104,.352,.083).rotation.z=x*.6;
  for(const x of [-.234,.052])b(t,x,.652,-.045,.091,.344,.077).rotation.z=x<0?-.29:.33;
  b(r,-.093,.735,0,.062,.263,.027);
  return;
 case 'resortGearShellDrawer':
  b(w,0,.293,-.034,.661,.588,.444);
  for(let i=0;i<3;i++){const h=.136+i*.154;
  b(p,0,h,.192,.601,.134,.051);
  b(q,0,h+.016,.232,.144,.038,.043);}b(w,0,.585,0,.687,.048,.472);
  for(let i=-2;i<=2;i++){const x=i*.115;
  b(g,x,.636,-.018,.094,.056,.371);
  o(i%2?r:p,x,.683,.087,.071,.034,.104).rotation.y=i*.27;};
  return;
 case 'resortGearTowelRollStation':
  for(const x of [-.266,.266])for(const z of [-.15,.15]){o(d,x,.069,z,.116,.142,.072);
  rod(q,x,.129,z,x,.669,z,.035);}for(const y of [.284,.631])b(t,0,y,0,.681,.057,.451);
  for(const y of [.354,.704])for(let i=-2;i<=2;i++){o(p,i*.107,y,.006,.092,.103,.351);
  o(g,i*.107,y,.184,.085,.091,.029);
  o(p,i*.107,y,.206,.045,.055,.016);}b(q,.331,.743,0,.05,.041,.322);
  return;
 case 'resortGearWaterproofLocker':
  b(t,0,.485,-.059,.597,.964,.351);
  b(p,-.152,.506,.13,.253,.851,.083);
  b(t,.145,.505,.182,.27,.847,.069).rotation.y=-.24;
  for(const y of [.311,.532,.721])b(d,-.038,y,.193,.043,.103,.035);
  for(let j=0;j<4;j++)b(q,-.15,.691+j*.051,.182,.17,.018,.014);
  o(r,.204,.32,.211,.183,.183,.137);
  return;
 case 'resortGearShadeCaddy':
  b(w,0,.069,0,.613,.139,.429);
  for(const z of [-.183,.183])b(g,0,.234,z,.579,.307,.05);
  for(const x of [-.265,.267])b(w,x,.256,0,.051,.36,.411);
  for(const [x,c,h] of [[-.161,r,.864],[0,a,.936],[.169,p,.766]] as const){rod(q,x,.146,.011,x-.039,h,-.095,.034);
  o(c,x-.021,h-.229,-.061,.095,.306,.075).rotation.z=.091;
  o(d,x-.039,h,-.095,.071,.064,.063);};
  return;
 case 'resortGearRinseStep':
  b(w,0,.082,.108,.681,.163,.407);
  b(t,0,.181,-.157,.681,.362,.274);
  for(let i=-4;i<=4;i++)b(w,i*.066,.171,.106,.049,.045,.378);
  b(t,0,.377,-.155,.703,.051,.295);
  o(q,-.154,.422,-.149,.248,.059,.201);
  o(t,-.154,.451,-.149,.211,.021,.161);
  b(p,.196,.43,-.086,.173,.089,.222);
  b(p,.197,.32,.021,.171,.163,.033);
  return;
 case 'resortSuiteShutterHeadboard':
  legs(w,.13,.226,.275);
  b(w,0,.158,0,.564,.084,.702);
  o(p,0,.241,.02,.534,.125,.696);
  b(t,0,.309,.118,.52,.087,.463);
  for(const x of [-.122,.122])o(a,x,.328,-.202,.211,.084,.138);
  for(const x of [-.255,.255])b(w,x,.493,-.341,.063,.607,.056);
  for(let i=0;i<6;i++)b(p,0,.367+i*.072,-.331,.534,.039,.085).rotation.x=.51;
  return;
 case 'resortSuiteBeachBagBench':
  legs(w,.24,.307,.174);
  b(w,0,.272,0,.733,.067,.44);
  b(g,-.098,.363,-.124,.517,.085,.15);
  o(p,-.113,.354,.018,.48,.097,.339);
  b(t,.241,.473,0,.191,.275,.212).rotation.y=.18;
  for(const z of [-.087,.101]){o(w,.241,.626,z,.132,.161,.034);
  o(t,.24,.635,z+.021,.079,.108,.021);};
  return;
 case 'resortSuitePivotMirror':
  b(w,0,.053,0,.646,.106,.383);
  for(const x of [-.283,.283])b(w,x,.555,-.052,.046,1.013,.049);
  b(w,0,.624,-.051,.56,.044,.041);
  b(d,0,.663,-.049,.487,.734,.06).rotation.x=.12;
  b(a,0,.666,-.007,.427,.659,.032).rotation.x=.12;
  for(const x of [-.251,.251])o(y,x,.637,-.026,.068,.064,.051);
  b(w,0,.219,.099,.324,.045,.107);
  return;
 case 'resortSuiteSeasaltWash':
  legs(g,.39,.3,.174);
  b(w,0,.426,0,.727,.068,.444);
  for(const x of [-.165,.165]){o(p,x,.497,.047,.271,.111,.21);
  o(a,x,.552,.048,.226,.022,.172);
  rod(q,x,.453,-.125,x,.667,-.125,.042);
  rod(q,x,.666,-.126,x,.629,-.043,.041);}b(t,0,.271,.143,.321,.071,.027);
  for(const x of [-.11,.112])b(p,x,.224,.165,.132,.145,.034);
  return;
 case 'resortSuiteRoomTrayDesk':
  legs(w,.428,.287,.165);
  b(w,0,.452,0,.706,.048,.427);
  b(p,-.084,.493,-.049,.442,.023,.275).rotation.y=.14;
  for(let i=0;i<4;i++)b(a,-.193+i*.068,.514,-.031+i*.014,.121,.012,.029).rotation.y=i*.44;
  o(t,.195,.541,.086,.176,.066,.131);
  o(p,.19,.589,.084,.108,.092,.102);
  b(w,.221,.355,-.041,.204,.151,.345);
  return;
 case 'resortSuiteLouverTallboy':
  b(w,0,.524,-.068,.545,1.039,.359);
  for(const x of [-.247,.246])b(w,x,.525,.088,.057,1.05,.188);
  for(const y of [.185,.409,.64,.863,1.078])b(p,0,y,.135,.55,.042,.096);
  for(let j=0;j<4;j++){for(let i=0;i<4;i++)b(g,0,.216+j*.221+i*.04,.149,.447,.029,.06).rotation.x=.37;
  b(q,0,.326+j*.221,.199,.107,.027,.031);};
  return;
 case 'resortSuiteTravelHookWall':
  b(w,0,.051,0,.659,.102,.42);
  for(const x of [-.28,.28])b(t,x,.46,-.055,.056,.819,.053);
  b(w,0,.839,-.051,.622,.09,.09);
  b(w,0,.729,-.114,.559,.121,.061);
  b(w,0,.294,.04,.638,.068,.359);
  for(const x of [-.149,0,.149])o(y,x,.743,-.01,.07,.088,.05);
  b(r,-.105,.50,.016,.219,.239,.092);
  b(p,.152,.626,.034,.109,.121,.046);
  return;
 case 'resortSuiteBreakfastStepper':
  for(const x of [-.241,.241])for(const z of [-.154,.154]){o(d,x,.062,z,.095,.123,.056);
  rod(q,x,.119,z,x,x<0?.535:.738,z,.034);}b(t,0,.294,0,.644,.066,.434);
  b(w,-.171,.535,0,.312,.055,.407);
  b(w,.172,.735,0,.296,.055,.407);
  o(p,-.16,.593,.065,.207,.041,.165);
  o(y,-.159,.628,.066,.115,.041,.083);
  o(a,.159,.791,.063,.151,.063,.151);
  o(p,.164,.851,.064,.093,.084,.09);
  return;
 case 'resortTerraceTwinSet':
  o(w,0,.064,0,.489,.127,.409);
  for(const x of [-.126,.126])rod(d,x,.116,.12,x*.56,.491,-.073,.075);
  o(t,0,.53,0,.72,.066,.578);
  b(p,0,.567,0,.15,.024,.536);
  for(const x of [-.21,.213]){o(p,x,.581,.063,.158,.025,.144);
  o(y,x,.598,.063,.092,.013,.088);}o(g,0,.654,-.137,.104,.158,.112);
  return;
 case 'resortTerraceWeaveChair':
  legs(q,.267,.195,.156);
  b(t,0,.295,0,.458,.053,.354);
  for(const x of [-.211,.211])rod(q,x,.277,-.13,x,.737,-.244,.055);
  b(t,0,.732,-.221,.457,.044,.077);
  for(let i=-4;i<=4;i++){const x=i*.041;
  rod(p,x,.334,-.153,x+.037,.705,-.213,.016);
  rod(t,x,.334,-.142,x-.027,.705,-.207,.012);};
  return;
 case 'resortTerraceUmbrellaTable':
  o(w,0,.065,0,.548,.13,.494);
  b(d,0,.28,0,.084,.438,.082);
  o(p,0,.516,0,.696,.069,.599);
  rod(q,0,.514,0,0,1.074,0,.039);
  o(r,0,1.052,0,.712,.108,.582);
  o(p,0,1.122,0,.588,.061,.475);
  o(r,0,1.17,0,.298,.044,.258);
  for(const x of [-.173,.174])o(a,x,.571,.097,.104,.047,.092);
  return;
 case 'resortTerraceShadeAdjuster':
  for(const x of [-.269,.269]){b(w,x,.066,.088,.155,.133,.434);
  rod(q,x,.135,-.113,x,.978,-.17,.047);
  rod(q,x,.708,-.159,x,.945,.168,.032);}for(let i=-3;i<=3;i++)b(i%2?t:p,i*.088,.981,.018,.083,.042,.463).rotation.x=.28;
  b(t,0,.906,.245,.658,.147,.031);
  o(y,.272,.755,-.155,.079,.081,.079);
  return;
 case 'resortTerraceLemonadeCooler':
  b(w,0,.225,0,.641,.449,.416);
  b(g,0,.465,0,.67,.049,.45);
  for(const x of [-.169,.168]){o(a,x,.648,-.021,.265,.309,.241);
  o(t,x,.813,-.021,.172,.059,.139);
  o(y,x,.71,.059,.106,.121,.035).rotation.z=x*1.74;
  b(q,x,.58,.115,.064,.046,.076);}for(let i=0;i<4;i++)o(p,-.22+i*.144,.509,.169,.067,.044,.061);
  return;
 case 'resortTerraceHighRailBar':
  for(const x of [-.276,.278]){b(w,x,.363,-.113,.05,.726,.058);
  b(w,x,.063,.016,.139,.125,.383);}b(w,0,.75,-.041,.721,.067,.37);
  b(t,0,.825,-.213,.728,.131,.048);
  b(q,0,.264,.167,.578,.049,.057);
  o(p,-.163,.813,-.027,.124,.043,.111);
  b(g,.186,.796,.052,.17,.021,.121).rotation.y=.27;
  return;
 case 'resortTerraceFruitCart':
  b(w,0,.219,0,.644,.226,.405);
  for(const x of [-.226,.226])o(d,x,.103,.212,.18,.185,.065);
  b(t,0,.356,0,.674,.083,.449);
  b(w,.286,.493,0,.07,.218,.423);
  b(w,-.296,.482,0,.05,.186,.423);
  o(g,-.158,.461,.025,.267,.125,.212);
  for(let i=0;i<5;i++)o(i%2?y:r,-.163+(i%3-1)*.075,.56+(i%2)*.021,.034+(i>=3?-.076:.048),.088,.087,.085);
  for(let i=0;i<3;i++)b(r,.183,.468+i*.013,-.071+i*.08,.154,.094,.033).rotation.z=i*.21;
  return;
 case 'resortTerraceWindbreakSeat':
  legs(w,.169,.288,.165);
  b(w,0,.202,0,.742,.063,.46);
  o(t,0,.264,.033,.632,.079,.363);
  for(const x of [-.332,.332])b(q,x,.537,-.181,.05,1.068,.052);
  b(a,0,.7,-.178,.62,.652,.032);
  for(let i=-4;i<=4;i++)b(p,i*.071,.706,-.151,.024,.643,.025);
  b(w,0,1.053,-.179,.707,.051,.06);
  for(const x of [-.307,.307])b(w,x,.376,.027,.047,.069,.317);
  return;
 }
}
