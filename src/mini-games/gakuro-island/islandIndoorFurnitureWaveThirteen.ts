/** Twenty-four original models made from one-tile furniture geometries. */
const item=(names:readonly[string,string,string],icon:string,coin:number,stand:0|1|2)=>({names,icon,coin,stand});
export const INDOOR_FURNITURE_WAVE_THIRTEEN={
 orbitalBootBrush:item(['月基地の靴底ブラシ','Moon-base boot brush station','つききちの くつぞこ ブラシ'],'🥾',131,0),
 orbitalMagnetMobile:item(['浮力実験の磁石モビール','Orbital magnetic suspension mobile','ふりょくじっけんの じしゃく モビール'],'🧲',154,0),
 orbitalTransitPanel:item(['宇宙港の航路案内板','Spaceport departure panel','うちゅうこうの こうろ あんないばん'],'🛸',145,1),
 orbitalLiquidLab:item(['無重力の水滴実験台','Microgravity droplet experiment','むじゅうりょくの すいてき じっけんだい'],'💧',158,1),
 orbitalSpiralHydroponics:item(['宇宙農園のらせん栽培台','Spiral hydroponics tower','うちゅうのうえんの らせん さいばいだい'],'🌱',152,2),
 magicFloatingTea:item(['魔女の浮かぶお茶盆','Witch’s hovering tea tray','まじょの うかぶ おちゃぼん'],'🫖',132,0),
 magicDragonNest:item(['竜の卵の保温巣','Warming nest for a dragon egg','りゅうの たまごの ほおんす'],'🐉',153,0),
 magicWandTuner:item(['魔法使いの杖合わせ台','Wizard’s wand tuning rack','まほうつかいの つえあわせだい'],'🪄',137,1),
 magicRainDrum:item(['雨音を集める魔法太鼓','Enchanted rain-drum collector','あまおとを あつめる まほうだいこ'],'🥁',141,2),
 magicBottledWeather:item(['天気をとじこめた瓶の棚','Bottled weather cabinet','てんきを とじこめた びんの たな'],'🌦️',147,2),
 nordicFootmuffSeat:item(['北欧の足袋つきそり椅子','Nordic footmuff seat','ほくおうの あしぶくろつき そりいす'],'🧣',129,0),
 nordicMittenRadiator:item(['北欧の手袋乾かし暖房','Nordic mitten-drying radiator','ほくおうの てぶくろ かわかしだんぼう'],'🧤',113,1),
 nordicDeerBootJack:item(['北欧の木彫り鹿の長靴脱ぎ','Nordic deer boot jack','ほくおうの もくぼりじかの ながぐつぬぎ'],'🦌',89,1),
 nordicWaffleIron:item(['北欧のワッフル焼き台','Nordic waffle iron station','ほくおうの ワッフルやきだい'],'🧇',119,2),
 nordicPorridgeWarmer:item(['北欧のミルクがゆ保温台','Nordic porridge warming stand','ほくおうの ミルクがゆ ほおんだい'],'🥣',107,2),
 japaneseHearthPlatform:item(['古民家の囲炉裏座','Old farmhouse sunken hearth','こみんかの いろりざ'],'🔥',143,0),
 japaneseBattledoreDisplay:item(['正月の羽子板飾り','New Year battledore display','しょうがつの はごいた かざり'],'🎍',111,0),
 japaneseLanternStretcher:item(['提灯職人の紙張り台','Paper lantern stretching frame','ちょうちんしょくにんの かみはりだい'],'🏮',125,1),
 japaneseLionMaskStand:item(['獅子舞のかしら飾り','Japanese lion-dance display','ししまいの かしらかざり'],'🦁',146,1),
 japaneseMatchaWorkshop:item(['茶せん細工の仕上げ台','Matcha whisk finishing bench','ちゃせんざいくの しあげだい'],'🍵',115,2),
 fairJugglingPedestal:item(['道化師のジャグリング飾り','Carnival juggling display','どうけしの ジャグリングかざり'],'🤹',120,0),
 fairTicketPunch:item(['遊園地の切符はさみ台','Carnival ticket punch station','ゆうえんちの きっぷはさみだい'],'🎟️',103,1),
 fairCandyFloss:item(['遊園地のわたあめ製造台','Carnival candy floss machine','ゆうえんちの わたあめ せいぞうだい'],'🍭',145,2),
 fairPretzelRack:item(['遊園地のプレッツェル掛け','Carnival pretzel display','ゆうえんちの プレッツェルかけ'],'🥨',109,2),
} as const;
export type IndoorFurnitureWaveThirteen=keyof typeof INDOOR_FURNITURE_WAVE_THIRTEEN;
export const isIndoorFurnitureWaveThirteen=(id:string):id is IndoorFurnitureWaveThirteen=>Object.hasOwn(INDOOR_FURNITURE_WAVE_THIRTEEN,id);
type Piece=(c:string,x:number,y:number,z:number,w:number,h:number,d:number)=>{rotation:{x:number;y:number;z:number}};

export function buildIndoorFurnitureWaveThirteen(id:IndoorFurnitureWaveThirteen,b:Piece,o:Piece){
 const wood='#ae7959',dark='#6b4650',ink='#45395b',navy='#4c5d75',steel='#8ea7b1',teal='#74b2a5',ice='#a9ddce',cream='#f3ddb1',red='#bd6272',rose='#de989e',violet='#957ab2',brass='#d1a362',green='#82a477',blueish='#6e8aa8',tea='#a8bd7c';
 const feet=(c:string,h:number,x:number,z:number)=>{
  for(const a of [-x,x])for(const d of [-z,z])b(c,a,h/2,d,.065,h,.068);
 };
 const beam=(c:string,x:number,y:number,X:number,Y:number,z:number,q:number)=>{
  b(c,(x+X)/2,(y+Y)/2,z,q,Math.hypot(X-x,Y-y),q).rotation.z=-Math.atan2(X-x,Y-y);
 };
 const ring=(c:string,x:number,y:number,z:number,a:number,e:number,q:number,k=12)=>{
  for(let i=0;i<k;i++){
   const t=i*Math.PI*2/k,dx=a*Math.cos(t),dy=-e*Math.sin(t);
   b(c,x+a*Math.sin(t),y+e*Math.cos(t),z,Math.hypot(dx,dy)*Math.PI*2.14/k,q,q).rotation.z=Math.atan2(dy,dx);
  }
 };
 switch(id){
  case 'orbitalBootBrush':
   b(steel,0,.055,0,.752,.11,.612);b(navy,0,.127,-.051,.687,.069,.463);
   b(navy,-.298,.389,-.163,.068,.52,.194);b(navy,.298,.39,-.163,.068,.52,.194);
   b(steel,0,.654,-.156,.672,.066,.182);b(ice,0,.657,-.06,.465,.032,.022);
   for(const x of [-.142,.141]){
    b(ink,x,.183,.086,.22,.044,.253);
    for(let i=-2;i<=2;i++)b(teal,x+i*.039,.223,.091,.021,.057,.231);
    for(const z of [-.043,.173])o(steel,x,.176,z,.228,.072,.056);
   }
   b(brass,.25,.517,-.049,.087,.066,.039);
   b(dark,.264,.458,-.05,.03,.052,.037);
   return;
  case 'orbitalMagnetMobile':
   o(navy,0,.053,0,.668,.105,.579);b(steel,-.229,.507,-.097,.067,.826,.065);
   beam(steel,-.229,.873,-.091,1.074,-.097,.056);
   b(steel,.102,1.066,-.095,.407,.055,.065);
   o(teal,.24,1.027,-.094,.152,.051,.124);
   ring(steel,.123,.725,-.024,.216,.249,.026,14);
   ring(ice,.123,.725,.013,.184,.215,.015,12);
   o(violet,.103,.744,.052,.188,.171,.162);o(ice,.019,.545,.126,.097,.105,.098);
   o(brass,.245,.615,-.052,.098,.085,.094);
   b(navy,-.152,.145,.156,.201,.091,.126);b(teal,-.155,.193,.155,.112,.017,.077);
   return;
  case 'orbitalTransitPanel':
   b(navy,0,.054,0,.756,.107,.469);
   for(const x of [-.291,.291])b(steel,x,.544,-.105,.059,.89,.063);
   b(navy,0,.742,-.11,.701,.485,.095);b(ice,0,.912,-.05,.615,.054,.026);
   for(let i=0;i<4;i++){
    const y=.584+i*.073;
    b(i%2?teal:violet,-.181,y,-.047,.222,.044,.019);
    for(let j=0;j<4;j++)b(cream,.018+j*.072,y,-.044,.048,.031,.018);
   }
   b(steel,0,.387,-.052,.65,.073,.233).rotation.x=.19;
   for(const x of [-.206,-.087,.064,.211])o(brass,x,.431,-.015,.067,.025,.053);
   return;
  case 'orbitalLiquidLab':
   feet(navy,.309,.287,.205);b(steel,0,.351,0,.735,.078,.512);
   for(const x of [-.255,.255])for(const z of [-.157,.15])b(steel,x,.582,z,.049,.424,.051);
   b(navy,0,.808,-.004,.581,.084,.361);b(steel,0,.845,0,.529,.035,.309);
   for(const [x,y,z,r] of [[-.157,.54,.049,.133],[.113,.631,.051,.177],[.196,.486,-.029,.089],[.013,.723,-.03,.092]]){
    o(teal,x,y,z,r,r*1.09,r*.88);
    o(ice,x+.018,y+.032,z+r*.39,r*.348,r*.291,r*.112);
   }
   b(ink,.014,.405,-.025,.284,.035,.236);b(violet,-.032,.429,.176,.176,.041,.065);
   return;
  case 'orbitalSpiralHydroponics':
   o(navy,0,.072,0,.695,.142,.68);b(steel,0,.543,0,.075,.944,.075);
   for(let i=0;i<7;i++){
    const a=i*Math.PI*.56,x=.229*Math.cos(a),z=.229*Math.sin(a),y=.214+i*.135;
    b(steel,x*.484,y,z*.484,.284,.045,.052).rotation.y=-a;
    o(teal,x,y,z,.192,.091,.181);
    for(const h of [-1,1]){
     b(cream,x+h*.018,y+.076,z,.022,.109,.023).rotation.z=h*.23;
     o(i%2?ice:green,x+h*.039,y+.135,z,.079,.048,.064).rotation.z=h*.28;
    }
   }
   o(ice,0,1.138,0,.189,.052,.189);
   return;
  case 'magicFloatingTea':
   o(ink,0,.061,0,.703,.123,.583);
   for(const [x,y,z,r] of [[-.141,.18,.037,.072],[.136,.222,-.034,.063],[.15,.345,.092,.067],[-.205,.378,-.119,.074],[0,.435,-.113,.07]])o(violet,x,y,z,r,r*.92,r*.84);
   o(brass,0,.552,0,.622,.057,.496);o(cream,0,.585,0,.56,.027,.445);
   o(violet,-.119,.678,-.042,.269,.157,.229);o(brass,-.116,.781,-.046,.092,.057,.095);
   o(violet,-.264,.69,-.02,.113,.089,.069).rotation.z=.38;
   ring(brass,.027,.699,-.045,.063,.054,.026,10);
   for(const [x,z] of [[.135,.058],[.197,-.068]]){
    o(teal,x,.639,z,.102,.098,.101);o(cream,x,.689,z,.084,.027,.083);
   }
   return;
  case 'magicDragonNest':
   o(wood,0,.051,0,.75,.101,.574);o(ink,0,.2,0,.612,.216,.523);
   for(let i=0;i<12;i++){
    const a=i*Math.PI/6;
    b(i%2?wood:brass,.251*Math.sin(a),.282,.203*Math.cos(a),.219,.071,.062).rotation.y=-a;
   }
   o(violet,0,.468,-.015,.345,.438,.326).rotation.z=-.17;
   for(const [x,y,z,w] of [[-.082,.39,.143,.073],[.073,.464,.149,.087],[.031,.582,.131,.057],[-.112,.534,.111,.049]])o(rose,x,y,z,w,w*.73,.023).rotation.z=.16;
   for(const x of [-.285,.283])o(red,x,.193,-.019,.109,.061,.14);
   return;
  case 'magicWandTuner':
   feet(dark,.247,.274,.134);b(violet,0,.298,0,.692,.081,.451);
   for(const x of [-.271,.27])b(wood,x,.706,-.088,.07,.73,.076);
   b(wood,0,1.055,-.088,.611,.075,.106);
   for(let i=-2;i<=2;i++){
    const y=.669+Math.abs(i)*.034,x=i*.098;
    b(i%2?brass:cream,x,y,-.009,.029,.469-Math.abs(i)*.048,.036).rotation.z=i*.15;
    o(i%2?violet:teal,x-i*.032,y+.213-Math.abs(i)*.019,.007,.07,.071,.051);
    o(ink,x+i*.03,y-.204+Math.abs(i)*.026,0,.057,.084,.056);
   }
   b(teal,0,.392,.137,.396,.054,.15);b(brass,.029,.418,.179,.179,.027,.046).rotation.y=.31;
   return;
  case 'magicRainDrum':
   for(const x of [-.201,.201])for(const z of [-.151,.151])b(wood,x,.147,z,.077,.293,.072);
   o(ink,0,.366,0,.565,.282,.452);o(violet,0,.515,0,.572,.065,.469);
   o(cream,0,.55,0,.499,.037,.397);
   for(let i=0;i<8;i++){
    const a=i*Math.PI/4,x=.252*Math.sin(a),z=.21*Math.cos(a);
    b(brass,x,.424,z,.018,.162,.02).rotation.z=Math.sin(a)*.38;
   }
   b(steel,-.222,.681,-.164,.044,.31,.043);b(steel,-.046,.839,-.166,.395,.051,.059);
   for(let i=-2;i<=2;i++)o(i%2?teal:ice,-.064+i*.081,.719-Math.abs(i)*.036,-.114,.033,.081,.04);
   b(wood,.142,.62,.125,.038,.028,.277).rotation.y=.56;return;
  case 'magicBottledWeather':
   b(wood,0,.054,0,.742,.108,.439);b(violet,0,.634,-.137,.702,1.008,.098);
   for(const x of [-.317,.317])b(wood,x,.633,-.04,.066,.954,.244);
   for(const y of [.271,.551,.831,.997])b(wood,0,y,-.024,.692,.04,.305);
   for(const [i,y] of [.301,.579].entries())for(let j=-1;j<=1;j++){
    const x=j*.201;o([ice,teal,violet,blueish,cream,rose][i*3+j+1],x,y+.088,.025,.132,.177,.13);
    o(wood,x,y+.185,.025,.071,.039,.065);
    if(i===0)for(const d of [-.031,.031])o(cream,x+d,y+.101,.084,.045,.062,.025);
    else b(brass,x,y+.083,.091,.073,.038,.015).rotation.z=-.52;
   }
   return;
  case 'nordicFootmuffSeat':
   for(const x of [-.246,.246]){
    b(wood,x,.056,-.04,.076,.106,.646);b(wood,x,.104,.293,.074,.102,.093);
    b(wood,x,.235,-.053,.066,.175,.511);
   }
   b(cream,0,.334,.031,.524,.105,.515);
   b(dark,0,.496,-.223,.531,.296,.083).rotation.x=-.22;
   o(cream,0,.525,-.186,.446,.275,.108).rotation.x=-.19;
   o(blueish,0,.428,.146,.505,.243,.432);
   o(teal,0,.556,.078,.39,.158,.282).rotation.x=.41;
   b(cream,0,.551,-.008,.33,.04,.072);
   for(const z of [.076,.163,.255])b(ice,0,.526,z,.404,.026,.044);
   return;
  case 'nordicMittenRadiator':
   feet(steel,.159,.287,.144);b(steel,0,.205,-.082,.659,.063,.16);
   for(let i=-4;i<=4;i++){
    b(cream,i*.068,.452,-.085,.045,.463,.182);
    o(cream,i*.068,.687,-.085,.044,.074,.179);
   }
   b(steel,0,.677,.075,.679,.05,.053);
   for(const [x,c] of [[-.195,red],[.195,violet]] as const){
    o(c,x,.533,.124,.128,.225,.077).rotation.z=-x*.8;
    o(c,x-.063,.55,.119,.068,.101,.06).rotation.z=-.47;
    b(teal,x,.654,.124,.098,.041,.068);
   }
   b(steel,.348,.33,-.065,.078,.039,.078);o(brass,.372,.33,-.065,.068,.07,.064);return;
  case 'nordicDeerBootJack':
   b(wood,0,.066,.03,.656,.131,.462);b(dark,0,.148,-.017,.53,.109,.332).rotation.x=.14;
   o(wood,-.108,.314,-.03,.276,.225,.197);
   o(wood,.092,.433,-.027,.186,.224,.169).rotation.z=.3;
   o(dark,.185,.462,-.014,.131,.102,.111);o(ink,.227,.479,-.003,.063,.063,.069);
   o(ink,.132,.474,.058,.029,.028,.022);
   for(const z of [-.075,.072]){
    beam(wood,.123,.524,.069,.694,z,.035);
    beam(wood,.069,.643,.008,.701,z,.029);
    beam(wood,.087,.637,.148,.711,z,.03);
   }
   b(wood,-.242,.225,-.031,.098,.068,.145);b(dark,-.282,.206,.092,.101,.051,.093);
   return;
  case 'nordicWaffleIron':
   feet(wood,.296,.257,.153);b(wood,0,.34,0,.677,.077,.459);
   o(ink,-.084,.424,-.003,.472,.101,.303);
   b(dark,-.085,.556,-.126,.424,.069,.231).rotation.x=-.68;
   for(let i=-2;i<=2;i++){
    b(brass,-.091+i*.065,.486,.019,.016,.024,.207);
    b(brass,-.091,.488,.018+i*.039,.341,.024,.016);
   }
   b(wood,-.093,.456,.173,.084,.047,.199);
   o(cream,.244,.414,.089,.118,.056,.15);o(rose,.229,.448,.101,.093,.03,.119);
   return;
  case 'nordicPorridgeWarmer':
   b(dark,0,.053,0,.638,.104,.495);o(steel,0,.212,-.062,.277,.215,.277);
   o(teal,0,.392,-.063,.454,.267,.436);
   o(cream,0,.535,-.063,.451,.046,.418);
   o(brass,-.018,.559,-.047,.232,.026,.234);o(cream,-.027,.579,-.084,.104,.023,.116);
   for(const [x,z] of [[-.104,-.075],[.053,-.124],[.041,.023],[-.058,.007]])o(violet,x,.58,z,.035,.035,.036);
   b(wood,.134,.574,.079,.235,.024,.036).rotation.y=-.71;
   o(wood,.226,.581,.151,.093,.036,.067).rotation.y=-.71;
   o(wood,-.245,.328,.025,.123,.048,.084);o(wood,.244,.328,.026,.133,.049,.085);
   return;
  case 'japaneseHearthPlatform':
   b(wood,0,.075,0,.764,.148,.728);b(dark,0,.158,0,.63,.048,.577);b(ink,0,.186,0,.432,.024,.379);
   for(const x of [-.274,.274])b(wood,x,.213,0,.102,.08,.697);
   for(const z of [-.29,.292])b(wood,0,.213,z,.476,.082,.087);
   for(let i=-2;i<=2;i++)b(i%2?red:dark,i*.067,.226,i*.023,.068,.043,.237).rotation.y=i*.43;
   b(dark,-.303,.58,-.253,.051,.81,.056);b(dark,-.09,1.012,-.253,.477,.057,.061);
   b(brass,.102,.78,-.242,.026,.421,.027);o(ink,.103,.523,-.184,.239,.169,.229);
   ring(ink,.101,.618,-.183,.085,.059,.024,10);
   b(cream,.278,.256,.162,.093,.029,.139);
   return;
  case 'japaneseBattledoreDisplay':
   b(wood,0,.054,0,.689,.108,.402);b(dark,0,.181,-.103,.569,.095,.157);
   for(const [x,y,a,c] of [[-.174,.567,.19,red],[.18,.486,-.21,violet]] as const){
    b(dark,x,y-.239,-.015,.06,.352,.077).rotation.z=a;
    b(wood,x,y,-.013,.201,.435,.065).rotation.z=a;
    b(c,x,y+.022,.028,.177,.351,.029).rotation.z=a;
    o(cream,x,y+.053,.05,.09,.094,.023);
    b(teal,x-.022,y-.038,.05,.107,.103,.021).rotation.z=a+.29;
    o(brass,x+.039,y+.138,.052,.062,.065,.02);
   }
   o(ink,0,.155,.146,.075,.065,.075);
   for(let i=-1;i<=1;i++)b(cream,i*.028,.205,.145,.017,.081,.018).rotation.z=i*.36;
   return;
  case 'japaneseLanternStretcher':
   feet(dark,.326,.284,.165);b(wood,0,.361,0,.721,.079,.464);
   b(dark,-.234,.699,-.129,.06,.632,.064);b(wood,-.057,1.023,-.127,.448,.058,.072);
   b(dark,.124,.909,-.117,.038,.207,.039);
   for(let i=0;i<7;i++){
    const y=.51+i*.056,r=Math.sin((i+1)*Math.PI/8)*.187+.025;
    for(let k=0;k<10;k++){
     const a=k*Math.PI*.2;
     b(brass,.123+r*Math.sin(a),y,-.109+r*.87*Math.cos(a),r*.683,.013,.021).rotation.y=-a;
    }
   }
   b(cream,-.163,.433,.135,.284,.017,.191).rotation.y=.23;
   b(red,-.148,.448,.158,.205,.016,.071).rotation.y=-.21;
   o(steel,.218,.425,.132,.136,.044,.113);
   return;
  case 'japaneseLionMaskStand':
   b(wood,0,.048,0,.681,.096,.454);
   for(const x of [-.26,.26])b(dark,x,.398,-.057,.068,.636,.079);
   b(wood,0,.72,-.054,.62,.072,.129);
   for(let i=-3;i<=3;i++)b(teal,i*.077,.461,-.057,.084,.441,.069).rotation.z=i*.051;
   o(red,0,.842,.038,.416,.236,.251);o(red,0,.805,.15,.267,.122,.147);
   for(const x of [-.113,.112]){
    o(brass,x,.878,.146,.113,.102,.045);o(ink,x,.878,.175,.062,.061,.025);
    o(cream,x,.934,.098,.128,.05,.071).rotation.z=-x*3.5;
   }
   b(ink,0,.754,.18,.238,.054,.099);
   for(const x of [-.071,-.025,.025,.071])b(cream,x,.774,.224,.034,.044,.021);
   return;
  case 'japaneseMatchaWorkshop':
   feet(dark,.315,.286,.164);b(wood,0,.355,0,.703,.077,.49);
   b(teal,0,.408,.096,.432,.032,.235);
   for(const [x,z] of [[-.218,.039],[-.014,-.056],[.171,-.084]]){
    o(wood,x,.459,z,.123,.096,.12);
    o(cream,x,.571,z,.075,.171,.073);
    for(let i=0;i<8;i++){
     const a=i*Math.PI/4;
     b(brass,x+.045*Math.sin(a),.651,z+.045*Math.cos(a),.012,.084,.013).rotation.z=.19*Math.sin(a);
    }
   }
   o(green,.195,.431,.149,.143,.067,.133);o(tea,.195,.468,.149,.083,.019,.077);
   return;
  case 'fairJugglingPedestal':
   o(red,0,.057,0,.711,.112,.671);o(cream,0,.146,0,.642,.072,.608);
   o(violet,0,.281,0,.512,.211,.481);o(red,0,.414,0,.596,.063,.563);
   for(let i=0;i<8;i++){
    const a=i*Math.PI/4;b(i%2?rose:cream,.259*Math.sin(a),.271,.249*Math.cos(a),.094,.177,.031).rotation.y=a;
   }
   b(steel,0,.641,-.106,.054,.428,.053);b(steel,0,.847,-.106,.41,.059,.051);
   for(const [x,y,c] of [[-.166,.65,red],[.006,.799,brass],[.168,.659,teal]] as const){
    b(cream,x,y-.057,-.015,.039,.211,.042).rotation.z=x*1.48;
    o(c,x,y+.054,-.019,.123,.153,.124).rotation.z=x*1.48;
   }
   return;
  case 'fairTicketPunch':
   b(wood,0,.059,0,.695,.116,.425);b(red,0,.373,-.076,.547,.51,.356);
   b(cream,0,.641,-.03,.611,.063,.411);b(brass,.107,.687,.026,.323,.057,.231);
   b(wood,.106,.727,-.05,.226,.079,.108);
   b(steel,.107,.792,-.051,.091,.083,.103);
   beam(steel,.102,.797,.244,.891,-.046,.036);o(ink,.248,.891,-.043,.081,.061,.088);
   b(rose,-.166,.681,.091,.206,.028,.13).rotation.y=.11;
   for(const x of [-.214,-.157,-.097])b(cream,x,.698,.102,.034,.013,.079).rotation.y=.11;
   o(cream,-.156,.383,.115,.199,.105,.021);return;
  case 'fairCandyFloss':
   feet(steel,.26,.269,.193);b(red,0,.36,0,.632,.213,.428);
   b(cream,0,.435,.224,.462,.059,.023);
   o(steel,0,.507,0,.681,.1,.538);o(ink,0,.553,0,.554,.036,.448);
   o(steel,0,.603,0,.122,.095,.127);
   for(const [x,z,a] of [[-.19,.032,.21],[.15,.029,-.2],[.035,-.125,.06]]){
    b(wood,x,.669,z,.026,.231,.029).rotation.z=a;
    o(rose,x-Math.sin(a)*.085,.813,z,.193,.234,.191).rotation.z=a;
    o(cream,x-.025,.882,z,.114,.113,.132);
   }
   b(steel,.314,.55,-.105,.068,.077,.113);return;
  case 'fairPretzelRack':
   b(red,0,.057,0,.688,.114,.457);b(cream,0,.142,0,.669,.044,.431);
   b(red,0,.445,-.139,.616,.567,.103);b(rose,0,.762,-.12,.668,.093,.181);
   for(let i=-3;i<=3;i++)b(i%2?red:cream,i*.092,.783,-.067,.094,.068,.168).rotation.x=-.32;
   for(const [x,y] of [[-.166,.543],[.177,.541],[.007,.322]]){
    b(brass,x,y+.113,-.003,.053,.072,.113);
    ring(wood,x,y,.021,.113,.103,.025,10);
    beam(brass,x-.093,y-.03,x+.044,y+.063,.051,.024);
    beam(brass,x+.081,y-.02,x-.033,y+.067,.049,.025);
    for(const d of [-.08,0,.08])o(cream,x+d,y+.086-Math.abs(d)*.41,.049,.023,.024,.019);
   }
   return;
 }
}
