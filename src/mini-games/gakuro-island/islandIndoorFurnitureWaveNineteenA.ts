/** Original small inn, ryokan, late-night café and seaside guesthouse furniture. */
const product=(names:readonly[string,string,string],icon:string,coin:number,stand:0|1|2)=>({names,icon,coin,stand});
export const INDOOR_FURNITURE_WAVE_NINETEEN_A={
 innReceptionBureau:product(["小宿の帳面つき受付台","Small inn guest-book counter","こやどの ちょうめんつき うけつけだい"],'📖',147,0),
 innEntryBootJack:product(["土間の長靴脱ぎベンチ","Boot-jack entry seat","どまの ながぐつぬぎベンチ"],'🥾',102,1),
 innFoldingSuitcaseRack:product(["客室の折り畳み旅行かばん台","Folding luggage rack","きゃくしつの おりたたみ かばんだい"],'🧳',113,2),
 innTwinAshBed:product(["小宿の木目の一人ベッド","Ashwood guest-room single bed","こやどの もくめ ひとりベッド"],'🛏️',155,0),
 innWoolDryStove:product(["毛糸小物を干せる薪ストーブ","Wool-drying cabin stove","けいとこものを ほせる まきストーブ"],'🔥',152,1),
 innBaggageCubby:product(["名前札の小さな手荷物棚","Tagged luggage cubby","なふだの ちいさな てにもつだな"],'🧰',126,2),
 innEnamelWashTable:product(["木の客室のほうろう水台","Enamel guest-room wash table","きの きゃくしつの ほうろう みずだい"],'🫧',123,0),
 innCommunalTeaBench:product(["談話室の茶卓つき腰掛け","Guest lounge bench with tea ledge","だんわしつの ちゃたくつき こしかけ"],'🫖',136,1),
 onsenGetaTicketCase:product(["下足札つき旅館の下駄棚","Ryokan tagged geta cabinet","げそくふだ つき げたのたな"],'👡',127,2),
 onsenYukataChest:product(["浴衣の引き出しと帯棚","Yukata chest with sash shelf","ゆかたの ひきだしと おびだな"],'👘',138,0),
 onsenBambooDressingStool:product(["湯上がりの竹編み丸椅子","Bamboo dressing-room stool","ゆあがりの たけあみ まるいす"],'🪑',89,1),
 onsenTowelRailWood:product(["湯宿の濡れ手ぬぐい掛け","Ryokan wet-towel rail","ゆやどの ぬれ てぬぐいかけ"],'🧺',113,2),
 onsenKettleHearthTable:product(["客室の卓上炉と鉄瓶","Guest-room kettle hearth table","きゃくしつの たくじょうろと てつびん"],'🍵',147,0),
 onsenFootHeatBrazier:product(["客間の木枠足あたため台","Wood-framed guest-room foot warmer","きゃくまの きわく あしあたためだい"],'🧦',105,1),
 onsenTatamiStepChest:product(["畳上がりの一段収納","Tatami threshold storage step","たたみあがりの いちだんしゅうのう"],'🪵',116,2),
 onsenHallLanternPair:product(["渡り廊下の足元灯ふたつ","Ryokan passage floor lantern pair","わたりろうかの あしもととう ふたつ"],'🏮',131,0),
 nightTeaBooth:product(["夜喫茶のひとり囲い席","Night café reading booth","よるきっさの ひとりかこいせき"],'☕',155,1),
 nightPoolLampTable:product(["手元灯つき読書の小卓","Reading table with pool lamp","てもととうつき どくしょの こづくえ"],'💡',140,2),
 nightMugRail:product(["常連のマグを掛ける棚","Regulars’ mug rail cabinet","じょうれんの マグを かけるたな"],'☕',117,0),
 nightMagazineReader:product(["夜の雑誌を選ぶ回転棚","Night café magazine carousel","よるの ざっしを えらぶ かいてんだな"],'📰',129,1),
 nightSharedBookRest:product(["二席で使う長い書見台","Two-seat book rest table","ふたりで つかう ながい しょけんだい"],'📚',144,2),
 nightSuitcaseSideTable:product(["古い旅行鞄のサイドテーブル","Vintage suitcase side table","ふるい りょこうかばんの サイドテーブル"],'🧳',116,0),
 nightCoatDebrisShelf:product(["雨のコートと帽子の掛け台","Café coat hooks and hat shelf","あめの コートと ぼうしの かけだい"],'🧥',123,1),
 nightChapterBench:product(["章ごとに本を並べられる腰掛け","Chapter-shelf window bench","しょうごとに ほんを ならべる こしかけ"],'🛋️',134,2),
 shoreStayLanaiSeat:product(["海辺の宿の籐いす","Wicker seaside guest chair","うみべの やどの とういす"],'🪑',137,0),
 shoreStayScreenTable:product(["貝がら飾りの小さな卓","Seashell guest-room bedside table","かいがらかざりの ちいさな たく"],'🐚',115,1),
 shoreStayTideSchedule:product(["宿の潮見表ボード台","Tide timetable guest-board","やどの しおみひょう ボードだい"],'🌊',132,2),
 shoreStayWetGearTray:product(["浜帰りのサンダル水切り棚","Beach guest sandal drying rack","はまがえりの サンダル みずきりだな"],'🩴',102,0),
 shoreStayWideWindowRail:product(["海景色の窓辺に置く長椅子","Seaview window chaise bench","うみけしきの まどべの ながいす"],'🛋️',148,1),
 shoreStayBunkStepladder:product(["海の民宿のはしご付き二段寝台","Guesthouse bunk-bed ladder","うみの みんしゅくの はしごつき しんだい"],'🛏️',162,2),
 shoreStayRattanTray:product(["朝の部屋出し朝食ワゴン","Guesthouse breakfast trolley","あさの へやだし ちょうしょくワゴン"],'🥐',137,0),
 shoreStayKnotDrawer:product(["ロープ取っ手の客室収納","Rope-handled guest-room drawers","ロープとっての きゃくしつしゅうのう"],'🪢',129,1),
} as const;
export type IndoorFurnitureWaveNineteenA=keyof typeof INDOOR_FURNITURE_WAVE_NINETEEN_A;
export const isIndoorFurnitureWaveNineteenA=(id:string):id is IndoorFurnitureWaveNineteenA=>Object.hasOwn(INDOOR_FURNITURE_WAVE_NINETEEN_A,id);
type Piece=(c:string,x:number,y:number,z:number,w:number,h:number,d:number)=>{rotation:{x:number;y:number;z:number}};

export function buildIndoorFurnitureWaveNineteenA(id:IndoorFurnitureWaveNineteenA,b:Piece,o:Piece){
 const w='#aa7c56',d='#644e43',p='#eee1c2',r='#b86c70',k='#485568',g='#7e9b86',bu='#739bac',q='#a0adb1',y='#d3aa5d';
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
 case 'innReceptionBureau':
  b(w,0,.293,-.022,.669,.584,.391);
  b(g,0,.326,.19,.603,.349,.032);
  b(w,0,.61,0,.714,.073,.464);
  b(k,-.121,.667,.049,.329,.045,.238).rotation.y=-.18;
  b(p,-.121,.695,.052,.304,.021,.213).rotation.y=-.18;
  o(y,.219,.697,.062,.126,.112,.114);
  for(const x of [-.218,0,.218])b(d,x,.319,.223,.026,.308,.017);
  return;
 case 'innEntryBootJack':
  legs(w,.227,.26,.144);
  b(w,0,.254,-.061,.654,.053,.337);
  b(d,0,.344,-.209,.654,.127,.047);
  b(g,-.122,.08,.171,.288,.053,.154);
  for(const s of [-1,1])rod(d,-.121+s*.053,.101,.186,-.121+s*.103,.15,.262,.037);
  o(bu,.204,.325,-.051,.191,.097,.242);
  return;
 case 'innFoldingSuitcaseRack':
  for(const z of [-.17,.17]){rod(w,-.26,.028,z,.264,.424,z,.051);
  rod(w,.26,.028,z,-.264,.424,z,.051);
  o(y,0,.223,z+.029,.05,.05,.043);
  b(w,0,.443,z,.623,.052,.047);}for(let i=-3;i<=3;i++)b(g,i*.075,.451,0,.042,.026,.347);
  b(r,-.082,.524,.02,.271,.106,.223).rotation.y=.194;
  return;
 case 'innTwinAshBed':
  legs(w,.119,.208,.269);
  b(d,0,.141,.025,.501,.076,.681);
  b(w,0,.375,-.332,.503,.49,.051);
  for(const x of [-.225,-.112,0,.112,.225])b(y,x,.395,-.296,.024,.423,.025);
  o(p,0,.233,.01,.473,.126,.672);
  b(g,0,.295,.084,.45,.083,.444);
  o(bu,0,.333,-.213,.334,.096,.141);
  return;
 case 'innWoolDryStove':
  legs(k,.13,.174,.141);
  b(k,0,.361,-.021,.458,.458,.384);
  o(d,0,.339,.176,.296,.286,.056);
  o(r,0,.327,.214,.209,.198,.032);
  for(const x of [-.062,.062])o(y,x,.308,.236,.071,.122,.018).rotation.z=-x*5;
  b(k,0,.711,-.102,.136,.393,.133);
  for(const x of [-.22,.22])rod(q,x,.564,.108,x,.825,.142,.032);
  b(q,0,.826,.141,.49,.025,.051);
  b(g,-.109,.734,.163,.123,.197,.047);
  return;
 case 'innBaggageCubby':
  b(w,0,.48,-.13,.62,.957,.062);
  for(const x of [-.289,.289])b(d,x,.48,.019,.052,.957,.358);
  for(const y0 of [.102,.398,.69,.947])b(w,0,y0,.019,.641,.045,.363);
  for(const y0 of [.25,.55,.807])b(w,0,y0,.022,.035,.265,.326);
  b(r,-.157,.204,.064,.191,.17,.174);
  b(bu,.143,.473,.076,.166,.149,.152);
  for(const y0 of [.126,.42,.712])b(p,.112,y0,.212,.106,.05,.021);
  return;
 case 'innEnamelWashTable':
  legs(g,.37,.233,.145);
  b(w,0,.401,0,.61,.069,.435);
  o(p,-.108,.492,.049,.304,.118,.264);
  o(bu,-.108,.549,.051,.272,.022,.229);
  o(p,.173,.56,-.041,.154,.211,.154);
  o(g,.175,.643,-.042,.171,.034,.155);
  o(g,.218,.577,-.06,.11,.111,.055);
  b(r,0,.145,.151,.388,.077,.043);
  b(r,-.074,.117,.17,.24,.131,.028);
  return;
 case 'innCommunalTeaBench':
  legs(w,.228,.302,.146);
  b(w,0,.265,0,.751,.069,.424);
  b(w,-.135,.498,-.192,.484,.311,.051);
  o(g,-.121,.326,.009,.448,.088,.331);
  b(d,.254,.436,-.058,.036,.31,.151);
  o(w,.254,.595,.026,.247,.054,.341);
  o(p,.232,.649,.074,.102,.064,.099);
  o(y,.279,.644,-.071,.108,.055,.1);
  return;
 case 'onsenGetaTicketCase':
  b(d,0,.056,0,.635,.11,.412);
  b(w,0,.422,-.157,.604,.737,.046);
  for(const x of [-.289,0,.289])b(w,x,.421,-.023,.047,.736,.333);
  for(const h of [.125,.337,.558,.795])b(w,0,h,-.026,.619,.038,.339);
  for(const [x,h] of [[-.163,.18],[.156,.18],[-.163,.4],[.156,.624]])for(const dx of [-.049,.049]){b(w,x+dx,h,.071,.083,.047,.158);
  o(r,x+dx,h+.029,.043,.058,.045,.066);}for(const x of [-.17,.17])b(y,x,.619,.157,.061,.108,.024);
  return;
 case 'onsenYukataChest':
  b(d,0,.057,0,.661,.113,.447);
  b(w,0,.454,-.043,.655,.752,.36);
  for(const h of [.16,.329,.499]){b(w,0,h,.142,.618,.157,.063);
  o(y,0,h+.022,.18,.13,.051,.037);}b(d,0,.612,.027,.66,.053,.453);
  for(const [x,c] of [[-.169,r],[.078,g],[.218,bu]] as const){b(c,x,.682,.077,.132,.089,.237);
  b(p,x,.731,.079,.125,.014,.228);};
  return;
 case 'onsenBambooDressingStool':
  for(let i=0;i<5;i++){const t=i*Math.PI*2/5;
  rod(w,.161*Math.sin(t),.021,.147*Math.cos(t),.128*Math.sin(t),.327,.115*Math.cos(t),.053);}o(w,0,.333,0,.433,.07,.395);
  for(let i=-4;i<=4;i++){const z=i*.04; b(y,0,.378,z,.402-Math.abs(i)*.057,.023,.029);}o(g,0,.165,0,.28,.036,.257);
  return;
 case 'onsenTowelRailWood':
  for(const x of [-.258,.258]){b(w,x,.056,0,.133,.111,.391);
  b(w,x,.42,-.067,.052,.719,.055);}rod(w,-.278,.798,-.069,.278,.798,-.069,.055);
  rod(w,-.264,.596,.086,.264,.596,.086,.039);
  for(const [x,c] of [[-.122,g],[.115,p]] as const){b(c,x,.629,-.025,.204,.332,.047);
  b(y,x,.479,.005,.198,.033,.024);}b(bu,.081,.497,.118,.227,.163,.038);
  return;
 case 'onsenKettleHearthTable':
  legs(w,.142,.275,.185);
  b(w,0,.183,0,.695,.072,.5);
  b(k,-.11,.239,-.025,.295,.071,.267);
  o(r,-.111,.281,-.027,.231,.048,.2);
  o(d,-.111,.384,-.027,.207,.194,.18);
  o(k,-.111,.491,-.022,.126,.036,.12);
  rod(k,-.013,.401,-.023,.063,.469,-.017,.061);
  for(const x of [-.197,-.024])rod(k,x,.468,-.033,x,.577,-.034,.028);
  rod(k,-.198,.577,-.034,-.024,.577,-.034,.031);
  o(p,.22,.251,.09,.137,.055,.111);
  return;
 case 'onsenFootHeatBrazier':
  b(w,0,.091,0,.531,.181,.452);
  b(d,0,.198,0,.413,.039,.341);
  for(let i=-3;i<=3;i++)b(w,i*.067,.237,0,.036,.054,.396);
  for(const z of [-.218,.219])b(w,0,.225,z,.538,.089,.042);
  o(r,0,.184,.204,.162,.121,.049);
  o(y,0,.184,.231,.094,.064,.024);
  b(g,0,.055,-.237,.4,.069,.061);
  return;
 case 'onsenTatamiStepChest':
  b(w,0,.106,.045,.688,.212,.484);
  b(d,0,.249,-.139,.688,.191,.265);
  b(g,0,.345,-.14,.685,.027,.26);
  for(const x of [-.183,.183]){b(w,x,.107,.292,.298,.173,.039);
  b(y,x,.114,.319,.104,.033,.019);}for(let i=-4;i<=4;i++)b(w,i*.074,.217,.123,.058,.038,.24);
  return;
 case 'onsenHallLanternPair':
  b(w,0,.054,0,.623,.109,.309);
  for(const [x,h] of [[-.159,.651],[.159,.409]]){b(d,x,.116,0,.239,.089,.227);
  b(p,x,(h+.145)/2,0,.176,h-.145,.156);
  for(const dx of [-.094,.094])for(const z of [-.087,.087])b(w,x+dx,(h+.146)/2,z,.027,h-.146,.03);
  b(w,x,h,0,.243,.049,.223);
  b(r,x,h+.043,0,.211,.039,.191);};
  return;
 case 'nightTeaBooth':
  legs(d,.122,.27,.172);
  b(w,0,.218,-.033,.652,.192,.409);
  o(g,-.087,.337,.012,.386,.079,.336);
  b(bu,-.103,.517,-.177,.436,.405,.118);
  b(d,-.294,.495,-.028,.046,.459,.395);
  b(d,.276,.42,-.09,.046,.31,.248);
  b(w,.236,.574,.089,.205,.046,.267);
  o(p,.224,.626,.111,.102,.085,.108);
  return;
 case 'nightPoolLampTable':
  legs(d,.407,.23,.151);
  o(w,0,.432,0,.596,.059,.421);
  b(k,.181,.608,-.092,.034,.321,.043);
  rod(k,.182,.773,-.093,.067,.906,-.087,.032);
  o(r,.055,.902,-.056,.211,.104,.19);
  o(y,.055,.86,-.038,.147,.029,.139);
  b(p,-.135,.475,.073,.248,.024,.194).rotation.y=.4;
  rod(d,-.142,.491,-.032,-.117,.491,.148,.013);
  return;
 case 'nightMugRail':
  b(w,0,.203,0,.618,.406,.401);
  b(d,0,.423,0,.656,.043,.431);
  for(const x of [-.275,.275])b(w,x,.674,-.124,.049,.468,.06);
  b(w,0,.916,-.118,.614,.051,.243);
  for(const [x,c] of [[-.193,r],[0,bu],[.19,g]] as const){rod(q,x,.894,-.062,x,.789,.014,.022);
  o(c,x,.741,.028,.151,.154,.128);
  o(c,x+.062,.748,.031,.113,.095,.051);
  o(d,x,.82,.029,.113,.023,.09);};
  return;
 case 'nightMagazineReader':
  o(d,0,.065,0,.501,.13,.452);
  b(k,0,.453,0,.069,.838,.066);
  for(const h of [.285,.59]){o(w,0,h,0,.48,.039,.444);
  for(let i=0;i<4;i++){const q=i*Math.PI/2, c=[g,r,bu,y][i];
  b(c,.147*Math.sin(q),h+.101,.146*Math.cos(q),.171,.204,.044).rotation.y=q;
  b(p,.172*Math.sin(q),h+.135,.17*Math.cos(q),.07,.051,.015).rotation.y=q;}}o(y,0,.896,0,.144,.111,.124);
  return;
 case 'nightSharedBookRest':
  legs(w,.365,.285,.172);
  b(w,0,.397,0,.72,.068,.464);
  for(const x of [-.168,.168]){b(d,x,.493,-.064,.287,.285,.051).rotation.x=-.49;
  b(p,x,.529,-.013,.255,.193,.026).rotation.x=-.49;
  b(y,x,.485,.075,.277,.039,.085);
  for(const dx of [-.055,.053])b(r,x+dx,.54,.046,.081,.025,.017);};
  return;
 case 'nightSuitcaseSideTable':
  legs(k,.196,.206,.127);
  b(w,0,.268,0,.593,.159,.432);
  b(r,0,.438,0,.565,.226,.399);
  for(const x of [-.156,.156])b(y,x,.453,.21,.039,.181,.036);
  b(k,0,.461,.238,.179,.049,.055);
  b(w,0,.562,0,.61,.04,.433);
  o(bu,.123,.604,.096,.149,.044,.142);
  return;
 case 'nightCoatDebrisShelf':
  b(d,0,.055,0,.558,.11,.362);
  b(w,0,.553,-.15,.503,1.014,.055);
  b(w,0,1.075,-.07,.552,.05,.319);
  for(const x of [-.146,.146])rod(y,x,.886,-.123,x,.834,-.011,.031);
  b(bu,-.134,.597,-.054,.194,.394,.112).rotation.z=-.13;
  b(bu,-.225,.584,.017,.071,.304,.07).rotation.z=-.17;
  o(r,.131,1.117,.01,.233,.046,.199);
  o(d,.133,1.151,.01,.148,.067,.141);
  return;
 case 'nightChapterBench':
  legs(d,.125,.281,.147);
  b(d,0,.185,0,.668,.108,.411);
  b(w,0,.373,-.043,.668,.051,.326);
  o(g,0,.427,-.029,.632,.064,.31);
  for(const x of [-.255,.255])b(w,x,.267,-.032,.072,.197,.32);
  for(let i=0;i<6;i++)b([r,y,bu,p][i%4],-.159+i*.065,.278,.118,.051,.162,.117).rotation.z=(i===5?.23:0);
  return;
 case 'shoreStayLanaiSeat':
  legs(w,.223,.229,.158);
  o(w,0,.25,0,.572,.071,.407);
  o(p,0,.307,.021,.515,.076,.352);
  for(let i=-5;i<=5;i++){const x=i*.046;
  rod(w,x,.277,-.165,x,.713-Math.abs(i)*.028,-.261+Math.abs(i)*.012,.035);}for(const x of [-.274,.274]){rod(w,x,.304,.152,x,.451,-.145,.047);
  rod(g,x,.296,.144,x,.425,.139,.04);};
  return;
 case 'shoreStayScreenTable':
  o(g,0,.052,0,.453,.106,.376);
  b(w,0,.26,-.036,.399,.35,.287);
  o(w,0,.458,0,.551,.059,.432);
  o(p,-.104,.515,.044,.187,.071,.142);
  for(let i=-2;i<=2;i++)b(y,-.103+i*.034,.551,.057,.017,.016,.076).rotation.y=i*.25;
  b(g,.122,.493,-.071,.164,.018,.136).rotation.y=.25;
  return;
 case 'shoreStayTideSchedule':
  for(const x of [-.234,.234]){b(w,x,.059,0,.112,.117,.373);
  b(w,x,.453,-.066,.048,.787,.048);}b(bu,0,.701,-.072,.549,.341,.056);
  b(p,0,.704,-.033,.49,.288,.013);
  for(let i=0;i<5;i++)rod(bu,-.201+i*.081,.654+.057*Math.sin(i*.85),-.018,-.119+i*.081,.654+.057*Math.sin((i+1)*.85),-.018,.016);
  b(w,0,.55,.003,.576,.043,.112);
  b(r,.14,.81,-.017,.083,.036,.012);
  return;
 case 'shoreStayWetGearTray':
  b(bu,0,.056,0,.676,.111,.467);
  for(let i=-5;i<=5;i++)b(w,i*.053,.131,0,.04,.056,.392);
  for(const [x,c] of [[-.19,g],[.08,r]] as const){for(const dx of [-.047,.047]){o(c,x+dx,.174,.042,.079,.035,.2);
  rod(p,x+dx-.025,.183,.069,x+dx+.025,.22,.001,.024);}}b(w,0,.174,-.199,.674,.065,.063);
  return;
 case 'shoreStayWideWindowRail':
  legs(w,.17,.269,.172);
  b(w,0,.199,0,.734,.072,.455);
  o(bu,-.01,.28,.011,.685,.103,.41);
  b(g,-.304,.395,0,.064,.321,.448);
  b(g,.306,.39,0,.063,.313,.448);
  o(p,-.206,.405,-.041,.171,.223,.257).rotation.z=.45;
  b(w,0,.445,-.188,.654,.039,.083);
  return;
 case 'shoreStayBunkStepladder':
  for(const x of [-.206,.206])for(const z of [-.308,.307])b(w,x,.526,z,.052,1.05,.053);
  for(const h of [.217,.78]){b(w,0,h,0,.502,.07,.685);
  b(p,0,h+.066,0,.459,.079,.64);
  b(bu,0,h+.105,.111,.452,.065,.397);}for(const x of [.061,.234]) rod(d,x,.024,.397,x,.776,.337,.039);
  for(let i=0;i<6;i++) b(w,.147,.106+i*.11,.386-i*.009,.197,.035,.041);
  b(w,.202,.95,-.103,.045,.037,.427);
  return;
 case 'shoreStayRattanTray':
  for(const x of [-.247,.247])for(const z of [-.138,.138]){o(d,x,.078,z,.121,.153,.062);
  b(w,x,.367,z,.048,.581,.048);}b(w,0,.251,0,.625,.057,.38);
  b(w,0,.66,0,.653,.053,.439);
  for(const z of [-.203,.202])b(g,0,.715,z,.65,.061,.032);
  o(p,-.1,.714,.062,.221,.039,.173);
  o(y,-.09,.754,.072,.157,.062,.084).rotation.y=.4;
  o(p,.18,.752,.066,.112,.107,.114);
  o(r,.19,.818,.065,.09,.035,.086);
  return;
 case 'shoreStayKnotDrawer':
  b(w,0,.335,-.038,.623,.671,.392);
  b(g,0,.697,0,.65,.064,.443);
  for(let i=0;i<3;i++){const h=.134+i*.195;
  b(bu,0,h,.181,.584,.17,.071);
  for(const x of [-.114,.114])o(y,x,h+.017,.228,.073,.083,.033);
  for(let j=0;j<6;j++)o(p,-.091+j*.036,h-.012+Math.abs(j-2.5)*.013,.246,.052,.038,.036);}b(w,-.217,.742,-.071,.197,.028,.194);
  return;
 }
}
