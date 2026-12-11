/** Original household furniture: Nordic living spaces, washitsu, apartments and children's rooms. */
const product=(names:readonly[string,string,string],icon:string,coin:number,stand:0|1|2)=>({names,icon,coin,stand});
export const INDOOR_FURNITURE_WAVE_SEVENTEEN_A={
 nordicWegSeat:product(["木枠の読書アームチェア","Open-frame reading armchair","きわくの どくしょアームチェア"],'🪑',139,0),
 nordicSlatBench:product(["玄関のすのこベンチ","Slatted entry bench","げんかんの すのこベンチ"],'🪵',98,1),
 nordicKnitPouf:product(["編み込みの丸い足置き","Braided knit pouf","あみこみの まるい あしおき"],'🧶',84,2),
 nordicCornerLight:product(["木と紙のコーナー行灯","Nordic corner lantern","きと かみの コーナーあんどん"],'🏮',123,0),
 nordicOvalNesting:product(["重ねて使う楕円ローテーブル","Nested oval coffee tables","かさねて つかう だえんローテーブル"],'🪑',131,1),
 nordicLogBasket:product(["暖炉わきの薪かご","Hearth log carrier","だんろわきの まきかご"],'🪵',97,2),
 nordicThrowLadder:product(["毛布を掛ける傾斜はしご","Leaning blanket ladder","もうふを かける ななめはしご"],'🧣',103,0),
 nordicCornerCurio:product(["隅に寄せる三角飾り棚","Triangular corner curio","すみに よせる さんかくかざりだな"],'🪴',130,1),
 washitsuFutonChest:product(["和室の布団収納箱","Futon bedding chest","わしつの ふとんしゅうのうばこ"],'🛏️',139,2),
 washitsuAndonSide:product(["枕元の小さな行灯","Bedside paper andon","まくらもとの ちいさな あんどん"],'💡',85,0),
 washitsuZabutonPile:product(["花紋の座布団重ね","Stacked floral floor cushions","はなもんの ざぶとんがさね"],'🌸',93,1),
 washitsuKohazeHanger:product(["和装小物の半幅掛け","Kimono accessory rail","わそうこものの はんはばかけ"],'👘',105,2),
 washitsuInlaidKagamidai:product(["梅模様の鏡台","Plum-inlay dressing mirror","うめもようの きょうだい"],'🪞',146,0),
 washitsuTatamiTeaNook:product(["畳の小さな茶席","Tatami tea nook","たたみの ちいさな ちゃせき"],'🍵',120,1),
 washitsuFuroshikiTray:product(["風呂敷と旅支度のお盆","Furoshiki travel tray","ふろしきと たびじたくの おぼん"],'🎁',100,2),
 washitsuNorenScreen:product(["座敷を仕切るのれん衝立","Noren room divider","ざしきを しきる のれんついたて"],'🚪',128,0),
 flatBreakfastCorner:product(["台所の折り畳み朝食卓","Folding breakfast wall table","だいどころの おりたたみ ちょうしょくたく"],'🍞',111,1),
 flatColumnLaundry:product(["洗濯機と上棚のランドリー柱","Laundry rack over washer","せんたくきと うわだなの ランドリーばしら"],'🧺',147,2),
 flatUmbraConsole:product(["窓辺の曲面コンソール","Curved window console","まどべの きょくめんコンソール"],'🪵',115,0),
 flatPetWindowBed:product(["窓下のペット用クッションかご","Pet window basket bed","まどしたの ペットよう かごベッド"],'🐾',108,1),
 flatShoeDrawer:product(["ふたつ口の薄型靴入れ","Tilt-out double shoe cabinet","ふたつぐちの うすがたくついれ"],'👞',131,2),
 flatSewingOttoman:product(["ふた付き裁縫オットマン","Sewing storage ottoman","ふたつき さいほうオットマン"],'🧵',122,0),
 flatBiscuitRack:product(["暮らしの道具を並べる小棚","Everyday kitchen nook rack","くらしの どうぐを ならべる こだな"],'🫙',118,1),
 flatTwinPlanterShelf:product(["窓ぎわ二段の植木台","Two-tier window plant stand","まどぎわ にだんの うえきだい"],'🪴',116,2),
 childCanopyCushion:product(["子ども部屋の天蓋クッション","Kids canopy reading corner","こどもべやの てんがいクッション"],'⛺',135,0),
 childRoadCase:product(["おもちゃの道路を広げる箱","Fold-out toy road chest","おもちゃの どうろを ひろげる はこ"],'🚗',126,1),
 childHeightRocket:product(["ロケットの身長ものさし","Rocket growth-chart stand","ロケットの しんちょうものさし"],'🚀',114,2),
 childPicnicCaddy:product(["ごっこ遊びのピクニックカート","Playroom picnic caddy","ごっこあそびの ピクニックカート"],'🧺',115,0),
 childStepBrush:product(["洗面所の手すり付き踏み台","Handrail washroom step stool","せんめんじょの てすりつき ふみだい"],'🫧',97,1),
 childPocketBookSling:product(["表紙が見える布の絵本棚","Fabric sling picture-book shelf","ひょうしが みえる ぬのの えほんだな"],'📚',121,2),
 childAnimalLaundryHamper:product(["うさぎ耳の洗濯かご","Bunny-ear laundry hamper","うさぎみみの せんたくかご"],'🐇',107,0),
 childNightSeaLight:product(["海の影がゆれる足元灯","Sea-shadow nursery lamp","うみの かげが ゆれる あしもととう"],'🐳',105,1),
} as const;
export type IndoorFurnitureWaveSeventeenA=keyof typeof INDOOR_FURNITURE_WAVE_SEVENTEEN_A;
export const isIndoorFurnitureWaveSeventeenA=(id:string):id is IndoorFurnitureWaveSeventeenA=>Object.hasOwn(INDOOR_FURNITURE_WAVE_SEVENTEEN_A,id);
type Piece=(c:string,x:number,y:number,z:number,w:number,h:number,d:number)=>{rotation:{x:number;y:number;z:number}};

export function buildIndoorFurnitureWaveSeventeenA(id:IndoorFurnitureWaveSeventeenA,b:Piece,o:Piece){
 const w='#b48360',p='#f0e0c5',r='#ba7880',s='#91a9a0',g='#7f9b86',k='#4c5962',a='#82a4bf',y='#d4a75f',q='#a9b1b1';
 const legs=(c:string,h:number,x:number,z:number)=>{
  for(const i of [-x,x])for(const j of [-z,z])b(c,i,h/2,j,.05,h,.051);
 };
 const rod=(c:string,x:number,y:number,z:number,X:number,Y:number,Z:number,d:number)=>{
  const dx=X-x,dy=Y-y,dz=Z-z,length=Math.hypot(dx,dy,dz);
  const mesh=b(c,(x+X)/2,(y+Y)/2,(z+Z)/2,d,length,d);
  mesh.rotation.x=Math.atan2(dz,dy);
  mesh.rotation.z=-Math.asin(dx/length);
 };
 switch(id){
 case 'nordicWegSeat':
  legs(w,.226,.272,.183);
  b(w,0,.29,0,.63,.078,.46);
  o(p,0,.365,.023,.54,.122,.401);
  o(s,0,.551,-.17,.496,.398,.123).rotation.x=-.18;
  for(const x of [-.30,.30]){b(w,x,.47,.013,.054,.056,.46);
  b(w,x,.402,.144,.047,.215,.05);
  b(w,x,.41,-.153,.047,.23,.052);}
  return;
 case 'nordicSlatBench':
  legs(w,.21,.295,.137);
  for(let i=-3;i<=3;i++)b(w,0,.246,i*.044,.726,.059,.035);
  b(g,.09,.106,0,.35,.04,.31);
  o(k,.19,.14,.085,.13,.075,.14);
  o(k,.04,.14,.085,.13,.075,.14);
  o(p,-.245,.301,.041,.21,.062,.23);
  return;
 case 'nordicKnitPouf':
  o(g,0,.153,0,.545,.307,.491);
  o(p,0,.302,0,.46,.057,.419);
  for(let i=0;i<18;i++){const t=i*Math.PI/9;
  o(s,.242*Math.cos(t),.176,.215*Math.sin(t),.119,.237,.114).rotation.z=.14*Math.cos(t);}
  return;
 case 'nordicCornerLight':
  b(w,0,.054,0,.349,.108,.334);
  b(w,0,1.06,0,.322,.049,.269);
  for(const x of [-.119,.119])for(const z of [-.103,.103])b(w,x,.564,z,.035,.991,.032);
  b(p,0,.81,0,.229,.375,.215);
  for(const y of [.623,.824,1.003])b(s,0,y,0,.252,.018,.239);
  return;
 case 'nordicOvalNesting':
  o(w,-.093,.413,-.09,.61,.085,.387);
  o(g,.203,.285,.12,.406,.065,.306);
  for(const [x,y,z] of [[-.286,.205,-.13],[.113,.205,-.14],[-.084,.205,.047],[.087,.13,.15],[.32,.13,.15],[.24,.13,.02]])b(k,x,y,z,.048,2*y,.047);
  o(p,-.099,.466,-.087,.166,.029,.124);
  return;
 case 'nordicLogBasket':
  b(g,0,.071,0,.558,.13,.357);
  for(const z of [-.16,.16])b(w,0,.179,z,.544,.22,.046);
  for(const x of [-.258,.258]){b(w,x,.231,0,.04,.336,.264);
  o(g,x,.39,0,.054,.113,.193);}for(let i=0;i<5;i++)o(i%2?w:a,-.15+i*.077,.222,.003,.104,.111,.309).rotation.x=i*.13;
  return;
 case 'nordicThrowLadder':
  for(const x of [-.231,.231])rod(w,x,.029,.145,x,1.12,-.174,.052);
  for(let i=0;i<5;i++)b(w,0,.22+i*.193,.092-i*.061,.461,.049,.049);
  b(s,-.098,.522,.151,.221,.347,.055).rotation.x=.124;
  for(const dx of [-.08,-.03,.03,.08])b(p,-.098+dx,.365,.176,.017,.061,.009);
  return;
 case 'nordicCornerCurio':
  for(const [x,z] of [[-.265,-.129],[.265,-.129],[0,.201]])b(w,x,.466,z,.049,.932,.043);
  for(const y of [.18,.451,.727])for(let i=0;i<7;i++)b(w,0,y,-.127+i*.046,.598-i*.073,.04,.044);
  o(g,.172,.52,-.07,.133,.11,.113);
  o(a,.172,.611,-.07,.146,.128,.104);
  o(r,-.131,.811,-.052,.128,.128,.117);
  return;
 case 'washitsuFutonChest':
  b(w,0,.215,0,.676,.43,.442);
  b(g,0,.46,-.092,.684,.053,.403).rotation.x=.56;
  for(const x of [-.168,.169]){b(s,x,.47,.068,.298,.126,.253);
  b(p,x,.524,.07,.298,.025,.244);}b(k,0,.311,.232,.17,.048,.018);
  return;
 case 'washitsuAndonSide':
  b(w,0,.038,0,.354,.076,.294);
  b(w,0,.618,0,.358,.049,.28);
  for(const x of [-.149,.149])for(const z of [-.116,.116])b(w,x,.328,z,.032,.573,.032);
  b(p,0,.354,0,.286,.456,.219);
  for(const y of [.177,.263,.463,.531])b(g,0,y,.114,.29,.016,.016);
  return;
 case 'washitsuZabutonPile':
  for(let i=0;i<4;i++)o([r,k,s,g][i],0,.076+i*.116,0,.565-i*.023,.151,.495-i*.023).rotation.y=i*.15;
  for(let i=0;i<5;i++){const t=i*1.257;
  o(p,.088*Math.sin(t),.464,.088*Math.cos(t),.082,.013,.072).rotation.y=t;}o(a,0,.481,0,.052,.043,.055);
  return;
 case 'washitsuKohazeHanger':
  b(w,0,.056,0,.62,.111,.39);
  for(const x of [-.24,.24])b(w,x,.445,-.019,.055,.79,.054);
  b(w,0,.857,-.018,.60,.058,.068);
  for(const [x,c,l] of [[-.168,r,.44],[-.028,s,.52],[.109,g,.39]] as const){b(c,x,.828-l*.50,0,.111,l,.036);
  b(p,x,.87-l,.021,.105,.05,.015);}
  return;
 case 'washitsuInlaidKagamidai':
  b(w,0,.185,0,.563,.369,.382);
  b(g,0,.197,.192,.496,.093,.035);
  b(q,0,.413,-.049,.097,.251,.079);
  o(w,0,.72,-.081,.423,.64,.091);
  o(a,0,.72,-.029,.336,.541,.049);
  for(const x of [-.20,.20])for(let i=0;i<3;i++)o(p,x,.373+i*.042,.212,.027,.026,.015);
  return;
 case 'washitsuTatamiTeaNook':
  b(g,0,.04,0,.73,.08,.56);
  for(const z of [-.268,.268])b(k,0,.066,z,.73,.017,.029);
  legs(w,.153,.143,.126);
  o(w,-.09,.196,-.028,.48,.066,.355);
  o(r,-.109,.276,-.04,.145,.121,.163);
  o(p,.026,.249,-.082,.094,.055,.11);
  o(s,.239,.137,.123,.241,.11,.231);
  return;
 case 'washitsuFuroshikiTray':
  o(w,0,.084,0,.672,.165,.448);
  b(r,-.108,.237,.017,.312,.221,.258).rotation.y=.29;
  o(r,-.095,.376,.017,.205,.093,.131);
  o(p,-.142,.392,.04,.098,.049,.14).rotation.y=.6;
  o(p,-.029,.392,.04,.098,.049,.14).rotation.y=-.5;
  b(s,.212,.198,-.012,.14,.09,.211).rotation.y=-.2;
  return;
 case 'washitsuNorenScreen':
  for(const x of [-.32,.32]){b(w,x,.063,0,.141,.125,.44);
  b(w,x,.582,-.045,.056,1.038,.052);}b(w,0,1.107,-.044,.709,.051,.055);
  for(const x of [-.147,.147]){b(k,x,.809,-.027,.28,.553,.049);
  for(let i=0;i<3;i++)o(p,x-.054+i*.055,.644,-.001,.043,.041,.014);}
  return;
 case 'flatBreakfastCorner':
  b(w,0,.466,-.207,.619,.864,.056);
  b(g,0,.522,.021,.661,.059,.431);
  rod(q,-.19,.105,-.16,-.191,.48,.164,.062);
  rod(q,.19,.105,-.16,.191,.48,.164,.062);
  o(r,-.126,.567,.089,.167,.027,.155);
  o(p,.11,.572,-.011,.11,.068,.11);
  return;
 case 'flatColumnLaundry':
  b(p,0,.251,0,.501,.503,.448);
  o(q,0,.255,.223,.277,.272,.076);
  o(k,0,.255,.272,.197,.196,.042);
  for(const x of [-.30,.30])b(g,x,.48,-.12,.045,.951,.047);
  b(w,0,.819,-.046,.65,.045,.37);
  o(s,-.159,.901,.038,.226,.131,.176);
  b(r,.158,.922,.044,.111,.154,.094);
  return;
 case 'flatUmbraConsole':
  for(const x of [-.249,.249]){b(k,x,.238,-.123,.04,.477,.044);
  b(k,x,.226,.095,.042,.452,.048);}o(w,0,.498,-.027,.725,.087,.357);
  o(g,-.113,.56,-.027,.243,.058,.192);
  o(a,.183,.585,.037,.13,.126,.105);
  return;
 case 'flatPetWindowBed':
  o(w,0,.14,0,.687,.281,.529);
  o(s,0,.247,.007,.56,.114,.443);
  for(let i=0;i<14;i++){const t=i*Math.PI/7;
  o(g,.306*Math.cos(t),.156,.225*Math.sin(t),.061,.171,.061);}o(p,.17,.289,.13,.113,.057,.081);
  return;
 case 'flatShoeDrawer':
  b(w,0,.452,-.047,.595,.904,.287);
  b(p,0,.244,.111,.545,.323,.05).rotation.x=.15;
  b(g,0,.619,.152,.545,.324,.051).rotation.x=-.36;
  for(const y of [.354,.723])b(k,0,y,.189,.212,.039,.037);
  o(k,.184,.931,-.061,.135,.063,.097);
  return;
 case 'flatSewingOttoman':
  legs(w,.08,.19,.139);
  b(g,0,.209,0,.537,.277,.439);
  b(s,0,.41,-.094,.554,.099,.44).rotation.x=.51;
  b(k,0,.355,0,.439,.041,.343);
  for(const x of [-.154,-.081,.028,.121])o(r,x,.38,.136,.049,.071,.075);
  b(y,0,.24,.225,.082,.067,.024);
  return;
 case 'flatBiscuitRack':
  for(const x of [-.267,.267])b(w,x,.451,-.027,.054,.902,.339);
  for(const y of [.11,.45,.72])b(w,0,y,-.045,.56,.046,.349);
  for(const [x,c,y] of [[-.174,a,.554],[.012,r,.553],[.165,g,.544]] as const){o(c,x,y,.072,.132,.174,.113);
  o(p,x,y+.081,.072,.133,.038,.111);}b(p,-.108,.184,.067,.241,.079,.178);
  return;
 case 'flatTwinPlanterShelf':
  legs(k,.18,.24,.10);
  b(w,0,.202,.061,.623,.053,.393);
  b(k,-.203,.36,-.091,.057,.348,.056);
  b(k,.203,.36,-.091,.057,.348,.056);
  b(w,0,.546,-.107,.548,.046,.206);
  for(const [x,z,y] of [[-.17,.11,.26],[.131,.089,.272],[.0,-.122,.611]]){o(r,x,y,z,.166,.132,.141);
  o(g,x,y+.11,z,.194,.148,.157).rotation.z=x;}
  return;
 case 'childCanopyCushion':
  b(w,0,.058,0,.701,.116,.511);
  for(const x of [-.286,.286])b(w,x,.561,-.11,.048,1.007,.048);
  for(const x of [-.144,.144])b(s,x,.978,.009,.35,.048,.327).rotation.z=x<0?.48:-.48;
  for(const x of [-.25,.25])b(p,x,.722,.09,.134,.379,.039).rotation.z=x*.55;
  o(a,0,.224,.062,.496,.209,.379);
  return;
 case 'childRoadCase':
  b(g,0,.219,-.061,.61,.437,.452);
  b(w,0,.444,-.173,.609,.049,.452).rotation.x=-.72;
  b(k,0,.095,.219,.613,.038,.333);
  for(const x of [-.206,-.10,0,.103,.206])b(p,x,.12,.234,.062,.009,.025);
  b(r,.067,.152,.129,.137,.071,.09);
  for(const x of [.014,.117])o(k,x,.124,.17,.028,.03,.021);
  return;
 case 'childHeightRocket':
  b(w,0,.048,0,.486,.097,.36);
  b(p,0,.552,-.064,.207,1.049,.104);
  o(r,0,1.066,-.058,.194,.231,.107);
  b(r,-.108,.233,-.032,.121,.19,.068).rotation.z=-.28;
  b(r,.109,.233,-.032,.121,.19,.068).rotation.z=.28;
  for(let i=0;i<8;i++)b(k,.031,.257+i*.082,-.005,i%2?.054:.095,.011,.019);
  o(a,-.025,.853,.003,.103,.105,.022);
  return;
 case 'childPicnicCaddy':
  b(w,0,.144,-.021,.611,.146,.396);
  for(const x of [-.22,.22])for(const z of [-.171,.159])o(k,x,.082,z,.119,.152,.057);
  b(a,0,.283,0,.558,.133,.344);
  b(a,-.272,.363,0,.051,.12,.345);
  rod(w,.245,.23,-.167,.319,.515,-.163,.041);
  rod(w,.245,.23,.167,.319,.515,.163,.041);
  b(w,.32,.518,0,.05,.058,.38);
  o(r,-.028,.398,.063,.146,.137,.13);
  return;
 case 'childStepBrush':
  b(g,0,.107,.093,.518,.211,.39);
  b(g,0,.25,-.112,.518,.269,.276);
  for(const x of [-.244,.244]){b(w,x,.410,-.147,.049,.817,.047);
  rod(w,x,.19,.24,x,.725,-.147,.046);}b(w,0,.816,-.148,.556,.049,.064);
  for(let i=-3;i<=3;i++)b(p,i*.057,.218,.114,.029,.018,.187);
  return;
 case 'childPocketBookSling':
  for(const x of [-.288,.288]){b(w,x,.376,-.092,.048,.75,.05);
  rod(w,x,.026,.185,x,.739,-.092,.046);}for(let i=0;i<3;i++){const h=.24+i*.163,z=.103-i*.071;
  b(s,0,h,z,.592,.119,.066).rotation.x=-.32;
  for(let j=0;j<3;j++)b([a,r,y][(i+j)%3],-.177+j*.171,h+.073,z-.044,.119,.145,.038).rotation.x=-.24;}
  return;
 case 'childAnimalLaundryHamper':
  o(w,0,.271,0,.518,.533,.42);
  o(p,0,.491,0,.484,.111,.413);
  for(const x of [-.125,.125]){o(p,x,.675,-.043,.128,.334,.115).rotation.z=-x*2;
  o(r,x,.723,.016,.071,.201,.021).rotation.z=-x*2;
  o(k,x*.65,.447,.206,.047,.04,.027);}o(r,0,.402,.213,.057,.035,.019);
  return;
 case 'childNightSeaLight':
  o(w,0,.095,0,.454,.19,.409);
  o(a,0,.305,0,.385,.323,.312);
  o(p,0,.441,0,.281,.075,.25);
  o(g,0,.302,.15,.198,.088,.053);
  o(g,.114,.335,.138,.104,.045,.071).rotation.z=.62;
  for(const [x,y] of [[-.128,.369],[-.073,.392],[.043,.387]])o(p,x,y,.141,.025,.028,.03);
  return;
 }
}
