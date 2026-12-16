/** Original furniture for small restaurants, food shops, and their dining rooms. */
const product=(names:readonly[string,string,string],icon:string,coin:number,stand:0|1|2)=>({names,icon,coin,stand});
export const INDOOR_FURNITURE_WAVE_EIGHTEEN_A={
 bistroNoodleCounter:product(["路地のそば店の一人カウンター","Soba-shop single counter","ろじの そばやの ひとりカウンター"],'🍜',139,0),
 bistroKushiStool:product(["焼き鳥屋の竹座面スツール","Yakitori bamboo-seat stool","やきとりやの たけざめんスツール"],'🪑',88,1),
 bistroTeishokuRail:product(["定食屋の盆と箸のセルフ棚","Teishoku tray and chopstick shelf","ていしょくやの おぼんと はしの たな"],'🥢',119,2),
 bistroRiceChest:product(["食堂のおひつ台","Dining-room rice tub table","しょくどうの おひつだい"],'🍚',112,0),
 bistroYataiSoupStand:product(["だし鍋の出る食堂台","Soup-stock serving station","だしなべの でる しょくどうだい"],'🥣',148,1),
 bistroTakeoutWindow:product(["お弁当店の受け取り窓台","Bento pickup window counter","おべんとうやの うけとりまどだい"],'🍱',145,2),
 bistroSnackIsland:product(["駄菓子屋の低い量り売り島","Dagashi low sweets fixture","だがしやの ひくい はかりうりじま"],'🍬',115,0),
 bistroNorenDivider:product(["食堂の相席を仕切る紺のれん","Communal dining noren divider","しょくどうの あいせきを しきる こんのれん"],'🚪',124,1),
 osteriaCornerBanquette:product(["オステリアの角ベンチ","Osteria corner banquette","オステリアの かどベンチ"],'🛋️',142,2),
 osteriaBistroPerch:product(["丸背のバール椅子","Curved-back espresso-bar stool","まるぜの バールいす"],'🪑',100,0),
 osteriaPastaBoard:product(["生パスタを伸ばす打ち台","Fresh pasta rolling table","なまパスタを のばす うちだい"],'🍝',133,1),
 osteriaOilVinegarShelf:product(["食卓用オイルと酢の細棚","Olive oil and vinegar pantry","オイルと すの ほそだな"],'🫒',109,2),
 osteriaBreadWindow:product(["フォカッチャの段付き販売台","Focaccia stepped bakery case","フォカッチャの だんつきはんばいだい"],'🥖',148,0),
 osteriaStreetTable:product(["タイル張りの小さな二人卓","Mosaic two-seat bistro table","タイルばりの ふたりだく"],'🍽️',131,1),
 osteriaGelatoCart:product(["ジェラートの保冷ワゴン","Osteria gelato cold cart","ジェラートの ほれいワゴン"],'🍨',153,2),
 osteriaPlateWarmingCabinet:product(["食器を温める縦長棚","Plate-warming service cabinet","しょっきを あたためる たてながだな"],'🍽️',144,0),
 mercadoTortillaComal:product(["食堂のトルティーヤ焼き台","Tortillería comal station","しょくどうの トルティーヤやきだい"],'🫓',141,1),
 mercadoCantinaStool:product(["布張りのカンティーナ椅子","Woven cantina chair","ぬのばりの カンティーナいす"],'🪑',97,2),
 mercadoCitrusRack:product(["市場の柑橘かご二段台","Mercado citrus basket rack","いちばの かんきつかご にだんだい"],'🍊',124,0),
 mercadoTacoPlating:product(["タコスを並べる盛りつけ卓","Taquería plating counter","タコスを ならべる もりつけだく"],'🌮',132,1),
 mercadoBottleSodaCrate:product(["瓶ソーダの市場ワゴン","Mercado crate-style soda cart","びんソーダの いちばワゴン"],'🥤',113,2),
 mercadoMolcajeteTable:product(["石うすと香草の台","Herb and molcajete worktable","いしうすと こうそうの だい"],'🌿',128,0),
 mercadoTileSyrupStand:product(["タイル棚の飲み物サーバー","Mercado agua fresca stand","タイルだなの のみものサーバー"],'🍹',142,1),
 mercadoPapelDivider:product(["切り紙飾りの食堂ついたて","Papel-picado dining separator","きりかみかざりの しょくどうついたて"],'🎊',119,2),
 quanPhoBench:product(["フォー店の長腰掛け","Phở shop long bench","フォーやの ながこしかけ"],'🪑',101,0),
 quanPhoTable:product(["薬味の並ぶフォーの食卓","Phở table with fresh garnishes","やくみの ならぶ フォーの しょくたく"],'🍜',132,1),
 quanHerbScreenCase:product(["香草を立てる籠棚","Vietnamese herb basket cabinet","こうそうを たてる かごだな"],'🌱',121,2),
 quanBanhMiWindow:product(["バインミーの銀色ケース台","Bánh mì counter display","バインミーの ぎんいろケースだい"],'🥪',148,0),
 quanPhinCoffeeCart:product(["練乳コーヒーの移動台","Phin coffee service trolley","れんにゅうコーヒーの いどうだい"],'☕',138,1),
 quanSteamerBooth:product(["蒸し物のせいろ台","Bamboo steamer service station","むしものの せいろだい"],'♨️',143,2),
 quanDrinksLowStool:product(["茶店の取っ手つき低い椅子","Tea-shop low carry stool","ちゃみせの とってつき ひくいいす"],'🪑',75,0),
 quanTeaWaterStand:product(["食堂の温茶と水のセルフ台","Shared tea and water station","しょくどうの おちゃと みずの セルフだい"],'🫖',118,1),
} as const;
export type IndoorFurnitureWaveEighteenA=keyof typeof INDOOR_FURNITURE_WAVE_EIGHTEEN_A;
export const isIndoorFurnitureWaveEighteenA=(id:string):id is IndoorFurnitureWaveEighteenA=>Object.hasOwn(INDOOR_FURNITURE_WAVE_EIGHTEEN_A,id);
type Piece=(c:string,x:number,y:number,z:number,w:number,h:number,d:number)=>{rotation:{x:number;y:number;z:number}};

export function buildIndoorFurnitureWaveEighteenA(id:IndoorFurnitureWaveEighteenA,b:Piece,o:Piece){
 const W='#ab7a54',D='#554736',C='#f2dfb6',R='#bf6a61',T='#4b9491',G='#7d9d5d',K='#4e6273',Q='#adb9b7',Y='#dbad58';
 const squareLegs=(c:string,h:number,x:number,z:number,d:number)=>{
  for(const i of [-x,x])for(const j of [-z,z])b(c,i,h/2,j,d,h,d);
 };
 const feet=(c:string,h:number,x:number,z:number)=>squareLegs(c,h,x,z,.059);
 const legs=(c:string,h:number,x:number,z:number)=>squareLegs(c,h,x,z,.042);
 const rod=(c:string,x:number,y:number,z:number,X:number,Y:number,Z:number,d:number)=>{
  const dx=X-x,dy=Y-y,dz=Z-z,length=Math.hypot(dx,dy,dz);
  const mesh=b(c,(x+X)/2,(y+Y)/2,(z+Z)/2,d,length,d);
  mesh.rotation.x=Math.atan2(dz,dy);
  mesh.rotation.z=-Math.asin(dx/length);
 };
 const bowl=(x:number,y:number,z:number,d:number,c:string)=>{
  o(c,x,y+.034,z,d,.065,d*.76);
  o(D,x,y+.058,z,d*.86,.021,d*.634);
 };
 const chop=(x:number,y:number,z:number)=>{
  for(const i of [-.012,.012])rod(Y,x-.068,y,z+i+.015,x+.072,y+.011,z+i-.014,.012);
 };
 switch(id){
 case 'bistroNoodleCounter':
  feet(W,.46,.27,.16);
  b(W,0,.49,0,.72,.066,.43);
  b(D,0,.304,-.162,.61,.272,.046);
  b(W,.25,.62,-.118,.147,.095,.225);
  bowl(.07,.53,.019,.167,T);
  chop(-.116,.537,.117);
  return;
 case 'bistroKushiStool':
  legs(D,.335,.201,.168);
  for(let i=-4;i<=4;i++)b(Y,0,.363,i*.044,.517,.061,.037);
  b(W,0,.177,.16,.42,.041,.043);
  b(R,0,.153,-.169,.417,.052,.033);
  return;
 case 'bistroTeishokuRail':
  feet(W,.16,.245,.175);
  for(const x of [-.277,.277])b(W,x,.426,-.053,.041,.672,.324);
  b(D,0,.183,-.05,.601,.062,.392);
  b(W,0,.427,-.051,.61,.047,.4);
  for(let i=0;i<5;i++)b(R,0,.223+i*.024,.032,.451,.022,.282);
  b(C,-.128,.52,.086,.164,.166,.112);
  for(let i=0;i<5;i++)rod(Y,-.174+i*.025,.53,.087,-.174+i*.025,.65,.078,.015);
  return;
 case 'bistroRiceChest':
  feet(W,.28,.202,.158);
  b(W,0,.316,0,.585,.073,.44);
  o(Y,0,.446,0,.442,.236,.349);
  for(const z of [-.171,.17])b(R,0,.424,z,.323,.035,.045);
  o(W,0,.562,0,.455,.073,.362);
  b(D,0,.619,0,.17,.064,.085);
  rod(W,.212,.358,-.134,.224,.419,.168,.037);
  return;
 case 'bistroYataiSoupStand':
  feet(D,.39,.268,.181);
  b(W,0,.424,0,.7,.066,.469);
  b(D,-.16,.49,0,.31,.064,.309);
  o(Q,-.16,.589,0,.289,.18,.268);
  o(T,-.159,.67,0,.244,.027,.214);
  for(const x of [-.334,.014])o(D,x,.639,0,.089,.063,.041);
  b(W,.221,.498,.106,.181,.056,.189);
  rod(Y,.173,.532,.16,.303,.624,-.065,.031);
  return;
 case 'bistroTakeoutWindow':
  b(W,0,.237,-.054,.682,.473,.378);
  b(D,0,.496,.017,.724,.057,.444);
  for(const x of [-.316,.316])b(W,x,.732,-.169,.05,.481,.067);
  b(R,0,.979,-.156,.738,.052,.081);
  for(const [x,c] of [[-.184,T],[.073,G]] as const){b(c,x,.567,.091,.216,.092,.183);
  b(C,x,.621,.092,.221,.015,.191);
  b(R,x,.632,.092,.027,.012,.196);};
  return;
 case 'bistroSnackIsland':
  b(R,0,.163,0,.629,.324,.443);
  b(W,0,.348,0,.676,.071,.48);
  for(const [x,c] of [[-.206,T],[0,G],[.204,Y]] as const){b(C,x,.443,0,.172,.109,.336).rotation.x=-.22;
  for(let j=-2;j<=2;j++)o(c,x+(j%2)*.024,.512,j*.05,.037,.031,.038);};
  return;
 case 'bistroNorenDivider':
  for(const x of [-.302,.302]){b(W,x,.056,0,.119,.112,.36);
  b(D,x,.5,-.051,.049,.912,.052);}b(W,0,.961,-.05,.695,.045,.047);
  for(const x of [-.18,0,.18]){b(K,x,.775,-.043,.17,.339,.043);
  for(const z of [-.033,.033])b(Y,x+z,.762,-.016,.022,.113,.018);};
  return;
 case 'osteriaCornerBanquette':
  legs(D,.177,.268,.167);
  b(W,0,.211,-.091,.702,.073,.327);
  b(W,-.214,.21,.133,.271,.068,.337);
  o(R,0,.28,-.083,.66,.099,.294);
  o(R,-.211,.278,.178,.236,.101,.25);
  b(D,0,.412,-.25,.69,.35,.051);
  b(R,0,.427,-.213,.651,.285,.071);
  b(R,-.326,.426,.091,.052,.278,.523);
  return;
 case 'osteriaBistroPerch':
  legs(D,.425,.145,.137);
  o(W,0,.45,0,.383,.073,.319);
  o(T,0,.499,.004,.346,.064,.287);
  for(const x of [-.154,.154])b(D,x,.613,-.125,.04,.292,.043);
  for(let i=-3;i<=3;i++)b(W,i*.045,.733,-.112+(i*i)*.004,.067,.075,.067).rotation.y=i*.11;
  b(Q,0,.209,.132,.303,.041,.042);
  return;
 case 'osteriaPastaBoard':
  feet(W,.40,.276,.171);
  b(W,0,.435,0,.70,.066,.444);
  b(C,-.08,.485,.019,.551,.034,.295).rotation.y=.1;
  for(let i=0;i<7;i++)b(Y,-.231+i*.055,.512,.072,.036,.02,.16).rotation.y=-.19;
  rod(T,-.27,.522,-.132,.134,.525,-.154,.065);
  o(T,.246,.508,.09,.13,.064,.11);
  return;
 case 'osteriaOilVinegarShelf':
  b(D,0,.066,0,.603,.132,.387);
  b(W,0,.48,-.153,.548,.832,.062);
  for(const y of [.27,.544,.808])b(W,0,y,-.052,.594,.045,.263);
  for(let i=0;i<6;i++){const x=-.18+(i%3)*.18,y=.346+Math.floor(i/3)*.275;
  o(i%2?G:Y,x,y,-.052,.13,.119,.109);
  o(C,x,y+.08,-.052,.055,.078,.058);}b(Q,.118,.855,-.011,.159,.043,.108);
  return;
 case 'osteriaBreadWindow':
  b(W,0,.211,-.023,.695,.422,.463);
  for(let i=0;i<3;i++){b(D,0,.451+i*.083,.144-i*.125,.672,.069,.129);
  for(const x of [-.207,0,.207]){b(Y,x,.511+i*.083,.144-i*.125,.153,.056,.093);
  for(const d of [-.036,.037])o(R,x+d,.546+i*.083,.159-i*.125,.027,.018,.023);}}for(const x of [-.336,.336])b(Q,x,.554,-.025,.028,.284,.495).rotation.x=-.21;
  return;
 case 'osteriaStreetTable':
  o(D,0,.064,0,.463,.124,.393);
  b(K,0,.269,0,.102,.447,.094);
  o(Q,0,.517,0,.701,.078,.582);
  for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++)b((i+j)%2?G:C,i*.096,.563,j*.071,.087,.024,.067);
  o(T,-.19,.599,-.093,.148,.038,.138);
  o(Y,.172,.599,.10,.148,.038,.138);
  return;
 case 'osteriaGelatoCart':
  b(G,0,.347,0,.659,.398,.415);
  for(const x of [-.241,.241])for(const z of [-.184,.181])o(K,x,.091,z,.125,.177,.074);
  b(C,0,.565,0,.682,.061,.432);
  for(const x of [-.19,0,.19]){o(Q,x,.611,0,.146,.032,.183);
  o(x<0?R:x===0?Y:C,x,.638,0,.127,.035,.151);}for(const x of [-.30,.30])rod(K,x,.556,-.173,x,.911,-.173,.038);
  b(R,0,.927,-.148,.684,.062,.244);
  return;
 case 'osteriaPlateWarmingCabinet':
  b(D,0,.054,0,.547,.106,.411);
  b(W,0,.54,-.158,.492,.97,.068);
  for(const x of [-.234,.234])b(W,x,.537,-.022,.056,.962,.296);
  for(const y of [.165,.407,.665,.993])b(W,0,y,-.028,.521,.05,.314);
  for(const y of [.196,.439,.697])for(let i=0;i<4;i++)o(C,0,y+i*.034,.032,.341,.029,.217);
  b(Q,.234,.544,.139,.049,.183,.047);
  return;
 case 'mercadoTortillaComal':
  feet(W,.29,.264,.161);
  b(W,0,.338,0,.687,.091,.452);
  o(D,-.101,.432,.007,.447,.1,.349);
  for(const x of [-.210,-.057,.061])o(Y,x,.487,x*.31,.123,.025,.104);
  b(R,.223,.455,.087,.172,.159,.167);
  b(D,.219,.536,.082,.192,.036,.181);
  return;
 case 'mercadoCantinaStool':
  legs(D,.271,.178,.137);
  b(W,0,.308,0,.452,.073,.369);
  for(let i=-4;i<=4;i++)b(i%2?R:Y,i*.042,.356,0,.034,.03,.325);
  for(const x of [-.183,.183])b(W,x,.459,-.136,.047,.352,.048);
  b(W,0,.658,-.138,.423,.061,.043);
  for(let i=-2;i<=2;i++)rod(G,i*.057,.397,-.137,i*.072,.633,-.137,.024);
  return;
 case 'mercadoCitrusRack':
  legs(D,.34,.23,.146);
  b(W,0,.338,0,.624,.051,.432);
  for(const [x,y,z] of [[-.158,.42,.081],[.169,.565,-.04]]){b(W,x,y-.096,z,.229,.209,.192);
  o(T,x,y,z,.278,.115,.236);
  for(let i=0;i<5;i++)o(i%2?Y:R,x-.071+(i%3)*.071,y+.078,z+(i<3?.039:-.041),.069,.068,.069);}b(W,.172,.637,-.144,.157,.043,.091);
  return;
 case 'mercadoTacoPlating':
  b(G,0,.232,-.073,.671,.464,.344);
  b(W,0,.488,0,.725,.056,.462);
  for(const x of [-.208,0,.204]){o(C,x,.521,.084,.171,.027,.143);
  o(Y,x,.574,.083,.125,.071,.076);
  o(G,x,.588,.103,.097,.029,.065);
  o(R,x+.012,.603,.112,.064,.021,.050);}for(let i=0;i<4;i++)b(Y,-.27+i*.18,.249,.104,.107,.134,.02).rotation.z=.36;
  return;
 case 'mercadoBottleSodaCrate':
  b(T,0,.204,0,.684,.279,.448);
  for(const x of [-.234,.234])o(D,x,.092,.221,.143,.18,.058);
  for(const x of [-.278,.278])b(W,x,.389,0,.054,.266,.405);
  b(W,0,.306,0,.66,.053,.41);
  for(let i=0;i<6;i++){const x=-.206+(i%3)*.206,z=i<3?.095:-.1;const c=[R,G,Y][i%3];
  o(c,x,.43,z,.109,.202,.105);
  o(c,x,.56,z,.049,.081,.051);
  o(C,x,.606,z,.058,.026,.062);};
  return;
 case 'mercadoMolcajeteTable':
  feet(W,.306,.233,.171);
  b(W,0,.341,0,.617,.064,.446);
  for(const x of [-.174,-.035])o(D,x,.403,.029,.057,.087,.063);
  o(D,-.103,.478,.03,.254,.125,.222);
  o(G,-.103,.536,.032,.205,.032,.176);
  rod(D,-.105,.541,.029,-.207,.667,-.076,.064);
  o(C,.172,.412,.078,.161,.072,.153);
  for(let i=0;i<4;i++)o(R,.13+i*.029,.463,.063,.058,.037,.052);
  return;
 case 'mercadoTileSyrupStand':
  b(D,0,.061,0,.617,.12,.403);
  b(C,0,.283,-.043,.569,.368,.295);
  for(let i=0;i<5;i++)for(let j=0;j<3;j++)b((i+j)%2?G:Y,-.211+i*.104,.169+j*.091,.112,.088,.075,.031);
  b(W,0,.492,0,.66,.051,.411);
  for(const [x,c] of [[-.159,R],[.16,G]] as const){o(c,x,.665,0,.241,.306,.207);
  o(Q,x,.824,0,.159,.047,.128);
  b(D,x,.588,.111,.051,.038,.065);};
  return;
 case 'mercadoPapelDivider':
  for(const x of [-.318,.318]){b(W,x,.047,0,.121,.094,.324);
  b(W,x,.489,-.038,.045,.887,.038);}rod(D,-.314,.911,-.04,.316,.905,-.039,.021);
  for(let i=0;i<5;i++){const x=-.237+i*.119,c=[R,T,Y,G,C][i];
  b(c,x,.847,-.032,.098,.139,.023);
  for(const j of [-1,1])b(W,x+j*.021,.844,-.012,.018,.041,.017);
  b(c,x,.767,-.031,.028,.033,.024);};
  return;
 case 'quanPhoBench':
  legs(G,.269,.269,.139);
  b(W,0,.304,0,.708,.073,.374);
  b(G,0,.125,.123,.569,.044,.047);
  for(const x of [-.276,.276])rod(G,x,.097,-.131,x,.289,.11,.034);
  o(T,-.223,.371,-.024,.211,.075,.183);
  return;
 case 'quanPhoTable':
  feet(D,.401,.271,.166);
  b(R,0,.434,0,.703,.065,.445);
  bowl(-.164,.468,.077,.212,C);
  bowl(.168,.468,.081,.194,C);
  o(G,-.162,.526,.079,.159,.022,.121);
  o(G,.170,.52,.08,.15,.022,.113);
  o(Y,0,.501,-.102,.145,.036,.099);
  chop(.101,.481,.173);
  return;
 case 'quanHerbScreenCase':
  legs(D,.215,.252,.159);
  b(W,0,.23,0,.624,.058,.424);
  for(const x of [-.27,.27])b(W,x,.523,-.071,.049,.543,.049);
  b(W,0,.716,-.063,.623,.05,.341);
  for(const x of [-.17,.167]){o(Y,x,.347,.061,.265,.176,.226);
  for(let i=0;i<5;i++)o(i%2?G:T,x-.063+i*.032,.46+i*.018,.066,.056,.153,.059).rotation.z=(i-2)*.19;};
  return;
 case 'quanBanhMiWindow':
  b(W,0,.219,0,.664,.438,.416);
  b(Q,0,.447,0,.686,.051,.434);
  for(const x of [-.312,.31]){b(Q,x,.619,-.159,.034,.299,.032);
  b(Q,x,.595,.161,.034,.255,.032);}b(Q,0,.757,-.131,.651,.042,.187);
  for(let i=0;i<3;i++){o(Y,-.194+i*.195,.526,.049,.176,.099,.197).rotation.y=.21;
  o(G,-.194+i*.195,.548,.122,.147,.029,.072);}b(Q,0,.694,.168,.644,.037,.041);
  return;
 case 'quanPhinCoffeeCart':
  for(const x of [-.252,.252])for(const z of [-.155,.155]){o(D,x,.074,z,.115,.151,.071);
  b(Q,x,.315,z,.037,.438,.035);}b(T,0,.222,0,.63,.053,.399);
  b(T,0,.542,0,.676,.059,.425);
  for(const x of [-.169,.063]){o(Q,x,.644,.059,.161,.155,.133);
  o(D,x,.729,.059,.155,.035,.129);
  o(C,x,.789,.059,.102,.071,.109);}b(W,.238,.616,-.076,.123,.121,.129);
  return;
 case 'quanSteamerBooth':
  feet(W,.288,.257,.182);
  b(W,0,.328,0,.654,.079,.438);
  b(K,-.128,.407,-.03,.326,.098,.351);
  for(let i=0;i<4;i++)o(i%2?W:Y,-.127,.469+i*.088,-.03,.31-i*.016,.103,.31-i*.016);
  o(D,-.126,.813,-.03,.084,.073,.081);
  o(G,.203,.406,.096,.183,.075,.155);
  return;
 case 'quanDrinksLowStool':
  for(const x of [-.181,.180]){rod(T,x,.028,-.143,x*.76,.302,-.096,.054);
  rod(T,x,.028,.139,x*.76,.302,.094,.054);
  b(T,x,.133,0,.041,.102,.244);}b(T,0,.319,0,.462,.061,.341);
  b(D,0,.353,-.016,.171,.02,.052);
  for(const z of [-.14,.142])b(C,0,.355,z,.375,.014,.032);
  return;
 case 'quanTeaWaterStand':
  b(W,0,.271,-.042,.605,.542,.365);
  b(T,0,.548,.015,.653,.05,.45);
  o(K,-.146,.704,.058,.227,.245,.216);
  b(W,-.148,.838,.057,.126,.043,.106);
  rod(K,-.057,.689,.061,.036,.739,.077,.057);
  o(C,.176,.672,-.013,.181,.207,.169);
  b(Y,.18,.628,.078,.043,.048,.057);
  for(let i=0;i<3;i++)o(C,.067+i*.071,.598,.145,.065,.077,.063);
  return;
 }
}
