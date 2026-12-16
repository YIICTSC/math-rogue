/** Original everyday indoor furnishings for island exhibitions, little theaters, and dance rehearsals. */
const item=(names:readonly[string,string,string],icon:string,coin:number,stand:0|1|2)=>({names,icon,coin,stand});
export const INDOOR_FURNITURE_WAVE_TWENTY_ONE_B={
 festivalProofboard:item(['文化祭作品の名札合わせ板','Name-card fit board','ぶんかさいさくひんの なふだあわせいた'],'🏷️',99,0),
 festivalRibbonArchive:item(['展示リボンの引き出し飾り棚','Exhibition ribbon drawer display','てんじリボンの ひきだしかざりだな'],'🎀',124,1),
 festivalPadNest:item(['壊れものを運ぶクッション箱','Padded exhibition transport crate','こわれものを はこぶ クッションばこ'],'📦',114,2),
 festivalAudiencePebbles:item(['お気に入りに石を入れる三つ鉢台','Visitor choice pebble bowls','おきにいりに いしを いれる みっつばちだい'],'🪨',102,0),
 festivalCreasedMap:item(['会場地図をたたんで取る配布棚','Folded fair-map dispenser','かいじょうちずを たたんで とる はいふだな'],'🗺️',101,1),
 festivalDisplayLoop:item(['輪の中に作品を置く丸台','Circular artwork framing plinth','わの なかに さくひんを おく まるだい'],'🖼️',134,2),
 festivalQueueWeights:item(['行列ロープのおもり台','Indoor queue rope weight set','ぎょうれつロープの おもりだい'],'🪢',109,0),
 festivalKindNotes:item(['作品への感想カードを入れる小箱','Comment card mailbox','さくひんへの かんそうカードを いれる こばこ'],'✉️',94,1),
 festivalFoldingDisplayCubes:item(['高さを選べる展示箱の入れ子','Nesting display cubes','たかさを えらべる てんじばこの いれこ'],'🔲',117,2),
 festivalVisitorTally:item(['来場者を数える玉送り柱','Visitor bead tally post','らいじょうしゃを かぞえる たまおくりばしら'],'🔢',110,0),
 festivalGuideSashRest:item(['案内係のたすき掛け腰かけ','Guide sash corner seat','あんないがかりの たすきかけこしかけ'],'🪑',119,1),
 festivalPaperHandCart:item(['作品カードの段違い手押し車','Tiered exhibit label pushcart','さくひんカードの だんちがい ておしぐるま'],'🛒',139,2),
 theaterSeatCushionWedge:item(['客席の座布団を立てる斜め棚','Audience cushion wedge rack','きゃくせきの ざぶとんを たてる ななめだな'],'🛋️',109,0),
 theaterAdmissionHalfTicket:item(['半券の仕分け小棚','Ticket-stub sorting shelf','はんけんの しわけこだな'],'🎟️',98,1),
 theaterScriptReturnV:item(['台本を開いて休ませるV字受け','Open script V-cradle','だいほんを ひらいて やすませる ブイじうけ'],'📖',113,2),
 theaterCallPegTree:item(['出番札を移す枝型ポール','Branch stand for call cards','でばんふだを うつす えだがたポール'],'📜',122,0),
 theaterVelourBagPerch:item(['緞帳色の荷物置き腰かけ','Curtain velvet bag perch','どんちょういろの にもつおきこしかけ'],'🪑',126,1),
 theaterSweptPropBin:item(['小道具を斜めに入れる片流れ箱','Sloping small-prop bin','こどうぐを ななめに いれる かたながればこ'],'🧰',116,2),
 theaterQuickLayerBench:item(['衣装を重ねて準備するくり抜き台','Costume layer preparation bench','いしょうを かさねて じゅんびする くりぬきだい'],'🧣',135,0),
 theaterHandbillNestRail:item(['公演ちらしのはさみ式配布台','Clipped playbill dispenser','こうえんちらしの はさみしきはいふだい'],'📄',104,1),
 theaterUsherWindow:item(['案内係の丸窓手荷物受け','Round-window usher handover stand','あんないがかりの まるまどてにもつうけ'],'🎫',141,2),
 theaterQuietBreakCocoon:item(['上演前にひと息つく包み椅子','Pre-show quiet cocoon seat','じょうえんまえに ひといきつく つつみいす'],'🪑',146,0),
 theaterStepEdgeMarkStand:item(['段差の蓄光札をまとめる縦掛け','Glow step marker storage rail','だんさの ちっこうふだを まとめる たてかけ'],'🔦',98,1),
 theaterPromptFoldRest:item(['進行メモを片手でめくるふた棚','One-hand cue card rest','しんこうメモを かたてで めくる ふただな'],'🗂️',118,2),
 danceShoeHeightPocket:item(['練習靴が一足ずつ入る段差棚','Split-level dance shoe pockets','れんしゅうぐつが ひとあしずつ はいる だんさだな'],'👟',113,0),
 danceStretchHalfMoon:item(['足首を伸ばす半月クッション台','Half-moon ankle stretch cushion','あしくびを のばす はんげつクッションだい'],'🌙',118,1),
 danceSoloFootfallPanel:item(['足の向きを確かめる床の印台','Dance foot-placement marker mat','あしの むきを たしかめる ゆかの しるしだい'],'👣',107,2),
 danceFoldingPracticeBar:item(['たたんで置ける練習手すり','Folding rehearsal balance rail','たたんで おける れんしゅうてすり'],'🤸',138,0),
 danceWarmCoolHanger:item(['汗拭き布と上着の間仕切り掛け','Towel and warm-up layer divider','あせふきぬのと うわぎの まじきりかけ'],'🧥',127,1),
 danceWaterBottleCount:item(['自分の水筒が分かる色札台','Tagged rehearsal bottle station','じぶんの すいとうが わかる いろふだだい'],'💧',104,2),
 danceToeTapeCutout:item(['つま先テープの切り欠き箱','Toe-tape notch box','つまさきテープの きりかきばこ'],'🩹',99,0),
 danceMirrorSideScreen:item(['横向きも見える細い二面鏡','Slender two-angle practice mirror','よこむきも みえる ほそい にめんきょう'],'🪞',151,1),
 danceFloorHangerPins:item(['床の目印を形別に垂らすフック','Dance floor marker shape rail','ゆかの めじるしを かたちべつに たらす フック'],'🔸',101,2),
 danceCoolDownRollTray:item(['練習後のストレッチ筒受け','Cool-down roller cradle','れんしゅうごの ストレッチつつうけ'],'🧘',121,0),
 dancePaceTokensRamp:item(['速さの札を転がす坂見本台','Practice pace-token ramp','はやさの ふだを ころがす さかみほんだい'],'🔺',115,1),
 dancePartnerSwapFlags:item(['相手交代のペア札を置く塔','Partner-swap pennant tower','あいてこうたいの ペアふだを おく とう'],'🚩',123,2),
} as const;
export type IndoorFurnitureWaveTwentyOneB=keyof typeof INDOOR_FURNITURE_WAVE_TWENTY_ONE_B;
export const isIndoorFurnitureWaveTwentyOneB=(id:string):id is IndoorFurnitureWaveTwentyOneB=>Object.hasOwn(INDOOR_FURNITURE_WAVE_TWENTY_ONE_B,id);
type Piece=(c:string,x:number,y:number,z:number,w:number,h:number,d:number)=>{rotation:{x:number;y:number;z:number}};
export function buildIndoorFurnitureWaveTwentyOneB(id:IndoorFurnitureWaveTwentyOneB,b:Piece,o:Piece){
 const wood='#a17458',sand='#d1aa80',ink='#586576',cream='#f0debd',gold='#c2a267',blue='#82a9be';
 const teal='#6d978d',rose='#b77178',leaf='#869665',paper='#f5e4c7',violet='#827598',red='#9d5c64';
 const trim=[teal,rose,leaf,gold] as const;
 const rod=(c:string,x:number,y:number,z:number,u:number,v:number,w:number,d:number)=>{
  const dx=u-x,dy=v-y,dz=w-z,len=Math.hypot(dx,dy,dz),m=b(c,(x+u)/2,(y+v)/2,(z+w)/2,d,len,d);
  m.rotation.z=-Math.asin(dx/len);m.rotation.x=Math.atan2(dz,dy);
 };
 const rim=(c:string,x:number,y:number,z:number,rx:number,ry:number,d:number,n=10)=>{
  const at=(i:number)=>{const a=i/n*Math.PI*2;return [x+Math.cos(a)*rx,y+Math.sin(a)*ry,z] as const;};
  for(let i=0;i<n;i++)rod(c,...at(i),...at(i+1),d);
 };
 const feet=(c:string,h:number,x:number,z:number)=>{for(const i of [-x,x])for(const j of [-z,z])b(c,i,h/2,j,.051,h,.051);};
 const plinth=(c:string,w:number,d:number)=>b(c,0,.049,0,w,.096,d);
 switch(id){
 case 'festivalProofboard':
  plinth(wood,.563,.405);b(sand,0,.418,-.082,.579,.559,.057).rotation.x=.22;
  for(const s of [-1,1])rod(wood,s*.206,.085,.109,s*.206,.583,-.078,.049);
  for(let i=0;i<3;i++){const x=-.146+i*.144,y=.393+i*.035;b(trim[i],x,y,-.008,.107,.156,.021).rotation.z=.15-i*.17;b(paper,x,y+.011,.007,.082,.042,.018).rotation.z=.15-i*.17;}
  b(ink,0,.291,-.03,.477,.028,.025);return;
 case 'festivalRibbonArchive':
  feet(wood,.12,.242,.126);b(rose,0,.439,-.023,.579,.651,.335);b(sand,0,.776,-.01,.617,.056,.368);
  for(let i=0;i<3;i++){const y=.258+i*.162;b(cream,-.017,y,.169,.457-i*.04,.085,.048);o(gold,.158-i*.034,y,.204,.044,.038,.031);}
  for(let i=0;i<4;i++){const x=-.161+i*.106;o(trim[i],x,.83,-.068,.096,.044,.077);b(trim[i],x+i*.002,.835,.03,.049,.027,.139).rotation.y=i*.16;}
  return;
 case 'festivalPadNest':
  b(wood,0,.083,0,.658,.147,.464);
  for(const x of [-.306,.306])b(sand,x,.224,0,.044,.196,.446);
  b(wood,0,.232,-.209,.602,.205,.043);b(sand,0,.177,.215,.602,.114,.044);
  for(const [i,x] of [-.178,-.01,.164].entries()){
   o(trim[i],x,.164,-.012,.165,.077,.314);o(cream,x,.221,-.013,.111,.082,.221).rotation.z=.13-i*.15;
  }
  return;
 case 'festivalAudiencePebbles':
  feet(wood,.238,.222,.105);b(sand,0,.251,-.018,.632,.049,.324);
  for(let i=0;i<3;i++){const x=-.199+i*.193,z=i===1?-.076:.027;o(trim[i],x,.310,z,.170,.113,.157);o(ink,x,.362,z,.127,.021,.121);
   for(let j=0;j<=i;j++)o(paper,x-.038+j*.04,.382,z+j*.012,.041+j*.005,.026,.038);}
  return;
 case 'festivalCreasedMap':
  plinth(wood,.506,.358);rod(wood,0,.095,-.098,0,.934,-.153,.074);
  const plate=b(teal,0,.672,-.07,.480,.356,.053);plate.rotation.x=-.28;
  for(let i=0;i<4;i++){const x=-.145+i*.087;b(paper,x,.605+i*.009,.024,.087,.183+i*.013,.019).rotation.z=.34-i*.20;
    rod(trim[i],x-.028,.571,.040,x+.026,.629,.040,.012);}
  b(sand,0,.552,.046,.450,.041,.083);return;
 case 'festivalDisplayLoop':
  o(wood,0,.09,0,.642,.166,.549);o(sand,0,.185,0,.526,.034,.436);
  rim(gold,0,.518,-.083,.282,.339,.040,13);
  rod(wood,-.223,.191,-.107,-.174,.275,-.082,.065);rod(wood,.223,.191,-.107,.174,.275,-.082,.065);
  o(teal,.013,.296,.045,.171,.176,.157);o(leaf,.034,.388,.052,.089,.066,.085);return;
 case 'festivalQueueWeights':
  for(const s of [-1,1]){o(ink,s*.227,.057,0,.230,.113,.212);rod(gold,s*.227,.092,0,s*.227,.767,-.014,.040);o(gold,s*.227,.777,-.014,.067,.066,.069);}
  const points=[[-.227,.723,-.012],[-.151,.654,.008],[-.077,.609,.017],[0,.597,.022],[.081,.613,.018],[.153,.656,.009],[.227,.718,-.014]] as const;
  for(let i=0;i<points.length-1;i++){const [x,y,z]=points[i], [u,v,w]=points[i+1];rod(red,x,y,z,u,v,w,.046);}return;
 case 'festivalKindNotes':
  plinth(sand,.429,.294);rod(wood,-.047,.085,-.037,-.049,.641,-.054,.076);
  o(teal,.019,.720,-.018,.405,.270,.263);
  b(ink,.01,.75,.103,.215,.039,.029);b(paper,.057,.765,.128,.132,.088,.019).rotation.z=-.23;
  b(cream,.036,.651,.099,.213,.064,.028).rotation.y=.11;o(gold,-.135,.825,-.041,.052,.061,.053);return;
 case 'festivalFoldingDisplayCubes':
  b(wood,-.139,.089,-.034,.299,.176,.344);b(sand,-.140,.196,-.034,.267,.036,.303);
  for(const [x,y,z,w,c] of [[.129,.215,.045,.292,teal],[.141,.381,-.086,.223,rose],[.155,.498,-.116,.165,leaf]] as const){
   b(c,x-w*.42,y,z,w*.16,w,w*.71);b(c,x+w*.42,y,z,w*.16,w,w*.71);
   b(c,x,y+w*.42,z,w,w*.16,w*.71);b(c,x,y-w*.42,z,w,w*.16,w*.71);
  }return;
 case 'festivalVisitorTally':
  plinth(ink,.429,.334);
  rod(wood,-.151,.09,-.057,-.149,1.064,-.056,.054);rod(wood,.149,.09,-.056,.148,1.033,-.056,.054);
  b(sand,0,1.015,-.047,.332,.123,.045);
  for(let i=0;i<4;i++){const y=.369+i*.145;rod(gold,-.137,y,-.066,.139,y,-.068,.023);
    for(let j=0;j<=i;j++)o(trim[i],-.091+j*.067-(i%2)*.023,y,-.063,.048,.067,.059);}
  return;
 case 'festivalGuideSashRest':
  feet(wood,.256,.227,.137);b(sand,.01,.282,.039,.626,.060,.373);o(violet,.007,.327,.062,.504,.086,.322);
  rod(wood,-.230,.302,-.119,-.246,.805,-.123,.058);rod(wood,.224,.305,-.119,.253,.784,-.123,.058);
  rod(wood,-.247,.761,-.125,.254,.740,-.125,.055);
  b(rose,.013,.560,-.084,.114,.555,.031).rotation.z=-.58;
  o(gold,.137,.431,-.066,.071,.068,.036);return;
 case 'festivalPaperHandCart':
  b(wood,0,.195,-.03,.575,.073,.390);
  for(const x of [-.251,.251]){const wheel=o(ink,x,.115,.08,.071,.208,.206);wheel.rotation.x=.091;o(gold,x*1.14,.115,.08,.024,.068,.069);
   rod(sand,x,.212,-.121,x,.689,-.267,.052);}
  rod(wood,-.250,.699,-.268,.25,.699,-.268,.049);
  for(const [y,z,c] of [[.366,.071,rose],[.505,-.092,leaf]] as const){
   b(sand,0,y,z,.493,.048,.211);b(c,-.048,y+.08,z,.302,.144,.062).rotation.x=.34;
   b(paper,.087,y+.106,z+.036,.180,.143,.027).rotation.z=.16;
  }return;
 case 'theaterSeatCushionWedge':
  plinth(wood,.579,.408);
  for(const x of [-.235,.230]){rod(wood,x,.082,.174,x,.751,-.106,.050);rod(sand,x,.156,-.153,x,.736,-.105,.040);}
  for(let i=0;i<4;i++){const y=.213+i*.138,z=.100-i*.047;
   const pad=o([red,violet,teal,rose][i],0,y,z,.404,.149,.100);pad.rotation.x=-.42;b(gold,0,y+.032,z+.046,.236,.013,.018);}
  return;
 case 'theaterAdmissionHalfTicket':
  plinth(sand,.464,.364);b(ink,0,.294,-.063,.443,.452,.216);b(wood,0,.534,-.028,.479,.054,.283);
  for(let i=0;i<3;i++){const x=-.132+i*.132;b(paper,x,.414,.068,.097,.074,.033).rotation.z=.14-i*.15;
   b(trim[i],x,.316,.077,.109,.076,.031);o(wood,x,.315,.102,.030,.032,.026);}
  b(gold,0,.568,-.029,.195,.026,.135);return;
 case 'theaterScriptReturnV':
  plinth(wood,.545,.398);rod(wood,-.16,.082,-.071,-.161,.508,-.047,.056);
  rod(wood,.16,.082,-.071,.161,.509,-.047,.056);
  for(const s of [-1,1]){
   b(sand,s*.134,.576,.005,.286,.045,.342).rotation.z=s*.36;
   b(paper,s*.104,.628,.037,.221,.032,.271).rotation.z=s*.41;
   for(let i=0;i<2;i++)b(ink,s*.102,.641,.011+i*.063,.103,.013,.018).rotation.z=s*.42;
  }
  b(red,0,.607,.031,.027,.043,.238);return;
 case 'theaterCallPegTree':
  o(wood,0,.060,-.023,.474,.119,.366);rod(wood,0,.105,-.071,-.018,1.097,-.067,.061);
  for(const [i,x] of [-.225,.246,-.156,.181].entries()){
   const y=.494+i*.155;rod(wood,-.015,y-.113,-.079,x,y,-.081,.039);
   o(gold,x,y,-.078,.056,.055,.050);b([paper,gold,rose,blue][i],x*.87,y-.059,-.051,.074,.126,.018).rotation.z=x*.53;
  }return;
 case 'theaterVelourBagPerch':
  feet(ink,.226,.217,.134);b(wood,0,.258,0,.601,.061,.386);
  o(red,-.044,.322,.048,.479,.106,.291);
  b(violet,-.103,.135,-.008,.260,.049,.261);
  rod(sand,.191,.305,-.135,.301,.626,-.134,.044);rod(sand,.066,.31,-.136,.210,.592,-.135,.048);
  b(rose,.185,.493,-.10,.163,.212,.056).rotation.z=.562;
  o(gold,.274,.585,-.059,.052,.095,.038);return;
 case 'theaterSweptPropBin':
  b(wood,0,.055,-.019,.61,.11,.432);
  for(const x of [-.279,.280]){const f=b(violet,x,.301,-.012,.051,.401,.379);f.rotation.x=.21;}
  b(ink,0,.317,-.180,.519,.461,.059);
  b(sand,0,.215,.179,.528,.215,.048);
  o(paper,-.142,.263,-.032,.151,.118,.202);
  rod(wood,-.002,.209,.077,.207,.373,-.123,.032);o(blue,.199,.382,-.123,.067,.064,.074);
  o(red,.064,.293,-.078,.177,.118,.102).rotation.z=-.35;return;
 case 'theaterQuickLayerBench':
  b(ink,0,.062,-.018,.652,.118,.370);
  for(const s of [-1,1])b(sand,s*.289,.284,-.018,.074,.401,.338);
  b(wood,0,.466,-.004,.664,.065,.416);
  for(const [i,w] of [.433,.336,.254].entries())b([red,paper,teal][i],-.053+i*.031,.521+i*.056,-.018+i*.011,w,.049,.339-i*.041).rotation.y=.11-i*.08;
  rod(gold,-.213,.333,.096,.213,.333,.096,.022);b(violet,.095,.282,.082,.142,.190,.035).rotation.z=-.207;return;
 case 'theaterHandbillNestRail':
  plinth(wood,.528,.382);rod(ink,-.182,.091,-.122,-.238,.875,-.121,.053);
  rod(ink,.182,.091,-.121,.238,.875,-.121,.053);
  rod(sand,-.238,.791,-.122,.236,.791,-.121,.048);
  for(const [i,x] of [-.146,.001,.148].entries()){
   b(trim[i],x,.646,-.072,.115,.22,.036).rotation.y=x*.75;
   b(cream,x,.653,-.043,.087,.158,.029).rotation.z=.045-i*.058;
   o(gold,x,.77,-.04,.038,.046,.031);
  }
  b(sand,0,.513,-.077,.458,.053,.145);return;
 case 'theaterUsherWindow':
  b(wood,0,.313,-.098,.633,.61,.222);b(sand,0,.637,-.031,.685,.062,.381);
  for(const s of [-1,1])rod(wood,s*.261,.553,-.139,s*.261,1.136,-.136,.055);
  rim(rose,0,.883,-.124,.214,.224,.036,12);
  b(ink,0,.912,-.194,.513,.443,.029);b(cream,0,.900,-.164,.293,.254,.017);
  b(wood,0,1.130,-.127,.585,.052,.137);
  o(gold,.236,.699,.097,.077,.076,.067);o(ink,.101,.680,.121,.126,.026,.079);return;
 case 'theaterQuietBreakCocoon':
  o(wood,0,.089,0,.557,.149,.445);o(rose,0,.302,-.021,.621,.235,.519);
  o(violet,0,.57,-.142,.571,.638,.22);
  for(const s of [-1,1])o(red,s*.233,.456,-.018,.137,.356,.349).rotation.z=s*.22;
  o(cream,0,.395,.099,.372,.053,.232);o(gold,.086,.671,-.011,.104,.086,.049);return;
 case 'theaterStepEdgeMarkStand':
  plinth(ink,.480,.310);rod(wood,-.154,.093,-.091,-.177,.991,-.109,.057);
  rod(wood,.154,.092,-.091,.178,.991,-.109,.057);
  for(let i=0;i<4;i++){const y=.219+i*.185;rod(wood,-.167,y,-.068,.168,y,-.067,.032);
   b(gold,-.036+i*.014,y+.018,-.037,.206,.050,.042).rotation.z=.24-i*.15;
   b(cream,-.033+i*.014,y+.024,-.011,.178,.016,.015).rotation.z=.24-i*.15;}
  return;
 case 'theaterPromptFoldRest':
  plinth(ink,.396,.319);rod(wood,.049,.09,-.075,.075,.806,-.070,.058);
  b(sand,0,.643,-.019,.423,.260,.041).rotation.x=-.32;
  b(paper,-.066,.657,.009,.190,.195,.027).rotation.x=-.31;
  b(rose,.065,.633,.038,.155,.198,.026).rotation.x=-.28;
  b(wood,0,.521,.063,.420,.054,.086);
  rod(gold,-.113,.785,-.066,.128,.783,-.066,.033);o(ink,.134,.724,.051,.057,.106,.037);return;
 case 'danceShoeHeightPocket':
  plinth(wood,.640,.414);
  for(const [i,x] of [-.208,.0,.208].entries()){
   const y=.19+i*.128;b([ink,teal,rose][i],x,y,-.064,.177,.225,.278);
   b(sand,x,y+.124,-.007,.197,.038,.320);
   o(cream,x-.028,y-.012,.096,.070,.064,.152).rotation.y=.19;
   o(paper,x+.033,y-.016,.096,.068,.060,.150).rotation.y=-.24;
  }return;
 case 'danceStretchHalfMoon':
  b(ink,0,.061,-.011,.615,.121,.442);
  for(let i=0;i<7;i++){const a=(i+.5)*Math.PI/7,x=Math.cos(a)*.254,y=Math.sin(a)*.231;
   const foam=b(violet,x,.136+y,-.015,.136,.103,.370);foam.rotation.z=a-Math.PI/2;}
  o(rose,0,.117,-.026,.433,.083,.302);
  for(const x of [-.198,.199])b(sand,x,.129,.163,.077,.053,.075);
  return;
 case 'danceSoloFootfallPanel':
  b(ink,0,.034,0,.684,.067,.624);b(blue,0,.074,0,.625,.018,.567);
  for(const [x,z,a] of [[-.121,-.114,-.45],[.137,.117,.35]] as const){
   o(paper,x,.088,z,.119,.015,.253).rotation.y=a;o(rose,x+.065*a,.095,z-.089,.092,.023,.110).rotation.y=a;
   rod(teal,x-.052,.094,z+.091,x+.053,.094,z+.091,.017);
  }
  const d=.098;rod(gold,-d,.091,.008,d,.091,.008,.016);rod(gold,0,.091,-.092,0,.091,.105,.016);return;
 case 'danceFoldingPracticeBar':
  for(const s of [-1,1]){
   b(ink,s*.226,.05,-.013,.149,.095,.405);
   rod(wood,s*.227,.097,.163,s*.213,.809,-.084,.071);
   rod(wood,s*.227,.097,-.159,s*.213,.809,-.084,.061);
   o(gold,s*.214,.807,-.101,.126,.129,.100);}
  rod(sand,-.373,.837,-.092,.370,.837,-.092,.066);
  rod(paper,-.309,.555,.006,.298,.555,.006,.047);return;
 case 'danceWarmCoolHanger':
  plinth(wood,.638,.386);rod(wood,-.238,.089,-.128,-.234,1.131,-.122,.052);
  rod(wood,.239,.089,-.128,.234,.977,-.119,.054);
  rod(gold,-.234,1.054,-.121,.235,.944,-.122,.037);
  b(blue,-.141,.717,-.080,.152,.423,.053).rotation.z=.15;
  b(teal,-.132,.693,-.051,.111,.391,.024).rotation.z=.15;
  b(rose,.119,.660,-.073,.194,.367,.049).rotation.z=-.078;
  b(violet,.221,.685,-.059,.084,.195,.044).rotation.z=.17;
  b(paper,.071,.590,-.044,.069,.089,.022);return;
 case 'danceWaterBottleCount':
  b(wood,0,.071,0,.605,.14,.357);b(sand,0,.181,0,.547,.085,.301);
  for(const [i,x] of [-.173,-.001,.176].entries()){
   const y=.321+i*.039;o(trim[i],x,y,-.041,.131,.198+i*.058,.126);o(cream,x,y+.122+i*.029,-.04,.080,.049,.081);
   b(ink,x,.223,.115,.094,.074,.030).rotation.x=-.26;
   o([rose,blue,gold][i],x,.231,.143,.041,.028,.025);
  }return;
 case 'danceToeTapeCutout':
  b(sand,0,.068,-.018,.485,.135,.378);
  b(wood,-.206,.187,-.004,.061,.241,.341);b(wood,.206,.187,-.004,.061,.241,.341);b(wood,0,.204,-.145,.374,.182,.061);
  rod(gold,-.170,.316,-.029,.170,.316,-.029,.034);
  for(const [i,x] of [-.096,.053].entries()){
   o([rose,blue][i],x,.315,-.028,.082,.157,.162);
   const strip=b(cream,x,.260-i*.021,.102,.075,.121,.020);strip.rotation.x=.69;
  }
  b(ink,0,.179,.133,.368,.047,.065);return;
 case 'danceMirrorSideScreen':
  b(wood,0,.061,-.015,.543,.118,.354);
  for(const [i,x] of [-.132,.129].entries()){
   const y=.574+i*.024,a=i?.53:-.31;
   b(ink,x,y,-.070,.196,.911-i*.04,.061).rotation.y=a;
   b(blue,x,y,-.027,.156,.840-i*.04,.034).rotation.y=a;
   b(paper,x+.036,y+.06,-.006,.018,.651,.015).rotation.y=a;
   rod(gold,x,.095,-.087,x,.20,-.081,.036);
  }return;
 case 'danceFloorHangerPins':
  plinth(wood,.545,.302);
  rod(wood,-.245,.087,-.081,-.240,.894,-.098,.051);rod(wood,.244,.088,-.081,.238,.894,-.098,.055);
  rod(sand,-.24,.778,-.093,.239,.778,-.093,.057);
  rod(ink,-.161,.753,-.09,-.168,.614,-.065,.018);o(teal,-.164,.563,-.063,.102,.113,.031);
  rod(ink,.019,.755,-.092,.011,.553,-.061,.018);b(rose,.013,.507,-.054,.076,.076,.026).rotation.z=Math.PI/4;
  rod(ink,.164,.75,-.09,.163,.637,-.062,.018);
  rod(gold,.163,.639,-.055,.215,.549,-.052,.030);rod(gold,.215,.549,-.052,.111,.551,-.052,.030);rod(gold,.111,.551,-.052,.163,.639,-.055,.030);return;
 case 'danceCoolDownRollTray':
  plinth(wood,.596,.399);
  for(const x of [-.214,.216]){
   b(ink,x,.208,-.071,.075,.250,.166).rotation.x=.41;
   b(ink,x,.208,.097,.075,.250,.158).rotation.x=-.42;
  }
  const big=o(teal,0,.32,-.048,.443,.155,.167);big.rotation.y=.018;
  const small=o(rose,0,.223,.105,.395,.107,.123);small.rotation.y=.08;
  o(cream,-.225,.315,-.048,.041,.090,.104);o(cream,.228,.320,-.048,.038,.093,.110);
  return;
 case 'dancePaceTokensRamp':
  plinth(sand,.606,.440);rod(wood,0,.094,-.127,0,.533,-.127,.083);
  b(teal,0,.331,.008,.473,.052,.400).rotation.x=.42;
  for(const x of [-.207,0,.213])b(wood,x,.348,.011,.033,.046,.409).rotation.x=.42;
  for(const [i,x] of [-.144,-.054,.084,.162].entries()){
   const z=-.087+i*.059;o(trim[i],x,.41-i*.019,z,.061,.052,.060);
  }
  b(gold,0,.225,.176,.437,.064,.052);return;
 case 'dancePartnerSwapFlags':
  o(ink,0,.054,-.017,.438,.106,.416);rod(wood,-.035,.096,-.051,-.036,1.117,-.056,.064);
  for(const [i,y] of [.394,.639,.856].entries()){
   const s=i===1?-1:1;
   rod(gold,-.145,y,-.049,.169,y+.042,-.048,.031);
   for(const x of [-.104,.076]){
    b([rose,teal,blue][i],x,y-.063,-.021,.102,.136,.022).rotation.z=-s*.33;
    b(paper,x+.024*s,y-.056,-.004,.049,.030,.012).rotation.z=-s*.33;
   }
  }
  o(gold,-.037,1.127,-.054,.078,.076,.062);return;
 }
}
