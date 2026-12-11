/** Twelve original decorative models. A tile is one unit; all fittings stay within it. */
const item=(names:readonly[string,string,string],icon:string,coin:number,stand:0|1|2)=>({names,icon,coin,stand});
export const INDOOR_FURNITURE_WAVE_NINE={
 japaneseTokonoma:item(['和室の床の間','Tatami alcove','わしつの とこのま'],'🎋',138,0),
 japaneseSumiStation:item(['書道のすずり台','Calligraphy ink stand','しょどうの すずりだい'],'🖌️',99,1),
 japaneseSenbeiIron:item(['手焼きせんべいの炉','Rice-cracker griddle','てやき せんべいの ろ'],'🍘',113,2),
 nordicSkiWaxBench:item(['北欧のスキー手入れ台','Nordic ski waxing bench','ほくおうの スキー ていれだい'],'🎿',132,0),
 nordicYarnSwift:item(['北欧のかせくり器','Nordic yarn swift','ほくおうの かせくりき'],'🧶',104,1),
 nordicBerrySorter:item(['北欧のベリー選別台','Nordic berry sorting table','ほくおうの ベリー せんべつだい'],'🫐',115,2),
 parkPhotoBooth:item(['遊園地の写真ボックス','Carnival photo booth','ゆうえんちの しゃしん ボックス'],'📸',151,0),
 parkDuckPond:item(['遊園地のアヒルすくいの台','Carnival duck pond','ゆうえんちの アヒルすくいの だい'],'🐤',116,1),
 parkPopcornCart:item(['遊園地のポップコーン屋台','Carnival popcorn cart','ゆうえんちの ポップコーン やたい'],'🍿',143,2),
 cityFloristWrap:item(['街の花屋の包み台','City florist wrapping counter','まちの はなやの つつみだい'],'💐',126,0),
 cityBikeRepair:item(['街の自転車整備スタンド','City bicycle repair stand','まちの じてんしゃ せいび スタンド'],'🚲',147,1),
 cityLetterSorter:item(['郵便局の手紙仕分け台','Post office letter sorting desk','ゆうびんきょくの てがみ しわけだい'],'✉️',123,2),
} as const;
export type IndoorFurnitureWaveNine=keyof typeof INDOOR_FURNITURE_WAVE_NINE;
export const isIndoorFurnitureWaveNine=(id:string):id is IndoorFurnitureWaveNine=>Object.hasOwn(INDOOR_FURNITURE_WAVE_NINE,id);
type Piece=(c:string,x:number,y:number,z:number,w:number,h:number,d:number)=>{rotation:{x:number;y:number;z:number}};

export function buildIndoorFurnitureWaveNine(id:IndoorFurnitureWaveNine,b:Piece,o:Piece){
 const wood='#aa774f',dark='#644451',linen='#f5dfb4',metal='#839bab',brass='#c99252',green='#568b76',purple='#775c92',ruby='#bb5662',blue='#648dad';
 const beam=(c:string,x:number,y:number,X:number,Y:number,z:number,width:number)=>{
  b(c,(x+X)/2,(y+Y)/2,z,width,Math.hypot(X-x,Y-y),width).rotation.z=-Math.atan2(X-x,Y-y);
 };
 const legs=(c:string,h:number,x:number,z:number)=>{
  for(const ix of [-x,x])for(const iz of [-z,z])b(c,ix,h/2,iz,.062,h,.062);
 };
 switch(id){
  case 'japaneseTokonoma':
   b(wood,0,.087,0,.785,.174,.716);
   b(linen,0,.635,-.314,.741,.973,.043);
   b(wood,0,1.134,-.272,.792,.074,.146);
   for(const x of [-.369,.37])b(dark,x,.644,-.273,.067,.986,.144);
   b('#bd7952',-.109,.735,-.274,.228,.482,.015);
   b(linen,-.109,.727,-.264,.177,.392,.013);
   for(const y of [.50,.972])b(dark,-.109,y,-.256,.254,.031,.033);
   o(dark,-.11,.753,-.253,.046,.134,.009).rotation.z=.68;
   o(dark,-.076,.716,-.247,.083,.022,.012).rotation.z=-.37;
   o(ruby,.206,.282,.099,.194,.218,.175);o(dark,.206,.391,.099,.074,.078,.073);
   for(let i=-1;i<=1;i++){b(green,.206+i*.051,.51,.099,.017,.216,.022).rotation.z=-i*.36;o(linen,.206+i*.087,.604-Math.abs(i)*.035,.099,.078,.068,.081);}
   return;
  case 'japaneseSumiStation':
   legs(dark,.278,.29,.247);b(wood,0,.307,0,.735,.062,.632);
   b('#514c62',-.174,.371,-.115,.231,.057,.222);o('#252338',-.174,.399,-.092,.16,.018,.131);
   b(linen,.132,.353,.055,.254,.017,.376).rotation.y=.16;
   b('#58495b',.123,.37,.031,.018,.015,.159).rotation.y=.13;
   b('#58495b',.144,.369,.06,.12,.015,.014).rotation.y=-.35;
   b(wood,.292,.383,.066,.029,.029,.293).rotation.y=-.27;
   o(dark,.322,.383,.191,.039,.038,.07).rotation.y=-.27;
   o('#799f9c',-.248,.389,.169,.109,.102,.11);o(linen,-.248,.441,.169,.066,.014,.065);
   return;
  case 'japaneseSenbeiIron':
   b(dark,0,.121,0,.701,.242,.585);
   for(const x of [-.212,0,.212])b('#a86552',x,.155,.294,.17,.161,.034);
   b('#5b5f68',0,.274,0,.713,.072,.598);
   o('#343241',-.145,.323,-.02,.347,.062,.364);o('#625260',.153,.341,-.025,.311,.092,.294).rotation.x=-.22;
   b(wood,-.135,.339,.278,.047,.045,.259);b(wood,.15,.391,.217,.048,.048,.209).rotation.x=-.26;
   o(brass,-.145,.36,-.016,.206,.031,.21);
   for(const [x,z] of [[-.172,-.036],[-.113,.013],[-.182,.039]])o('#4b5940',x,.378,z,.046,.012,.03);
   return;
  case 'nordicSkiWaxBench':
   legs(wood,.437,.319,.169);b(linen,0,.473,0,.772,.07,.471);
   for(const z of [-.101,.064]){
    b(blue,-.035,.534,z,.611,.035,.123).rotation.y=-.058;
    o(blue,.275,.548,z-.016,.141,.042,.119).rotation.z=.227;
    b(linen,-.057,.562,z,.099,.026,.104);
    b(metal,-.063,.579,z,.046,.018,.072);
    for(const x of [-.235,.176])b(dark,x,.504,z,.063,.054,.118);
   }
   b(ruby,.239,.52,.161,.108,.046,.101);b(metal,-.216,.53,.174,.154,.023,.076);
   return;
  case 'nordicYarnSwift':
   b(wood,0,.054,0,.604,.105,.147);b(wood,0,.059,0,.13,.115,.596);
   b(dark,0,.37,0,.077,.675,.077);o(brass,0,.73,0,.086,.078,.084);
   for(const z of [-.151,.151]){
    beam(wood,-.264,.339,.262,.663,z,.035);beam(wood,-.264,.663,.262,.339,z,.036);
   }
   for(const x of [-.266,.266])for(const y of [.341,.665])b(wood,x,y,0,.046,.047,.333);
   for(let i=0;i<22;i++){
    const y=.397+i*.0083,c=i%3?purple:'#b87c9b';
    for(const z of [-.168,.167])b(c,0,y,z,.539,.009,.009).rotation.z=Math.sin(i*2)*.08;
    for(const x of [-.272,.272])b(c,x,y,0,.009,.009,.33).rotation.x=Math.cos(i*2)*.05;
   }
   return;
  case 'nordicBerrySorter':
   legs(wood,.40,.296,.218);
   b(wood,0,.453,-.05,.716,.068,.50).rotation.x=-.2;
   for(const x of [-.341,.341])b(dark,x,.509,-.051,.036,.104,.527).rotation.x=-.2;
   for(let i=0;i<7;i++)b(linen,0,.498-i*.012,-.253+i*.067,.671,.021,.042).rotation.x=-.2;
   for(let i=0;i<17;i++){
    const x=-.276+(i%6)*.103,z=-.236+Math.floor(i/6)*.079;
    o(i%4?purple:blue,x,.54-z*.13,z,.064,.048,.061);
   }
   b(green,0,.192,.13,.421,.285,.298);b(linen,0,.337,.13,.452,.027,.327);
   for(const x of [-.173,.173])b(ruby,x,.338,.135,.037,.019,.293);
   return;
  case 'parkPhotoBooth':
   b(blue,0,.049,0,.785,.094,.762);b(blue,0,1.148,0,.787,.112,.762);
   b(blue,0,.57,-.344,.782,1.09,.094);
   b(linen,-.343,.578,0,.093,1.054,.698);
   b(blue,.345,.575,-.284,.091,1.046,.127);
   b(linen,0,1.023,.348,.751,.128,.066);
   for(const x of [-.218,0,.218])o(brass,x,1.024,.387,.065,.064,.022);
   for(let i=0;i<7;i++)o(i%2?ruby:'#d2787d',-.018+i*.056,.672,.299+Math.sin(i)*.017,.073,.599,.061);
   o(dark,-.327,.633,.112,.065,.16,.158);o(metal,-.289,.634,.113,.034,.087,.086);
   b(linen,-.028,.315,-.239,.52,.06,.207);b(blue,-.028,.171,-.249,.407,.254,.121);
   return;
  case 'parkDuckPond':
   legs(ruby,.395,.314,.232);b(ruby,0,.456,0,.769,.117,.608);
   b('#84c8ca',0,.531,0,.684,.031,.525);
   for(const x of [-.355,.355])b(linen,x,.543,0,.049,.078,.591);
   for(const z of [-.273,.274])b(linen,0,.543,z,.713,.078,.049);
   for(const [x,z,t] of [[-.231,-.113,.53],[.112,-.153,-.55],[.22,.103,1.24],[-.074,.105,-.35]]){
    o('#f2c658',x,.579,z,.147,.09,.113).rotation.y=t;
    const hx=x+Math.cos(t)*.042,hz=z-Math.sin(t)*.042;
    o('#ffe08b',hx,.64,hz,.074,.081,.069);
    o('#db8246',hx+Math.cos(t)*.04,.628,hz-Math.sin(t)*.04,.055,.024,.037).rotation.y=t;
    o(dark,hx,.652,hz+.032,.018,.018,.014);
   }
   b(wood,-.232,.621,-.291,.039,.036,.229).rotation.x=-.2;
   return;
  case 'parkPopcornCart':
   b(ruby,0,.249,0,.635,.427,.544);
   for(let i=-2;i<=2;i++)b(i%2?linen:'#d97480',i*.059,.273,.281,.056,.283,.019);
   for(const x of [-.273,.273]){
    o(dark,x,.146,.249,.105,.273,.273);o(brass,x,.146,.259,.114,.203,.203);o(dark,x,.146,.259,.124,.049,.049);
   }
   b(linen,0,.494,0,.658,.073,.568);
   for(const x of [-.294,.294])for(const z of [-.241,.241])b(brass,x,.714,z,.032,.404,.033);
   b(ruby,0,.933,0,.686,.076,.576);
   o(metal,-.108,.665,.032,.251,.119,.242);b(dark,.069,.678,.033,.148,.031,.039);
   for(let i=0;i<20;i++)o(i%4?linen:'#edba66',-.194+i%5*.046,.732+Math.floor(i/10)*.035,-.032+Math.floor(i/5)%2*.055,.064,.044,.057);
   for(let i=-3;i<=3;i++)b(i%2?linen:ruby,i*.092,.972,.104,.094,.063,.394).rotation.x=-.23;
   return;
  case 'cityFloristWrap':
   legs(green,.435,.302,.223);b(wood,0,.46,0,.728,.075,.602);
   b('#caa882',0,.509,.045,.412,.018,.29).rotation.y=-.19;
   for(let i=0;i<4;i++){
    const z=.026+i*.042,x=.046-i*.041;
    b(green,x,.537,z,.27,.017,.024).rotation.y=.30-i*.22;
    o(i%2?ruby:'#da9a8e',x+.1,.548,z-.038,.092,.069,.081);
   }
   for(const [x,z] of [[-.245,-.154],[.217,-.174]]){
    o(green,x,.57,z,.175,.153,.178);o(dark,x,.641,z,.142,.021,.142);
    for(let i=-1;i<=1;i++){b(green,x+i*.028,.69,z,.02,.14,.02).rotation.z=-i*.33;o(i%2?purple:'#e3a0a7',x+i*.051,.774,z+i*.023,.084,.092,.079);}
   }
   b(linen,-.152,.529,.225,.244,.063,.059).rotation.y=.14;
   return;
  case 'cityBikeRepair':
   for(let i=0;i<3;i++)b(dark,0,.049,-.034,.057,.095,.602).rotation.y=i*Math.PI/3;
   b(metal,0,.477,-.091,.054,.921,.056);b(ruby,0,.777,.018,.11,.065,.239);
   const cy=.425;
   for(const x of [-.245,.245]){
    for(let i=0;i<18;i++){
     const a=i*Math.PI/9;b(dark,x+Math.sin(a)*.154,cy+Math.cos(a)*.154,.12,.062,.035,.047).rotation.z=-a;
    }
    for(let i=0;i<6;i++)b(metal,x,cy,.12,.013,.28,.014).rotation.z=i*Math.PI/6;
    o(brass,x,cy,.12,.057,.057,.052);
   }
   for(const [x,y,X,Y] of [[-.245,.425,-.09,.659],[-.09,.659,.172,.669],[.172,.669,.245,.425],[.172,.669,.017,.448],[.017,.448,-.245,.425],[.017,.448,-.09,.659]])beam(ruby,x,y,X,Y,.12,.035);
   b(dark,-.094,.696,.12,.109,.036,.089);b(dark,.181,.708,.12,.043,.036,.159);
   o(metal,.017,.448,.145,.083,.085,.032);b(dark,.028,.424,.177,.092,.027,.026).rotation.z=.62;
   return;
  case 'cityLetterSorter':
   legs(dark,.449,.301,.242);b(wood,0,.475,0,.753,.079,.661);
   b(blue,0,.765,-.246,.689,.536,.047);
   for(const x of [-.327,-.109,.109,.327])b(blue,x,.773,-.163,.032,.553,.221);
   for(const y of [.585,.731,.873,1.043])b(linen,0,y,-.151,.688,.032,.256);
   for(let i=0;i<9;i++){
    const x=-.217+(i%3)*.217,y=.625+Math.floor(i/3)*.142;
    b(i%2?linen:'#efbd8b',x-.018,y,-.084,.144,.059,.017).rotation.z=(i%3-1)*.15;
    b(i%2?'#ffd6a3':linen,x+.015,y-.007,-.049,.136,.049,.015).rotation.z=(1-i%3)*.08;
    b(ruby,x+.058,y+.002,-.04,.017,.016,.008);
   }
   b(green,-.173,.552,.151,.261,.079,.231);b(linen,.162,.525,.147,.247,.017,.204).rotation.y=.17;
   return;
 }
}
