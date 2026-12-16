/** Original workshop, indoor gardening and mountain lodge fixtures. */
const product=(names:readonly[string,string,string],icon:string,coin:number,stand:0|1|2)=>({names,icon,coin,stand});
export const INDOOR_FURNITURE_WAVE_TWENTY_THREE_A={
 joineryHandToolArmoire:product(["手道具をしまう工房の開き棚","Workshop hand-tool armoire","てどうぐを しまう こうぼうの ひらきだな"],'🛠️',145,0),
 joinerySandingTray:product(["小物の粉を受ける磨き卓","Small sanding-dust worktable","こものの こなを うける みがきだく"],'🪵',113,1),
 joineryClampValet:product(["万力と手袋の小引出し","Vise and gloves drawer stand","まんりきと てぶくろの こひきだし"],'🗜️',137,2),
 joineryTimberOffcutSorted:product(["端材の段差ケース","Stepped wood-offcut sorter","はざいの だんさケース"],'🪚',119,0),
 joineryLowCarvingSeat:product(["座り作業用の彫り台椅子","Low carving work seat","すわりさぎょうようの ほりだいいす"],'🪑',130,1),
 joineryPegComposer:product(["ダボを長さでそろえる仕分け台","Dowel sizing drawer station","ダボを ながさで そろえる しわけだい"],'📏',112,2),
 joineryCornerMarkingDesk:product(["木の角度を写す小机","Angle-marking workshop table","きの かくどを うつす こづくえ"],'📐',125,0),
 joineryTackClothStand:product(["拭き布を乾かす手入れ台","Finish-cloth drying valet","ふきぬのを かわかす ていれだい"],'🧽',109,1),
 joineryPlaneRack:product(["かんな立てと刃の収納棚","Hand-plane stand with blade cabinet","かんなたてと はの しゅうのうだな"],'🪵',123,2),
 joineryMalletSeat:product(["木槌ポケットの丸椅子","Mallet-pocket shop stool","きづちポケットの まるいす"],'🪑',98,0),
 joineryVarnishSampleDryer:product(["端材の仕上げ乾燥台","Finish-sample curing shelf","はざいの しあげかんそうだい"],'🎨',120,1),
 joineryBreakCupBench:product(["蓋つきマグと作業メモの腰掛け","Break bench with mug and job cards","ふたつきマグと さぎょうメモの こしかけ"],'☕',132,2),
 gardenPottingSieveBench:product(["土ふるいを埋め込む鉢仕事台","Potting bench with inset soil sieve","つちふるいを うめこむ はちしごとだい"],'🌱',145,0),
 gardenSeedDrawerDates:product(["まきどきを分ける種の小引出し","Seed-date shallow drawers","まきどきを わける たねの こひきだし"],'🌱',127,1),
 gardenRootViewerStand:product(["鉢の根を調べる園芸手入れ台","Potted root-view care stand","はちの ねを しらべる えんげいだい"],'🪴',134,2),
 gardenHoseCoilRack:product(["じょうろと延長ホースの掛け台","Watering can and coiled hose dock","じょうろと ホースの かけだい"],'🚿',136,0),
 gardenTaperPotPiles:product(["深鉢と浅鉢を重ねる棚","Nested deep and shallow pot shelf","ふかばちと あさばちを かさねるたな"],'🏺',116,1),
 gardenBottlePropagationFrame:product(["挿し木ボトルの窓枠台","Window-frame rooting bottle rack","さしきボトルの まどわくだい"],'🌿',122,2),
 gardenPalmPrunerChest:product(["植木ばさみとひもの腰収納","Pruner and twine gardening chest","うえきばさみと ひもの こししゅうのう"],'✂️',120,0),
 gardenUnderstepPotStand:product(["手前が低い鉢植え階段棚","Stepped indoor pot stand","てまえが ひくい はちうえかいだんだな"],'🪴',131,1),
 gardenHerbTyingRail:product(["摘んだ香草を束ねる台","Fresh herb tying rail","つんだ こうそうを たばねるだい"],'🌿',138,2),
 gardenBonsaiWiringTripod:product(["盆栽を回す三脚の手入れ台","Bonsai wiring tripod stand","ぼんさいを まわす さんきゃくの ていれだい"],'🪴',141,0),
 gardenCompostCounterCaddy:product(["土を量るふた付き小収納","Lidded soil portion counter caddy","つちを はかる ふたつき こしゅうのう"],'🌱',118,1),
 gardenFoldingKneelBench:product(["鉢替えの折り畳み膝台","Folding repotting kneeler","はちがえの おりたたみ ひざだい"],'🪑',104,2),
 chaletBootBunkDrawer:product(["山荘の床下長靴引出し寝台","Chalet bed with boot drawer","さんそうの ゆかしたながぐつ ひきだししんだい"],'🛏️',157,0),
 chaletCramponThreshold:product(["アイゼンを外す玄関踏み台","Chalet crampon removal step","アイゼンを はずす げんかんふみだい"],'🥾',109,1),
 chaletTallTrailDining:product(["濡れ地図を干せる山荘食卓","Chalet table with map-drying rails","ぬれちずを ほせる さんそうしょくたく"],'🗺️',148,2),
 chaletWarmingBrickNook:product(["温石で足を温める小椅子","Chalet hot-stone foot warmer seat","おんせきで あしを あたためる こいす"],'🪨',120,0),
 chaletSummitWindowTelescope:product(["山の窓辺望遠鏡付きの腰台","Chalet summit spotting stool","やまの まどべぼうえんきょうつき こしだい"],'🔭',143,1),
 chaletPackFloorCradle:product(["登山ザックの低い荷ほどき台","Chalet backpack unpacking cradle","とざんザックの ひくい にほどきだい"],'🎒',134,2),
 chaletCocoaThermosCabinet:product(["保温ボトルとマグの夜食棚","Chalet cocoa-and-thermos cabinet","ほおんボトルと マグの やしょくだな"],'🍵',136,0),
 chaletDryingHoodStand:product(["雨フードを干す帽子台","Chalet rain hood drying valet","あめフードを ほす ぼうしだい"],'🧢',114,1),
 chaletWinterQuiltRail:product(["冬布団を干す幅広室内台","Wide chalet winter quilt rack","ふゆぶとんを ほす はばひろしつないだい"],'🧵',128,2),
 chaletFoldingTourSeat:product(["玄関で履き替える折り畳み席","Folding chalet changing seat","げんかんで はきかえる おりたたみせき"],'🪑',115,0),
 chaletRescueLanternCaddy:product(["玄関の足元灯と道案内の台","Chalet entry lantern and route caddy","げんかんの あしもととうと みちあんないだい"],'🏮',123,1),
 chaletTrailPicnicCounter:product(["遠足包みを作る窓下の小卓","Chalet packed-lunch prep table","えんそくづつみを つくる まどしたの こだく"],'🥪',139,2),
} as const;
export type IndoorFurnitureWaveTwentyThreeA=keyof typeof INDOOR_FURNITURE_WAVE_TWENTY_THREE_A;
export const isIndoorFurnitureWaveTwentyThreeA=(id:string):id is IndoorFurnitureWaveTwentyThreeA=>Object.hasOwn(INDOOR_FURNITURE_WAVE_TWENTY_THREE_A,id);
type Piece=(c:string,x:number,y:number,z:number,w:number,h:number,d:number)=>{rotation:{x:number;y:number;z:number}};

export function buildIndoorFurnitureWaveTwentyThreeA(id:IndoorFurnitureWaveTwentyThreeA,b:Piece,o:Piece){
 const w='#a7835f',d='#625340',p='#efe2c7',r='#ad676e',g='#729479',a='#7ba0ae',k='#515869',m='#a4aeae',y='#d1ae62',st='#84999a',q='#aeb8b5';
 const legs=(c:string,h:number,x:number,z:number)=>{
  for(const i of [-x,x])for(const j of [-z,z])b(c,i,h/2,j,.051,h,.052);
 };
 const rod=(c:string,x:number,y:number,z:number,X:number,Y:number,Z:number,thickness:number)=>{
  const dx=X-x,dy=Y-y,dz=Z-z,length=Math.hypot(dx,dy,dz);
  const piece=b(c,(x+X)/2,(y+Y)/2,(z+Z)/2,thickness,length,thickness);
  piece.rotation.x=Math.atan2(dz,dy);
  piece.rotation.z=-Math.asin(dx/length);
 };
 const tray=(c:string,h:number,width:number,depth:number,x=0)=>{
  b(c,x,h,0,width,.047,depth);
  for(const z of [-depth/2+.014,depth/2-.014])b(c,x,h+.035,z,width,.064,.028);
  for(const s of [-1,1])b(c,x+s*(width/2-.015),h+.035,0,.03,.065,depth-.055);
 };
 switch(id){
 case 'joineryHandToolArmoire':
  b(w,0,.445,-.103,.619,.89,.242);
  b(d,-.279,.449,.067,.043,.813,.32).rotation.y=-.23;
  b(w,.295,.448,.096,.047,.827,.32).rotation.y=.31;
  for(const h of [.15,.436,.71])b(w,0,h,.013,.57,.041,.255);
  rod(k,-.163,.761,.116,-.069,.833,.123,.035);
  o(a,.11,.516,.106,.187,.124,.102);
  return;
 case 'joinerySandingTray':
  legs(d,.35,.255,.147);
  tray(w,.38,.633,.406);
  b(k,-.081,.452,.023,.395,.065,.241);
  for(let i=-2;i<=2;i++)b(p,i*.068-.07,.493,.032,.041,.022,.172).rotation.y=i*.081;
  o(y,.22,.488,.051,.132,.082,.118);
  return;
 case 'joineryClampValet':
  legs(w,.15,.251,.171);
  b(w,0,.27,-.054,.652,.247,.382);
  b(d,0,.416,0,.688,.057,.451);
  b(k,-.14,.481,.056,.27,.083,.204);
  for(const x of [-.248,-.031])b(q,x,.572,.058,.046,.152,.172);
  rod(q,-.261,.555,.058,.057,.555,.058,.041);
  rod(y,.058,.621,.056,.058,.481,.056,.022);
  o(g,.171,.491,.097,.148,.071,.209);
  return;
 case 'joineryTimberOffcutSorted':
  b(w,0,.061,0,.69,.122,.452);
  for(const [x,h,c] of [[-.21,.303,p],[0,.52,w],[.21,.721,d]] as const){b(w,x,h/2,-.149,.177,h,.068);
  b(k,x,.159,.175,.173,.188,.043);
  for(let i=0;i<4;i++)b(c,x-.05+i*.031,.143+h*.4,.044,.023,h*.72,.075).rotation.x=.13+i*.047;};
  return;
 case 'joineryLowCarvingSeat':
  legs(w,.197,.265,.142);
  b(w,0,.23,0,.651,.068,.381);
  o(g,-.143,.319,.034,.322,.105,.321);
  b(d,.209,.379,-.056,.156,.303,.151);
  b(w,.192,.556,.059,.265,.07,.275);
  b(y,.209,.605,.08,.215,.055,.151).rotation.y=.17;
  rod(k,.113,.608,-.037,.248,.632,.12,.027);
  return;
 case 'joineryPegComposer':
  b(w,0,.198,-.032,.64,.397,.374);
  for(const [x,h] of [[-.199,.426],[0,.486],[.204,.553]]){tray(d,h,x===0?.188:.174,.317,x);
  for(let i=0;i<6;i++)rod(p,x-.056+i*.021,h+.031,.076,x-.056+i*.021,h+.031,-.113+i*.01,.017);}b(y,0,.246,.178,.128,.045,.035);
  return;
 case 'joineryCornerMarkingDesk':
  legs(d,.397,.28,.154);
  b(w,0,.44,0,.705,.077,.412);
  b(p,-.074,.491,.024,.447,.037,.296).rotation.y=.16;
  rod(q,-.235,.535,-.079,.144,.552,.088,.037);
  rod(q,-.235,.533,-.082,-.228,.53,.147,.04);
  b(k,-.23,.513,-.076,.081,.053,.067);
  o(r,.231,.503,-.069,.125,.089,.093);
  return;
 case 'joineryTackClothStand':
  b(w,0,.055,0,.643,.11,.411);
  for(const x of [-.281,.281])b(d,x,.451,-.035,.054,.811,.056);
  for(const h of [.388,.623,.844])rod(w,-.292,h,-.035,.291,h,-.035,.049);
  for(const [x,h,c] of [[-.143,.661,g],[.119,.462,p]] as const){b(c,x,h,.015,.22,.347,.051);
  for(let i=-3;i<=3;i++)b(r,x+i*.025,h-.156,.042,.013,.053,.02);};
  return;
 case 'joineryPlaneRack':
  b(w,0,.23,-.035,.662,.46,.363);
  b(d,0,.468,.022,.686,.049,.405);
  for(const [x,c] of [[-.196,y],[.006,w],[.196,p]] as const){b(c,x,.521,.057,.147,.067,.267).rotation.y=x*.91;
  o(k,x,.572,.004,.096,.084,.089);
  b(q,x,.543,.094,.078,.09,.025).rotation.x=.54;}for(const x of [-.171,.171])b(q,x,.256,.155,.109,.028,.028);
  return;
 case 'joineryMalletSeat':
  for(let i=0;i<3;i++){const t=i*2.094;
  rod(w,.17*Math.sin(t),.03,.161*Math.cos(t),.138*Math.sin(t),.305,.132*Math.cos(t),.061);}o(w,0,.335,0,.483,.079,.407);
  o(g,0,.392,0,.429,.062,.379);
  b(d,.209,.212,.039,.046,.188,.163);
  rod(w,.223,.137,.09,.247,.384,.063,.038);
  b(y,.251,.43,.06,.142,.071,.083).rotation.z=.13;
  return;
 case 'joineryVarnishSampleDryer':
  for(const x of [-.269,.269])for(const z of [-.122,.123])b(w,x,.432,z,.046,.864,.047);
  for(const h of [.147,.345,.562,.779]){b(d,0,h,0,.596,.048,.334);
  for(let i=0;i<4;i++)b([y,w,p,g][i],-.189+i*.122,h+.049,.051,.097,.035,.188).rotation.y=i*.134;};
  return;
 case 'joineryBreakCupBench':
  legs(w,.188,.281,.151);
  b(w,0,.224,0,.72,.071,.412);
  b(d,-.15,.42,-.178,.396,.322,.062);
  o(g,-.128,.296,.027,.416,.09,.332);
  b(p,.194,.28,-.02,.175,.04,.149).rotation.y=.19;
  o(r,.235,.349,.088,.141,.124,.122);
  o(d,.233,.417,.088,.124,.029,.107);
  return;
 case 'gardenPottingSieveBench':
  legs(w,.4,.281,.179);
  b(w,0,.428,0,.722,.056,.482);
  o(d,-.151,.476,.031,.321,.071,.302);
  for(let i=-4;i<=4;i++){b(q,-.15+i*.025,.519,.031,.013,.025,.258-Math.abs(i)*.015);
  b(q,-.15,.52,.031+i*.025,.278-Math.abs(i)*.017,.014,.012);}o(r,.211,.52,.091,.137,.11,.129);
  return;
 case 'gardenSeedDrawerDates':
  b(w,0,.317,-.053,.631,.633,.371);
  for(let i=0;i<4;i++)for(const x of [-.15,.15]){b(g,x,.118+i*.13,.156,.27,.113,.048);
  b(p,x,.136+i*.13,.185,.111,.042,.018);
  o(y,x+.071,.095+i*.13,.191,.047,.045,.042);}b(w,0,.656,0,.654,.049,.404);
  b(p,-.133,.7,.048,.206,.031,.17).rotation.y=.22;
  return;
 case 'gardenRootViewerStand':
  legs(w,.32,.249,.15);
  b(g,0,.352,0,.661,.062,.412);
  b(d,-.01,.611,-.113,.369,.444,.121);
  b(a,-.013,.616,-.039,.321,.382,.039);
  for(let i=-3;i<=3;i++)rod(p,i*.039,.459+Math.abs(i)*.021,-.008,i*.028,.682,.004,.017);
  o(g,0,.784,.007,.234,.115,.102);
  o(r,.228,.406,.09,.142,.054,.141);
  return;
 case 'gardenHoseCoilRack':
  b(w,0,.056,0,.66,.11,.449);
  b(d,-.125,.433,-.119,.29,.755,.069);
  for(let i=0;i<12;i++){const t=i*Math.PI/6,T=(i+1)*Math.PI/6;
  rod(g,-.124+.142*Math.cos(t),.492+.174*Math.sin(t),.004,-.124+.142*Math.cos(T),.492+.174*Math.sin(T),.004,.041);}o(a,.177,.213,.087,.224,.218,.181);
  rod(a,.241,.23,.106,.334,.369,.102,.047);
  o(q,.336,.38,.103,.073,.053,.071);
  return;
 case 'gardenTaperPotPiles':
  for(const x of [-.291,.291])b(w,x,.374,-.038,.052,.741,.357);
  for(const h of [.123,.357,.64])b(w,0,h,-.029,.635,.053,.372);
  for(let i=0;i<4;i++){o(r,-.154,.199+i*.063,.037,.227-i*.02,.106,.206-i*.015);
  o(g,.17,.411+i*.041,.032,.235-i*.02,.053,.206-i*.02);}o(p,.059,.701,.084,.199,.095,.159);
  return;
 case 'gardenBottlePropagationFrame':
  b(w,0,.056,0,.636,.112,.428);
  for(const x of [-.272,.272])b(w,x,.442,-.092,.056,.781,.052);
  b(w,0,.821,-.085,.6,.064,.085);
  b(w,0,.361,.03,.601,.055,.344);
  for(const [x,c] of [[-.172,a],[0,g],[.17,a]] as const){o(c,x,.489,.091,.143,.211,.135);
  o(c,x,.61,.092,.075,.092,.069);
  rod(g,x,.598,.087,x+.049,.745,.091,.02);
  o(g,x+.052,.747,.094,.092,.066,.056);};
  return;
 case 'gardenPalmPrunerChest':
  b(w,0,.233,0,.62,.466,.436);
  b(g,0,.485,0,.661,.071,.461);
  b(d,0,.229,.227,.568,.21,.047);
  b(q,0,.255,.257,.134,.037,.036);
  o(y,-.166,.587,.094,.166,.154,.147);
  o(d,-.167,.675,.094,.069,.028,.064);
  rod(q,.098,.526,-.016,.302,.604,.116,.032);
  rod(r,.094,.525,.116,.255,.598,-.031,.041);
  return;
 case 'gardenUnderstepPotStand':
  for(let i=0;i<3;i++){const h=.176+i*.152,z=.153-i*.154;
  b(w,0,h/2,z,.652-i*.027,h,.131);
  b(w,0,h,z,.689-i*.032,.053,.174);
  for(const x of [-.16,.162]){o(r,x,h+.066,z,.208,.112,.145);
  o(g,x,h+.176,z,.194,.168,.116).rotation.z=x*.63;}};
  return;
 case 'gardenHerbTyingRail':
  legs(w,.317,.271,.167);
  b(w,0,.347,0,.689,.059,.45);
  for(const x of [-.259,.26])rod(d,x,.366,-.133,x,.924,-.133,.039);
  b(w,0,.929,-.132,.593,.054,.053);
  for(const [x,h] of [[-.17,.611],[0,.611],[.171,.69]]){rod(y,x,.918,-.109,x,h+.127,.003,.017);
  for(let i=0;i<4;i++)o(g,x+(i-1.5)*.024,h-.018*i,.013,.074,.172,.054).rotation.z=(i-1.5)*.17;};
  return;
 case 'gardenBonsaiWiringTripod':
  for(let i=0;i<3;i++){const t=i*2.094;
  rod(w,.241*Math.sin(t),.03,.221*Math.cos(t),.089*Math.sin(t),.455,.092*Math.cos(t),.06);}o(d,0,.474,0,.59,.074,.502);
  b(a,-.06,.566,.025,.379,.111,.281);
  rod(d,-.062,.624,.032,-.09,.857,.032,.047);
  rod(d,-.09,.777,.031,.122,.904,.026,.034);
  o(g,-.111,.895,.041,.303,.116,.15);
  o(g,.144,.934,.02,.209,.104,.141);
  return;
 case 'gardenCompostCounterCaddy':
  b(w,0,.256,0,.645,.51,.444);
  b(d,0,.482,-.047,.674,.058,.447).rotation.x=.25;
  b(g,-.116,.501,.11,.349,.083,.204);
  o(d,-.116,.554,.112,.289,.032,.163);
  o(st,.209,.552,.085,.147,.128,.148);
  rod(w,.226,.603,.1,.332,.682,.061,.044);
  b(m,0,.253,.239,.147,.046,.039);
  return;
 case 'gardenFoldingKneelBench':
  for(const x of [-.253,.254]){rod(g,x,.024,.163,x,.376,-.147,.049);
  rod(g,x,.024,-.163,x,.376,.147,.049);
  b(g,x,.403,0,.061,.046,.356);}b(w,0,.208,0,.641,.065,.354);
  o(p,0,.271,.026,.561,.084,.303);
  b(k,.302,.163,.018,.049,.127,.236);
  o(y,-.169,.318,.069,.121,.038,.139);
  return;
 case 'chaletBootBunkDrawer':
  legs(w,.123,.242,.263);
  b(w,0,.179,0,.573,.112,.672);
  b(d,0,.394,-.316,.591,.453,.062);
  o(p,0,.267,.019,.541,.12,.668);
  b(a,0,.344,.118,.528,.069,.405);
  o(g,0,.351,-.198,.349,.093,.128);
  b(w,.278,.131,.012,.102,.13,.313);
  b(y,.34,.135,.012,.043,.053,.117);
  return;
 case 'chaletCramponThreshold':
  b(w,0,.078,.093,.711,.154,.465);
  b(d,0,.15,-.119,.69,.296,.277);
  for(let i=-5;i<=5;i++)b(q,i*.052,.177,.13,.03,.041,.346);
  for(const x of [-.205,.205]){o(k,x,.347,-.102,.158,.114,.186);
  for(const z of [-.05,.052])b(q,x,.288,-.102+z,.126,.082,.024);};
  return;
 case 'chaletTallTrailDining':
  legs(w,.39,.279,.171);
  b(w,0,.438,0,.724,.091,.459);
  for(const x of [-.282,.283])b(d,x,.64,-.167,.046,.369,.054);
  b(d,0,.833,-.173,.607,.039,.043);
  b(p,-.103,.725,-.13,.301,.203,.035).rotation.z=-.1;
  for(let i=0;i<4;i++)b(g,-.195+i*.053,.705+i%2*.021,-.102,.061,.027,.016).rotation.z=.7;
  o(r,.197,.515,.082,.173,.067,.168);
  return;
 case 'chaletWarmingBrickNook':
  legs(d,.179,.216,.154);
  b(w,0,.223,0,.552,.081,.433);
  o(g,0,.291,-.021,.506,.082,.343);
  b(w,0,.431,-.171,.492,.309,.051);
  b(d,0,.083,.207,.492,.166,.221);
  for(const x of [-.141,0,.141])o(st,x,.183,.229,.122,.048,.142);
  o(r,0,.438,-.132,.365,.211,.068);
  return;
 case 'chaletSummitWindowTelescope':
  legs(w,.193,.269,.148);
  b(w,0,.226,0,.662,.069,.417);
  o(p,-.129,.294,.035,.344,.082,.321);
  b(d,.208,.512,-.051,.073,.534,.077);
  rod(q,.21,.785,.05,.209,.915,-.286,.091);
  o(k,.21,.919,-.277,.127,.134,.092).rotation.x=.36;
  o(a,.21,.932,-.316,.097,.111,.049).rotation.x=.36;
  o(y,.209,.787,.064,.095,.103,.068);
  return;
 case 'chaletPackFloorCradle':
  legs(w,.228,.239,.155);
  b(w,0,.246,0,.665,.063,.435);
  for(const x of [-.279,.279])b(d,x,.419,-.069,.05,.347,.079);
  b(d,0,.604,-.064,.618,.043,.075);
  o(g,-.088,.425,.075,.327,.343,.264).rotation.x=-.214;
  o(k,-.093,.352,.193,.253,.169,.159);
  for(const x of [-.167,-.018])rod(y,x,.325,.21,x+.022,.529,.165,.025);
  o(r,.195,.32,.085,.139,.09,.152);
  return;
 case 'chaletCocoaThermosCabinet':
  b(w,0,.34,-.043,.626,.681,.369);
  b(d,0,.691,0,.651,.057,.421);
  for(const x of [-.272,.273])b(w,x,.849,-.133,.051,.276,.059);
  b(w,0,1.005,-.103,.624,.058,.232);
  o(k,-.179,.858,.034,.153,.251,.148);
  o(q,-.18,.985,.034,.141,.071,.142);
  for(const [x,c] of [[.012,r],[.174,p]] as const){o(c,x,.778,.087,.112,.116,.103);
  o(c,x+.055,.782,.085,.079,.064,.047);};
  return;
 case 'chaletDryingHoodStand':
  b(w,0,.071,0,.496,.143,.391);
  for(const [x,h,c] of [[-.113,.832,g],[.132,.586,r]] as const){rod(d,x,.129,-.071,x,h,-.045,.056);
  o(c,x,h+.09,-.024,.274,.21,.247);
  o(k,x,h+.045,.103,.196,.119,.078);
  b(c,x,h-.065,.046,.185,.11,.172);}o(q,.206,.201,.135,.134,.084,.119);
  return;
 case 'chaletWinterQuiltRail':
  for(const x of [-.302,.303]){b(w,x,.062,0,.119,.123,.464);
  rod(w,x,.123,-.137,x,.859,-.084,.053);
  rod(w,x,.122,.139,x,.684,.096,.053);}rod(w,-.312,.887,-.091,.312,.887,-.091,.052);
  b(p,0,.648,-.032,.603,.459,.071).rotation.x=.103;
  for(let i=-3;i<=3;i++)b((i%2)?r:g,i*.076,.59,.027,.064,.251,.021).rotation.x=.11;
  return;
 case 'chaletFoldingTourSeat':
  for(const x of [-.238,.239]){rod(w,x,.027,-.146,x,.375,.174,.052);
  rod(w,x,.027,.164,x,.372,-.152,.052);
  o(q,x,.199,0,.067,.064,.064);}b(w,0,.414,0,.544,.047,.403);
  o(a,-.016,.472,.004,.486,.073,.373);
  b(d,0,.624,-.18,.559,.062,.061);
  for(const x of [-.237,.237])rod(w,x,.376,-.156,x,.627,-.185,.044);
  return;
 case 'chaletRescueLanternCaddy':
  b(w,0,.211,0,.634,.423,.43);
  b(w,0,.436,0,.674,.057,.455);
  b(d,-.149,.648,-.021,.195,.333,.179);
  b(y,-.146,.632,.077,.146,.232,.038);
  b(k,-.149,.834,-.024,.225,.052,.211);
  b(g,.165,.563,.041,.204,.215,.085).rotation.x=-.35;
  b(p,.163,.587,.092,.178,.168,.021).rotation.x=-.35;
  for(let i=0;i<4;i++)b(r,.1+i*.032,.572+i%2*.027,.109,.039,.015,.013);
  return;
 case 'chaletTrailPicnicCounter':
  legs(w,.363,.28,.163);
  b(w,0,.391,0,.701,.058,.439);
  for(const [x,c] of [[-.16,r],[.12,g]] as const){b(c,x,.465,.055,.212,.095,.2).rotation.y=x*.95;
  o(p,x,.529,.061,.139,.046,.137).rotation.y=x*.95;}b(d,.247,.504,-.108,.144,.169,.137);
  o(y,.247,.593,-.108,.126,.043,.122);
  b(w,-.081,.208,-.011,.364,.054,.305);
  return;
 }
}
