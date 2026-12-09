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
 }
}
