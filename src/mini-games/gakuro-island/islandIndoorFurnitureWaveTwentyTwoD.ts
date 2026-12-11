/** Original furnishings only: static exhibits and home furniture, never tools or collectible species. */
const item=(names:readonly [string,string,string],icon:string,coin:number,stand:0|1|2)=>({names,icon,coin,stand});
export const INDOOR_FURNITURE_WAVE_TWENTY_TWO_D={
 marineCurrentSectionCase:item(["海の博物館 · 海流断面の展示台","Marine gallery · Current-section exhibit","うみの はくぶつかん · かいりゅうの だんめんてんじ"],"🌊",168,0),
 marineCoralSketchSeat:item(["海の博物館 · サンゴ写生の腰掛け","Marine gallery · Coral-sketch seat","うみの はくぶつかん · サンゴしゃせいの こしかけ"],"🪑",139,1),
 marineTideGaugeCabinet:item(["海の博物館 · 潮位標尺の資料棚","Marine gallery · Tide-gauge cabinet","うみの はくぶつかん · ちょういの ものさしだな"],"🗄️",157,2),
 marineSoundingRopeTable:item(["海の博物館 · 測深縄の展示机","Marine gallery · Sounding-rope table","うみの はくぶつかん · ふかさを はかる なわの つくえ"],"🪵",142,0),
 marineWetSpecimenBottleSteps:item(["海の博物館 · 標本瓶のひな壇","Marine gallery · Specimen-jar risers","うみの はくぶつかん · ひょうほんびんの ひなだん"],"🫙",179,1),
 marineKelpPressWallCabinet:item(["海の博物館 · 押し海藻額の収納棚","Marine gallery · Pressed-kelp frame cabinet","うみの はくぶつかん · おし かいそうがくの しゅうのうだな"],"🖼️",181,2),
 marineLowTidalPoolObservationTable:item(["海の博物館 · 潮だまり断面の低い展示机","Marine gallery · Low tide-pool section table","うみの はくぶつかん · しおだまり だんめんの ひくい つくえ"],"🔎",187,0),
 marineSubmersibleWindowModel:item(["海の博物館 · 潜水艇の丸窓模型","Marine gallery · Submersible porthole model","うみの はくぶつかん · せんすいていの まるまどもけい"],"⚓",196,1),
 marineBuoyCutawayPlinth:item(["海の博物館 · 浮標の断面標本台","Marine gallery · Buoy cutaway plinth","うみの はくぶつかん · うきの だんめんひょうほんだい"],"⚓",154,2),
 marineSeagrassRootColumn:item(["海の博物館 · アマモの根の透明展示","Marine gallery · Seagrass root column","うみの はくぶつかん · アマモの ねの とうめいてんじ"],"🌿",166,0),
 marineShellDrawerWithLoupes:item(["海の博物館 · 貝殻引き出しの小机","Marine gallery · Shell-drawer study table","うみの はくぶつかん · かいがら ひきだしの こづくえ"],"🐚",174,1),
 marinePressureLayersModel:item(["海の博物館 · 深海の圧力層模型","Marine gallery · Deep-sea pressure-layer model","うみの はくぶつかん · しんかいの あつりょく そうもけい"],"🌀",169,2),
 marineWindowShutterBench:item(["海の博物館 · 波見窓の小ベンチ","Marine gallery · Wave-window bench","うみの はくぶつかん · なみみまどの こベンチ"],"🪑",171,0),
 marineDriftwoodMagnifyingDesk:item(["海の博物館 · 流木観察の拡大机","Marine gallery · Driftwood magnifying table","うみの はくぶつかん · りゅうぼくかんさつの かくだいつくえ"],"🔍",151,1),
 marineSpecimenLabelSwivelRack:item(["海の博物館 · 形を並べる標本ラベル棚","Marine gallery · Specimen-label gallery rack","うみの はくぶつかん · かたちを ならべる ひょうほんラベルだな"],"🗂️",144,2),
 waterhomePebbleSortingCaddy:item(["水辺の家 · 川石選びの仕切り箱","Waterside home · Pebble-sorting caddy","みずべの いえ · かわいしえらびの しきりばこ"],"🪨",110,0),
 waterhomeWindowBirdCountDesk:item(["水辺の家 · 水鳥を数える窓辺机","Waterside home · Window bird-count desk","みずべの いえ · みずどりを かぞえる まどべづくえ"],"🪶",149,1),
 waterhomeBootAndFieldnotesBench:item(["水辺の家 · 長靴と記録帳の支度ベンチ","Waterside home · Field-notes and boot bench","みずべの いえ · ながぐつと きろくちょうの したくベンチ"],"🥾",154,2),
 waterhomeReedScreenDisplay:item(["水辺の家 · ヨシの低い間仕切り","Waterside home · Low reed screen","みずべの いえ · ヨシの ひくい まじきり"],"🌾",132,0),
 waterhomeRainJournalDripShelf:item(["水辺の家 · 雨の日の記録帳棚","Waterside home · Rain-journal shelf","みずべの いえ · あめのひの きろくちょうだな"],"📓",146,1),
 waterhomeWaterlineTileSideTable:item(["水辺の家 · 水位タイルの脇卓","Waterside home · Waterline tile side table","みずべの いえ · すいいタイルの わきづくえ"],"🫧",126,2),
 studyAtlasInclineHutch:item(["書斎 · 地図帳の斜め置き戸棚","Study · Inclined atlas hutch","しょさい · ちずちょうの ななめおき とだな"],"🗺️",171,0),
 studyNarrowIndexCardDrawers:item(["書斎 · 引き札の細引き出し棚","Study · Narrow index-card cabinet","しょさい · ひきふだの ほそひきだしだな"],"🗃️",164,1),
 studyPigeonholeWritingBureau:item(["書斎 · 小割り棚付き書きもの机","Study · Pigeonhole writing bureau","しょさい · こわりだなつき かきものづくえ"],"✒️",198,2),
 studyRolledChartsMeshCabinet:item(["書斎 · 巻き図面の格子収納","Study · Rolled-chart lattice cabinet","しょさい · まきずめんの こうししゅうのう"],"📜",176,0),
 studyCornerBifoldMemoScreen:item(["書斎 · 二つ折りの伝言衝立","Study · Bifold memo screen","しょさい · ふたつおりの でんごんついたて"],"📌",147,1),
 studyPeriodicalSlingShelf:item(["書斎 · 布受けの雑誌棚","Study · Cloth-sling periodical rack","しょさい · ぬのうけの ざっしだな"],"📚",143,2),
 studyBookendBridgeSeat:item(["書斎 · 本棚に寄せる橋脚腰掛け","Study · Bookend-bridge seat","しょさい · ほんだなに よせる きょうきゃく こしかけ"],"🪑",161,0),
 studyLargeFolioVerticalBin:item(["書斎 · 大判資料の立て分け箱","Study · Large-folio divider bin","しょさい · おおばん しりょうの たてわけばこ"],"🗂️",154,1),
 studyQuiltedReadingScreenSeat:item(["書斎 · 山形背もたれの読書席","Study · Peaked reading seat","しょさい · やまがた せもたれの どくしょせき"],"📖",184,2),
} as const;
export type IndoorFurnitureWaveTwentyTwoD=keyof typeof INDOOR_FURNITURE_WAVE_TWENTY_TWO_D;
export const isIndoorFurnitureWaveTwentyTwoD=(id:string):id is IndoorFurnitureWaveTwentyTwoD=>Object.hasOwn(INDOOR_FURNITURE_WAVE_TWENTY_TWO_D,id);

type Piece=(c:string,x:number,y:number,z:number,w:number,h:number,d:number)=>{rotation:{x:number;y:number;z:number}};
type V=readonly [number,number,number];
export function buildIndoorFurnitureWaveTwentyTwoD(id:IndoorFurnitureWaveTwentyTwoD,box:Piece,oval:Piece){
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
  case 'marineCurrentSectionCase': { base(pine,.47,.32);post(blue,-.205,-.09,.59);post(blue,.205,-.09,.59);box(glass,0,.554,-.077,.39,.319,.051);for(let i=0;i<7;i++)box(i%2?foam:sea,(i-3)*.043,.5+.021*Math.sin(i),-.028,.071,.028,.043);box(pine,.005,.74,-.073,.459,.043,.096);card(.11,.246,.104); return; }
  case 'marineCoralSketchSeat': { legs(wood,.22,.138,.275);box(pine,0,.307,.022,.542,.061,.314);oval(felt,-.122,.367,.026,.278,.067,.247);post(wood,.191,-.104,.711);box(blue,.147,.675,-.04,.238,.051,.177).rotation.x=.17;card(.145,.72,-.039);oval(coral,.174,.379,.115,.091,.071,.075); return; }
  case 'marineTideGaugeCabinet': { base(slate,.379,.315);post(wood,0,-.128,.94);box(blue,0,.438,-.044,.352,.69,.102);box(foam,0,.493,.017,.23,.502,.018);for(let i=0;i<9;i++)box(i%3?seal:coral,-.038,.294+i*.047,.034,(i%3?.071:.118),.015,.012);oval(sea,.091,.512,.047,.046,.13,.031);box(pine,0,.842,-.061,.274,.087,.112); return; }
  case 'marineSoundingRopeTable': { legs(wood,.199,.143,.365);box(pine,0,.397,0,.511,.064,.355);for(let j=0;j<2;j++)ring(rope,-.09,.462+j*.028,-.028,.113-j*.033,.075,.035,.027,11);oval(slate,.156,.493,.032,.099,.153,.077).rotation.z=-.32;cord(brass,[.104,.48,.037],[.192,.572,.092],.022); return; }
  case 'marineWetSpecimenBottleSteps': { base(seal,.553,.366);for(let i=0;i<3;i++){const z=.11-i*.101,y=.127+i*.115;box(blue,0,y,z,.512,.091,.106);for(const x of [-.135,.127]){oval(glass,x,y+.119,z,.103,.13,.089);oval(brass,x,y+.192,z,.105,.028,.091);oval(i%2?coral:sea,x,y+.096,z+.027,.059,.073,.052);}} return; }
  case 'marineKelpPressWallCabinet': { lowCab(wood,.53,.28,.41);post(pine,-.221,-.129,.965);post(pine,.221,-.129,.965);box(foam,0,.675,-.126,.396,.422,.04);for(let i=0;i<4;i++)cord(i%2?kelp:sea,[-.09+i*.045,.539,-.096],[-.154+i*.086,.816-i*.032,-.095],.031);box(blue,0,.927,-.103,.492,.061,.151); return; }
  case 'marineLowTidalPoolObservationTable': { legs(wood,.214,.139,.198);box(pine,0,.235,0,.553,.075,.363);box(sea,0,.288,0,.461,.029,.281);for(const x of [-.215,.215])box(slate,x,.331,0,.073,.105,.286);for(const [x,z] of [[-.124,-.059],[.061,.04],[.144,-.076]])oval(stone,x,.324,z,.104,.084,.083);oval(coral,.032,.363,.056,.086,.059,.068);card(.109,.327,.168); return; }
  case 'marineSubmersibleWindowModel': { base(slate,.421,.32);post(blue,0,-.093,.66);oval(sea,0,.633,-.036,.388,.375,.127);oval(glass,0,.639,.02,.279,.268,.039);for(let i=0;i<12;i++){const a=i*Math.PI/6;oval(brass,.189*Math.cos(a),.636+.178*Math.sin(a),.049,.034,.034,.025);}cord(pine,[-.17,.536,.04],[.137,.651,.07],.018); return; }
  case 'marineBuoyCutawayPlinth': { base(wood,.421,.326);oval(coral,-.056,.371,-.01,.24,.43,.221);box(foam,.055,.369,.04,.067,.342,.143);oval(blue,-.055,.504,-.01,.247,.083,.223);post(brass,-.057,-.012,.749,.039);oval(brass,-.059,.785,-.013,.067,.084,.055);for(let i=0;i<3;i++)box(sea,.091,.244+i*.094,.052,.062,.036,.087);card(.146,.191,.124); return; }
  case 'marineSeagrassRootColumn': { base(seal,.403,.342);box(glass,0,.501,-.04,.268,.752,.075);box(pine,0,.257,.011,.285,.082,.216);box(rope,0,.341,.027,.197,.133,.136);for(let i=0;i<6;i++){cord(i%2?kelp:sea,[(i-2.5)*.022,.393,.068],[(i-2.5)*.042,.697+(i%2)*.083,.059],.02);cord(foam,[(i-2.5)*.019,.367,.098],[(i-2.5)*.024,.304,.104],.012);}box(blue,0,.891,-.018,.317,.046,.231); return; }
  case 'marineShellDrawerWithLoupes': { lowCab(pine,.531,.338,.417);box(sea,0,.431,.117,.484,.073,.296);for(const [x,y] of [[-.131,.474],[.002,.481],[.123,.476]])oval(foam,x,y,.153,.079,.062,.076);for(let i=0;i<5;i++)cord(brass,[-.14+i*.014,.5,.153],[-.158+i*.023,.52,.171],.009);oval(glass,.163,.528,.216,.053,.052,.037);cord(brass,[.177,.527,.22],[.218,.572,.255],.014); return; }
  case 'marinePressureLayersModel': { base(slate,.448,.336);post(blue,-.158,-.094,.901,.039);post(blue,.158,-.094,.905,.039);for(let i=0;i<5;i++){const y=.23+i*.138;oval([seal,blue,sea,glass,foam][i],0,y,-.032,.302-i*.021,.053,.236-i*.013);oval(brass,.145-i*.01,y,.056,.05,.037,.043);}box(seal,0,.918,-.092,.354,.049,.088); return; }
  case 'marineWindowShutterBench': { legs(wood,.241,.16,.235);box(pine,0,.28,.047,.6,.073,.32);oval(felt,0,.327,.072,.544,.066,.245);for(const x of [-.268,.268])post(wood,x,-.147,.841);box(blue,0,.61,-.137,.513,.399,.044);box(glass,0,.624,-.108,.404,.293,.027);for(let i=0;i<6;i++)oval(foam,(i-2.5)*.065,.619+.028*Math.sin(i),-.081,.11,.046,.024); return; }
  case 'marineDriftwoodMagnifyingDesk': { legs(pine,.198,.13,.384);box(wood,0,.419,0,.512,.061,.367);cord(rope,[-.187,.472,-.016],[.161,.50,.026],.065);cord(rope,[-.059,.484,.007],[-.142,.541,.121],.034);oval(brass,.095,.629,-.055,.217,.186,.049).rotation.x=.34;oval(glass,.095,.631,-.026,.181,.143,.028).rotation.x=.34;cord(brass,[.199,.599,-.037],[.224,.465,-.142],.026); return; }
  case 'marineSpecimenLabelSwivelRack': { base(wood,.388,.33);post(pine,0,-.072,.93);for(let i=0;i<4;i++){const x=i%2?-.147:.133,y=.3+i*.146;cord(blue,[0,y,-.068],[x,y+.022,.061],.028);box(sea,x,y+.088,.071,.145,.119,.047).rotation.z=x;box(foam,x,y+.096,.1,.108,.041,.016).rotation.z=x;}oval(blue,0,.947,-.071,.127,.049,.107); return; }
  case 'waterhomePebbleSortingCaddy': { base(pine,.455,.338);box(wood,0,.115,.02,.441,.088,.315);for(const x of [-.154,0,.154])box(pine,x,.175,.02,.028,.076,.289);for(const [x,y,z] of [[-.113,.16,-.076],[-.109,.163,.062],[.059,.162,-.058],[.072,.164,.068],[.157,.152,.05]])oval(stone,x,y,z,.066,.055,.077);cord(brass,[-.157,.197,-.106],[.138,.272,-.141],.027); return; }
  case 'waterhomeWindowBirdCountDesk': { legs(wood,.197,.124,.404);box(pine,0,.442,0,.522,.063,.341);post(wood,-.218,-.132,.832,.038);post(wood,.218,-.132,.832,.038);box(glass,0,.656,-.123,.423,.335,.033);box(pine,0,.835,-.112,.505,.048,.118);box(pine,0,.503,-.104,.467,.042,.072);card(.128,.494,.097);oval(sea,-.117,.505,.071,.102,.064,.071); return; }
  case 'waterhomeBootAndFieldnotesBench': { legs(wood,.241,.152,.289);box(pine,0,.323,0,.608,.064,.37);oval(blue,-.126,.371,.07,.301,.07,.222);for(const x of [.082,.166]){oval(seal,x,.084,.057,.068,.061,.14);oval(sea,x,.172,.015,.068,.177,.083);}box(foam,.174,.441,-.096,.159,.074,.128).rotation.y=.31;box(coral,.173,.483,-.097,.139,.019,.111).rotation.y=.31; return; }
  case 'waterhomeReedScreenDisplay': { for(const x of [-.268,.27])box(wood,x,.049,0,.095,.094,.288);for(let i=0;i<11;i++)cord(i%2?rope:kelp,[(i-5)*.047,.101,-.049],[(i-5)*.048,.546+(i%3)*.067,-.063],.029);box(pine,0,.196,-.017,.57,.043,.062);box(pine,0,.406,-.016,.552,.041,.058);oval(stone,.19,.115,.066,.133,.07,.096); return; }
  case 'waterhomeRainJournalDripShelf': { post(wood,-.219,-.123,.764);post(wood,.219,-.123,.764);box(pine,0,.167,.041,.518,.064,.293);box(blue,0,.397,-.013,.497,.069,.29);box(glass,0,.436,-.012,.43,.016,.233);box(sea,-.082,.501,-.046,.168,.122,.122).rotation.z=.105;box(foam,.11,.519,-.049,.127,.172,.107).rotation.z=-.15;box(pine,0,.735,-.119,.468,.061,.098);oval(glass,.169,.481,.109,.061,.07,.061); return; }
  case 'waterhomeWaterlineTileSideTable': { for(const x of [-.171,.171])cord(blue,[x,.052,.101],[x,.494,-.073],.056);for(const x of [-.166,.165])cord(blue,[x,.052,-.134],[x,.485,.092],.052);box(pine,0,.487,0,.446,.058,.337);for(let i=0;i<12;i++)box([seal,sea,glass,foam][Math.floor(i/3)],(i%3-1)*.112,.527,(Math.floor(i/3)-1.5)*.071,.106,.023,.066);oval(stone,.14,.555,.11,.068,.034,.063); return; }
  case 'studyAtlasInclineHutch': { lowCab(wood,.555,.329,.53);box(pine,0,.565,-.014,.523,.084,.307).rotation.x=.24;box(blue,0,.647,-.04,.369,.059,.217).rotation.x=.24;box(foam,0,.679,-.038,.355,.017,.209).rotation.x=.24;for(let i=0;i<4;i++)cord(sea,[-.128+i*.081,.702,.011],[-.119+i*.078,.718,-.089],.013); return; }
  case 'studyNarrowIndexCardDrawers': { base(wood,.405,.321);box(pine,0,.448,-.02,.36,.708,.269);for(let i=0;i<6;i++){const y=.168+i*.102;box(i%2?pine:wood,0,y,.132,.321,.082,.036);box(brass,0,y,.156,.075,.032,.017);box(foam,0,y+.014,.168,.049,.012,.012);}box(blue,0,.825,-.02,.409,.068,.308); return; }
  case 'studyPigeonholeWritingBureau': { legs(wood,.223,.137,.396);box(pine,0,.438,0,.575,.075,.343);box(wood,0,.667,-.142,.516,.386,.061);for(const y of [.535,.681,.828])box(pine,0,y,-.087,.541,.036,.159);for(const x of [-.191,-.065,.067,.192])box(blue,x,.623,-.093,.028,.192,.133);box(foam,.057,.491,.081,.149,.032,.093);cord(brass,[.073,.522,.109],[.185,.502,.158],.017); return; }
  case 'studyRolledChartsMeshCabinet': { base(wood,.504,.352);for(const x of [-.221,.22])post(pine,x,-.051,.871);for(let i=0;i<4;i++){const y=.179+i*.185;box(blue,0,y,-.042,.489,.044,.295);for(const x of [-.132,.105]){oval(foam,x,y+.066,-.031,.073,.079,.226);oval(rope,x,y+.069,.096,.058,.058,.026);}}box(pine,0,.895,-.043,.536,.062,.338); return; }
  case 'studyCornerBifoldMemoScreen': { for(const i of [-1,1]){box(wood,i*.154,.059,-.061,.135,.109,.265);box(blue,i*.149,.506,-.096,.276,.817,.051).rotation.y=i*.22;box(felt,i*.144,.544,-.052,.223,.689,.024).rotation.y=i*.22;}for(const [x,y] of [[-.204,.601],[-.092,.398],[.148,.713],[.213,.49]]){box(foam,x,y,-.01,.084,.125,.017).rotation.z=x;oval(coral,x+.012,y+.051,.008,.024,.024,.016);}box(brass,0,.811,-.071,.041,.087,.046); return; }
  case 'studyPeriodicalSlingShelf': { for(const x of [-.206,.206]){cord(wood,[x,.046,.14],[x,.626,-.143],.044);cord(pine,[x,.059,-.137],[x,.59,.134],.041);}for(const z of [-.132,.129])box(wood,0,.575,z,.448,.048,.069);oval(felt,0,.389,.011,.411,.214,.273);for(let i=0;i<4;i++)box(i%2?sea:blue,-.133+i*.087,.544-i*.026,-.015,.057,.173,.094).rotation.z=(i-1.6)*.10; return; }
  case 'studyBookendBridgeSeat': { for(const x of [-.226,.227]){box(wood,x,.117,.01,.11,.226,.3);oval(blue,x,.261,.013,.104,.145,.281);}box(pine,0,.301,.008,.581,.088,.325);oval(felt,0,.376,.012,.477,.089,.282);for(const x of [-.165,.151])cord(brass,[x,.271,.175],[x,.358,.183],.014);box(sea,-.175,.085,.063,.072,.079,.143);box(foam,-.094,.091,.079,.066,.077,.126); return; }
  case 'studyLargeFolioVerticalBin': { base(wood,.525,.371);box(pine,0,.257,-.136,.489,.419,.073);box(pine,0,.149,.145,.481,.184,.058);for(const x of [-.224,-.072,.08,.224])box(wood,x,.253,.012,.048,.366,.297).rotation.z=.08;for(const [x,i] of [[-.139,0],[.012,1],[.158,2]]){box([blue,felt,sea][i],x,.309+i*.055,-.007,.117,.495-i*.035,.046).rotation.z=-.07;box(foam,x,.536-i*.012,.02,.087,.043,.023);}box(brass,0,.218,.184,.141,.049,.013); return; }
  case 'studyQuiltedReadingScreenSeat': { legs(wood,.187,.135,.253);box(pine,0,.301,.021,.465,.074,.345);oval(felt,0,.363,.049,.414,.09,.295);box(blue,0,.581,-.141,.462,.415,.081);for(const x of [-.155,0,.155])oval(felt,x,.711-Math.abs(x)*.55,-.086,.152,.231,.056);for(const x of [-.222,.223]){post(wood,x,.085,.487,.046);box(pine,x,.504,.022,.065,.047,.256);}oval(foam,.05,.443,-.037,.232,.091,.066).rotation.z=-.19; return; }
 }
}
