/** Original furniture for traditional shops, shared music rooms, and indoor picnic preparations. */
const item=(names:readonly[string,string,string],icon:string,coin:number,stand:0|1|2)=>({names,icon,coin,stand});
export const INDOOR_FURNITURE_WAVE_TWENTY_THREE_B={
 oldShopDangoTrayOven:item(['団子盆を差す和菓子棚','Traditional confection tray dresser','だんごぼんを さす わがしだな'],'🍡',125,0),
 oldShopTeaSampleTray:item(['お茶の香りを比べる浅盆台','Loose tea tasting tray stand','おちゃの かおりを くらべる あさぼんだい'],'🍵',112,1),
 oldShopWoodenClogPeg:item(['下駄の鼻緒を見せる傾き掛け','Clog-and-strap display rack','げたの はなおを みせる かたむきかけ'],'🩴',114,2),
 oldShopDryNoriBox:item(['海苔を湿気から守る引き戸箱','Sliding seaweed dry box','のりを しっけから まもる ひきどばこ'],'🍙',121,0),
 oldShopBeanScoopRail:item(['豆をすくう枡のつり棚','Bean scoop hanging shelf','まめを すくう ますの つりだな'],'🫘',108,1),
 oldShopWoodStampFrame:item(['屋号の木判を返す斜め台','Old shop seal rest','やごうの きはんを かえす ななめだい'],'🔴',103,2),
 oldShopDryingUmbrellaSpindle:item(['和傘を広げず乾かす軸台','Folded paper umbrella drying spindle','わがさを ひろげず かわかす じくだい'],'🌂',135,0),
 oldShopPicklePressStoop:item(['漬物壺を並べる低い桶台','Low pickling crock platform','つけものつぼを ならべる ひくい おけだい'],'🏺',123,1),
 oldShopBentoTieClasp:item(['折り箱を結ぶひも留め棚','Gift box tying clasp shelf','おりばこを むすぶ ひもどめだな'],'📦',116,2),
 oldShopFestivalLanternHalfCrate:item(['ちょうちんを休ませる半枠台','Paper lantern half-crate stand','ちょうちんを やすませる はんわくだい'],'🏮',140,0),
 oldShopAbacusDrawerDesk:item(['そろばんの引き出し勘定台','Drawer counter with display abacus','そろばんの ひきだし かんじょうだい'],'🧮',142,1),
 oldShopWashiDryLeaves:item(['和紙を一枚ずつ乾かす羽根棚','Washi drying wing rack','わしを いちまいずつ かわかす はねだな'],'📜',129,2),
 rehearsalTunedChairHooks:item(['合奏いすを立てる脚掛け','Ensemble chair leg rack','がっそういすを たてる あしかけ'],'🪑',128,0),
 rehearsalSheetClipPost:item(['楽譜を人数分はさむ柱台','Ensemble score clip post','がくふを にんずうぶん はさむ はしらだい'],'📄',110,1),
 rehearsalInstrumentCaseWall:item(['楽器ケースを守る布張り間仕切り','Padded case-room divider','がっきケースを まもる ぬのばりまじきり'],'🎼',145,2),
 rehearsalPracticeSlipTabs:item(['練習順札のスライド受け','Rehearsal turn slip panel','れんしゅうじゅんふだの スライドうけ'],'🗂️',105,0),
 rehearsalEarRestNiche:item(['耳を休める片側ついたて椅子','Quiet recess side-screen chair','みみを やすめる かたがわついたていす'],'🛋️',146,1),
 rehearsalFeltMuteDocks:item(['弱音器を形別に置くフェルト棚','Felt-lined mute organizer','じゃくおんきを かたちべつに おく フェルトだな'],'🧶',114,2),
 rehearsalCableMinderHub:item(['ケーブルを丸めて掛ける糸巻き棚','Rehearsal cable spool rack','ケーブルを まるめて かける いとまきだな'],'🪢',121,0),
 rehearsalDuetSeatSpine:item(['二重奏で背を合わせる腰かけ','Back-to-back duet seats','にじゅうそうで せを あわせる こしかけ'],'🪑',141,1),
 rehearsalPassNoteRamp:item(['合奏の覚え書きを隣へ渡す斜め棚','Pass-along rehearsal notes shelf','がっそうの おぼえがきを となりへ わたす ななめだな'],'✉️',107,2),
 rehearsalPracticeTimerCubby:item(['練習の区切りを見る砂時計棚','Practice hourglass cubby','れんしゅうの くぎりを みる すなどけいだな'],'⌛',122,0),
 rehearsalCurtainTiesNest:item(['吸音カーテンの房を休める掛け台','Acoustic curtain tieback stand','きゅうおんカーテンの ふさを やすめる かけだい'],'🎀',124,1),
 rehearsalGuestSlopedBags:item(['合奏見学の荷物を寄せる傾斜棚','Ensemble visitors’ sloped bag stand','がっそうけんがくの にもつを よせる けいしゃだな'],'👜',123,2),
 picnicIndoorBasketCheck:item(['ピクニックの忘れ物を防ぐかご見台','Picnic basket packing check stand','ピクニックの わすれものを ふせぐ かごみだい'],'🧺',120,0),
 picnicColdPackCradle:item(['保冷剤を曲げず並べる台','Picnic cold-pack alignment tray','ほれいざいを まげず ならべる だい'],'🧊',105,1),
 picnicFoldedBlanketCubby:item(['敷物を折って差す扇形箱','Fan-fold picnic blanket cubby','しきものを おって さす おうぎがたばこ'],'🧺',123,2),
 picnicPlateTeaDivider:item(['軽い皿と茶器を分ける袋台','Plate and cup packing divider','かるい さらと ちゃきを わける ふくろだい'],'🍽️',115,0),
 picnicSnackPortionRise:item(['おやつを人数分に分ける階段盆','Tiered picnic snack portions tray','おやつを にんずうぶんに わける かいだんぼん'],'🍪',117,1),
 picnicCapSunscreenPost:item(['帽子と日よけの玄関支度台','Sun hats and sunscreen door post','ぼうしと ひよけの げんかんしたくだい'],'👒',132,2),
 picnicFoldCupDripTube:item(['折り畳みコップのしずく受け','Foldable cup drain rack','おりたたみコップの しずくうけ'],'🥤',101,0),
 picnicTiedClothBasketWing:item(['風呂敷を結びやすく広げる支え台','Picnic furoshiki tying wing support','ふろしきを むすびやすく ひろげる ささえだい'],'🪢',125,1),
 picnicRouteTagShelf:item(['お出かけ先の札を並べる出発棚','Picnic route label departure shelf','おでかけさきの ふだを ならべる しゅっぱつだな'],'🗺️',111,2),
 picnicCompartmentStackFoot:item(['食器を重ねた箱をしばる足掛け台','Stacked picnic box strapping stand','しょっきを かさねた はこを しばる あしかけだい'],'🍱',135,0),
 picnicWickerLidSeat:item(['編みかごのふたを選ぶ玄関腰かけ','Wicker-lid picnic entry seat','あみかごの ふたを えらぶ げんかんこしかけ'],'🪑',129,1),
 picnicCleanupCarrySlots:item(['帰宅後の洗い物を分ける仕切り盆','Picnic return wash-up sorter','きたくごの あらいものを わける しきりぼん'],'🧽',110,2),
} as const;
export type IndoorFurnitureWaveTwentyThreeB=keyof typeof INDOOR_FURNITURE_WAVE_TWENTY_THREE_B;
export const isIndoorFurnitureWaveTwentyThreeB=(id:string):id is IndoorFurnitureWaveTwentyThreeB=>Object.hasOwn(INDOOR_FURNITURE_WAVE_TWENTY_THREE_B,id);
type Piece=(c:string,x:number,y:number,z:number,w:number,h:number,d:number)=>{rotation:{x:number;y:number;z:number}};
export function buildIndoorFurnitureWaveTwentyThreeB(id:IndoorFurnitureWaveTwentyThreeB,b:Piece,o:Piece){
 const wood='#9a6d4d',oak='#cb9c6c',ink='#535d68',ivory='#efdcbb',bronze='#c6a264',white='#efead8';
 const aqua='#729e98',red='#a96567',grass='#85966c',gold='#d1b079',blue='#788fae',plum='#92799e';
 const palette=[aqua,red,grass,gold] as const;
 const rod=(c:string,x:number,y:number,z:number,u:number,v:number,w:number,d:number)=>{
  const dx=u-x,dy=v-y,dz=w-z,len=Math.hypot(dx,dy,dz),m=b(c,(x+u)/2,(y+v)/2,(z+w)/2,d,len,d);
  m.rotation.z=-Math.asin(dx/len);m.rotation.x=Math.atan2(dz,dy);
 };
 const hoop=(c:string,x:number,y:number,z:number,rx:number,ry:number,d:number,plane:'xy'|'xz'|'yz'='xy',n=10)=>{
  const at=(i:number)=>{const a=i/n*Math.PI*2;return [x+(plane==='yz'?0:Math.cos(a)*rx),y+(plane==='xz'?0:Math.sin(a)*ry),z+(plane==='xz'?Math.sin(a)*ry:plane==='yz'?Math.cos(a)*rx:0)] as const;};
  for(let i=0;i<n;i++){const [u,v,w]=at(i+1);rod(c,...at(i),u,v,w,d);}
 };
 const base=(c:string,w:number,d:number)=>b(c,0,.047,0,w,.092,d);
 const feet=(c:string,h:number,x:number,z:number)=>{for(const i of [-x,x])for(const j of [-z,z])b(c,i,h/2,j,.051,h,.051);};
 switch(id){
 case 'oldShopDangoTrayOven':
  base(wood,.63,.439);
  for(const x of [-.283,.282])b(wood,x,.333,-.052,.049,.493,.353);
  b(oak,0,.595,-.057,.612,.054,.371);
  for(let i=0;i<3;i++){const y=.186+i*.158,z=.028-(i%2)*.070;b(oak,0,y,z,.483,.039,.282);
   rod(bronze,-.154,y+.048,z+.038,.165,y+.048,z+.037,.020);
   for(let j=0;j<3;j++)o(i===1?grass:ivory,-.087+j*.086,y+.058,z+.038,.069,.062,.068);}
  return;
 case 'oldShopTeaSampleTray':
  feet(wood,.249,.209,.132);b(oak,0,.264,-.018,.604,.056,.353);
  for(const [i,x] of [-.19,-.02,.164].entries()){
   const z=.071-i*.096;o(palette[i],x,.309,z,.174,.053,.142);o(bronze,x,.342,z,.132,.026,.105);
   for(let j=0;j<3;j++)b(grass,x-.04+j*.04,.361,z,.032,.014,.045).rotation.y=j*.73;}
  rod(ivory,-.19,.308,.15,.205,.307,.132,.024);return;
 case 'oldShopWoodenClogPeg':
  base(wood,.58,.382);
  for(const x of [-.229,.228])rod(oak,x,.094,.116,x,.826,-.120,.050);
  for(let i=0;i<3;i++){const y=.272+i*.203,z=.059-i*.056;
   rod(wood,-.227,y,z,.227,y,z,.044);
   for(const x of [-.09,.081]){const sole=b(oak,x,y+.083,z+.03,.104,.177,.050);sole.rotation.x=-.28;
    rod(palette[i],x-.044,y+.089,z+.058,x,y+.136,z+.074,.021);
    rod(palette[i],x+.045,y+.089,z+.057,x,y+.136,z+.074,.021);}
  }return;
 case 'oldShopDryNoriBox':
  b(wood,0,.272,-.025,.576,.535,.435);b(oak,0,.557,-.025,.612,.061,.448);
  b(ink,-.102,.291,.198,.311,.316,.034);
  for(let i=0;i<4;i++)b(grass,.138+i*.028,.323-i*.040,.183,.114,.058,.027).rotation.z=.08;
  rod(bronze,-.004,.183,.226,-.004,.376,.227,.025);
  b(ivory,-.153,.327,.223,.122,.098,.018);b(oak,0,.086,.202,.538,.048,.045);return;
 case 'oldShopBeanScoopRail':
  base(wood,.53,.389);rod(wood,-.191,.088,-.08,-.193,.871,-.088,.060);
  rod(wood,.191,.089,-.08,.193,.871,-.088,.060);rod(oak,-.193,.799,-.084,.194,.799,-.084,.042);
  for(let i=0;i<3;i++){const x=-.136+i*.133,y=.571-i*.019;
   rod(bronze,x,.795,-.083,x,y,.014,.024);b(oak,x,y-.04,.055,.104,.096,.125).rotation.y=.20-i*.18;
   for(let j=0;j<2;j++)o(palette[i],x-.022+j*.044,y+.018,.079,.033,.024,.033);}
  return;
 case 'oldShopWoodStampFrame':
  base(oak,.508,.37);
  b(wood,-.185,.251,-.062,.071,.298,.272);b(wood,.185,.251,-.06,.071,.298,.272);
  b(red,0,.344,-.066,.365,.057,.277).rotation.x=-.239;
  b(ivory,-.072,.384,.016,.182,.035,.151).rotation.y=-.19;
  o(ink,.137,.403,-.068,.093,.098,.105).rotation.z=.225;
  b(bronze,.136,.454,-.058,.081,.027,.076);return;
 case 'oldShopDryingUmbrellaSpindle':
  o(wood,0,.067,-.03,.531,.129,.466);rod(wood,0,.113,-.079,0,1.061,-.079,.065);
  hoop(bronze,0,.754,-.040,.228,.137,.025,'xz',11);
  for(const [i,x] of [-.165,.001,.165].entries()){
   const z=(i===1?.079:-.032);const wrap=o(palette[i],x,.43,z,.099,.453+i*.034,.11);wrap.rotation.z=.19-i*.18;
   rod(ink,x,.659,z,x+.035,.867-i*.057,z,.024);o(bronze,x+.051,.864-i*.057,z,.066,.045,.044);}
  o(oak,0,1.07,-.078,.08,.074,.082);return;
 case 'oldShopPicklePressStoop':
  base(wood,.652,.447);b(oak,0,.125,0,.627,.057,.403);
  for(const [x,z,y,c] of [[-.154,-.03,.302,red],[.146,.066,.242,blue]] as const){
   o(c,x,y,z,.231,y*.94,.211);o(oak,x,y*1.47,z,.205,.044,.196);
   rod(bronze,x-.070,y*1.53,z,x+.071,y*1.53,z,.029);o(ink,x,y*1.61,z,.102,.062,.077);}
  return;
 case 'oldShopBentoTieClasp':
  feet(wood,.245,.19,.10);b(oak,0,.277,0,.564,.050,.374);
  b(ivory,-.066,.361,.041,.281,.097,.180).rotation.y=.106;b(grass,-.049,.414,.034,.245,.035,.173).rotation.y=.106;
  rod(red,-.106,.432,-.055,-.013,.432,.123,.018);rod(red,-.19,.43,.03,.067,.43,.022,.018);
  rod(wood,.193,.303,-.121,.199,.708,-.127,.063);o(ivory,.183,.592,-.087,.131,.106,.09);return;
 case 'oldShopFestivalLanternHalfCrate':
  base(wood,.625,.424);for(const x of [-.241,.241]){rod(wood,x,.091,-.121,x,.776,-.122,.046);
   b(oak,x,.167,.042,.072,.203,.341);}
  rod(oak,-.251,.744,-.123,.249,.744,-.122,.056);
  o(red,-.115,.483,-.047,.204,.316,.200);o(ivory,.116,.437,.040,.197,.310,.185);
  for(const [x,y,z] of [[-.114,.651,-.046],[.117,.598,.04]]){o(ink,x,y,z,.121,.039,.106);rod(bronze,x,y,z,x,.744,-.122,.014);}
  return;
 case 'oldShopAbacusDrawerDesk':
  feet(wood,.36,.248,.116);b(oak,0,.441,-.028,.637,.173,.354);
  b(wood,0,.43,.162,.523,.100,.035);o(bronze,.133,.425,.188,.047,.027,.031);
  b(ink,0,.561,-.046,.479,.048,.222).rotation.x=.171;
  for(let j=0;j<5;j++){const x=-.167+j*.079;rod(bronze,x,.582,-.127,x,.563,.032,.014);
   for(let i=0;i<2;i++)o(i?ivory:bronze,x,.593,-.092+(i+j%2)*.038,.048,.032,.031);}
  return;
 case 'oldShopWashiDryLeaves':
  base(wood,.575,.421);for(const x of [-.239,.237])rod(oak,x,.095,.011,x,.977,-.067,.047);
  for(let i=0;i<4;i++){const y=.279+i*.174, z=.057-i*.042;
   rod(oak,-.236,y,z,.236,y,z,.033);
   const sheet=b([ivory,white,gold,ivory][i],-.007+i*.018,y-.064,z+.022,.331-i*.037,.179,.026);sheet.rotation.x=-.13-i*.058;
   b(palette[i],-.026+i*.035,y-.041,z+.044,.064,.022,.015).rotation.z=.21;}
  return;
 case 'rehearsalTunedChairHooks':
  base(ink,.562,.397);
  for(const x of [-.235,.235])rod(wood,x,.098,.041,x,.955,-.108,.055);
  rod(oak,-.23,.894,-.095,.232,.894,-.095,.052);
  for(let i=0;i<3;i++){const x=-.14+i*.140,y=.488+i*.102;
   b(blue,x,y,-.07,.119,.296,.040).rotation.x=.26;b(aqua,x,y+.013,.009,.119,.038,.174).rotation.x=.175;
   rod(ink,x-.042,y-.084,.08,x-.045,y-.23,.11,.022);rod(ink,x+.042,y-.084,.08,x+.045,y-.23,.11,.022);}
  return;
 case 'rehearsalSheetClipPost':
  o(wood,0,.058,0,.421,.106,.388);rod(ink,0,.110,-.077,0,1.063,-.077,.060);
  for(const [i,y] of [.383,.593,.817].entries()){
   const s=i===1?1:-1,x=s*(.148+i*.014);
   rod(oak,0,y,-.075,x,y+.043,-.073,.041);
   b(ivory,x,y-.064,-.026,.154,.162,.025).rotation.z=-s*.17;
   b(ink,x,y-.059,-.01,.091,.018,.012).rotation.z=-s*.17;
   o(palette[i],x,y+.031,-.032,.052,.048,.044);}
  return;
 case 'rehearsalInstrumentCaseWall':
  b(wood,0,.062,0,.656,.121,.386);
  for(const s of [-1,1])rod(oak,s*.263,.098,-.112,s*.263,1.071,-.112,.059);
  b(blue,0,.56,-.104,.522,.858,.106);
  for(let i=0;i<4;i++)rod(aqua,-.189+i*.127,.194,-.033,-.189+i*.127,.937,-.032,.023);
  const side=b(plum,.259,.592,-.034,.141,.760,.066);side.rotation.y=-.4;
  o(ink,-.097,.371,.032,.17,.429,.128).rotation.z=.42;
  b(bronze,-.124,.539,.095,.081,.033,.026).rotation.z=.42;return;
 case 'rehearsalPracticeSlipTabs':
  base(oak,.524,.344);rod(wood,-.146,.092,-.059,-.146,.761,-.061,.055);
  rod(wood,.147,.092,-.061,.146,.837,-.063,.055);
  b(aqua,0,.596,-.056,.417,.399,.070).rotation.z=.12;
  for(let i=0;i<4;i++){const y=.468+i*.092;rod(ink,-.148,y,-.02,.151,y+.036,-.02,.018);
   b(palette[i],-.099+i*.058,y+.032,.018,.062,.073,.029);}
  return;
 case 'rehearsalEarRestNiche':
  o(wood,0,.063,0,.525,.124,.47);
  o(plum,-.069,.297,.044,.440,.132,.351);
  o(blue,-.086,.532,-.124,.410,.522,.147).rotation.x=-.25;
  b(wood,.206,.53,-.044,.059,.85,.375).rotation.y=.14;
  const wing=b(aqua,.159,.596,-.035,.052,.643,.303);wing.rotation.y=.14;
  o(ivory,.081,.405,.064,.155,.108,.164).rotation.z=.253;return;
 case 'rehearsalFeltMuteDocks':
  base(wood,.584,.411);b(plum,0,.213,-.019,.556,.237,.36);
  for(const [i,x] of [-.161,0,.167].entries()){
   const z=(i===1?.087:-.028),w=.111+i*.025;
   o(ink,x,.34,z,w,.023,w-.012);o(palette[i],x,.399+i*.014,z,w*.74,.097+i*.028,w*.69);
   o(ivory,x,.458+i*.028,z,w*.49,.034,w*.48);}
  o(gold,-.185,.285,.169,.066,.040,.016);return;
 case 'rehearsalCableMinderHub':
  b(wood,0,.064,-.024,.534,.119,.388);rod(ink,-.088,.101,-.092,-.088,1.021,-.092,.058);
  for(const [i,y] of [.361,.669,.946].entries()){
   const x=.086-(i%2)*.18;rod(wood,-.089,y,-.074,x,y,.028,.043);
   hoop([blue,ink,aqua][i],x,y-.066,.043,.126-i*.02,.119-i*.018,.033,'xy',9);
   rod(bronze,x-.013,y-.17,.047,x+.088,y-.204,.105,.025);}
  return;
 case 'rehearsalDuetSeatSpine':
  feet(wood,.242,.214,.145);
  b(oak,0,.267,0,.577,.044,.455);o(blue,-.039,.315,-.131,.422,.073,.170);
  o(red,.055,.319,.127,.411,.075,.171);b(wood,0,.538,.005,.521,.417,.068);
  b(ivory,-.054,.587,-.040,.348,.146,.032).rotation.z=.16;
  b(plum,.062,.556,.047,.358,.169,.040).rotation.z=-.13;return;
 case 'rehearsalPassNoteRamp':
  b(ink,0,.062,0,.605,.122,.351);
  rod(wood,-.226,.098,-.127,-.226,.552,-.125,.050);
  rod(wood,.225,.096,-.127,.225,.363,-.125,.050);
  const chute=b(oak,0,.467,-.031,.571,.052,.38);chute.rotation.z=-.318;
  rod(aqua,-.245,.578,-.174,.249,.408,-.174,.034);
  rod(aqua,-.244,.578,.110,.252,.409,.110,.034);
  b(ivory,-.079,.534,-.044,.155,.025,.105).rotation.z=-.29;
  b(red,.073,.482,.002,.129,.023,.107).rotation.z=-.29;o(bronze,.213,.446,.092,.076,.051,.047);return;
 case 'rehearsalPracticeTimerCubby':
  base(wood,.471,.371);
  for(const x of [-.185,.185])rod(wood,x,.089,-.048,x,.805,-.048,.051);
  b(oak,0,.351,-.044,.438,.051,.284);b(oak,0,.802,-.044,.467,.054,.298);
  for(const [i,x] of [-.101,.111].entries()){
   const y=.399+i*.046;o(ink,x,y,.047,.118,.032,.106);
   o(blue,x,y+.074,.047,.087,.103,.084);o(ivory,x,y+.144,.046,.096,.107,.091);
   b(wood,x,y+.20,.047,.112,.042,.109);}
  return;
 case 'rehearsalCurtainTiesNest':
  b(wood,0,.058,-.043,.581,.109,.349);
  rod(wood,-.227,.095,-.121,-.227,.997,-.124,.053);rod(wood,.226,.095,-.121,.226,.997,-.124,.053);
  rod(oak,-.232,.896,-.121,.231,.896,-.122,.043);
  for(const [i,x] of [-.165,.02,.17].entries()){
   const y=.685-i*.042;hoop(palette[i],x,y,-.059,.064,.136,.022,'xy',8);
   o(gold,x+.033,y-.173,-.048,.059,.089,.055);}
  b(blue,0,.242,-.093,.461,.097,.188);return;
 case 'rehearsalGuestSlopedBags':
  base(ink,.65,.412);
  for(const x of [-.263,.264]){rod(wood,x,.093,-.108,x,.636,-.117,.052);
   rod(wood,x,.096,.151,x,.404,.146,.052);}
  b(oak,0,.500,.007,.572,.056,.352).rotation.x=.36;
  b(ivory,0,.434,.156,.548,.073,.046);
  for(const [x,z,y,c] of [[-.167,.051,.598,plum],[.118,-.033,.692,aqua]] as const){
   o(c,x,y,z,.213,.199,.160).rotation.z=x*.9;
   hoop(wood,x,y+.096,z,.061,.065,.022,'xy',8);}
  return;
 case 'picnicIndoorBasketCheck':
  feet(wood,.232,.224,.114);b(oak,0,.251,-.007,.599,.048,.362);
  o(gold,-.076,.373,-.02,.307,.185,.244);o(ivory,-.076,.467,-.02,.265,.034,.206);
  hoop(wood,-.077,.49,-.018,.128,.129,.025,'xy',9);
  b(aqua,.173,.340,-.053,.100,.030,.222).rotation.y=-.24;
  b(white,.178,.356,-.046,.074,.025,.178).rotation.y=-.24;return;
 case 'picnicColdPackCradle':
  b(wood,0,.052,0,.643,.101,.393);b(blue,0,.156,-.036,.584,.092,.304);
  for(let i=0;i<4;i++){const x=-.197+i*.123,y=.203+i*.028;
   b(aqua,x,y-.024,-.07,.098,.041,.214);const pack=b(i%2?blue:ivory,x,y,.021,.09,.131-i*.015,.064);pack.rotation.x=-.37+i*.064;
   b(white,x,y+.041,.041,.033,.030,.019);}
  return;
 case 'picnicFoldedBlanketCubby':
  b(oak,0,.057,-.026,.567,.109,.364);
  for(const s of [-1,1]){b(wood,s*.257,.285,-.043,.050,.355,.304).rotation.z=-s*.27;}
  b(grass,0,.311,-.163,.473,.348,.058);
  for(let i=0;i<5;i++){const x=-.181+i*.087;const m=b(palette[i%4],x,.313+i*.043,-.029,.076,.378-i*.028,.151);
   m.rotation.z=.429-i*.190;const tie=b(ivory,x,.301+i*.036,.064,.075,.032,.024);tie.rotation.z=.429-i*.190;}
  return;
 case 'picnicPlateTeaDivider':
  base(wood,.609,.434);
  b(aqua,0,.225,-.019,.578,.241,.330);
  b(wood,-.032,.368,-.011,.039,.244,.342);
  for(let i=0;i<4;i++)o([ivory,white,ivory,gold][i],-.160,.353+i*.022,-.051,.193-i*.012,.023,.165-i*.004);
  o(plum,.137,.405,.037,.128,.174,.117);o(ivory,.137,.494,.035,.105,.029,.104);
  rod(oak,.176,.434,.135,.212,.513,.125,.023);return;
 case 'picnicSnackPortionRise':
  b(wood,0,.068,-.026,.609,.133,.401);
  for(let i=0;i<3;i++){const x=-.18+i*.180,y=.181+i*.11,z=-.062+i*.061;
   b(oak,x,y,z,.165,.09+i*.022,.286-i*.044);
   o(palette[i],x,y+.063+i*.008,z,.139,.047,.142-i*.012);
   for(let j=0;j<3;j++)o(gold,x-.038+j*.039,y+.099+i*.008,z-.026+j*.019,.036,.040,.037);}
  return;
 case 'picnicCapSunscreenPost':
  o(wood,0,.054,-.02,.478,.104,.399);rod(oak,.03,.1,-.069,.03,1.029,-.074,.068);
  for(const [i,x] of [-.175,.171].entries()){
   const y=.645+i*.231;rod(wood,.029,y-.069,-.073,x,y,-.070,.040);
   o(gold,x,y+.022,-.004,.230,.042,.211).rotation.z=i?.13:-.20;
   o(ivory,x,y+.066,-.003,.121,.091,.117).rotation.z=i?.13:-.20;}
  b(aqua,.062,.2,.085,.218,.072,.17);o(ivory,-.002,.302,.079,.064,.134,.068);return;
 case 'picnicFoldCupDripTube':
  b(wood,0,.059,-.013,.532,.108,.382);
  o(aqua,0,.133,-.007,.485,.054,.350);
  for(let i=0;i<4;i++){const x=-.171+i*.116,z=.022-i*.027,y=.216+i*.063;
   rod(ink,x,.151,z,x,y,z-.027,.030);
   o(palette[i],x,y,z-.028,.083,.054,.083);
   o(ivory,x,y+.037,z-.029,.072,.022,.073);}
  return;
 case 'picnicTiedClothBasketWing':
  b(oak,0,.071,-.028,.613,.138,.416);
  for(const s of [-1,1]){
   rod(wood,s*.189,.122,-.078,s*.254,.515,-.079,.056);rod(wood,s*.187,.123,.078,s*.252,.515,.081,.054);
   b(oak,s*.188,.515,-.016,.202,.042,.291).rotation.z=-s*.38;
   b(red,s*.137,.563,-.004,.233,.028,.277).rotation.z=-s*.25;}
  o(ivory,0,.596,.06,.112,.067,.091);
  rod(ivory,-.045,.575,.049,-.119,.689,.069,.028);rod(ivory,.046,.579,.048,.101,.678,.072,.028);return;
 case 'picnicRouteTagShelf':
  base(wood,.544,.362);rod(wood,-.192,.087,-.087,-.192,.966,-.092,.050);
  rod(wood,.190,.088,-.086,.190,.958,-.092,.054);
  rod(aqua,-.194,.860,-.092,.193,.860,-.092,.048);
  for(let i=0;i<3;i++){const y=.344+i*.180;b(oak,0,y,-.006,.389,.039,.211);b(palette[i],-.115+i*.07,y+.105,-.042,.114,.183,.030).rotation.z=.37-i*.18;}
  o(gold,.145,.406,.109,.060,.05,.05);return;
 case 'picnicCompartmentStackFoot':
  b(wood,0,.060,0,.617,.112,.405);b(oak,-.169,.148,-.01,.176,.069,.358);
  for(let i=0;i<3;i++){const y=.205+i*.116;
   b(palette[i],.074,y,-.026,.331-i*.038,.104,.241-i*.016).rotation.y=i*.11;
   b(ivory,.074,y+.055,-.026,.343-i*.038,.024,.244-i*.016).rotation.y=i*.11;}
  rod(ink,.093,.155,.099,.090,.473,.084,.028);
  rod(ink,.09,.472,.086,.079,.469,-.129,.028);
  o(bronze,.104,.344,.118,.053,.055,.026);return;
 case 'picnicWickerLidSeat':
  feet(wood,.225,.222,.129);b(oak,0,.244,.018,.599,.052,.375);
  o(grass,-.046,.297,.037,.494,.071,.317);
  rod(wood,-.211,.278,-.132,-.211,.698,-.131,.049);
  rod(wood,.211,.279,-.131,.211,.699,-.132,.049);
  for(const [x,y,z] of [[-.093,.468,-.071],[.091,.602,-.087]]){
   const wicker=o(gold,x,y,z,.259,.208,.055);wicker.rotation.z=.29;
   for(let i=0;i<3;i++)rod(ivory,x-.086,y-.041+i*.039,z+.031,x+.085,y-.037+i*.039,z+.032,.014);}
  return;
 case 'picnicCleanupCarrySlots':
  base(wood,.629,.434);b(blue,0,.133,-.011,.581,.067,.365);
  for(const x of [-.270,-.102,.079,.268])b(oak,x,.212,-.019,.031,.125,.329);
  b(aqua,-.180,.216,-.026,.122,.083,.235).rotation.x=.27;
  o(ivory,-.012,.259,-.063,.136,.149,.110);o(white,-.011,.338,-.063,.112,.022,.098);
  b(gold,.163,.229,-.027,.122,.058,.12).rotation.y=.39;
  o(ink,.173,.2,.129,.165,.024,.092);
  rod(bronze,-.218,.187,.208,.219,.187,.208,.032);return;
 }
}
