/** Standalone original furnishings for a small island's tailor, secondhand books and florist. */
const item=(names:readonly[string,string,string],icon:string,coin:number,stand:0|1|2)=>({names,icon,coin,stand});
export const INDOOR_FURNITURE_WAVE_TWENTY_B={
 tailorPressSleeve:item(['仕立て屋の袖まんじゅう台','Tailor’s sleeve pressing horse','したてやの そでまんじゅうだい'],'🧵',121,0),
 tailorRulerArch:item(['曲線定規を掛ける丸窓棚','Curved ruler round-window rail','きょくせんじょうぎを かける まるまどだな'],'📏',99,1),
 tailorTicketPocket:item(['受け取り札の布ポケット掛け','Alteration-ticket pocket rail','うけとりふだの ぬのポケットかけ'],'🏷️',91,2),
 tailorCurtainedMirror:item(['丸い姿見と布の試着仕切り','Round fitting mirror and privacy curtain','まるい すがたみと ぬのの しちゃくしきり'],'🪞',148,0),
 tailorCoatTurner:item(['仮縫いコートの回転飾り台','Basted coat turntable display','かりぬいコートの かいてんかざりだい'],'🧥',145,1),
 tailorHemPegLine:item(['すそ丈をそろえる印つけ柱','Tailor’s hem marking post','すそたけを そろえる しるしつけばしら'],'📍',106,2),
 tailorPatternRolledCassette:item(['型紙ロールの扇形差し','Fan-shaped rolled-pattern rack','かたがみロールの おうぎがたさし'],'📜',114,0),
 tailorClothSwatchStair:item(['布見本をめくる階段見本台','Stepped draping swatch display','ぬのみほんを めくる かいだんみほんだい'],'🪡',119,1),
 tailorVelvetButtonTray:item(['ボタンを選ぶビロード盆','Velvet-lined button selection tray','ボタンを えらぶ ビロードぼん'],'🔘',95,2),
 tailorRibbonWeighFrame:item(['リボンを量る吊りはかり棚','Ribbon shop hanging balance shelf','リボンを はかる つりはかりだな'],'🎀',125,0),
 tailorGarmentCoverRack:item(['仕上がり服の袋を並べる片持ち掛け','Cantilever rack of finished garment bags','しあがりふくの ふくろを ならべる かたもちかけ'],'🛍️',136,1),
 tailorBraidTurnFrame:item(['組みひもを巻いた輪の飾り枠','Braided cord hoop display','くみひもを まいた わの かざりわく'],'🪢',112,2),
 bookshopReturnSled:item(['返却本を運ぶ低いブックそり','Secondhand book return sled','へんきゃくぼんを はこぶ ひくい ブックそり'],'📚',102,0),
 bookshopDustJacketArms:item(['本の表紙を広げて飾る羽根台','Dust-jacket wings display','ほんの ひょうしを ひろげて かざる はねだい'],'📖',115,1),
 bookshopMapTambour:item(['古地図を引き出す丸ぶた棚','Antique map tambour cabinet','こちずを ひきだす まるぶただな'],'🗺️',149,2),
 bookshopQuoteLantern:item(['今日の一行を透かす紙灯箱','Today’s quotation paper lightbox','きょうの いちぎょうを すかす かみあかりばこ'],'📃',121,0),
 bookshopOddSizedBookends:item(['大判本を支えるふた山の書架','Twin-ridge folio bookends','おおばんぼんを ささえる ふたやまの しょか'],'📕',108,1),
 bookshopReadingNiche:item(['一人で立ち読みする小窓ついたて','Little browsing nook screen','ひとりで たちよみする こまどついたて'],'📗',144,2),
 bookshopBookmarkSpinner:item(['余り紙しおりの風車売り台','Pinwheel bookmark display','あまりがみしおりの かざぐるまうりだい'],'🔖',101,0),
 bookshopMendingPlaten:item(['古本の背を押さえる手回し台','Hand-crank book spine press','ふるほんの せを おさえる てまわしだい'],'📘',141,1),
 bookshopSerialPocket:item(['続き番号で分ける雑誌投げ込み棚','Numbered serial magazine pockets','つづきばんごうで わける ざっしなげこみだな'],'📰',115,2),
 bookshopCounterBellStoop:item(['呼び鈴と小銭受けの入口小棚','Doorstep bell and change shelf','よびりんと こぜにうけの いりぐちこだな'],'🔔',94,0),
 bookshopBrowsingWheel:item(['本を寝かせて回す多面棚','Rotating slanted book carousel','ほんを ねかせて まわす ためんだな'],'📙',155,1),
 bookshopPaperTwineNook:item(['古本包み紙と麻ひもの壁端ラック','Book wrapping paper and twine rack','ふるほんつつみがみと あさひもの かべはしラック'],'📦',117,2),
 floristWetBucketHorseshoe:item(['切り花バケツの馬蹄形置き台','Horseshoe cut-flower bucket rack','きりばなバケツの ばていがたおきだい'],'🪣',127,0),
 floristDrainTileRiser:item(['水切りれんがと受け皿の台','Florist drip-brick riser','みずきりれんがと うけざらの だい'],'🧱',103,1),
 floristBouquetConeStand:item(['花束を斜めに迎える円すい立て','Slanted bouquet cone stand','はなたばを ななめに むかえる えんすいたて'],'💐',121,2),
 floristDryPetalScreen:item(['花びらを乾かす網窓','Petal drying screen','はなびらを かわかす あみまど'],'🌸',112,0),
 floristBudSizingLadder:item(['つぼみを高さで見せる枝はしご','Bud grading branch ladder','つぼみを たかさで みせる えだはしご'],'🪴',119,1),
 floristCorsageRail:item(['胸花を並べる曲げ木の柵','Bentwood corsage display rail','むねばなを ならべる まげきの さく'],'🌺',108,2),
 floristWaterJugReservoir:item(['水差しを傾けるひしゃく棚','Tilting pitcher and ladle stand','みずさしを かたむける ひしゃくだな'],'🫗',126,0),
 floristSprigCardBell:item(['枝の見本と便りを挟む掲示鉢','Sprig sample and note pot','えだの みほんと たよりを はさむ けいじばち'],'🌿',99,1),
 floristCrescentWindowBox:item(['窓辺に置く三日月寄せ植え台','Crescent window flower box','まどべに おく みかづきよせうえだい'],'🌙',143,2),
 floristRoundWreathHanger:item(['輪飾りを三段で選ぶ枝掛け','Three-tier wreath branch hanger','わかざりを さんだんで えらぶ えだかけ'],'🌼',135,0),
 floristStemBundleSling:item(['茎束を休ませる吊り布台','Hanging cloth sling for stems','くきたばを やすませる つりぬのだい'],'🌷',118,1),
 floristParlorCondolenceVase:item(['花屋の手紙受けつき一輪台','Single-stem vase with florist card rest','はなやの てがみうけつき いちりんだい'],'🌹',104,2),
} as const;
export type IndoorFurnitureWaveTwentyB=keyof typeof INDOOR_FURNITURE_WAVE_TWENTY_B;
export const isIndoorFurnitureWaveTwentyB=(id:string):id is IndoorFurnitureWaveTwentyB=>Object.hasOwn(INDOOR_FURNITURE_WAVE_TWENTY_B,id);
type Piece=(c:string,x:number,y:number,z:number,w:number,h:number,d:number)=>{rotation:{x:number;y:number;z:number}};
export function buildIndoorFurnitureWaveTwentyB(id:IndoorFurnitureWaveTwentyB,b:Piece,o:Piece){
 const oak='#a27654',pine='#d1a87f',dark='#584f4a',cream='#eedbb4',brass='#c09d61',glass='#a3c8c9';
 const teal='#729f91',ink='#566f91',rose='#b7797c',leaf='#849665',paper='#f3deaf',berry='#884d64';
 const rod=(c:string,x:number,y:number,z:number,u:number,v:number,w:number,d:number)=>{
  const dx=u-x,dy=v-y,dz=w-z,len=Math.hypot(dx,dy,dz),m=b(c,(x+u)/2,(y+v)/2,(z+w)/2,d,len,d);
  m.rotation.z=-Math.asin(dx/len);m.rotation.x=Math.atan2(dz,dy);
 };
 const rim=(c:string,x:number,y:number,z:number,rx:number,ry:number,d:number,flat=false,n=10)=>{
  const at=(i:number)=>{const a=i/n*Math.PI*2;return [x+Math.cos(a)*rx,y+(flat?0:Math.sin(a)*ry),z+(flat?Math.sin(a)*ry:0)] as const;};
  for(let i=0;i<n;i++)rod(c,...at(i),...at(i+1),d);
 };
 const legs=(c:string,h:number,sx:number,sz:number)=>{for(const x of [-sx,sx])for(const z of [-sz,sz])b(c,x,h/2,z,.051,h,.051);};
 const book=(c:string,x:number,y:number,z:number,w=.09,h=.21,d=.17,tilt=0)=>{
  b(c,x,y,z,w,h,d).rotation.z=tilt;b(paper,x,y,z+.010,w*.76,h*.87,d).rotation.z=tilt;
 };
 const sprig=(c:string,x:number,y:number,z:number,height=.19)=>{
  rod(leaf,x,y,z,x+.021,y+height,z,.017);
  o(leaf,x-.023,y+height*.39,z,.057,.031,.031).rotation.z=.37;
  o(c,x+.022,y+height,z,.079,.070,.067);
 };
 switch(id){
  case 'tailorPressSleeve':
   legs(oak,.437,.238,.112);b(pine,0,.459,0,.567,.062,.319);
   o(cream,-.043,.542,.029,.441,.123,.146).rotation.y=.21;
   o(rose,.137,.546,.055,.169,.135,.118).rotation.y=.21;
   rod(dark,-.20,.344,-.094,.207,.344,-.094,.047);o(brass,-.097,.497,-.087,.103,.041,.054);return;
  case 'tailorRulerArch':
   b(oak,0,.062,-.01,.580,.12,.390);b(leaf,0,.574,-.121,.526,.759,.057);
   rim(brass,0,.619,-.074,.203,.235,.026,false,14);
   rod(cream,-.147,.357,-.055,.113,.804,-.042,.045);
   for(const [x,y,c] of [[-.11,.616,pine],[.051,.467,rose],[.115,.731,cream]] as const){
    o(c,x,y,-.035,.073,.142,.031).rotation.z=.36;b(brass,x,y+.064,-.004,.022,.036,.021);
   }return;
  case 'tailorTicketPocket':
   b(pine,0,.060,-.035,.558,.106,.340);rod(dark,-.255,.06,-.105,-.255,.861,-.105,.048);
   rod(dark,.253,.06,-.122,.253,.818,-.122,.048);
   rod(brass,-.269,.789,-.104,.271,.764,-.105,.037);
   for(const [i,x] of [-.158,.004,.166].entries()){
    const y=.587-i*.033;b([teal,rose,ink][i],x,y,-.069,.134,.294,.023).rotation.z=.068;
    b(cream,x,y+.024,-.037,.098,.102,.035).rotation.z=-.15+i*.12;
    b(oak,x,y-.029,-.015,.127,.112,.034).rotation.z=.068;
   }return;
  case 'tailorCurtainedMirror':
   b(oak,0,.069,-.011,.719,.135,.392);rod(brass,-.303,.118,-.095,-.308,1.114,-.095,.048);
   rod(brass,.309,.118,-.095,.308,1.114,-.095,.048);rod(brass,-.311,1.071,-.098,.312,1.071,-.098,.038);
   o(glass,-.113,.708,-.062,.325,.492,.042);rim(dark,-.113,.708,-.037,.178,.249,.027,false,14);
   for(let i=0;i<6;i++)b(i%2?rose:berry,.101+i*.035,.575,-.071+(i%2)*.018,.046,.878-i*.027,.053).rotation.z=i*.017;
   rod(cream,.128,.436,-.026,.307,.486,-.024,.029);return;
  case 'tailorCoatTurner':
   o(oak,0,.072,0,.635,.134,.582);o(brass,0,.141,0,.395,.031,.377);
   rod(dark,0,.13,0,0,.949,0,.045);
   o(teal,0,.671,.011,.266,.222,.136);b(teal,0,.506,.025,.278,.240,.148);
   for(const [x,s] of [[-.167,1],[.166,-1]] as const){
    b(ink,x,.629,.026,.083,.305,.094).rotation.z=s*.269;
    b(cream,x*.40,.737,.1,.046,.151,.025).rotation.z=s*-.43;
   }
   for(let i=0;i<3;i++)o(brass,.025,.485+i*.073,.101,.025,.025,.019);return;
  case 'tailorHemPegLine':
   b(dark,-.025,.049,-.012,.323,.093,.298);rod(oak,-.086,.089,-.05,-.084,1.045,-.05,.060);
   b(pine,-.051,.574,-.031,.112,.874,.064);
   for(let i=0;i<10;i++)b(i%3===0?dark:brass,-.049,.182+i*.077,.008,i%3===0?.086:.044,.014,.016);
   b(ink,.062,.475,.031,.159,.057,.121);rod(glass,.093,.463,.047,.162,.526,.084,.041);return;
  case 'tailorPatternRolledCassette':
   o(oak,0,.048,-.021,.619,.087,.332);
   for(let i=0;i<5;i++){
    const x=-.236+i*.117,y=.413-.031*Math.abs(i-2);
    b(i%2?pine:oak,x,.233,-.036,.104,.286,.162).rotation.z=(2-i)*.102;
    b([paper,glass,cream,pine,rose][i],x,y,-.012,.07,.434-i*.026,.072).rotation.z=(2-i)*.142;
    o(brass,x+(i-2)*.023,y+.202-i*.01,-.009,.082,.043,.079);
   }return;
  case 'tailorClothSwatchStair':
   b(dark,0,.061,0,.637,.119,.445);
   for(let i=0;i<4;i++){
    const x=-.234+i*.151,h=.20+i*.125;b(oak,x,h/2,-.015,.139,h,.315);
    rod(brass,x-.05,h+.065,-.125,x+.052,h+.065,-.126,.022);
    b([rose,leaf,ink,cream][i],x,h+.036,-.074,.102,.033,.243).rotation.x=-.27;
    b([berry,teal,glass,pine][i],x,h-.025,.041,.102,.165,.028).rotation.x=.25;
   }return;
  case 'tailorVelvetButtonTray':
   b(oak,0,.076,-.034,.501,.149,.438);b(berry,0,.152,-.028,.464,.031,.374);
   for(const x of [-.242,.242])b(brass,x,.171,-.033,.027,.083,.426);
   rod(pine,-.225,.174,.178,.231,.174,.178,.050);
   o(brass,-.133,.183,-.10,.096,.034,.075);o(teal,-.019,.185,-.105,.067,.035,.067);
   b(paper,.110,.187,-.070,.067,.040,.103).rotation.y=.31;
   o(rose,-.103,.186,.051,.085,.040,.067);o(glass,.043,.191,.072,.109,.066,.069);
   for(const x of [-.011,.037,.078])o(dark,x,.222,.073,.015,.013,.016);return;
  case 'tailorRibbonWeighFrame':
   b(oak,0,.056,-.023,.607,.107,.363);rod(dark,0,.11,-.097,0,.895,-.097,.056);
   rod(brass,-.267,.683,-.033,.278,.746,-.025,.041);o(brass,0,.785,-.081,.087,.078,.078);
   for(const [x,y,c] of [[-.201,.489,rose],[.215,.547,teal]] as const){
    rod(dark,x-.069,y,-.005,x,y+.191,-.038,.021);rod(dark,x+.070,y,.0,x,y+.191,-.038,.021);
    o(brass,x,y,-.011,.193,.041,.153);o(c,x,y+.050,-.010,.131,.058,.105);o(cream,x,y+.075,-.010,.062,.029,.054);
   }return;
  case 'tailorGarmentCoverRack':
   b(dark,0,.052,-.081,.568,.103,.293);rod(oak,-.246,.102,-.127,-.237,1.062,-.127,.053);
   rod(brass,-.239,1.015,-.105,.291,1.015,-.105,.036);
   for(let i=0;i<3;i++){
    const x=-.087+i*.142,y=.666-i*.032;
    rod(brass,x,.987,-.105,x,.883,-.077,.022);
    o([teal,ink,rose][i],x,y+.096,-.065,.150,.182,.069);
    b([teal,ink,rose][i],x,y-.085,-.067,.141,.364,.067).rotation.z=i*.039;
    b(cream,x,y+.055,-.022,.057,.077,.028).rotation.z=-.19;
   }return;
  case 'tailorBraidTurnFrame':
   o(oak,0,.052,.02,.481,.100,.408);rod(oak,-.183,.099,-.052,-.249,.798,-.052,.065);
   rod(oak,.183,.099,-.052,.249,.798,-.052,.065);
   rim(brass,0,.557,-.012,.226,.243,.035,false,12);
   rim(cream,.013,.557,.013,.181,.208,.027,false,11);
   for(let i=0;i<5;i++)rod([rose,ink,teal,brass,paper][i],-.157+.067*i,.415,.017,.159-.065*i,.696,.033,.019);
   o(berry,.062,.270,.035,.091,.103,.070);return;
  case 'bookshopReturnSled':
   b(oak,0,.242,0,.608,.095,.382);for(const x of [-.183,.185]){
    rod(dark,x,.061,-.174,x,.073,.218,.057);rod(dark,x,.058,.194,x,.197,.287,.045);
    rod(oak,x,.078,-.107,x,.218,-.105,.053);
    rod(oak,x,.078,.117,x,.218,.117,.053);
   }
   book(rose,-.146,.391,.02,.094,.206,.218,-.19);book(leaf,-.047,.387,.02,.087,.186,.165,-.10);
   book(ink,.056,.407,.028,.088,.237,.191,.06);book(cream,.159,.359,.043,.106,.149,.242,.14);return;
  case 'bookshopDustJacketArms':
   o(oak,0,.063,-.029,.633,.12,.380);rod(brass,0,.120,-.109,0,.845,-.109,.065);
   for(const [s,c] of [[-1,ink],[1,rose]] as const){
    const x=.156*s;rod(oak,0,.488,-.083,.226*s,.766,-.096,.041);
    b(c,x,.586,-.054,.307,.442,.049).rotation.y=.36*s;
    b(cream,x*1.12,.585,-.014,.133,.278,.024).rotation.y=.36*s;
    rod(brass,x,.318,-.041,x,.859,-.041,.026);
   }
   b(dark,0,.351,-.042,.081,.552,.053);return;
  case 'bookshopMapTambour':
   legs(dark,.178,.248,.116);b(oak,0,.479,-.026,.608,.633,.370);
   b(pine,0,.334,.167,.507,.284,.053);b(leaf,0,.512,.185,.383,.052,.136);
   for(let i=0;i<7;i++){
    const a=i*.235;const m=b(pine,0,.619+Math.sin(a)*.209,-.009+Math.cos(a)*.199,.571,.062,.037);m.rotation.x=-a;
   }
   for(const [x,dx,c] of [[-.125,.25,cream],[.126,.21,paper]] as const){
    b(c,x,.576,.206,.214,.051,dx).rotation.y=x;
    rod(ink,x-.056,.601,.241,x+.097,.601,.227,.016);
   }
   rod(brass,-.180,.359,.204,.179,.359,.204,.023);return;
  case 'bookshopQuoteLantern':
   o(oak,0,.058,0,.434,.114,.363);rod(brass,0,.10,-.071,0,.831,-.071,.064);
   for(const x of [-.199,.199])for(const z of [-.100,.115])rod(dark,x,.454,z,x,.874,z,.042);
   b(cream,0,.669,.098,.388,.405,.039);b(pine,0,.901,.012,.471,.064,.311);
   b(oak,0,.457,.013,.428,.055,.302);o(brass,0,.948,.011,.104,.070,.088);
   for(const [i,w] of [.226,.154,.196].entries())b(ink,-.015+i*.018,.736-i*.066,.124,w,.018,.014);
   b(cream,0,.661,-.108,.378,.390,.034);return;
  case 'bookshopOddSizedBookends':
   b(pine,0,.058,-.025,.678,.113,.389);
   for(const [s,c] of [[-1,leaf],[1,ink]] as const){
    const x=s*.254;rod(dark,x+s*.067,.099,-.047,x-s*.049,.325,-.058,.095);
    rod(c,x-s*.06,.119,.054,x-s*.06,.359,.054,.075);
    b(oak,x,.153,.04,.137,.061,.263).rotation.x=.14;
   }
   book(rose,-.073,.376,-.026,.080,.443,.266,-.08);book(ink,.042,.409,-.046,.093,.518,.261,.11);
   book(brass,.136,.323,-.061,.062,.369,.268,.16);return;
  case 'bookshopReadingNiche':
   b(oak,0,.065,-.077,.699,.118,.378);
   for(const s of [-1,1]){
    b(leaf,s*.258,.526,-.061,.148,.82,.091).rotation.y=-s*.46;
    rod(oak,s*.298,.12,-.105,s*.296,1.025,-.117,.045);
   }
   rod(oak,-.285,.959,-.107,-.033,1.089,-.107,.064);rod(oak,-.033,1.089,-.107,.281,.959,-.107,.064);
   b(pine,0,.406,-.028,.498,.062,.308).rotation.x=-.20;
   b(paper,-.103,.464,.069,.172,.042,.204).rotation.x=-.20;
   b(cream,.079,.466,.067,.170,.044,.206).rotation.x=-.20;
   o(brass,.127,.684,-.063,.075,.128,.061);return;
  case 'bookshopBookmarkSpinner':
   o(oak,0,.071,0,.447,.140,.382);rod(dark,0,.13,-.02,0,.990,-.02,.052);
   rim(brass,0,.671,.022,.267,.267,.025,false,12);
   for(let i=0;i<6;i++){
    const a=i*Math.PI/3, x=Math.sin(a),y=Math.cos(a);
    rod(oak,0,.671,.021,x*.238,.671+y*.238,.022,.027);
    b([rose,leaf,ink,cream,brass,berry][i],x*.164,.671+y*.164,.053,.055,.146,.023).rotation.z=-a;
   }
   o(brass,0,.669,.073,.113,.106,.078);return;
  case 'bookshopMendingPlaten':
   b(dark,0,.076,-.016,.624,.149,.398);
   for(const x of [-.237,.237])rod(oak,x,.145,-.032,x,.701,-.032,.056);
   b(oak,0,.652,-.033,.613,.067,.196);b(pine,0,.392,-.017,.482,.055,.280);
   rod(dark,0,.421,-.02,0,.844,-.02,.070);rim(brass,0,.817,-.017,.167,.117,.033,true,10);
   rod(brass,-.155,.817,-.018,.156,.817,-.018,.031);
   b(ink,.018,.272,.034,.312,.135,.247);b(paper,.018,.277,.046,.273,.104,.245);return;
  case 'bookshopSerialPocket':
   rod(dark,-.285,.022,.065,-.262,.967,-.132,.063);rod(dark,.286,.022,.065,.261,.968,-.132,.063);
   for(let i=0;i<4;i++){
    const y=.186+i*.190,z=.095-i*.063;
    b(oak,0,y,z,.551,.154,.099).rotation.x=-.40;
    b([rose,ink,cream,leaf][i],-.101+i*.049,y+.078,z-.052,.23,.174,.048).rotation.x=-.40;
    b(brass,.184,y+.017,z+.062,.076,.044,.020);
   }
   rod(pine,-.247,.811,-.097,.246,.811,-.097,.031);return;
  case 'bookshopCounterBellStoop':
   b(oak,-.019,.065,-.033,.446,.121,.331);rod(oak,-.121,.117,-.094,-.125,.662,-.098,.099);
   b(pine,.029,.660,-.019,.408,.066,.307);o(brass,-.078,.742,.025,.123,.099,.119);o(dark,-.077,.801,.026,.027,.061,.025);
   o(leaf,.116,.699,-.024,.157,.028,.141);for(const x of [.078,.132])o(brass,x,.721,-.022,.041,.019,.039);
   rod(oak,-.081,.262,-.094,.125,.640,-.071,.036);return;
  case 'bookshopBrowsingWheel':
   o(oak,0,.057,0,.496,.111,.474);rod(dark,0,.111,0,0,.954,0,.061);
   for(let i=0;i<4;i++){
    const a=i*Math.PI/2,x=Math.sin(a),z=Math.cos(a),y=.542+(i%2)*.123;
    b(pine,x*.181,y,z*.181,.382,.056,.223).rotation.y=a;
    const tile=b([leaf,rose,ink,cream][i],x*.196,y+.107,z*.196,.259,.205,.082);
    tile.rotation.y=a;tile.rotation.x=z*-.33;tile.rotation.z=x*.33;
    b(brass,x*.263,y+.034,z*.263,.328,.027,.042).rotation.y=a;
   }
   o(dark,0,.948,0,.216,.072,.152);return;
  case 'bookshopPaperTwineNook':
   b(oak,0,.057,-.079,.546,.106,.306);b(pine,0,.581,-.145,.538,.88,.065);
   for(const x of [-.232,.231])b(dark,x,.517,-.069,.048,.727,.145);
   rod(brass,-.209,.715,-.016,.208,.715,-.016,.037);
   b(paper,0,.715,-.023,.321,.159,.154);
   b(paper,0,.536,.060,.296,.311,.028).rotation.x=.236;
   o(brass,-.117,.315,.051,.132,.160,.138);o(rose,.111,.301,.035,.110,.130,.100);
   b(oak,0,.216,.012,.442,.062,.263);return;
  case 'floristWetBucketHorseshoe':
   for(let i=0;i<7;i++){
    const a=(i*.25+.25)*Math.PI,x=Math.cos(a),z=Math.sin(a);
    rod(oak,x*.277,.081,z*.211,x*.277,.232,z*.211,.060);
    const p=b(pine,x*.27,.234,z*.218,.138,.060,.076);p.rotation.y=-a;
   }
   for(const [x,z,c,h] of [[-.21,-.105,ink,.185],[.0,-.176,teal,.225],[.208,-.104,rose,.155]] as const){
    o(c,x,.248,z,.127,.192,.128);o(glass,x,.354,z,.118,.024,.119);
    sprig(cream,x-.022,.348,z,h);sprig(c,x+.032,.345,z+.029,h*.83);
   }return;
  case 'floristDrainTileRiser':
   b(dark,0,.056,.005,.595,.107,.439);b(glass,0,.117,0,.519,.036,.363);
   for(const x of [-.157,.153]){
    for(let i=0;i<4;i++)b(rose,x,.181,-.142+i*.091,.232,.079,.067);
    b(oak,x,.232,-.012,.206,.036,.344).rotation.y=x;
   }
   rod(brass,-.216,.282,.129,.199,.304,.151,.027);o(teal,.192,.166,.171,.132,.065,.046);return;
  case 'floristBouquetConeStand':
   o(oak,0,.059,-.028,.468,.109,.387);
   for(const s of [-1,1]){
    rod(oak,s*.166,.101,-.08,s*.166,.656,-.08,.037);
    rod(brass,s*.167,.642,-.079,s*.206,.779,.045,.034);
   }
   const cone=o(paper,0,.57,.025,.286,.391,.257);cone.rotation.x=.47;
   rim(brass,0,.714,.084,.161,.114,.029,true,8);
   for(const [x,z,c,h] of [[-.081,.096,rose,.226],[.056,.128,berry,.177],[0,.041,cream,.253]] as const)
    sprig(c,x,.671,z,h);
   return;
  case 'floristDryPetalScreen':
   legs(oak,.29,.240,.145);b(pine,0,.415,-.008,.596,.337,.066).rotation.x=.53;
   for(let i=0;i<6;i++){
    rod(dark,-.265,.42+i*.037,-.076-i*.019,.265,.42+i*.037,-.076-i*.019,.018);
    rod(dark,-.202+i*.074,.403,.094,-.202+i*.074,.583,-.013,.016);
   }
   for(const [x,y,z,c] of [[-.192,.463,.061,rose],[-.06,.519,.012,paper],[.089,.466,.073,berry],[.178,.525,.03,cream]] as const)
    o(c,x,y,z,.095,.026,.073).rotation.z=.17;
   return;
  case 'floristBudSizingLadder':
   b(oak,0,.063,-.066,.504,.124,.347);
   rod(oak,-.226,.108,-.042,-.129,1.032,-.108,.073);
   rod(oak,.218,.111,-.043,.163,1.067,-.103,.065);
   for(const [i,y] of [.294,.489,.708,.928].entries()){
    rod(pine,-.206+i*.019,y,-.037,.190-i*.008,y,-.037,.036);
    o(leaf,-.113+i*.057,y+.044,.006,.113,.106,.083);
    sprig([cream,ink,rose,paper][i],-.111+i*.058,y+.066,.019,.078+i*.008);
   }return;
  case 'floristCorsageRail':
   b(oak,0,.062,-.025,.598,.115,.333);
   for(const s of [-1,1])rod(oak,s*.248,.10,-.067,s*.248,.509,-.067,.052);
   for(let i=0;i<7;i++){
    const x=-.256+i*.073,u=x+.075;
    rod(pine,x,.515+.095*Math.sin(i*.47),-.07,u,.515+.095*Math.sin((i+1)*.47),-.07,.062);
   }
   for(const [i,x] of [-.149,-.037,.075,.187].entries()){
    o(leaf,x,.539,.003,.071,.128,.022).rotation.z=-.49;
    o([rose,cream,ink,paper][i],x+.013,.589-i*.007,.022,.083,.097,.060);
    o(brass,x+.018,.593-i*.008,.051,.025,.027,.024);
   }return;
  case 'floristWaterJugReservoir':
   o(oak,0,.064,-.02,.553,.121,.393);rod(dark,-.186,.107,-.084,-.186,.787,-.084,.056);
   rod(pine,-.205,.611,-.081,.209,.611,-.081,.073);
   o(teal,.041,.515,.019,.266,.295,.257).rotation.z=-.34;
   o(cream,.018,.658,.009,.153,.133,.153).rotation.z=-.34;
   rod(teal,.15,.559,.013,.275,.708,.013,.069);rim(brass,-.106,.552,.012,.074,.103,.026,false,8);
   rod(oak,-.171,.248,-.032,-.088,.457,-.009,.036);o(oak,-.179,.222,-.034,.097,.055,.113);return;
  case 'floristSprigCardBell':
   o(leaf,0,.141,-.028,.383,.272,.344);rim(brass,0,.251,-.028,.178,.162,.041,true,9);
   rod(oak,.112,.253,-.046,.134,.889,-.046,.043);
   b(cream,.097,.757,-.012,.194,.156,.035).rotation.z=.20;
   rod(brass,.119,.767,.026,.193,.811,.026,.021);
   for(const [x,z,c,h] of [[-.064,.062,rose,.255],[.0,-.091,cream,.365],[-.101,-.041,paper,.431]] as const)
    sprig(c,x,.275,z,h);
   return;
  case 'floristCrescentWindowBox':
   for(let i=0;i<9;i++){
    const a=(.13+i*.10)*Math.PI,u=(.13+(i+1)*.10)*Math.PI;
    const x=.29*Math.cos(a),z=.215*Math.sin(a),x2=.29*Math.cos(u),z2=.215*Math.sin(u);
    rod(oak,x,.094,z-.067,x2,.094,z2-.067,.13);
    if(i%2===0)sprig([rose,cream,ink,paper,berry][i/2],x,.152,z-.067,.15+i*.021);
   }
   b(brass,-.190,.039,-.035,.101,.075,.171);b(brass,.187,.039,-.036,.103,.075,.171);return;
  case 'floristRoundWreathHanger':
   b(oak,0,.059,-.021,.607,.112,.328);rod(oak,-.217,.087,-.100,-.143,1.081,-.100,.067);
   rod(pine,-.201,.518,-.102,.236,.929,-.100,.051);
   rim(leaf,-.043,.736,-.027,.126,.131,.035,false,11);
   rim(teal,.190,.702,-.022,.097,.106,.033,false,10);
   rim(leaf,.007,.425,-.017,.152,.117,.035,false,10);
   o(rose,-.106,.835,.005,.074,.059,.042);o(paper,.125,.765,.021,.070,.059,.033);
   o(berry,-.093,.364,.015,.076,.062,.038);o(cream,.070,.515,.017,.071,.057,.039);return;
  case 'floristStemBundleSling':
   b(oak,0,.057,-.010,.62,.109,.367);
   for(const s of [-1,1]){
    rod(oak,s*.248,.108,-.090,s*.239,.750,-.092,.053);
    rod(oak,s*.241,.738,-.094,s*.241,.679,.166,.056);
   }
   for(let i=0;i<6;i++){
    const z=-.108+i*.049,y=.462+(i-2.4)**2*.022;
    b(ink,0,y,z,.441,.060,.063).rotation.x=(i-2.4)*.13;
   }
   for(let i=0;i<4;i++){
    rod(leaf,-.180,.513+i*.019,-.099+i*.056,.183,.599+i*.016,-.066+i*.046,.017);
    o([rose,paper,cream,berry][i],.192,.614+i*.016,-.067+i*.046,.081,.078,.081);
   }
   rod(brass,-.085,.554,-.117,-.087,.555,.118,.027);return;
  case 'floristParlorCondolenceVase':
   o(oak,0,.057,.01,.381,.109,.367);rod(dark,0,.105,-.042,0,.668,-.042,.059);
   o(pine,0,.686,-.019,.295,.052,.270);o(glass,-.032,.804,-.028,.146,.199,.135);
   o(paper,-.026,.904,-.027,.114,.033,.107);sprig(rose,-.033,.907,-.025,.215);
   b(brass,.116,.725,.046,.132,.035,.084);
   b(cream,.124,.772,.033,.120,.085,.030).rotation.x=.37;return;
 }
}
