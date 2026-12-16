/** Observatory, rainy-window and old-station furnishings. Static display models are not working machines or tools. */
const item=(names:readonly [string,string,string],icon:string,coin:number,stand:0|1|2)=>({names,icon,coin,stand});
export const INDOOR_FURNITURE_WAVE_TWENTY_THREE_D={
 astroPlanisphereDesk:item(["天文室 · 星座早見盤の傾斜机","Observatory · Planisphere desk","てんもんしつ · せいざはやみばんの けいしゃづくえ"],"🌌",154,0),
 astroEllipticalOrbitStool:item(["天文室 · 楕円軌道の腰掛け","Observatory · Elliptical orbit stool","てんもんしつ · だえんきどうの こしかけ"],"🪑",129,1),
 astroStarPlateDrawer:item(["天文室 · 恒星写真乾板の収納","Observatory · Star-plate drawer cabinet","てんもんしつ · こうせい しゃしんかんぱんの しゅうのう"],"🗃️",183,2),
 astroMoonTerminatorShadowBox:item(["天文室 · 月の明暗境界の展示箱","Observatory · Lunar shadow-line case","てんもんしつ · つきの めいあんきょうかい てんじばこ"],"🌗",193,0),
 astroSpectralRibbonCabinet:item(["天文室 · 星のスペクトル見本棚","Observatory · Stellar spectrum sample shelf","てんもんしつ · ほしの スペクトル みほんだな"],"🌈",185,1),
 astroCometTailStudyDome:item(["天文室 · 彗星の尾の卓上標本","Observatory · Comet-tail table exhibit","てんもんしつ · すいせいの おの たくじょうひょうほん"],"☄️",170,2),
 astroPolarAxisCradle:item(["天文室 · 極軸の模型受け台","Observatory · Polar-axis model cradle","てんもんしつ · きょくじくの もけい うけだい"],"🧭",179,0),
 astroMeteoriteCutFaceBench:item(["天文室 · 隕石の切断面展示卓","Observatory · Meteorite cut-face bench","てんもんしつ · いんせきの せつだんめん てんじだい"],"🪨",173,1),
 astroRedNightMapLampReplica:item(["天文室 · 赤い夜間地図灯の模型（点灯なし）","Observatory · Red chart-lamp replica (unlit)","てんもんしつ · あかい ちずランプもけい（ひは つかない）"],"🏮",137,2),
 astroTransitScopeModelHutch:item(["天文室 · 子午線望遠鏡の模型戸棚","Observatory · Transit telescope model hutch","てんもんしつ · しごせん ぼうえんきょうの もけいとだな"],"🔭",206,0),
 astroVariableStarPegBoard:item(["天文室 · 変光星の時系列パネル","Observatory · Variable-star timeline panel","てんもんしつ · へんこうせいの じけいれつパネル"],"📊",160,1),
 astroPlanetDiscLapTray:item(["天文室 · 惑星円盤の見比べ盆","Observatory · Planet-disc comparison tray","てんもんしつ · わくせいえんばんの みくらべぼん"],"🪐",147,2),
 astroStarHoppingCardSpindle:item(["天文室 · 星をたどる札の仕分け台","Observatory · Star-hopping card stand","てんもんしつ · ほしを たどる ふだの しわけだい"],"🌟",159,0),
 rainWindowPrismLedge:item(["雨の窓辺 · 雨粒プリズムの棚","Rainy window · Raindrop prism shelf","あめの まどべ · あまつぶプリズムの たな"],"💧",140,1),
 rainApronHookDryCupboard:item(["雨の窓辺 · 雨よけ前掛けの戸棚","Rainy window · Rain-apron drying cupboard","あめの まどべ · あまよけまえかけの とだな"],"🧥",172,2),
 rainIndoorPuddleMapTable:item(["雨の窓辺 · 水たまりを描く低い机","Rainy window · Indoor puddle sketch table","あめの まどべ · みずたまりを えがく ひくいつくえ"],"🗺️",133,0),
 rainWindowNookHangingBookChair:item(["雨の窓辺 · 本掛けつき窓腰掛け","Rainy window · Window bench with book cradle","あめの まどべ · ほんかけつき まどこしかけ"],"🪑",173,1),
 rainBarographScrollCase:item(["雨の窓辺 · 気圧紙の巻きケース","Rainy window · Barograph paper-scroll case","あめの まどべ · きあつしの まきケース"],"📈",156,2),
 rainCurtainTiePairDresser:item(["雨の窓辺 · カーテン房の整理棚","Rainy window · Curtain-tie dresser","あめの まどべ · カーテンふさの せいりだな"],"🪡",146,0),
 rainWindowGutterCutawayModel:item(["雨の窓辺 · 雨どい断面の展示模型","Rainy window · Gutter cutaway model","あめの まどべ · あまどいだんめんの てんじもけい"],"💧",164,1),
 rainPageDryingSling:item(["雨の窓辺 · 濡れた紙の乾燥つり棚","Rainy window · Page-drying sling","あめの まどべ · ぬれた かみの かんそうつりだな"],"📝",148,2),
 rainPatternedDoorRunnerDisplay:item(["雨の窓辺 · 波紋模様の玄関敷き","Rainy window · Ripple-pattern door runner","あめの まどべ · はもんもようの げんかんじき"],"🫧",103,0),
 rainRooftopChimeModelCabinet:item(["雨の窓辺 · 軒鈴の模型棚（音なし）","Rainy window · Eave-chime model shelf (silent)","あめの まどべ · のきすずの もけいだな（おとは でない）"],"🔔",154,1),
 rainSillMossScaleTrays:item(["雨の窓辺 · 苔の育ち見比べ鉢台","Rainy window · Moss-size comparison trays","あめの まどべ · こけの そだち みくらべ はちだい"],"🌱",128,2),
 rainWindowBagCaneTrough:item(["雨の窓辺 · 布袋と長杖の受け箱","Rainy window · Bag and cane trough","あめの まどべ · ぬのぶくろと ながづえの うけばこ"],"🧺",150,0),
 rainSillTeacupSteamTile:item(["雨の窓辺 · 湯気を描いた茶器小棚","Rainy window · Tea-steam tile shelf","あめの まどべ · ゆげを えがいた ちゃき こだな"],"🍵",140,1),
 stationEnamelTimetableStand:item(["旧駅舎 · ホーロー時刻表の飾り台","Old station · Enamel timetable stand","きゅうえきしゃ · ホーローじこくひょうの かざりだい"],"🚉",168,2),
 stationWoodenLuggageScaleModel:item(["旧駅舎 · 木箱の手荷物はかり模型","Old station · Baggage-scale model","きゅうえきしゃ · きばこの てにもつはかりもけい"],"⚖️",174,0),
 stationBellCrankModel:item(["旧駅舎 · 呼び鈴クランク模型（音なし）","Old station · Station bell-crank replica (silent)","きゅうえきしゃ · よびりんクランクもけい（おとは でない）"],"🔔",152,1),
 stationLostPropertyTagHutch:item(["旧駅舎 · 忘れ物札の仕分け戸棚","Old station · Lost-property tag hutch","きゅうえきしゃ · わすれものふだの しわけとだな"],"🧳",173,2),
 stationTicketWindowGrilleModel:item(["旧駅舎 · 格子の切符窓口模型","Old station · Ticket-window grille model","きゅうえきしゃ · こうしの きっぷまどぐちもけい"],"🎫",183,0),
 stationRailRouteMapCase:item(["旧駅舎 · 架空路線図の額棚","Old station · Fictional rail-route case","きゅうえきしゃ · かくう ろせんずの がくだな"],"🗺️",177,1),
 stationWaxedBenchNumberPlate:item(["旧駅舎 · 番号札の木製待合ベンチ","Old station · Numbered varnished bench","きゅうえきしゃ · ばんごうふだの もくせい ベンチ"],"🪑",182,2),
 stationPorterLedgerCounter:item(["旧駅舎 · 駅員台帳の小カウンター","Old station · Porter ledger counter","きゅうえきしゃ · えきいんだいちょうの こカウンター"],"📙",166,0),
 stationParcelWeighSlipRail:item(["旧駅舎 · 荷札と計量票の小棚","Old station · Weigh-slip shelf","きゅうえきしゃ · にふだと けいりょうひょうの こだな"],"📋",148,1),
 stationLanternCageRestReplica:item(["旧駅舎 · 信号ランタン置き模型（点灯なし）","Old station · Signal-lantern stand replica (unlit)","きゅうえきしゃ · しんごうランタンおきもけい（ひは つかない）"],"🚦",161,2),
 stationClockGearCutawayHutch:item(["旧駅舎 · 時計歯車の断面棚","Old station · Clock-gear cutaway hutch","きゅうえきしゃ · とけいはぐるまの だんめんだな"],"🕰️",191,0),
 stationPlatformSeatDividerModel:item(["旧駅舎 · ホームの席分け模型","Old station · Platform seat divider model","きゅうえきしゃ · ホームの せきわけもけい"],"🪑",150,1),
} as const;
export type IndoorFurnitureWaveTwentyThreeD=keyof typeof INDOOR_FURNITURE_WAVE_TWENTY_THREE_D;
export const isIndoorFurnitureWaveTwentyThreeD=(id:string):id is IndoorFurnitureWaveTwentyThreeD=>Object.hasOwn(INDOOR_FURNITURE_WAVE_TWENTY_THREE_D,id);
type Piece=(c:string,x:number,y:number,z:number,w:number,h:number,d:number)=>{rotation:{x:number;y:number;z:number}};
type V=readonly [number,number,number];
export function buildIndoorFurnitureWaveTwentyThreeD(id:IndoorFurnitureWaveTwentyThreeD,box:Piece,oval:Piece){
 const pine='#bca384',wood='#8e786b',sea='#76a4a2',blue='#7894a8',foam='#d8d1b2',glass='#a6bfba',seal='#637982',slate='#68737c',stone='#a4a798',coral='#bf8994',kelp='#879d82',rope='#b19c7f',brass='#bdab82',felt='#b4a0ab';
 const base=(c:string,w:number,d:number)=>box(c,0,.048,0,w,.096,d);
 const post=(c:string,x:number,z:number,h:number,w=.055)=>box(c,x,h/2,z,w,h,w);
 const legs=(c:string,x:number,z:number,h:number)=>{for(const X of [-x,x])for(const Z of [-z,z])post(c,X,Z,h);};
 const lowCab=(c:string,w:number,d:number,h:number)=>{
  legs(wood,w*.39,d*.35,h*.31);box(c,0,h*.57,-d*.047,w*.91,h*.69,d*.81);
  box(pine,0,h*.994,0,w,.061,d);for(const x of [-w*.186,w*.186])box(brass,x,h*.587,d*.386,.048,.024,.026);
 };
 const cord=(c:string,[x,y,z]:V,[X,Y,Z]:V,w:number)=>{
  const dx=X-x,dy=Y-y,dz=Z-z,l=Math.hypot(dx,dy,dz);
  const p=box(c,(x+X)/2,(y+Y)/2,(z+Z)/2,w,l,w);p.rotation.x=Math.atan2(dz,dy);p.rotation.z=-Math.asin(dx/l);
 };
 const ring=(c:string,x:number,y:number,z:number,rx:number,rz:number,w:number,h:number,n:number)=>{
  for(let i=0;i<n;i++){const a=i*Math.PI*2/n;oval(c,x+rx*Math.cos(a),y,z+rz*Math.sin(a),w,h,w);}
 };
 const card=(x:number,y:number,z:number)=>{box(foam,x,y,z,.099,.031,.082).rotation.x=.3;box(blue,x,y+.018,z+.006,.068,.01,.021);};
 switch(id){
  case 'astroPlanisphereDesk': { legs(wood,.213,.13,.363);box(pine,0,.412,0,.535,.077,.348).rotation.x=.17;oval(blue,0,.488,-.029,.329,.04,.257).rotation.x=.17;ring(foam,0,.524,-.029,.137,.104,.027,.019,12);oval(brass,0,.548,-.031,.078,.026,.068);cord(sea,[-.081,.557,.029],[.113,.535,-.068],.014); return; }
  case 'astroEllipticalOrbitStool': { legs(wood,.153,.12,.257);oval(blue,0,.303,0,.435,.089,.342);oval(felt,0,.346,0,.377,.055,.285);ring(brass,0,.379,0,.171,.113,.034,.015,10);oval(foam,.059,.381,.042,.116,.02,.091); return; }
  case 'astroStarPlateDrawer': { lowCab(blue,.528,.316,.672);for(let i=0;i<5;i++){const y=.199+i*.087;box(seal,0,y,.149,.457,.067,.039);box(brass,-.067,y,.178,.118,.026,.015);box(foam,.121,y,.178,.063,.027,.014);}box(pine,0,.697,-.027,.551,.056,.343); return; }
  case 'astroMoonTerminatorShadowBox': { base(slate,.445,.333);post(blue,0,-.112,.634);box(blue,0,.624,-.104,.402,.349,.077);oval(seal,0,.627,-.052,.288,.261,.047);oval(foam,-.048,.628,-.023,.203,.237,.049);for(let i=0;i<4;i++)oval(stone,-.081+(i%2)*.053,.573+Math.floor(i/2)*.087,.008,.058,.05,.015);card(.15,.208,.103); return; }
  case 'astroSpectralRibbonCabinet': { post(wood,-.225,-.117,.875);post(wood,.225,-.117,.875);box(pine,0,.288,-.084,.506,.072,.207);box(blue,0,.524,-.087,.488,.335,.062);for(let i=0;i<7;i++)box([coral,brass,foam,kelp,sea,blue,felt][i],(i-3)*.054,.535,-.04,.051,.258-i*.014,.028);box(seal,0,.877,-.116,.54,.059,.118);box(foam,.119,.337,.078,.183,.034,.07); return; }
  case 'astroCometTailStudyDome': { base(blue,.479,.364);oval(sea,0,.237,0,.365,.271,.317);oval(seal,0,.192,0,.31,.077,.288);oval(foam,-.082,.252,.097,.088,.081,.076);for(let i=0;i<7;i++)cord(i%2?glass:brass,[-.046,.249,.081],[.128,.214+i*.023,.023+i*.013],.016);oval(glass,0,.425,-.01,.098,.054,.091); return; }
  case 'astroPolarAxisCradle': { base(wood,.443,.352);post(blue,-.152,-.078,.508);post(blue,.152,-.074,.518);cord(brass,[-.18,.399,.07],[.173,.68,-.087],.048);oval(seal,0,.536,-.008,.223,.217,.109).rotation.z=.56;oval(glass,0,.538,.057,.143,.144,.059).rotation.z=.56;cord(foam,[-.035,.49,.086],[.052,.584,.086],.022); return; }
  case 'astroMeteoriteCutFaceBench': { legs(wood,.202,.143,.338);box(pine,0,.382,0,.529,.075,.349);oval(slate,0,.488,-.023,.276,.184,.206).rotation.z=-.21;oval(stone,0,.504,.087,.218,.151,.051).rotation.z=-.21;for(let i=0;i<5;i++)cord(brass,[-.083+i*.041,.465,.117],[-.07+i*.036,.557,.118],.013);card(.176,.43,.105); return; }
  case 'astroRedNightMapLampReplica': { base(blue,.319,.273);cord(wood,[-.014,.096,-.036],[-.083,.541,-.113],.051);cord(wood,[-.083,.541,-.113],[.085,.629,-.062],.048);oval(coral,.095,.586,-.042,.23,.153,.199);oval(slate,.098,.516,-.024,.205,.052,.168);oval(foam,.098,.489,-.02,.14,.017,.127);card(-.077,.116,.093); return; }
  case 'astroTransitScopeModelHutch': { lowCab(wood,.513,.324,.408);for(const x of [-.148,.148])post(blue,x,-.066,.721,.052);cord(brass,[-.152,.709,-.064],[.152,.71,-.063],.041);oval(sea,.011,.739,-.05,.114,.118,.345).rotation.x=.34;oval(foam,.012,.793,.103,.135,.113,.043);oval(slate,.01,.804,.12,.083,.076,.026);card(.176,.477,.113); return; }
  case 'astroVariableStarPegBoard': { for(const x of [-.223,.223]){box(pine,x,.054,-.044,.081,.103,.295);post(wood,x,-.107,.843,.049);}box(blue,0,.576,-.083,.469,.457,.054);for(let i=0;i<8;i++)oval(foam,(i-3.5)*.051,.57+.117*Math.sin(i*.86),-.045,.043,.041,.03);box(rope,0,.405,-.036,.393,.031,.034);box(pine,0,.832,-.093,.498,.04,.079); return; }
  case 'astroPlanetDiscLapTray': { base(wood,.557,.357);box(pine,0,.191,0,.497,.137,.306);box(blue,0,.279,0,.445,.046,.267);for(let i=0;i<4;i++){const x=(i-1.5)*.106,w=.056+i*.021;oval([coral,sea,brass,glass][i],x,.313,0,w,.028,w);if(i===2)ring(foam,x,.325,0,.057,.038,.022,.016,7);}box(foam,.119,.312,.109,.143,.022,.053); return; }
  case 'astroStarHoppingCardSpindle': { base(wood,.416,.349);post(pine,0,-.058,.921);for(let i=0;i<4;i++){const x=(i%2?-.132:.133),y=.232+i*.158;cord(brass,[0,y,-.043],[x,y+.028,.024],.026);box(blue,x,y+.09,.037,.153,.124,.033).rotation.z=x;for(let k=0;k<3;k++)oval(foam,x-.038+k*.031,y+.073+k*.017,.06,.024,.025,.014);}oval(seal,0,.934,-.058,.111,.051,.098); return; }
  case 'rainWindowPrismLedge': { post(wood,-.213,-.118,.803);post(wood,.214,-.118,.801);box(pine,0,.456,-.079,.507,.058,.181);box(blue,0,.736,-.123,.509,.051,.075);for(let i=0;i<5;i++)oval(i%2?glass:sea,(i-2)*.078,.607-i*.039,-.048,.054,.115,.053);box(foam,.121,.492,.024,.146,.03,.05); return; }
  case 'rainApronHookDryCupboard': { base(blue,.513,.336);box(wood,0,.425,-.133,.475,.781,.063);for(const x of [-.229,.228])post(pine,x,-.078,.85);box(pine,0,.854,-.075,.519,.066,.243);box(sea,-.12,.529,-.045,.142,.347,.038);box(felt,.105,.491,-.043,.154,.269,.047);for(const x of [-.12,.105])cord(brass,[x,.725,-.08],[x,.618,.01],.02); return; }
  case 'rainIndoorPuddleMapTable': { legs(wood,.195,.131,.246);box(pine,0,.284,0,.519,.065,.346);box(foam,0,.327,.019,.398,.031,.248).rotation.y=.13;for(const [x,z] of [[-.111,.04],[.081,.086],[.111,-.047]]){oval(glass,x,.348,z,.094,.017,.079);oval(sea,x,.355,z,.045,.014,.042);}cord(coral,[-.2,.355,-.006],[-.117,.359,-.124],.012); return; }
  case 'rainWindowNookHangingBookChair': { legs(wood,.212,.124,.274);box(pine,0,.316,.024,.545,.073,.32);oval(felt,-.084,.381,.036,.311,.083,.256);box(blue,0,.604,-.141,.485,.418,.061);for(const x of [-.144,0,.144])box(foam,x,.641,-.102,.086,.323,.018);box(sea,.201,.4,.04,.137,.058,.263);box(foam,.197,.467,.069,.085,.094,.174).rotation.z=.24; return; }
  case 'rainBarographScrollCase': { base(wood,.507,.313);box(blue,0,.201,-.048,.461,.201,.169);box(glass,0,.323,-.043,.411,.12,.096);oval(foam,-.085,.254,.049,.159,.15,.137);oval(brass,-.167,.252,.049,.029,.148,.145);oval(brass,.001,.251,.05,.027,.153,.139);cord(sea,[.026,.256,.067],[.182,.32,.079],.019);box(rope,.137,.154,.099,.145,.043,.104); return; }
  case 'rainCurtainTiePairDresser': { lowCab(wood,.498,.338,.438);post(pine,-.211,-.122,.751,.044);post(pine,.21,-.119,.748,.044);box(sea,0,.76,-.113,.475,.053,.123);for(const x of [-.11,.11]){oval(felt,x,.663,-.05,.083,.111,.075);cord(rope,[x,.685,-.059],[x+.038,.549,.012],.026);oval(brass,x+.038,.505,.01,.064,.106,.065);}card(.034,.463,.111); return; }
  case 'rainWindowGutterCutawayModel': { base(slate,.528,.331);post(wood,-.19,-.12,.806);post(wood,.19,-.12,.806);box(blue,0,.797,-.094,.488,.07,.127);box(glass,0,.735,-.021,.432,.056,.147);cord(sea,[.173,.714,.044],[.164,.48,.005],.059);cord(sea,[.164,.48,.005],[.11,.319,.075],.06);oval(blue,.087,.218,.093,.25,.137,.207);oval(glass,.081,.292,.101,.177,.019,.146); return; }
  case 'rainPageDryingSling': { for(const x of [-.213,.213]){box(wood,x,.05,0,.083,.096,.295);post(pine,x,-.052,.764,.052);}box(blue,0,.763,-.052,.493,.051,.072);cord(brass,[-.209,.645,-.04],[.212,.623,-.04],.018);for(let i=0;i<4;i++)box(i%2?glass:foam,(i-1.5)*.093,.534-(i%2)*.038,-.009,.079,.195,.024).rotation.z=i%2?.08:-.10; return; }
  case 'rainPatternedDoorRunnerDisplay': { box(wood,0,.024,0,.532,.048,.384);box(felt,0,.058,0,.487,.031,.336);ring(blue,-.111,.081,.026,.079,.066,.025,.013,9);ring(glass,.09,.082,-.042,.081,.066,.027,.014,9);oval(sea,.093,.084,-.043,.079,.015,.067);box(rope,0,.073,.159,.48,.017,.026); return; }
  case 'rainRooftopChimeModelCabinet': { base(wood,.428,.324);post(blue,-.182,-.084,.814);post(blue,.186,-.083,.814);box(pine,0,.81,-.072,.462,.057,.147);for(let i=0;i<4;i++){const x=(i-1.5)*.077,y=.584-i*.052;cord(rope,[x,.792,-.03],[x,y+.038,.008],.017);oval(i%2?brass:glass,x,y,.01,.073,.104,.072);oval(blue,x,y-.058,.013,.041,.025,.044);}box(pine,0,.269,-.083,.403,.047,.112); return; }
  case 'rainSillMossScaleTrays': { legs(wood,.176,.108,.278);box(pine,0,.307,-.008,.474,.063,.324);for(let i=0;i<3;i++){const x=(i-1)*.132;box(stone,x,.374,.044,.113,.071,.183);oval(kelp,x,.43,.045,.096-i*.013,.06,.142-i*.011);post(foam,x,-.067,.47+i*.029,.024);}card(.143,.352,.139); return; }
  case 'rainWindowBagCaneTrough': { base(wood,.541,.355);box(pine,0,.239,-.081,.51,.323,.197);box(blue,0,.207,.109,.514,.251,.061);box(sea,0,.345,.048,.463,.034,.207);oval(felt,-.108,.411,.043,.201,.189,.126);cord(rope,[-.172,.49,.07],[-.027,.535,.071],.025);cord(brass,[.167,.326,.065],[.184,.839,-.119],.034);cord(wood,[.184,.839,-.119],[.071,.873,-.1],.033); return; }
  case 'rainSillTeacupSteamTile': { legs(wood,.188,.124,.359);box(pine,0,.396,.023,.493,.065,.337);box(blue,0,.582,-.114,.439,.332,.061);for(let i=0;i<5;i++)cord(glass,[-.082+i*.033,.524+i*.032,-.074],[-.101+i*.039,.612+i*.021,-.074],.019);oval(sea,.139,.484,.084,.112,.113,.115);oval(brass,.157,.549,.083,.094,.032,.097);oval(foam,-.112,.449,.108,.16,.036,.129); return; }
  case 'stationEnamelTimetableStand': { for(const x of [-.218,.219]){box(wood,x,.049,0,.085,.097,.312);post(blue,x,-.104,.936,.058);}box(sea,0,.648,-.099,.469,.506,.057);box(foam,0,.658,-.061,.418,.437,.026);for(let i=0;i<7;i++)box(i%2?seal:blue,.01,.496+i*.047,-.04,.359-(i%3)*.024,.017,.015);box(pine,0,.908,-.09,.53,.052,.085); return; }
  case 'stationWoodenLuggageScaleModel': { base(wood,.536,.368);box(blue,0,.177,0,.486,.163,.338);box(pine,0,.277,0,.42,.058,.292);post(wood,-.127,-.097,.725,.067);oval(sea,-.125,.718,-.095,.253,.238,.091);oval(foam,-.125,.723,-.04,.183,.179,.031);cord(brass,[-.124,.719,-.013],[-.081,.772,-.013],.014);box(rope,.096,.357,.062,.147,.126,.122); return; }
  case 'stationBellCrankModel': { base(wood,.362,.321);post(pine,-.111,-.079,.793,.061);cord(brass,[-.109,.767,-.073],[.121,.766,-.009],.038);oval(brass,.095,.625,.019,.173,.184,.144);oval(rope,.095,.531,.019,.204,.042,.182);cord(seal,[.1,.715,.025],[.183,.538,.119],.029);oval(coral,.188,.532,.126,.067,.056,.065);box(blue,-.018,.199,-.036,.233,.061,.171); return; }
  case 'stationLostPropertyTagHutch': { lowCab(wood,.514,.322,.391);box(pine,0,.641,-.125,.471,.45,.064);for(const y of [.498,.654,.808])box(blue,0,y,-.067,.49,.047,.168);for(let i=0;i<6;i++){const x=(i%3-1)*.135,y=.541+Math.floor(i/3)*.155;box(foam,x,y,.037,.092,.068,.022).rotation.z=x;oval(brass,x+.031,y+.016,.052,.025,.025,.016);}box(pine,0,.882,-.105,.531,.067,.201); return; }
  case 'stationTicketWindowGrilleModel': { legs(wood,.22,.134,.342);box(pine,0,.388,.012,.552,.069,.318);post(wood,-.221,-.12,.85);post(wood,.22,-.12,.85);box(wood,0,.84,-.116,.509,.088,.075);for(let i=0;i<9;i++)post(brass,(i-4)*.043,-.104,.8,.017);box(sea,0,.548,-.083,.413,.081,.043);box(foam,-.09,.434,.084,.149,.024,.063); return; }
  case 'stationRailRouteMapCase': { base(wood,.483,.326);post(wood,-.174,-.105,.84);post(wood,.175,-.104,.839);box(blue,0,.66,-.09,.439,.342,.063);box(foam,0,.664,-.051,.369,.286,.021);for(let i=0;i<7;i++){const x=(i-3)*.045,y=.614+i*.013;oval(coral,x,y,-.035,.038,.034,.014);if(i>0)cord(sea,[x-.044,y-.013,-.034],[x,y,-.034],.012);}box(pine,0,.452,-.01,.392,.054,.176); return; }
  case 'stationWaxedBenchNumberPlate': { legs(wood,.254,.146,.244);for(let i=0;i<4;i++)box(pine,0,.279,-.1+i*.07,.61,.057,.059);for(const x of [-.249,.249])post(wood,x,-.144,.705);for(let i=0;i<3;i++)box(pine,0,.435+i*.098,-.138,.59,.058,.068);box(blue,-.126,.66,-.093,.128,.067,.034);box(foam,-.126,.662,-.074,.061,.035,.016); return; }
  case 'stationPorterLedgerCounter': { lowCab(wood,.534,.344,.586);box(blue,0,.345,.158,.461,.316,.034);box(pine,0,.621,.037,.578,.073,.34);box(coral,-.114,.69,.052,.248,.059,.171).rotation.y=.24;box(foam,-.112,.727,.051,.233,.026,.155).rotation.y=.24;for(let i=0;i<4;i++)box(seal,-.143+i*.044,.743,.05-i*.011,.022,.012,.071).rotation.y=.24;oval(brass,.165,.692,.105,.09,.055,.084); return; }
  case 'stationParcelWeighSlipRail': { base(wood,.442,.347);post(wood,-.174,-.08,.742);post(wood,.179,-.08,.74);box(blue,0,.509,-.069,.411,.327,.078);cord(brass,[-.167,.646,-.008],[.167,.645,-.008],.018);for(let i=0;i<4;i++)box(foam,(i-1.5)*.073,.579-(i%2)*.028,.021,.061,.128,.022).rotation.z=(i-1.5)*.10;box(pine,0,.285,-.02,.441,.049,.196);box(rope,.11,.337,.051,.133,.074,.091); return; }
  case 'stationLanternCageRestReplica': { base(wood,.414,.325);post(pine,0,-.094,.923);cord(blue,[0,.891,-.093],[.128,.913,.042],.042);cord(brass,[.128,.913,.042],[.124,.749,.045],.024);oval(seal,.124,.648,.046,.171,.197,.167);oval(coral,.124,.66,.085,.139,.145,.107);for(const i of [-1,1])cord(brass,[.123+i*.064,.738,.124],[.123+i*.065,.565,.125],.014);box(pine,.027,.283,-.033,.284,.069,.238); return; }
  case 'stationClockGearCutawayHutch': { lowCab(wood,.505,.334,.408);box(blue,0,.719,-.115,.421,.468,.076);oval(seal,-.085,.785,-.064,.21,.216,.039);for(let i=0;i<10;i++){const a=i*Math.PI/5;oval(brass,-.085+.095*Math.cos(a),.786+.097*Math.sin(a),-.037,.043,.043,.029);}oval(rope,.101,.641,-.063,.114,.117,.046);oval(foam,.1,.642,-.028,.052,.054,.027); return; }
  case 'stationPlatformSeatDividerModel': { base(slate,.52,.368);box(blue,0,.167,-.014,.472,.135,.321);for(const i of [-1,1]){const x=i*.132;box(pine,x,.29,.051,.211,.061,.218);box(sea,x,.443,-.087,.204,.227,.052);}cord(wood,[0,.148,.068],[0,.543,-.101],.046);oval(brass,0,.559,-.101,.079,.078,.079);box(foam,-.144,.255,.163,.139,.032,.029); return; }
 }
}
