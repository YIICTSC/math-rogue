/** Original forest cabin and woodworking household furnishings, focused on everyday rest. */
const product=(names:readonly[string,string,string],icon:string,coin:number,stand:0|1|2)=>({names,icon,coin,stand});
export const INDOOR_FURNITURE_WAVE_TWENTY_TWO_A={
 canopyTrestleSupper:product(["森小屋の二人用夕食卓","Forest cabin trestle supper table","もりごやの ふたりよう ゆうしょくだく"],'🍽️',137,0),
 canopyBarkEdgeDesk:product(["樹皮の縁を残した窓辺机","Live-edge cabin writing desk","じゅひの ふちを のこした まどべづくえ"],'🪵',146,1),
 canopyPegBreakfastAlcove:product(["木栓で組む朝食ベンチ","Peg-jointed breakfast bench","きせんで くむ ちょうしょくベンチ"],'🪑',133,2),
 canopyMossFootRest:product(["苔色クッションの丸太足置き","Moss cushion on split-log footrest","こけいろクッションの まるたあしおき"],'🪑',98,0),
 canopyPineBunkChest:product(["松材の寝台と夜具収納","Pine cabin bed with blanket drawer","まつざいの しんだいと やぐしゅうのう"],'🛏️',157,1),
 canopyStoneCupRail:product(["森小屋の石杯を並べた飾り棚","Stoneware cup rail cupboard","もりごやの いしはいを ならべた かざりだな"],'☕',125,2),
 canopyFirNeedleBench:product(["窓下の針葉樹柄ひとり椅子","Conifer window seat","まどしたの しんようじゅがら ひとりいす"],'🌲',136,0),
 canopyCabinDoorCatchall:product(["山道帰りの小物受け台","Trail-return cabin catchall","やまみちがえりの こものうけだい"],'🗝️',111,1),
 millingTeaBreakCart:product(["木工所の休憩茶ワゴン","Carpenter’s break-time tea trolley","もっこうじょの きゅうけいちゃワゴン"],'🫖',138,2),
 millingApronEntryValet:product(["前掛けと普段着を分ける玄関台","Apron-and-coat entry valet","まえかけと ふだんぎを わける げんかんだい"],'🧥',133,0),
 millingSplinedCornerShelf:product(["さね継ぎ模様の角飾り棚","Splined corner living shelf","さねつぎもようの かどかざりだな"],'🪴',136,1),
 millingSpokebackNapChair:product(["木工所裏の棒背ひと休み椅子","Spindle-back carpenter’s break chair","もっこうじょうらの ぼうぜ ひとやすみいす"],'🪑',127,2),
 millingPanBreadDrawer:product(["休憩室のパンと湯飲み棚","Break room bread and cup console","きゅうけいしつの パンと ゆのみだな"],'🍞',119,0),
 millingDovetailDisplayChest:product(["蟻組みの取っ手つき収納箱","Dovetail blanket storage chest","ありぐみの とってつき しゅうのうばこ"],'🧰',141,1),
 millingClampSideTable:product(["手持ち板を留めたマグ置き卓","Clamped-slab mug side table","てもちいたを とめた マグおきだく"],'☕',109,2),
 millingRestPocketSeat:product(["背面ポケットつき休憩長椅子","Pocket-back workers’ rest bench","はいめんポケットつき きゅうけいながいす"],'🛋️',143,0),
 hearthKindlingBench:product(["焚き付け入れつき土間長椅子","Kindling-compartment hearth bench","たきつけいれつき どまながいす"],'🪵',128,1),
 hearthFirewatchChair:product(["火を見ながら座る低い椅子","Low fireside watch chair","ひを みながら すわる ひくいいす"],'🪑',137,2),
 hearthKnittedScreen:product(["毛糸模様の暖炉わき衝立","Knitted fireside privacy screen","けいともようの だんろわきついたて"],'🧶',122,0),
 hearthSoupSeatSet:product(["暖炉前のスープ小台つき座椅子","Fireside seat with one-bowl ledge","だんろまえの スープこだいつき ざいす"],'🥣',117,1),
 hearthSlattedPieSafe:product(["暖かい焼き菓子を冷ます戸棚","Slatted cabin pie safe","あたたかい やきがしを さます とだな"],'🥧',145,2),
 hearthQuiltBox:product(["膝掛けごと腰掛けるキルト箱","Quilt-lidded fireside ottoman","ひざかけごと こしかける キルトばこ"],'🧵',126,0),
 hearthLanternBranch:product(["枝木の足もと灯スタンド","Branchwood hearth lantern stand","えだぎの あしもととう スタンド"],'🏮',127,1),
 hearthSootBootDryer:product(["火近くの靴下干し衝立","Hearthside sock-drying frame","ひちかくの くつしたほしついたて"],'🧦',105,2),
 mudTrailMapTable:product(["散歩地図を広げる土間卓","Trail map planning table","さんぽちずを ひろげる どまたく"],'🗺️',145,0),
 mudBasketWall:product(["夕支度の採集籠掛け","Forage basket hallway rack","ゆうじたくの さいしゅうかごかけ"],'🧺',123,1),
 mudCoatSeatCaddy:product(["雨の日の外套を掛ける椅子台","Mudroom raincoat perch","あめのひの がいとうを かける いすだい"],'☔',142,2),
 mudMushroomBox:product(["きのこを選る低い作業卓","Mushroom sorting low table","きのこを よる ひくい さぎょうだく"],'🍄',115,0),
 mudWindowHearthBedroll:product(["森の昼寝マット収納台","Forest nap-roll storage platform","もりの ひるねマット しゅうのうだい"],'🛏️',135,1),
 mudSlatHerbalCabinet:product(["通気格子の乾燥茶葉棚","Vented forest tea cupboard","つうきごうしの かんそうちゃばだな"],'🌿',140,2),
 mudWalkingStickCradle:product(["散歩杖と小帽子の玄関受け","Walking-stick and cap entry rest","さんぽづえと こぼうしの げんかんうけ"],'🥾',119,0),
 mudRainReadingStep:product(["雨音を聞く窓辺の踏み台と本棚","Rain-listening step and book nook","あまおとを きく まどべの ふみだい"],'📖',124,1),
} as const;
export type IndoorFurnitureWaveTwentyTwoA=keyof typeof INDOOR_FURNITURE_WAVE_TWENTY_TWO_A;
export const isIndoorFurnitureWaveTwentyTwoA=(id:string):id is IndoorFurnitureWaveTwentyTwoA=>Object.hasOwn(INDOOR_FURNITURE_WAVE_TWENTY_TWO_A,id);
type Piece=(c:string,x:number,y:number,z:number,w:number,h:number,d:number)=>{rotation:{x:number;y:number;z:number}};

export function buildIndoorFurnitureWaveTwentyTwoA(id:IndoorFurnitureWaveTwentyTwoA,b:Piece,o:Piece){
 const w='#aa7f57',d='#68513d',p='#f1dfbd',r='#b96e72',g='#77977a',a='#8cab97',k='#515961',m='#a3aeaa',y='#d1a563',st='#789397',t='#5f9388';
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
 case 'canopyTrestleSupper':
  for(const x of [-.262,.261]){b(d,x,.057,0,.083,.113,.42);
  rod(w,x,.103,.145,x,.398,.075,.07);
  rod(w,x,.104,-.147,x,.399,-.07,.07);}b(w,0,.246,0,.569,.08,.083);
  b(w,0,.436,0,.732,.072,.462);
  for(const x of [-.201,.202])o(p,x,.495,.044,.166,.046,.138);
  o(g,0,.507,-.103,.219,.069,.145);
  return;
 case 'canopyBarkEdgeDesk':
  legs(d,.432,.262,.151);
  b(w,0,.473,-.024,.712,.07,.425);
  for(let i=0;i<7;i++)o(d,-.296+i*.094,.48,.18+(i%3)*.022,.127,.075,.075);
  b(p,-.102,.523,.003,.319,.036,.238).rotation.y=.17;
  rod(k,.088,.547,-.085,.191,.547,.077,.015);
  o(y,.254,.564,.052,.093,.102,.091);
  return;
 case 'canopyPegBreakfastAlcove':
  legs(w,.203,.28,.171);
  b(w,0,.237,0,.729,.064,.448);
  for(const x of [-.322,.323]){b(w,x,.408,-.035,.051,.322,.359);
  o(y,x,.315,.146,.058,.061,.052);}b(d,0,.47,-.192,.695,.276,.062);
  o(g,-.145,.306,.043,.349,.083,.344);
  o(r,.173,.306,.049,.286,.084,.337);
  return;
 case 'canopyMossFootRest':
  for(const z of [-.131,.133])o(d,0,.121,z,.571,.237,.209);
  o(w,0,.266,0,.59,.142,.459);
  for(const x of [-.243,.244])o(p,x,.143,0,.047,.189,.403);
  o(g,0,.372,.019,.516,.125,.39);
  o(a,.127,.409,.036,.179,.044,.204);
  return;
 case 'canopyPineBunkChest':
  b(w,0,.169,0,.575,.337,.679);
  b(d,0,.388,-.302,.597,.532,.063);
  for(const x of [-.22,-.11,0,.111,.22])b(w,x,.421,-.261,.056,.473,.04);
  o(p,0,.382,.006,.541,.117,.646);
  b(g,0,.448,.103,.522,.078,.429);
  o(r,0,.46,-.197,.333,.091,.139);
  b(d,.284,.194,.006,.075,.172,.467);
  b(y,.336,.207,.006,.037,.055,.155);
  return;
 case 'canopyStoneCupRail':
  b(w,0,.32,-.052,.62,.64,.394);
  b(w,0,.669,0,.656,.066,.43);
  for(const x of [-.28,.28])b(d,x,.831,-.154,.066,.317,.066);
  b(w,0,1.01,-.133,.65,.046,.158);
  for(const [x,c] of [[-.192,g],[-.024,st],[.17,r]] as const){o(c,x,.773,.046,.137,.16,.135);
  o(d,x,.859,.045,.106,.03,.099);
  o(c,x+.046,.79,.058,.095,.078,.053);};
  return;
 case 'canopyFirNeedleBench':
  legs(d,.176,.208,.166);
  b(w,0,.222,0,.546,.071,.432);
  o(g,0,.29,.042,.503,.09,.342);
  b(d,0,.52,-.183,.551,.426,.056);
  b(p,0,.528,-.145,.501,.374,.04);
  for(let i=-1;i<=1;i++){const x=i*.149;
  rod(w,x,.38,-.115,x,.678,-.115,.016);
  for(let j=0;j<4;j++){const h=.416+j*.058;
  rod(g,x-.054+j*.008,h,-.115,x,h+.066,-.115,.018);
  rod(g,x+.054-j*.008,h,-.115,x,h+.066,-.115,.018);}};
  return;
 case 'canopyCabinDoorCatchall':
  legs(w,.294,.272,.148);
  b(d,0,.323,0,.702,.064,.418);
  b(w,0,.407,-.162,.669,.117,.066);
  for(const [x,c] of [[-.214,r],[0,g],[.212,y]] as const){o(c,x,.381,.062,.176,.062,.182);
  o(d,x,.422,.06,.144,.028,.158);}b(w,-.116,.22,.043,.356,.053,.291);
  o(g,.164,.427,.123,.075,.066,.075);
  return;
 case 'millingTeaBreakCart':
  for(const x of [-.258,.258])for(const z of [-.149,.148]){o(d,x,.073,z,.107,.142,.063);
  b(w,x,.341,z,.047,.512,.047);}for(const h of [.248,.575])b(w,0,h,0,.643,.064,.435);
  b(m,.305,.625,0,.049,.039,.373);
  o(st,-.138,.677,.063,.234,.164,.193);
  o(y,-.138,.768,.068,.1,.047,.09);
  rod(st,-.035,.691,.061,.031,.752,.061,.046);
  for(const x of [.121,.211])o(p,x,.639,.073,.078,.077,.081);
  return;
 case 'millingApronEntryValet':
  b(w,0,.063,0,.63,.126,.427);
  for(const x of [-.256,.257])b(d,x,.553,-.098,.052,.996,.052);
  b(w,0,.988,-.08,.599,.085,.123);
  b(w,0,.271,.061,.603,.066,.33);
  b(g,-.13,.644,-.04,.202,.452,.055).rotation.z=.087;
  b(y,-.115,.47,.001,.14,.112,.033);
  b(k,.142,.67,-.057,.187,.382,.076).rotation.z=-.097;
  for(const x of [-.16,.145])o(m,x,.857,-.022,.063,.101,.04);
  return;
 case 'millingSplinedCornerShelf':
  for(const [x,z] of [[-.251,-.147],[.251,-.147],[.0,.194]])b(d,x,.476,z,.05,.952,.046);
  for(const h of [.182,.493,.828])for(let i=0;i<5;i++)b(w,0,h,-.132+i*.061,.607-i*.097,.051,.065);
  for(const x of [-.217,.218])for(const h of [.183,.494,.827])b(y,x,h,.013,.074,.017,.043);
  o(st,-.128,.542,.012,.156,.092,.147);
  o(g,-.13,.666,.019,.17,.168,.157);
  o(r,.148,.873,-.036,.213,.057,.159);
  return;
 case 'millingSpokebackNapChair':
  legs(w,.223,.229,.147);
  o(w,0,.264,0,.58,.079,.408);
  o(p,0,.322,.027,.486,.084,.318);
  for(let i=-4;i<=4;i++){const x=i*.057;
  rod(w,x,.246,-.156,x-.009,.681+(.04-.012*Math.abs(i)),-.225+Math.abs(i)*.007,.031);}for(let i=-4;i<=4;i++)b(d,i*.055,.732-.013*Math.abs(i),-.22+.007*Math.abs(i),.066,.082,.067).rotation.z=i*.075;
  return;
 case 'millingPanBreadDrawer':
  b(w,0,.295,0,.672,.588,.444);
  b(w,0,.609,0,.701,.056,.449);
  b(t,-.181,.36,.219,.263,.367,.051);
  b(d,.147,.361,.229,.231,.349,.06).rotation.y=.17;
  for(const x of [-.13,.152])b(m,x,.388,.272,.049,.111,.036);
  o(y,-.141,.692,.102,.262,.118,.184);
  o(p,.197,.683,.102,.111,.109,.104);
  return;
 case 'millingDovetailDisplayChest':
  b(w,0,.218,0,.681,.434,.468);
  for(const x of [-.304,.305])for(const z of [-.227,.229])for(let i=0;i<5;i++)b(d,x,.045+i*.085,z,.101,.042,.027).rotation.z=.103*(i%2?1:-1);
  b(w,0,.449,-.078,.695,.06,.454).rotation.x=.306;
  for(const x of [-.166,.162])o(p,x,.452,.058,.271,.098,.253);
  o(m,0,.267,.25,.16,.077,.04);
  return;
 case 'millingClampSideTable':
  legs(d,.344,.174,.157);
  b(w,0,.386,0,.501,.081,.433);
  b(w,.039,.458,-.03,.558,.054,.421).rotation.y=.15;
  for(const z of [-.128,.126]){b(k,.296,.43,z,.045,.179,.054);
  b(k,.24,.507,z,.145,.04,.056);
  b(k,.242,.352,z,.141,.032,.056);
  o(y,.232,.324,z,.065,.046,.067);}o(r,-.118,.535,.108,.128,.104,.113);
  return;
 case 'millingRestPocketSeat':
  legs(w,.201,.29,.171);
  b(w,0,.247,0,.734,.092,.43);
  b(w,0,.557,-.196,.683,.414,.061);
  b(g,0,.609,-.16,.621,.355,.071);
  o(p,0,.338,.044,.626,.11,.31);
  for(const x of [-.186,.185]){b(d,x,.502,-.238,.283,.268,.04);
  b(r,x,.556,-.262,.218,.166,.026).rotation.z=x*.25;};
  return;
 case 'hearthKindlingBench':
  b(d,0,.045,0,.715,.09,.433);
  for(const x of [-.328,0,.328])b(w,x,.226,0,.053,.362,.43);
  b(w,0,.42,0,.751,.064,.456);
  for(let i=0;i<5;i++)o(i%2?w:y,-.259+i*.046,.123+(i%2)*.061,.12,.071,.08,.299).rotation.y=i*.062;
  b(g,.181,.154,.067,.269,.179,.288);
  o(p,.172,.458,.081,.219,.047,.21);
  return;
 case 'hearthFirewatchChair':
  for(const x of [-.237,.237]){rod(d,x,.026,.166,x,.337,-.143,.065);
  rod(d,x,.023,-.18,x,.31,.135,.061);
  b(w,x,.439,-.019,.06,.057,.412);}o(g,0,.347,.044,.461,.112,.366);
  b(w,0,.577,-.157,.444,.406,.067).rotation.x=-.275;
  o(r,0,.567,-.094,.419,.368,.101).rotation.x=-.275;
  return;
 case 'hearthKnittedScreen':
  for(const x of [-.292,.294]){b(w,x,.057,.035,.106,.114,.378);
  b(w,x,.544,-.061,.05,.981,.051);}b(w,0,1.053,-.061,.634,.052,.061);
  for(let i=0;i<11;i++){const x=-.267+i*.053;
  b(i%2?p:r,x,.65,-.039,.052,.76,.042);
  for(let j=0;j<5;j++)b(g,x,.411+j*.108+.034*(i%3),-.008,.036,.041,.02).rotation.z=.78;};
  return;
 case 'hearthSoupSeatSet':
  o(g,-.089,.114,.083,.414,.229,.382);
  b(w,-.099,.295,-.144,.415,.364,.061).rotation.x=-.18;
  o(p,-.099,.304,-.103,.362,.308,.087).rotation.x=-.18;
  for(const z of [-.12,.093])rod(w,.214,.031,z,.227,.254,z,.045);
  o(w,.224,.281,.018,.341,.07,.291);
  o(st,.223,.358,.046,.163,.092,.156);
  o(y,.224,.402,.047,.146,.024,.139);
  return;
 case 'hearthSlattedPieSafe':
  b(w,0,.418,-.063,.618,.834,.345);
  b(d,0,.848,0,.651,.059,.438);
  for(const x of [-.285,.017,.278])b(w,x,.413,.134,.048,.786,.078);
  for(let j=0;j<3;j++){const h=.189+j*.217;
  b(w,0,h,.151,.611,.036,.063);
  for(let i=-5;i<=5;i++)b(p,i*.048,h+.111,.174,.019,.171,.029);
  o(y,.114,h+.063,.151,.176,.065,.125);}b(m,.086,.511,.213,.047,.098,.041);
  return;
 case 'hearthQuiltBox':
  legs(d,.076,.23,.144);
  b(w,0,.205,0,.587,.27,.413);
  b(r,0,.388,0,.621,.116,.455);
  for(let i=-2;i<=2;i++)for(let j=-1;j<=1;j++)b((i+j)%2?p:g,i*.108,.452,j*.104,.09,.022,.089).rotation.y=.08;
  b(g,-.172,.328,.221,.241,.197,.046);
  for(let i=0;i<5;i++)b(p,-.252+i*.038,.222,.245,.017,.053,.016);
  return;
 case 'hearthLanternBranch':
  o(d,0,.065,0,.486,.131,.395);
  rod(w,-.035,.105,-.061,-.157,.815,.004,.072);
  rod(w,-.142,.724,-.031,.183,.909,-.057,.067);
  rod(m,.167,.889,-.057,.166,.739,-.051,.022);
  b(k,.17,.681,-.045,.208,.09,.181);
  b(y,.17,.536,-.038,.153,.226,.14);
  for(const dx of [-.083,.083])for(const z of [-.067,.068])rod(k,.17+dx,.439,-.038+z,.17+dx,.652,-.038+z,.026);
  b(k,.17,.412,-.038,.221,.068,.202);
  return;
 case 'hearthSootBootDryer':
  for(const x of [-.273,.274]){b(w,x,.053,0,.153,.106,.396);
  rod(d,x,.109,-.108,x,.783,-.148,.047);}for(const h of [.312,.529,.774])rod(d,-.283,h,-.128,.282,h,-.128,.032);
  for(const [x,h,c] of [[-.145,.622,r],[.061,.598,g],[.179,.398,p]] as const){o(c,x,h,-.07,.13,.259,.077);
  o(c,x+.063,h-.102,-.056,.153,.091,.083);};
  return;
 case 'mudTrailMapTable':
  legs(w,.362,.288,.173);
  b(w,0,.391,0,.724,.059,.481);
  b(p,-.08,.483,-.032,.57,.029,.386).rotation.x=.246;
  for(let i=-2;i<=2;i++)b(g,-.12+i*.092,.501,.022+(i%2)*.04,.144,.017,.035).rotation.y=i*.23;
  rod(st,-.268,.475,.148,.052,.475,.155,.021);
  o(y,.243,.48,.119,.121,.094,.121);
  b(d,-.14,.237,-.071,.287,.089,.244);
  return;
 case 'mudBasketWall':
  b(w,0,.061,0,.649,.12,.425);
  b(w,0,.545,-.157,.576,.989,.049);
  b(w,0,.918,-.06,.626,.05,.236);
  for(const [x,h,c] of [[-.16,.39,y],[.16,.638,d]] as const){o(c,x,h,.038,.28,.177,.225);
  o(g,x,h+.081,.049,.235,.03,.179);
  for(const dx of [-.087,.089])rod(c,x+dx,h+.051,.028,x+dx,h+.239,.036,.027);
  rod(c,x-.09,h+.239,.035,x+.09,h+.239,.035,.029);};
  return;
 case 'mudCoatSeatCaddy':
  legs(w,.17,.283,.151);
  b(w,0,.213,0,.699,.076,.43);
  b(d,-.119,.591,-.16,.443,.778,.064);
  b(w,.183,.41,-.123,.045,.58,.056);
  b(w,-.078,.99,-.137,.563,.041,.083);
  rod(m,-.157,.958,-.095,-.157,.844,-.038,.025);
  b(k,-.151,.675,-.043,.211,.373,.087);
  b(k,-.239,.668,-.019,.083,.237,.084).rotation.z=-.24;
  o(g,.163,.275,.042,.284,.076,.321);
  return;
 case 'mudMushroomBox':
  legs(w,.217,.262,.146);
  b(w,0,.258,0,.683,.08,.449);
  b(d,-.104,.33,-.073,.416,.066,.253);
  for(let i=0;i<5;i++){const x=-.245+i*.073,z=-.104+(i%2)*.097;
  o(p,x,.392,z,.029,.074,.035);
  o(i%2?d:r,x,.436,z,.103,.046,.097);}b(g,.222,.338,.060,.186,.058,.245);
  o(st,.215,.409,.074,.102,.096,.107);
  return;
 case 'mudWindowHearthBedroll':
  b(w,0,.127,0,.696,.253,.482);
  for(const x of [-.239,.239])b(d,x,.176,.207,.091,.222,.081);
  o(g,0,.304,.011,.655,.125,.427);
  o(p,-.212,.421,-.046,.24,.184,.299).rotation.y=.11;
  o(d,-.302,.427,-.034,.066,.152,.205);
  o(r,.166,.399,.088,.222,.079,.174);
  b(y,.142,.378,.151,.155,.025,.05);
  return;
 case 'mudSlatHerbalCabinet':
  b(d,0,.463,-.12,.653,.927,.079);
  for(const x of [-.303,.303])b(w,x,.462,-.03,.051,.926,.332);
  for(const h of [.133,.373,.61,.909])b(w,0,h,-.036,.644,.043,.364);
  for(let i=-4;i<=4;i++)b(w,i*.065,.562,.163,.027,.625,.049);
  for(const [x,c] of [[-.174,g],[.0,y],[.177,r]] as const){o(c,x,.472,.038,.139,.174,.131);
  o(d,x,.562,.039,.14,.035,.132);}b(m,.251,.57,.207,.051,.107,.038);
  return;
 case 'mudWalkingStickCradle':
  b(w,0,.057,0,.604,.113,.406);
  b(w,0,.413,-.15,.548,.719,.059);
  b(d,0,.713,-.034,.606,.076,.3);
  for(const [x,c] of [[-.158,w],[-.009,d],[.144,st]] as const){rod(c,x,.101,.044,x+.032,.906,-.054,.033);
  rod(c,x+.032,.906,-.054,x+.101,.925,-.034,.034);}o(g,-.159,.793,-.013,.214,.081,.177);
  o(r,.177,.751,.045,.125,.043,.125);
  return;
 case 'mudRainReadingStep':
  b(w,0,.098,.103,.685,.195,.437);
  b(w,0,.216,-.123,.687,.303,.308);
  b(g,0,.374,-.127,.679,.067,.303);
  b(p,-.153,.242,.053,.275,.072,.213);
  for(let i=0;i<4;i++)b([r,g,y,p][i],.052+i*.056,.224,.135,.048,.134,.122).rotation.z=i*.076;
  for(const x of [-.247,.25])o(d,x,.408,-.068,.117,.052,.112);
  return;
 }
}
