/** Original room-scale objects; each SKU has its own silhouette. Dimensions in tiles. */
const product=(names:readonly[string,string,string],icon:string,coin:number,stand:0|1|2)=>({names,icon,coin,stand});
export const INDOOR_FURNITURE={
 tatamiChair:product(['座椅子','Tatami floor chair','ざいす'],'🪑',52,0),
 nordicRocker:product(['北欧の揺り椅子','Nordic rocking chair','ほくおうの ゆりいす'],'🪑',95,0),
 shellChaise:product(['貝殻の寝椅子','Seashell chaise','かいがらの ねいす'],'🐚',116,0),
 mushroomStool:product(['きのこの丸椅子','Mushroom stool','きのこの まるいす'],'🍄',48,0),
 phoneBooth:product(['レトロ電話台','Retro telephone stand','レトロ でんわだい'],'☎️',82,0),
 starOrrery:product(['星巡りの天球儀','Star orrery','ほしめぐりの てんきゅうぎ'],'🪐',118,1),
 scienceCabinet:product(['理科室の薬品棚','Science cabinet','りかしつの やくひんだな'],'🧪',107,1),
 railwayClock:product(['駅舎の振り子時計','Station pendulum clock','えきしゃの ふりこどけい'],'🕰️',91,1),
 arcadeCabinet:product(['街角アーケード筐体','City arcade cabinet','まちかど アーケード きょうたい'],'🕹️',132,1),
 studioEasel:product(['アトリエの画架','Atelier easel','アトリエの がか'],'🎨',77,1),
 countryChurn:product(['農村のバター攪拌器','Farmhouse butter churn','のうそんの バターづくりき'],'🧈',61,2),
 urbanEspresso:product(['喫茶店のエスプレッソ台','Espresso station','きっさてんの エスプレッソだい'],'☕',126,2),
 seasideIceCart:product(['海辺のアイスカート','Seaside ice cart','うみべの アイスカート'],'🍦',110,2),
 antiqueCakeStand:product(['アンティークのケーキ台','Antique cake stand','アンティークの ケーキだい'],'🍰',73,2),
 lunarDispenser:product(['月面給水ステーション','Lunar water dispenser','げつめん きゅうすい ステーション'],'🚰',104,2),
 shojiScreen:product(['障子の衝立','Shoji privacy screen','しょうじの ついたて'],'🚪',85,0),
 readingPod:product(['雲の読書チェア','Cloud reading pod','くもの どくしょ チェア'],'☁️',142,0),
 tatamiKotatsu:product(['掘りごたつ風の座卓','Quilted low kotatsu','こたつの ざたく'],'🧣',122,0),
 parkGumball:product(['遊園地のガム販売機','Park gumball machine','ゆうえんちの ガムはんばいき'],'🍬',89,0),
 artDecoFan:product(['アールデコの扇風機','Art Deco floor fan','アールデコの せんぷうき'],'🌀',98,0),
 terraceDaybed:product(['海辺の天蓋ベッド','Coastal canopy daybed','うみべの てんがい ベッド'],'⛱️',146,0),
 schoolChalkboard:product(['教室の移動黒板','Classroom rolling chalkboard','きょうしつの いどう こくばん'],'📝',91,1),
 stainedLamp:product(['ステンドグラス照明','Stained-glass table lamp','ステンドグラスの ランプ'],'💡',127,1),
 loomFrame:product(['農家の機織り台','Farmhouse weaving loom','のうかの はたおりだい'],'🧵',119,1),
 glassTerrarium:product(['小さな温室の棚','Glass terrarium stand','ちいさな おんしつの たな'],'🪴',118,1),
 floatingBooks:product(['魔法の浮遊書見台','Floating magic book lectern','まほうの うく しょけんだい'],'📖',143,1),
 spacePrinter:product(['宇宙工房の立体プリンター','Orbital 3D printer','うちゅうこうぼうの りったい プリンター'],'🖨️',149,1),
 ramenCounter:product(['屋台のらーめん台','Ramen serving counter','やたいの ラーメンだい'],'🍜',109,2),
 potteryHutch:product(['陶器の飾り棚','Pottery hutch','とうきの かざりだな'],'🏺',96,2),
 samovarStation:product(['真鍮のサモワール台','Brass samovar station','しんちゅうの サモワールだい'],'🫖',115,2),
 dinerJukebox:product(['ダイナーのジュークボックス','Retro diner jukebox','ダイナーの ジュークボックス'],'🎶',134,2),
 iceShelf:product(['氷菓子の冷凍ケース','Frozen dessert display','こおりがしの れいとうケース'],'🧊',111,2),
 hangingHerbs:product(['ハーブの乾燥ラック','Hanging herb dryer','ハーブの かんそうラック'],'🌿',78,2),
} as const;
export type IndoorFurniture=keyof typeof INDOOR_FURNITURE;
export const INDOOR_FURNITURE_IDS=Object.keys(INDOOR_FURNITURE) as IndoorFurniture[];
export const isIndoorFurniture=(v:unknown):v is IndoorFurniture=>typeof v==='string'&&Object.hasOwn(INDOOR_FURNITURE,v);
export const INDOOR_FURNITURE_INVENTORY=Object.fromEntries(INDOOR_FURNITURE_IDS.map(id=>[id,{name:INDOOR_FURNITURE[id].names[0],price:Math.floor(INDOOR_FURNITURE[id].coin/2)}])) as Record<IndoorFurniture,{name:string;price:number}>;
type Piece=(c:string,x:number,y:number,z:number,w:number,h:number,d:number)=>{rotation:{x:number;y:number;z:number}};
export function buildIndoorFurniture(id:IndoorFurniture,b:Piece,o:Piece){
 const oak='#af794d',dark='#553d3d',cream='#f2deac',mint='#639f95',brass='#c59044';
 switch(id){
  case 'tatamiChair':
   b(dark,0,.085,0,.67,.13,.72);b('#b55150',0,.19,.06,.61,.13,.55);
   b(oak,0,.39,-.24,.62,.52,.09).rotation.x=-.16;b('#b55150',0,.43,-.22,.51,.36,.12).rotation.x=-.16;
   return;
  case 'nordicRocker':
   for(const x of [-.27,.27]){
    for(let i=-4;i<=4;i++){const z=i*.083;b(oak,x,.047+.39*z*z,z,.076,.054,.106).rotation.x=-z*.7;}
    for(const z of [-.22,.19])b(oak,x,.23,z,.058,.335,.064).rotation.x=z;
    b(oak,x,.52,-.04,.085,.065,.48);
   }
   b(mint,0,.38,0,.52,.091,.48);o(cream,0,.68,-.21,.51,.51,.12).rotation.x=-.21;return;
  case 'shellChaise':
   b('#5a898c',0,.09,0,.66,.15,.72);o('#9de1cf',0,.23,.06,.76,.22,.8);
   for(let i=-3;i<=3;i++)o('#e89f8e',i*.09,.58-Math.abs(i)*.035,-.26,.129,.57,.19).rotation.z=-i*.105;
   o('#ffdcba',0,.31,-.12,.55,.13,.43);return;
  case 'mushroomStool':
   o(cream,0,.215,0,.27,.43,.27);o('#ca5949',0,.425,0,.71,.295,.68);
   for(const [x,z,y] of [[-.16,.07,.54],[.13,.13,.535],[.14,-.12,.54],[-.08,-.18,.535],[0,.02,.569]])o('#f7dfae',x,y,z,.11,.026,.09);
   return;
  case 'phoneBooth':
   b('#ac5456',0,.07,0,.58,.14,.52);for(const x of [-.25,.25])b('#b56154',x,.52,-.14,.085,.9,.14);
   b('#a84449',0,.935,-.02,.66,.18,.58);b(oak,0,.44,.03,.55,.075,.43);
   o('#46565b',0,.53,.04,.34,.14,.25);b('#273c49',0,.62,-.015,.39,.07,.08);
   for(const x of [-.16,.16])o('#273c49',x,.615,.025,.09,.10,.12);
   for(let i=0;i<8;i++)o(cream,.083*Math.sin(i*Math.PI/4),.6,.085+.083*Math.cos(i*Math.PI/4),.027,.014,.027);return;
  case 'starOrrery':
   b('#42355d',0,.095,0,.53,.19,.5);b(brass,0,.35,0,.067,.43,.074);
   o('#f5c553',0,.595,0,.21,.21,.21);
   for(let i=0;i<24;i++){const a=i*Math.PI/12;b(brass,Math.cos(a)*.33,.595+Math.sin(a)*.092,Math.sin(a)*.255,.097,.025,.033).rotation.y=-a-Math.PI/2;}
   o('#86bbdc',.29,.64,.11,.135,.135,.135);o('#d88681',-.23,.525,-.166,.097,.097,.097);return;
  case 'scienceCabinet':
   b('#cdbd8c',0,.49,-.125,.67,.93,.12);
   for(const x of [-.32,.32])b('#7a9472',x,.5,0,.08,.97,.48);
   for(const y of [.06,.37,.68,.96])b('#7a9472',0,y,0,.72,.075,.48);
   for(const [x,y,c] of [[-.2,.49,'#ae768b'],[.12,.49,'#7ca29d'],[.18,.8,'#d8905a'],[-.14,.8,'#8296c3']] as const){
    o(c,x,y,.088,.135,.15,.129);b(cream,x,y+.086,.088,.066,.056,.068);
   }return;
  case 'railwayClock':
   b(dark,0,.06,0,.49,.12,.43);b(oak,0,.345,-.06,.31,.61,.29);b('#4a3b3a',0,.37,.092,.204,.38,.041);
   b(brass,.026,.41,.124,.027,.23,.035).rotation.z=-.14;o(brass,.046,.281,.129,.119,.116,.035);
   o(dark,0,.79,-.038,.57,.54,.35);o(cream,0,.795,.143,.458,.449,.035);
   b(dark,.05,.803,.168,.15,.021,.014).rotation.z=.26;b(dark,-.02,.845,.17,.026,.159,.014).rotation.z=.31;return;
  case 'arcadeCabinet':
   b('#312c64',0,.404,-.025,.65,.81,.57);b('#b05c89',0,.853,-.06,.65,.18,.51);
   b('#202d48',0,.662,.27,.55,.235,.045);b('#7bc5be',0,.663,.299,.439,.178,.013);
   b('#bd6caa',0,.472,.305,.64,.085,.21);b('#352c47',-.16,.55,.34,.036,.083,.035);o('#ed8472',-.16,.604,.34,.07,.07,.07);
   for(const [x,c] of [[.08,'#ecba61'],[.18,'#86bd9f']] as const)b(c,x,.522,.354,.067,.023,.066);return;
  case 'studioEasel':
   for(const x of [-.24,.24])b(oak,x,.48,.028,.055,.98,.056).rotation.z=x*.55;
   b(oak,0,.45,-.19,.065,.94,.058).rotation.x=.47;
   b(oak,0,.422,.11,.63,.066,.13);b('#f7e7c4',0,.678,.113,.53,.477,.052);
   b('#7bacbb',0,.684,.149,.46,.41,.012);o('#ffca71',.117,.779,.158,.111,.115,.015);
   o('#508674',-.05,.591,.157,.36,.15,.013);o('#709371',.105,.549,.163,.25,.089,.013);return;
  case 'countryChurn':
   o(oak,0,.255,0,.51,.52,.49);
   for(const y of [.111,.392])o('#777577',0,y,0,.47,.073,.456);
   b(dark,0,.495,0,.43,.058,.409);b(oak,0,.68,0,.065,.35,.065);
   b(cream,0,.855,0,.26,.08,.085);return;
  case 'urbanEspresso':
   b(dark,0,.307,0,.68,.61,.53);b(oak,0,.638,0,.77,.085,.67);
   b('#5b6464',0,.792,-.095,.64,.23,.37);b('#d4a464',0,.85,.1,.55,.10,.037);
   b(dark,-.12,.762,.19,.20,.042,.189);
   for(const x of [-.10,.10]){o(cream,x,.695,.17,.14,.04,.14);b('#c98f83',x,.741,.17,.081,.07,.081);}return;
  case 'seasideIceCart':
   b('#5b9ca7',0,.324,.025,.68,.47,.47);b(cream,0,.583,.025,.75,.065,.55);
   for(const x of [-.36,.36]){
    o(dark,x,.16,.14,.088,.31,.31);o(brass,1.12*x,.16,.14,.028,.181,.18);
    b('#c78555',x*.83,.76,0,.036,.31,.036);
   }
   for(let i=0;i<5;i++)o(i%2?'#ec9478':'#ffedd0',(i-2)*.145,.923,0,.15,.135,.63);return;
  case 'antiqueCakeStand':
   o('#794e67',0,.101,0,.55,.20,.52);b(brass,0,.34,0,.10,.5,.10);
   o(brass,0,.526,0,.72,.082,.64);o(cream,0,.602,0,.564,.13,.52);
   o('#d18990',0,.646,0,.55,.073,.506);
   for(let i=0;i<5;i++){const a=i*Math.PI*2/5;o('#b84e55',.18*Math.cos(a),.7,.16*Math.sin(a),.078,.09,.073);}
   o('#bde4de',0,.813,0,.05,.058,.05);for(let i=0;i<12;i++){const a=i*Math.PI/6;o('#a4d5cd',.327*Math.cos(a),.56,.287*Math.sin(a),.038,.056,.039);}return;
  case 'lunarDispenser':
   b('#66759c',0,.085,0,.69,.17,.64);
   for(const x of [-.24,.24])b('#a6c4cf',x,.437,-.058,.15,.67,.397);
   o('#71afb7',0,.812,-.061,.53,.36,.48);b('#4b587c',0,.548,.151,.38,.22,.082);
   b('#efcf6a',0,.503,.208,.094,.072,.085);b('#7edbc7',0,.396,.274,.041,.136,.038);
   o('#bbdbe2',0,.271,.247,.23,.079,.243);return;
  case 'shojiScreen':
   for(const x of [-.34,0,.34])b(oak,x,.47,-.08,.039,.93,.047);
   for(const x of [-.17,.17]){b('#f4e5bb',x,.48,-.09,.319,.825,.027);b(dark,x,.057,-.08,.21,.106,.28);}
   for(const y of [.08,.28,.48,.68,.89])b(oak,0,y,-.069,.71,.034,.05);
   return;
  case 'readingPod':
   o('#665774',0,.067,0,.64,.134,.65);b('#996f61',0,.22,0,.125,.3,.135);
   o('#8397bd',0,.49,-.16,.78,.65,.41);o('#b8c9e3',0,.45,.045,.722,.39,.69);
   o('#d9a5bc',0,.52,-.09,.45,.245,.19);
   for(const x of [-.28,.28])o('#d8e3eb',x,.54,.11,.158,.21,.43);
   return;
  case 'tatamiKotatsu':
   for(const x of [-.24,.24])for(const z of [-.23,.23])b(dark,x,.145,z,.081,.29,.081);
   b('#6f496a',0,.309,0,.75,.14,.72);
   for(const x of [-.35,.35])b('#9f6282',x,.215,0,.083,.25,.69).rotation.z=x*.31;
   for(const z of [-.33,.33])b('#9f6282',0,.215,z,.695,.25,.083).rotation.x=-z*.32;
   b(oak,0,.421,0,.77,.086,.74);
   o(cream,.12,.477,.09,.192,.033,.181);o('#c79149',.12,.506,.09,.108,.052,.1);
   return;
  case 'parkGumball':
   o(dark,0,.079,0,.59,.158,.57);b('#bd434d',0,.3,0,.225,.47,.235);
   b('#d86a58',0,.493,0,.47,.133,.37);o('#b0d6d8',0,.705,-.01,.474,.449,.444);
   for(const [x,y,z,c] of [[-.092,.71,.146,'#de807f'],[.087,.744,.13,'#dfb454'],[-.13,.643,.12,'#80a880'],[.07,.636,.155,'#9d83b0'],[.13,.661,.111,'#de884d'],[-.04,.807,.126,'#dcbe76']] as const)o(c,x,y,z,.071,.072,.068);
   b(dark,0,.449,.193,.157,.085,.028);b(brass,.063,.525,.195,.103,.046,.044);o('#bd434d',0,.93,0,.139,.064,.134);
   return;
  case 'artDecoFan':
   o(brass,0,.048,0,.545,.096,.52);b(dark,0,.306,0,.091,.51,.11);
   o('#817966',0,.672,-.055,.59,.61,.17);
   o('#454c4c',0,.672,.039,.532,.545,.047);
   for(let i=0;i<3;i++){const a=i*Math.PI*2/3;o(mint,.112*Math.sin(a),.67+.112*Math.cos(a),.075,.155,.27,.06).rotation.z=-a-.4;}
   for(let i=0;i<12;i++){const a=i*Math.PI/6;b(brass,.272*Math.sin(a),.671+.27*Math.cos(a),.085,.037,.038,.024);}
   o(brass,0,.671,.12,.095,.097,.067);return;
  case 'terraceDaybed':
   b('#7f6859',0,.16,0,.77,.21,.749);b('#83aaa9',0,.302,0,.735,.127,.721);
   for(const x of [-.35,.35])for(const z of [-.34,.34])b(oak,x,.47,z,.057,.94,.055);
   for(let i=0;i<5;i++)b(i%2?'#70a8a6':'#faf0c8',(i-2)*.148,.919,0,.151,.051,.738);
   o('#fbedd7',-.18,.393,-.226,.238,.092,.199);o('#ed975e',.15,.39,-.223,.242,.091,.193);
   return;
  case 'schoolChalkboard':
   for(const x of [-.331,.331]){
    b(oak,x,.45,0,.044,.82,.06);b(dark,x,.081,0,.062,.06,.429);
    for(const z of [-.16,.16])o('#4a5657',x,.05,z,.05,.1,.093);
   }
   b(oak,0,.627,0,.772,.516,.077);b('#3e6660',0,.629,.044,.688,.434,.022);
   b(cream,-.152,.684,.062,.145,.014,.012);b(cream,-.15,.648,.062,.138,.012,.012);
   b('#b0c983',.121,.615,.063,.011,.146,.012).rotation.z=-.45;
   b('#b0c983',.151,.553,.063,.108,.013,.012);b('#dfcb9f',0,.377,.075,.734,.043,.125);
   return;
  case 'stainedLamp':
   o(brass,0,.051,0,.536,.102,.512);b(dark,0,.299,0,.086,.462,.09);
   o('#f6c990',0,.61,0,.62,.316,.594);
   for(let i=0;i<12;i++){const a=i*Math.PI/6;b(['#99547b','#7b9ca6','#bb785e','#d9a049'][i%4],.292*Math.cos(a),.566,.278*Math.sin(a),.15,.197,.048).rotation.y=-a-Math.PI/2;}
   o(brass,0,.762,0,.145,.113,.14);return;
  case 'loomFrame':
   for(const x of [-.31,.31]){b(oak,x,.454,0,.057,.9,.081);b(dark,x,.052,.032,.14,.103,.52);}
   b(oak,0,.852,0,.688,.08,.085);b(oak,0,.405,.075,.685,.08,.153);
   for(let i=0;i<13;i++)b(i%2?'#f5d3a3':'#b79ca2',(i-6)*.038,.613,.087,.013,.401,.014);
   b('#868ab1',0,.513,.111,.512,.119,.022);b('#be7656',0,.473,.126,.511,.038,.018);
   b(cream,.059,.44,.149,.31,.029,.055).rotation.z=.13;return;
  case 'glassTerrarium':
   for(const x of [-.28,.28])for(const z of [-.238,.238])b(dark,x,.221,z,.073,.442,.073);
   b(oak,0,.457,0,.686,.078,.585);b('#89725c',0,.517,0,.66,.053,.557);
   for(const x of [-.31,.31])for(const z of [-.259,.259])b('#71a49f',x,.643,z,.033,.25,.035);
   for(const z of [-.259,.259]){
    b('#71a49f',-.155,.828,z,.35,.031,.03).rotation.z=.39;b('#71a49f',.155,.828,z,.35,.031,.03).rotation.z=-.39;
   }
   b('#71a49f',0,.893,0,.033,.028,.545);
   for(const [x,y,z,c] of [[-.13,.619,0,'#5a946a'],[.1,.579,.081,'#76a672'],[.14,.657,-.074,'#8bb27c']] as const)o(c,x,y,z,.165,.177,.17);
   return;
  case 'floatingBooks':
   b('#66537c',0,.069,0,.65,.138,.61);o('#8573a0',0,.23,0,.386,.33,.378);
   b('#d69966',0,.413,0,.073,.34,.078);b('#756097',0,.585,0,.496,.087,.332).rotation.x=-.28;
   for(const x of [-.15,.15]){b(cream,x,.772,.02,.29,.05,.357).rotation.z=x*.94;for(const z of [-.07,.01,.095])b('#b99c7b',x,.802,z,.231,.012,.014);}
   for(const [x,y,z] of [[.256,.929,.097],[-.27,.88,-.091],[.059,1.014,-.147]])o('#f5c96b',x,y,z,.049,.071,.052);
   return;
  case 'spacePrinter':
   b('#73708d',0,.241,0,.668,.482,.516);
   b('#3e5269',0,.511,0,.756,.078,.577);
   for(const x of [-.331,.331])b('#b6d0cb',x,.734,-.052,.078,.423,.431);
   b('#7e8eac',0,.937,-.044,.742,.065,.448);
   b('#455264',0,.85,.079,.649,.042,.053);
   b('#f09f69',.115,.792,.094,.144,.108,.084);o('#89c9d0',0,.604,.04,.23,.13,.218);
   b('#9bc9c0',.106,.363,.272,.268,.137,.025);return;
  case 'ramenCounter':
   b(dark,0,.215,0,.732,.428,.551);b(oak,0,.461,0,.816,.077,.658);
   for(const x of [-.35,.35])b(dark,x,.691,-.218,.057,.463,.056);
   b('#9c534c',0,.912,-.183,.797,.07,.248);
   for(const x of [-.242,0,.242])b('#b97163',x,.809,-.098,.22,.146,.025);
   for(const x of [-.181,.187]){o('#ac6952',x,.536,.105,.213,.133,.199);o('#f3d898',x,.577,.105,.179,.026,.169);o(mint,x+.034,.592,.099,.061,.025,.075);}
   return;
  case 'potteryHutch':
   b(oak,0,.32,-.04,.704,.64,.514);
   for(const x of [-.299,.299])b(oak,x,.695,-.075,.076,.421,.441);
   b(oak,0,.885,-.082,.704,.052,.445);b('#b18254',0,.741,-.276,.59,.23,.047);
   for(const x of [-.163,.163]){b('#c18e5b',x,.312,.226,.3,.443,.038);o(brass,x*.49,.315,.252,.037,.039,.027);}
   o('#97a1b1',-.16,.733,-.021,.176,.195,.173);o('#ce927b',.126,.715,-.013,.158,.148,.152);
   b(cream,-.16,.828,-.021,.056,.052,.05);
   return;
  case 'samovarStation':
   b(dark,0,.227,0,.665,.452,.53);b(oak,0,.462,0,.708,.062,.591);
   o(brass,0,.685,0,.354,.388,.331);o('#dfad57',0,.889,0,.192,.074,.185);
   b(dark,0,.944,0,.084,.065,.087);
   for(const x of [-.182,.182]){b(dark,x,.716,0,.067,.036,.077);o(brass,x*1.11,.685,0,.055,.129,.112);}
   b(brass,.044,.635,.196,.062,.048,.142);o(cream,.051,.535,.218,.107,.066,.109);return;
  case 'dinerJukebox':
   b('#834f71',0,.283,-.035,.741,.563,.535);o('#d59370',0,.708,-.068,.729,.524,.41);
   o('#7e5c91',0,.71,.143,.572,.369,.064);o('#96b6bd',0,.733,.182,.421,.153,.033);
   b('#d8af79',0,.462,.249,.636,.102,.053);b(dark,0,.266,.248,.602,.23,.048);
   for(const x of [-.21,-.105,0,.105,.21])b('#d09c5c',x,.265,.279,.032,.171,.021);
   return;
  case 'iceShelf':
   b('#99b7bd',0,.244,-.012,.794,.487,.619);b('#587f8c',0,.31,.302,.746,.198,.023);
   for(const x of [-.367,.367])b('#c5e3dd',x,.608,-.041,.058,.253,.562);
   for(const z of [-.305,.227])b('#c5e3dd',0,.713,z,.788,.041,.039);b('#586675',0,.606,-.295,.766,.228,.058);
   for(const [x,c] of [[-.24,'#a891b6'],[0,'#d9a0a0'],[.24,'#9fbc83']] as const){
    b(cream,x,.507,-.028,.192,.055,.318);for(const z of [-.108,.045])o(c,x,.557,z,.165,.1,.153);
   }
   return;
  case 'hangingHerbs':
   for(const x of [-.31,.31]){b(oak,x,.41,0,.059,.823,.077);b(dark,x,.049,0,.133,.09,.395);}
   b(oak,0,.812,0,.717,.062,.098);
   for(const [x,len,c] of [[-.221,.282,'#7ea566'],[0,.336,'#9c77a7'],[.22,.221,'#7e9761']] as const){
    b(cream,x,.758,0,.018,.125,.02);b('#8f694f',x,.685-len/2,0,.026,len,.035);
    for(const dx of [-.053,0,.055])o(c,x+dx,.65-len,0,.065,len*.86,.075).rotation.z=dx*4;
   }
   b(dark,0,.091,0,.54,.105,.315);return;
 }
}
