/** Room furnishings for community care, family gatherings, and homes with small children. */
const item=(names:readonly[string,string,string],icon:string,coin:number,stand:0|1|2)=>({names,icon,coin,stand});
export const INDOOR_FURNITURE_WAVE_TWENTY_TWO_B={
 youthCheckInArch:item(['児童館のただいま札掛け','Youth center check-in arch','じどうかんの ただいまふだかけ'],'🏷️',114,0),
 youthQuietNest:item(['一人の時間の小さな布おこもり椅子','Quiet-time fabric nook','ひとりの じかんの ちいさな ぬのおこもりいす'],'🪑',147,1),
 youthGroupMatColumn:item(['みんなのマットをしばる柱台','Group mat tie-up column','みんなの マットを しばる はしらだい'],'🧺',116,2),
 youthFamilyPickupSlots:item(['お迎えカードの受け渡し棚','Pickup card handover slots','おむかえカードの うけわたしだな'],'✉️',119,0),
 youthBorrowingUmbrellaHooks:item(['借りたかさを返す半円掛け','Borrowed umbrella return rack','かりた かさを かえす はんえんかけ'],'☂️',126,1),
 youthLongScarfDividers:item(['長いマフラーを分ける掛け間仕切り','Long scarf divider rack','ながい マフラーを わける かけまじきり'],'🧣',123,2),
 youthThermosCradle:item(['水筒を倒さず置ける輪の棚','Thermos loop cradles','すいとうを たおさず おける わの たな'],'💧',107,0),
 youthRainBootSlope:item(['長ぐつの泥受け斜め棚','Angled rain boot draining rack','ながぐつの どろうけななめだな'],'🥾',110,1),
 youthVentedLostCubby:item(['忘れものの風通し小箱','Vented lost-item cubby','わすれものの かぜとおしこばこ'],'📦',124,2),
 youthPictureGrottoShelf:item(['絵本を選ぶ穴ぐら形の棚','Picture-book alcove shelf','えほんを えらぶ あなぐらがたの たな'],'📗',146,0),
 youthRoundFloorServings:item(['床座りで囲む四つの茶器台','Four-way floor tea station','ゆかずわりで かこむ よっつの ちゃきだい'],'🍵',131,1),
 youthArrivalSitRail:item(['保護者を待つ手すり付き腰かけ','Family wait bench with arm rail','ほごしゃを まつ てすりつきこしかけ'],'🪑',135,2),
 familyLeafDiningHalf:item(['半分だけ広がる集まり机','Half-open family gathering table','はんぶんだけ ひろがる あつまりづくえ'],'🪵',145,0),
 familyCushionShareRack:item(['座布団を手渡す片口棚','Side-open cushion sharing rack','ざぶとんを てわたす かたくちだな'],'🛋️',118,1),
 familyCoatSwingTree:item(['家族の上着が掛かる折り枝台','Folding branch family coat stand','かぞくの うわぎが かかる おりえだだい'],'🧥',128,2),
 familyPhotoSpinnerTripod:item(['親せき写真を回す三脚飾り','Family photo spinner tripod','しんせきしゃしんを まわす さんきゃくかざり'],'📷',136,0),
 familyHeirloomClothChest:item(['思い出の布を巻いてしまう長箱','Rolled heirloom cloth chest','おもいでの ぬのを まいて しまう ながばこ'],'🧶',127,1),
 familyOvershoeStepCup:item(['お客さまの室内ばき二段台','Two-tier guest slipper valet','おきゃくさまの しつないばき にだんだい'],'🥿',105,2),
 familyGiftBasketOverhang:item(['手みやげのかごを渡す片屋根棚','Canopied gift basket exchange shelf','てみやげの かごを わたす かたやねだな'],'🧺',123,0),
 familyStoveSitDishRest:item(['鍋敷きも分ける取り皿盆','Shared plate and trivet server','なべしきも わける とりざらぼん'],'🍽️',110,1),
 familyBirthdayCardLadder:item(['誕生日の便りを立てる手紙はしご','Birthday letter ladder','たんじょうびの たよりを たてる てがみはしご'],'🎂',118,2),
 familyMementoClockTray:item(['昔の時計と鍵を並べる低い記念台','Low keepsake clock tray','むかしの とけいと かぎを ならべる ひくい きねんだい'],'🕰️',130,0),
 familyDoubleBlanketSaddle:item(['ひざ掛け二枚の幅広渡し棚','Double lap blanket saddle rack','ひざかけ にまいの はばひろわたしだな'],'🧵',109,1),
 familyTeaVisitTrayStand:item(['来客のお茶をひと休みさせる茶盆台','Guest tea tray pedestal','らいきゃくの おちゃを ひとやすみさせる ちゃぼんだい'],'🫖',125,2),
 nurseryLateNightScreen:item(['夜のお世話を照らすやわらか仕切り','Soft night-care screen','よるの おせわを てらす やわらかしきり'],'🌙',143,0),
 nurseryClothStepChest:item(['おむつ布が取りやすい足つき箱','Raised folded diaper chest','おむつぬのが とりやすい あしつきばこ'],'🧺',118,1),
 nurseryBabyBathKneeler:item(['沐浴のひざ当てと浅い支え台','Baby wash kneeler and shallow cradle','もくよくの ひざあてと あさい ささえだい'],'🛁',132,2),
 nurseryBibsPinwheel:item(['よだれかけの扇型洗濯掛け','Fan bib airing stand','よだれかけの おうぎがたせんたくかけ'],'🍼',104,0),
 nurseryFeedingCornerWings:item(['授乳の時間を囲む折り板椅子','Winged feeding corner chair','じゅにゅうの じかんを かこむ おりいたいす'],'🪑',148,1),
 nurserySockSortingRamp:item(['小さなくつしたの傾斜整理箱','Sloping tiny sock sorter','ちいさな くつしたの けいしゃせいりばこ'],'🧦',101,2),
 nurseryChangingShelfWing:item(['お世話の布を脇に置ける着替え棚','Changing stand with linen wing','おせわの ぬのを わきに おける きがえだな'],'👶',145,0),
 nurseryCarryingSlingSplay:item(['抱っこひもを乾かす開き脚掛け','Splay-leg carrier airing frame','だっこひもを かわかす ひらきあしかけ'],'🧵',115,1),
 nurseryBottleTurnShelf:item(['哺乳びんを伏せる水切り島','Inverted feeding-bottle draining dock','ほにゅうびんを ふせる みずきりじま'],'🍼',107,2),
 nurseryBabyGateRest:item(['外したベビー柵をまとめて置く台','Folded baby gate corner rest','はずした ベビーさくを まとめて おくだい'],'🏠',128,0),
 nurseryGrowthPaperKeeper:item(['身長の紙テープを飾るのっぽ箱','Tall growth ribbon keepsake cabinet','しんちょうの かみテープを かざる のっぽばこ'],'📏',124,1),
 nurseryFamilyWipeCaddy:item(['家族のおしぼりをふたで分けるかご','Lidded family washcloth divider','かぞくの おしぼりを ふたで わける かご'],'🧽',98,2),
} as const;
export type IndoorFurnitureWaveTwentyTwoB=keyof typeof INDOOR_FURNITURE_WAVE_TWENTY_TWO_B;
export const isIndoorFurnitureWaveTwentyTwoB=(id:string):id is IndoorFurnitureWaveTwentyTwoB=>Object.hasOwn(INDOOR_FURNITURE_WAVE_TWENTY_TWO_B,id);
type Piece=(c:string,x:number,y:number,z:number,w:number,h:number,d:number)=>{rotation:{x:number;y:number;z:number}};
export function buildIndoorFurnitureWaveTwentyTwoB(id:IndoorFurnitureWaveTwentyTwoB,b:Piece,o:Piece){
 const oak='#9b735c',pine='#ccaa7d',dark='#576271',ivory='#f1e0bf',gray='#aeb8bb',glass='#9dbcc0';
 const teal='#7c9e94',peach='#d99881',moss='#91a479',mustard='#d5b47b',purple='#9186a4',brick='#ab716d';
 const colors=[teal,peach,moss,mustard] as const;
 const rod=(c:string,x:number,y:number,z:number,u:number,v:number,w:number,d:number)=>{
  const dx=u-x,dy=v-y,dz=w-z,len=Math.hypot(dx,dy,dz),m=b(c,(x+u)/2,(y+v)/2,(z+w)/2,d,len,d);
  m.rotation.z=-Math.asin(dx/len);m.rotation.x=Math.atan2(dz,dy);
 };
 const hoop=(c:string,x:number,y:number,z:number,rx:number,ry:number,d:number,flat=false,n=10)=>{
  const at=(i:number)=>{const a=i/n*Math.PI*2;return [x+Math.cos(a)*rx,y+(flat?0:Math.sin(a)*ry),z+(flat?Math.sin(a)*ry:0)] as const;};
  for(let i=0;i<n;i++){const [u,v,w]=at(i+1);rod(c,...at(i),u,v,w,d);}
 };
 const plinth=(c:string,w:number,d:number)=>b(c,0,.052,0,w,.102,d);
 const legs=(c:string,h:number,x:number,z:number)=>{for(const i of [-x,x])for(const j of [-z,z])b(c,i,h/2,j,.052,h,.052);};
 switch(id){
 case 'youthCheckInArch':
  plinth(oak,.579,.378);for(const s of [-1,1])rod(oak,s*.244,.097,-.091,s*.244,.826,-.09,.060);
  rod(pine,-.243,.826,-.09,-.139,1.072,-.092,.065);rod(pine,-.139,1.072,-.092,.140,1.073,-.092,.065);rod(pine,.140,1.073,-.092,.244,.825,-.092,.065);
  rod(teal,-.236,.667,-.041,.232,.667,-.041,.063);
  for(let i=0;i<4;i++){const x=-.169+i*.11;b(colors[i],x,.578,-.005,.083,.147-i*.014,.030).rotation.z=.16-i*.085;o(ivory,x,.628,.017,.027,.028,.013);}
  b(ivory,0,.929,-.075,.267,.065,.018);return;
 case 'youthQuietNest':
  o(oak,0,.073,-.023,.558,.143,.450);o(purple,0,.264,-.024,.592,.226,.51);
  for(let i=0;i<7;i++){const a=i*Math.PI/6,u=(i+1)*Math.PI/6;rod(teal,Math.cos(a)*.285,.398+Math.sin(a)*.466,-.159,Math.cos(u)*.285,.398+Math.sin(u)*.466,-.159,.088);}
  o(moss,0,.607,-.171,.543,.409,.113);
  b(ivory,-.180,.482,-.032,.137,.363,.028).rotation.z=-.29;
  o(peach,.089,.378,.088,.191,.102,.192);return;
 case 'youthGroupMatColumn':
  o(dark,0,.048,0,.538,.091,.478);rod(oak,.116,.096,-.075,.116,1.01,-.077,.067);
  for(let i=0;i<3;i++){const x=-.174+i*.132,y=.328+i*.070;o(colors[i],x,y,.032,.122,.526-i*.026,.130).rotation.z=.27-i*.14;
   hoop(ivory,x,y-.119,.030,.070,.070,.015,true,7);}
  rod(pine,-.141,.775,-.073,.240,.775,-.073,.048);return;
 case 'youthFamilyPickupSlots':
  legs(oak,.267,.229,.130);b(pine,0,.354,-.011,.638,.156,.376);
  b(teal,0,.652,-.078,.583,.464,.162);
  for(let i=0;i<4;i++){const x=-.213+i*.14;
   b(dark,x,.631,.010,.104,.101,.022);b(ivory,x-.005,.666,.033,.067,.081,.029).rotation.z=.17-i*.09;
   b(colors[i],x,.511,.011,.105,.036,.029);}
  return;
 case 'youthBorrowingUmbrellaHooks':
  o(oak,0,.061,.0,.58,.113,.462);rod(oak,-.188,.105,-.039,-.190,.949,-.042,.055);rod(oak,.188,.105,-.039,.190,.949,-.041,.055);
  for(let i=0;i<6;i++){const a=i*Math.PI/6,u=(i+1)*Math.PI/6;rod(gray,.206*Math.cos(a),.832,.172*Math.sin(a),.206*Math.cos(u),.832,.172*Math.sin(u),.035);}
  for(const [i,x] of [-.127,.018,.147].entries()){const z=(i===1?.107:.031);
   o(colors[i],x,.336,z,.096,.491,.083).rotation.z=(i-1)*.19;
   rod(dark,x,.554,z,x,.754+i*.016,z,.025);o(oak,x+.027,.754+i*.016,z,.073,.051,.032);}
  return;
 case 'youthLongScarfDividers':
  for(const s of [-1,1]){b(oak,s*.246,.057,0,.121,.108,.354);rod(oak,s*.24,.104,-.096,s*.24,1.05,-.108,.053);}
  rod(mustard,-.239,1.003,-.105,.240,1.003,-.104,.044);
  for(let i=0;i<4;i++){const x=-.174+i*.117,y=.694-i*.067;
   b(colors[i],x,y,-.067,.089,.546-i*.046,.052).rotation.z=.13-i*.092;
   b(ivory,x-.011,y-.23+i*.021,-.033,.068,.028,.024);}
  return;
 case 'youthThermosCradle':
  plinth(oak,.608,.429);rod(oak,-.238,.095,-.107,-.238,.595,-.107,.062);rod(oak,.238,.095,-.108,.238,.595,-.108,.062);
  rod(pine,-.239,.612,-.109,.239,.612,-.108,.044);
  for(let i=0;i<3;i++){const x=-.159+i*.158,z=.021+Math.abs(i-1)*.052;
   hoop(gray,x,.452-i*.046,z,.073,.068,.022,true,8);
   o(colors[i],x,.286+i*.026,z,.104,.312+i*.052,.109);o(ivory,x,.458+i*.049,z,.087,.054,.081);}
  return;
 case 'youthRainBootSlope':
  b(dark,0,.055,0,.659,.108,.473);
  b(pine,0,.245,-.07,.595,.057,.376).rotation.x=-.29;rod(oak,-.259,.302,-.203,.260,.301,-.200,.056);
  for(let i=0;i<4;i++){const x=-.201+i*.127,z=i%2?-.018:.067;
   o(colors[i],x,.314,z,.089,.108,.152).rotation.y=.143-i*.093;
   o(colors[i],x,.394,z-.056,.087,.151,.085);o(dark,x,.472,z-.056,.067,.022,.070);}
  return;
 case 'youthVentedLostCubby':
  plinth(oak,.559,.370);
  for(const s of [-1,1])b(teal,s*.245,.426,-.078,.061,.69,.284);
  b(pine,0,.767,-.065,.551,.051,.322);b(oak,0,.282,-.035,.446,.049,.257);
  for(let i=0;i<4;i++)rod(oak,-.168+i*.112,.412,-.010,-.168+i*.112,.741,-.011,.035);
  o(purple,-.089,.352,.035,.172,.121,.135);b(ivory,.102,.361,.044,.141,.116,.093).rotation.z=.22;
  return;
 case 'youthPictureGrottoShelf':
  b(oak,0,.062,-.028,.634,.124,.405);b(moss,0,.444,-.128,.573,.631,.074);
  for(const s of [-1,1]){b(oak,s*.253,.349,-.010,.055,.51,.319);rod(oak,s*.257,.558,-.047,s*.179,.802,-.060,.063);}
  rod(oak,-.179,.802,-.060,0,.902,-.060,.064);rod(oak,0,.902,-.060,.179,.802,-.060,.064);
  b(pine,0,.284,.015,.484,.045,.288);
  for(let i=0;i<4;i++){const x=-.143+i*.092;b(colors[i],x,.422,-.017,.074,.221+i*.016,.083).rotation.z=.21-i*.10;b(ivory,x,.411,.029,.049,.138,.014);}
  return;
 case 'youthRoundFloorServings':
  o(oak,0,.068,0,.626,.136,.593);o(pine,0,.153,0,.586,.052,.565);
  for(const [i,point] of [[-.179,-.071],[.101,-.146],[.161,.084],[-.098,.15]].entries()){
   const [x,z]=point;o(colors[i],x,.184,z,.151,.032,.144);o(ivory,x,.216,z,.067,.069,.071);o(dark,x,.253,z,.051,.012,.052);
  }return;
 case 'youthArrivalSitRail':
  legs(oak,.257,.231,.117);b(pine,0,.272,0,.644,.057,.382);o(teal,-.023,.314,.068,.541,.075,.244);
  for(const s of [-1,1]){rod(oak,s*.267,.281,-.136,s*.266,.795,-.144,.049);rod(oak,s*.266,.317,.158,s*.264,.539,.127,.049);
   rod(oak,s*.264,.539,.127,s*.266,.548,-.144,.049);}
  rod(oak,-.267,.752,-.144,.267,.752,-.144,.050);b(moss,-.071,.622,-.121,.271,.107,.037);return;
 case 'familyLeafDiningHalf':
  legs(oak,.45,.156,.125);b(pine,-.088,.470,-.033,.452,.064,.495);
  const slab=o(pine,.214,.471,-.044,.273,.062,.488);slab.rotation.y=.028;
  b(oak,.126,.43,-.04,.053,.036,.439);
  rod(oak,.128,.44,-.172,.238,.186,-.171,.036);
  rod(oak,.128,.44,.106,.238,.186,.108,.036);b(moss,-.092,.509,-.037,.269,.016,.16);return;
 case 'familyCushionShareRack':
  b(oak,0,.065,-.039,.595,.121,.405);
  b(teal,-.257,.410,-.041,.065,.618,.343);b(pine,0,.715,-.041,.577,.059,.371);
  b(oak,.186,.659,-.187,.157,.028,.048);
  for(let i=0;i<4;i++)o(colors[i],-.047+i*.031,.205+i*.118,-.017,.393-i*.043,.116,.252).rotation.x=.274-i*.094;
  rod(oak,-.225,.355,-.206,.246,.355,-.203,.041);return;
 case 'familyCoatSwingTree':
  o(oak,0,.053,0,.452,.102,.420);rod(oak,-.041,.103,-.073,-.041,1.093,-.073,.072);
  for(const [i,x] of [-.239,.238,-.173,.175].entries()){
   const y=.492+i*.164;rod(pine,-.042,y-.15,-.073,x,y,-.054,.045);o(ivory,x,y,-.054,.055,.062,.054);
   const cloth=b(colors[i],x*.81,y-.114,-.032,.091,.25-i*.023,.043);cloth.rotation.z=x*.86;
  }
  o(mustard,-.028,1.109,-.077,.09,.081,.085);return;
 case 'familyPhotoSpinnerTripod':
  for(const [x,z] of [[-.247,.112],[.25,.106],[0,-.238]])rod(oak,x,.032,z,0,.644,-.051,.065);
  rod(dark,0,.577,-.049,0,.999,-.049,.061);
  for(const [i,y] of [.62,.755,.904].entries()){const x=(i-1)*.108;rod(mustard,-.062,y,-.049,x,y,.045,.026);
   b(colors[i],x,y,.063,.168+i*.022,.124,.033).rotation.y=(i-1)*.32;b(ivory,x,y,.085,.119+i*.018,.084,.018).rotation.y=(i-1)*.32;}
  o(mustard,0,1.019,-.047,.081,.071,.073);return;
 case 'familyHeirloomClothChest':
  b(oak,0,.113,-.022,.639,.221,.424);b(pine,0,.242,-.203,.615,.110,.057);
  b(teal,0,.367,-.154,.621,.223,.059).rotation.x=-.28;
  for(let i=0;i<4;i++){const x=-.198+i*.130;
   o(colors[i],x,.256,-.019,.106,.087,.322-i*.024).rotation.y=.115-i*.078;
   o(ivory,x,.258,.121-i*.014,.071,.057,.035);}
  b(mustard,0,.217,.199,.107,.051,.024);return;
 case 'familyOvershoeStepCup':
  b(oak,0,.119,-.013,.625,.224,.439);
  b(pine,-.127,.311,-.087,.335,.158,.227);b(dark,.120,.213,.068,.309,.077,.267);
  for(const [i,x] of [-.214,-.103,.061,.163].entries()){
   const y=i<2?.408:.277,z=i<2?-.044:.104;
   o(colors[i],x,y,z,.083,.051,.137).rotation.y=.14-i*.084;
   o(ivory,x,y+.016,z-.025,.066,.031,.066);
  }return;
 case 'familyGiftBasketOverhang':
  b(oak,0,.062,-.045,.548,.114,.359);
  for(const x of [-.226,.226])rod(oak,x,.098,-.128,x,.948,-.134,.052);
  b(teal,0,.926,-.012,.612,.057,.313).rotation.x=.20;b(pine,0,.504,.038,.56,.071,.342);
  o(oak,-.139,.621,.086,.195,.166,.201);hoop(mustard,-.137,.689,.082,.084,.102,.021,false,8);
  o(moss,.135,.600,.068,.174,.131,.160);b(ivory,.127,.675,.070,.104,.043,.112).rotation.y=.25;return;
 case 'familyStoveSitDishRest':
  b(oak,0,.072,0,.629,.136,.483);
  b(moss,0,.151,0,.585,.038,.435);
  for(let i=0;i<3;i++){o(ivory,-.134,.197+i*.032,.02,.239-i*.018,.039,.21-i*.013);}
  for(let i=0;i<5;i++)rod(mustard,.077+i*.035,.199,-.126,.080+i*.035,.199,.141,.027);
  rod(oak,-.22,.182,.184,.246,.182,.189,.041);o(teal,.169,.232,-.102,.117,.058,.099);return;
 case 'familyBirthdayCardLadder':
  plinth(oak,.447,.387);rod(oak,-.181,.104,.093,-.176,1.091,-.144,.057);
  rod(oak,.181,.104,.093,.176,1.091,-.144,.057);
  for(let i=0;i<4;i++){const y=.281+i*.193,z=.048-i*.043;
   rod(pine,-.179,y,z,.179,y,z,.039);
   b(colors[i],-.078+i*.046,y+.09,z+.013,.130,.139,.027).rotation.z=.17-i*.112;
   o(ivory,-.059+i*.044,y+.097,z+.033,.034,.025,.017);
  }return;
 case 'familyMementoClockTray':
  plinth(oak,.610,.445);b(teal,0,.114,-.027,.582,.033,.37);
  o(oak,-.129,.275,-.029,.206,.307,.162);o(ivory,-.130,.302,.057,.157,.174,.029);
  rod(dark,-.131,.304,.076,-.130,.358,.076,.017);rod(dark,-.131,.304,.079,-.088,.293,.079,.015);
  hoop(mustard,.105,.161,.083,.044,.037,.024,true,8);rod(mustard,.12,.163,.049,.211,.167,-.029,.023);
  b(mustard,.208,.169,-.008,.052,.014,.025);b(pine,0,.164,.179,.575,.034,.028);return;
 case 'familyDoubleBlanketSaddle':
  plinth(oak,.627,.393);
  for(const s of [-1,1]){rod(oak,s*.255,.107,.144,s*.228,.651,.033,.061);rod(oak,s*.255,.107,-.133,s*.228,.651,.033,.061);}
  rod(pine,-.249,.668,.031,.248,.668,.033,.055);
  for(const [x,c,accent] of [[-.106,purple,peach],[.104,moss,ivory]] as const){
   b(c,x,.485,.110,.157,.360,.057).rotation.x=.174;b(c,x,.553,-.038,.156,.213,.043).rotation.x=-.18;
   b(accent,x,.376,.126,.151,.037,.021);
  }return;
 case 'familyTeaVisitTrayStand':
  o(oak,0,.063,-.009,.444,.118,.392);rod(oak,-.034,.104,-.067,-.075,.591,-.062,.082);
  const top=o(pine,.054,.603,.038,.425,.056,.330);top.rotation.y=-.28;
  hoop(teal,.055,.643,.038,.195,.150,.026,true,10);
  o(ivory,-.005,.720,.024,.150,.142,.144);o(mustard,-.007,.807,.024,.057,.035,.061);
  rod(ivory,.050,.721,.023,.118,.776,.037,.037);o(glass,.146,.688,.095,.067,.075,.070);return;
 case 'nurseryLateNightScreen':
  for(const s of [-1,1]){
   b(oak,s*.227,.055,-.029,.114,.106,.397);
   rod(pine,s*.241,.100,-.081,s*.241,1.078,-.087,.056);
  }
  b(teal,-.122,.587,-.075,.231,.760,.050).rotation.y=-.30;
  b(moss,.112,.535,-.068,.221,.673,.049).rotation.y=.27;
  hoop(ivory,-.104,.68,-.024,.063,.084,.026,false,9);
  o(mustard,.145,.782,.017,.104,.154,.090);rod(oak,.152,.852,-.042,.150,.983,-.089,.026);return;
 case 'nurseryClothStepChest':
  legs(oak,.142,.246,.133);b(pine,0,.360,-.019,.602,.463,.360);
  b(teal,0,.555,.160,.524,.163,.042).rotation.x=-.48;
  for(let i=0;i<4;i++)b([ivory,moss,peach,purple][i],-.062+i*.032,.585+i*.038,.047-i*.026,.365-i*.04,.061,.205).rotation.y=.11-i*.067;
  b(dark,0,.384,.169,.426,.085,.032);o(mustard,.126,.387,.200,.062,.032,.034);return;
 case 'nurseryBabyBathKneeler':
  b(pine,0,.075,-.024,.622,.151,.440);
  for(const x of [-.188,.187])b(oak,x,.256,-.036,.133,.254,.330).rotation.x=.095;
  o(glass,0,.411,-.035,.500,.227,.306);
  o(ivory,0,.488,-.041,.420,.068,.249);
  o(mustard,-.060,.152,.168,.334,.073,.206);b(teal,-.063,.175,.197,.225,.040,.082);
  rod(oak,-.227,.413,-.178,.228,.416,-.176,.041);return;
 case 'nurseryBibsPinwheel':
  o(oak,0,.059,-.013,.484,.118,.423);rod(oak,0,.095,-.076,0,.949,-.076,.061);
  for(let i=0;i<5;i++){
   const a=(i+.2)*Math.PI/4.9,x=Math.cos(a),y=Math.sin(a);
   rod(pine,0,.540,-.063,.284*x,.540+y*.329,-.065,.029);
   o(colors[i%4],.187*x,.51+y*.213,-.025,.086,.121,.050).rotation.z=a;
   o(ivory,.194*x,.521+y*.198,.004,.042,.05,.016);
  }
  o(mustard,0,.546,-.057,.093,.085,.078);return;
 case 'nurseryFeedingCornerWings':
  b(oak,0,.069,-.024,.529,.131,.419);o(teal,-.020,.332,-.005,.487,.114,.380);
  o(purple,-.028,.596,-.139,.465,.633,.145).rotation.x=-.142;
  for(const s of [-1,1]){
   const wing=b(peach,s*.254,.499,-.057,.102,.416,.291);wing.rotation.z=s*.20;
   rod(oak,s*.198,.084,-.108,s*.233,.374,.137,.062);
  }
  o(ivory,.078,.437,.027,.323,.122,.232).rotation.z=-.118;return;
 case 'nurserySockSortingRamp':
  b(oak,0,.062,-.023,.544,.121,.399);
  b(pine,0,.270,-.041,.508,.052,.387).rotation.x=.30;
  for(const x of [-.238,0,.237])b(teal,x,.293,-.055,.034,.108,.373).rotation.x=.30;
  for(const [i,x] of [-.147,-.052,.071,.161].entries()){
   o(colors[i],x,.326,.072-i*.060,.076,.072,.111).rotation.y=.279-i*.114;
   b(ivory,x,.374-i*.008,.044-i*.055,.061,.021,.046).rotation.y=.279-i*.114;
  }
  rod(mustard,-.210,.245,.144,.214,.246,.144,.044);return;
 case 'nurseryChangingShelfWing':
  legs(oak,.514,.229,.126);
  b(pine,-.071,.544,-.041,.465,.073,.383);o(ivory,-.078,.606,-.04,.413,.076,.324);
  b(teal,.236,.514,.041,.182,.061,.309);rod(oak,.163,.491,-.091,.249,.273,-.087,.051);
  for(let i=0;i<3;i++)b(colors[i],.225,.575+i*.036,.08,.151,.038,.138-i*.015).rotation.y=.14-i*.10;
  b(pine,-.04,.277,-.067,.382,.053,.244);return;
 case 'nurseryCarryingSlingSplay':
  for(const s of [-1,1]){
   rod(oak,s*.281,.036,.18,s*.212,.95,-.028,.058);rod(oak,s*.281,.036,-.177,s*.212,.95,-.029,.058);
  }
  rod(pine,-.246,.953,-.027,.245,.953,-.027,.056);
  rod(teal,-.166,.907,-.023,-.118,.548,.057,.047);rod(teal,.159,.907,-.023,.116,.530,.056,.047);
  o(brick,-.013,.519,.059,.282,.242,.168).rotation.z=.17; b(ivory,.005,.551,.146,.130,.088,.029).rotation.z=.17;
  rod(oak,-.237,.328,-.087,.237,.328,-.087,.042);return;
 case 'nurseryBottleTurnShelf':
  b(oak,0,.087,-.020,.573,.162,.440);b(glass,0,.177,-.016,.531,.035,.394);
  for(const [i,x] of [-.175,-.049,.080,.191].entries()){
   const z=i%2?-.056:.041;rod(pine,x,.187,z,x,.340+i*.024,z,.023);
   o(colors[i],x,.354+i*.017,z,.080,.159+i*.028,.079).rotation.z=.10-i*.086;
   o(ivory,x,.276+i*.008,z,.054,.049,.050);}
  rod(teal,-.248,.160,.149,.246,.160,.149,.028);return;
 case 'nurseryBabyGateRest':
  plinth(oak,.567,.406);b(pine,0,.210,-.053,.507,.238,.268);
  for(const [z,angle,c] of [[-.111,-.24,teal],[.081,.24,peach]] as const){
   const leanX=(x:number)=>x*Math.cos(angle), end=(x:number,y:number)=>[leanX(x),y,z+x*Math.sin(angle)] as const;
   for(const x of [-.191,-.093,0,.093,.191]){
    const [u,v,w]=end(x,.804);rod(c,...end(x,.303),u,v,w,.030);
   }
   for(const y of [.341,.784]){const [u,v,w]=end(.215,y);rod(oak,...end(-.213,y),u,v,w,.042);}
  }
  o(mustard,.205,.731,-.023,.056,.055,.037);return;
 case 'nurseryGrowthPaperKeeper':
  plinth(pine,.493,.315);
  b(oak,-.034,.589,-.076,.394,1.025,.209);b(teal,.003,1.120,-.063,.435,.058,.251);
  b(ivory,-.085,.607,.040,.066,.854,.023);
  for(let i=0;i<10;i++)b(dark,-.076,.215+i*.074,.057,i%3===0?.062:.035,.013,.014);
  o(mustard,.097,.648,.055,.078,.084,.034);b(peach,.076,.388,.057,.100,.109,.024).rotation.z=.25;return;
 case 'nurseryFamilyWipeCaddy':
  b(oak,0,.067,-.014,.524,.132,.395);b(pine,0,.187,-.021,.501,.109,.376);
  for(const [x,y,z,w,c] of [[-.117,.275,.043,.227,peach],[.120,.286,-.076,.204,moss]] as const){
   const lid=b(c,x,y,z,w,.061,.239);lid.rotation.x=x*.85;
   o(ivory,x,y+.054,z,.065,.049,.058);
  }
  for(let i=0;i<6;i++)b(dark,-.184+i*.072,.152,.173,.023,.068,.018);
  return;
 }
}
