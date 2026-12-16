/** Original festival souvenirs. All occupy one tile and fit both rooms. */
export const FESTIVAL_FURNITURE={
 festivalBlossomVase:{event:'sakura',name:['桜あかりの花器','Blossom lantern vase','さくらあかりの かき'],icon:'🌸'},
 festivalFireworkFrame:{event:'fireworks',name:['港の花火かざり','Harbor firework display','みなとの はなびかざり'],icon:'🎆'},
 festivalMapleStand:{event:'autumn',name:['紅葉の標本台','Maple-leaf display stand','こうようの ひょうほんだい'],icon:'🍁'},
 festivalMelonStand:{event:'watermelon',name:['富里スイカの配り台','Tomisato melon stand','とみさと スイカの くばりだい'],icon:'🍉'},
 festivalTideFrame:{event:'sea-opening',name:['潮だまりの貝飾り','Tide-pool shell display','しおだまりの かいかざり'],icon:'🐚'},
 festivalSpringPlanter:{event:'spring-flowers',name:['春の三色プランター','Three-color spring planter','はるの さんしょく プランター'],icon:'🌷'},
 festivalSnowFriend:{event:'snow',name:['雪だるまの置き物','Snowman keepsake','ゆきだるまの おきもの'],icon:'⛄'},
 festivalBirthdayGift:{event:'birthday',name:['お祝いの花箱','Birthday gift box','おいわいの はなばこ'],icon:'🎁'},
 festivalMemoryAlbum:{event:'anniversary',name:['島の写真アルバム飾り','Island photo album display','しまの アルバム かざり'],icon:'📷'},
 festivalWinterLantern:{event:'winter-festival',name:['冬の森のランタン','Winter forest lantern','ふゆの もりの ランタン'],icon:'🕯️'},
} as const;
export type FestivalFurniture=keyof typeof FESTIVAL_FURNITURE;
export const FESTIVAL_FURNITURE_IDS=Object.keys(FESTIVAL_FURNITURE) as FestivalFurniture[];
export const isFestivalFurniture=(v:unknown):v is FestivalFurniture=>typeof v==='string'&&Object.hasOwn(FESTIVAL_FURNITURE,v);
export const festivalFurnitureFor=(event:string)=>FESTIVAL_FURNITURE_IDS.find(item=>FESTIVAL_FURNITURE[item].event===event);
export const FESTIVAL_INVENTORY=Object.fromEntries(FESTIVAL_FURNITURE_IDS.map(id=>[id,{name:FESTIVAL_FURNITURE[id].name[0],price:0}])) as Record<FestivalFurniture,{name:string;price:number}>;
type Piece=(color:string,x:number,y:number,z:number,width:number,height:number,depth:number)=>unknown;
export function buildFestivalFurniture(id:FestivalFurniture,box:Piece,orb:Piece){
 if(id==='festivalBlossomVase'){
  box('#7d4062',0,.085,0,.55,.16,.49);orb('#fbaeb1',0,.31,0,.45,.43,.38);
  box('#a85d65',0,.49,.025,.22,.14,.21);
  for(const [x,y,z] of [[0,.75,0],[-.23,.66,-.10],[.22,.69,.10]]){
   box('#70443d',x,y-.13,z,.035,.27,.04);
   for(let i=0;i<5;i++){
    const t=i*Math.PI*2/5;orb('#ffcdd5',x+Math.cos(t)*.063,y+Math.sin(t)*.063,z,.09,.086,.05);
   }
   orb('#ffdb8a',x,y,z+.028,.073,.073,.05);
  }
 }else if(id==='festivalFireworkFrame'){
  box('#65503f',0,.10,0,.71,.18,.41);box('#233959',0,.50,-.07,.68,.68,.15);
  box('#48344f',0,.48,.015,.58,.55,.04);
  for(const [x,y,shade] of [[-.12,.55,'#ffd565'],[.13,.63,'#f4b3ea'],[.11,.39,'#94dbec']] as const){
   for(let i=0;i<8;i++){const a=i*Math.PI/4;orb(shade,x+Math.cos(a)*.084,y+Math.sin(a)*.084,.046,.037,.037,.034);}
   orb('#fff6d9',x,y,.051,.047,.047,.038);
  }
  box('#29485e',0,.22,.04,.51,.05,.045);
 }else if(id==='festivalMelonStand'){
  box('#835e47',0,.095,0,.70,.18,.49);box('#a77657',0,.34,0,.58,.39,.43);
  box('#f3dfb4',0,.58,0,.71,.14,.56);box('#fff1ce',0,.66,.02,.63,.034,.49);
  orb('#39845b',-.18,.77,0,.31,.23,.26);orb('#739e5f',-.20,.83,.026,.24,.09,.16);
  orb('#448962',.15,.74,-.01,.26,.18,.25);orb('#f79789',.15,.79,.01,.215,.085,.205);
  for(const x of [.08,.15,.22])orb('#65383c',x,.832,.03,.022,.018,.016);
  box('#72a7a0',0,.27,.223,.46,.105,.025);
 }else if(id==='festivalTideFrame'){
  box('#6e6552',0,.095,0,.73,.18,.50);box('#836752',0,.48,-.10,.61,.60,.085);
  box('#b5dbca',0,.50,-.049,.52,.52,.035);box('#639eab',0,.29,-.024,.51,.10,.027);
  for(const [x,y,c] of [[-.13,.51,'#fff1cd'],[.13,.59,'#e5b1ab'],[.09,.40,'#ecd8b1']] as const){
   orb(c,x,y,-.01,.16,.12,.11);
   for(const dx of [-.038,0,.038])box('#ba8d6f',x+dx,y,.04,.012,.067,.023);
  }
 }else if(id==='festivalSpringPlanter'){
  box('#5a8174',0,.10,0,.74,.20,.43);box('#8caf88',0,.245,0,.72,.13,.45);box('#866a51',0,.320,0,.61,.045,.34);
  for(const [x,h,color] of [[-.21,.63,'#e6c14f'],[0,.54,'#9281c5'],[.21,.68,'#dd7780']] as const){
   box('#67845b',x,(.33+h)/2,0,.038,h-.33,.046);orb('#719468',x-.044,.43,.02,.115,.045,.060);
   for(const [dx,y] of [[0,h+.065],[-.05,h],[.05,h],[0,h-.040]])orb(color,x+dx,y,0,.081,.084,.071);
   orb('#f9dc9c',x,h,.043,.047,.047,.044);
  }
 }else if(id==='festivalSnowFriend'){
  box('#7e9f9f',0,.08,0,.63,.15,.56);
  orb('#e5eff5',0,.28,0,.42,.41,.40);orb('#f3f8f6',0,.58,0,.32,.30,.30);
  box('#b85c65',0,.44,.045,.30,.064,.28);box('#b85c65',.11,.36,.12,.072,.14,.061);
  orb('#304e55',-.064,.612,.134,.026,.034,.035);orb('#304e55',.064,.612,.134,.026,.034,.035);
  orb('#e5a562',0,.566,.166,.085,.052,.080);
  box('#46585c',0,.715,0,.32,.05,.30);box('#46585c',0,.767,0,.23,.095,.21);
 }else if(id==='festivalBirthdayGift'){
  box('#936c64',0,.078,0,.65,.155,.53);
  box('#cc8291',0,.32,0,.47,.34,.42);box('#e8aeb2',0,.51,0,.53,.09,.48);
  for(const z of [-.211,.211])box('#ffe2a9',0,.32,z,.075,.34,.022);
  box('#ffe2a9',0,.565,0,.079,.024,.49);box('#ffe2a9',0,.575,0,.52,.027,.075);
  orb('#f1bb6a',-.09,.62,0,.19,.082,.118);orb('#f1bb6a',.09,.62,0,.19,.082,.118);
  orb('#fee6a3',0,.622,0,.085,.079,.087);
 }else if(id==='festivalMemoryAlbum'){
  box('#607b68',0,.115,0,.70,.23,.53);box('#a78864',0,.253,0,.68,.064,.54);
  for(const x of [-.16,.16]){
   box('#784b5e',x,.35,0,.31,.13,.47);box('#f9edcb',x,.415,0,.285,.032,.44);
   box('#a8c8bd',x,.438,0,.22,.015,.325);box('#e5a666',x,.450,.066,.165,.012,.115);
   orb('#87a27a',x-.045,.459,-.057,.081,.015,.083);
  }
  box('#f0ca87',0,.44,0,.052,.050,.475);
 }else if(id==='festivalMapleStand'){
  box('#7a4937',0,.12,0,.63,.23,.53);box('#e1ab72',0,.245,0,.67,.06,.57);
  box('#a9653e',0,.53,-.12,.41,.58,.08);box('#fff0c4',0,.54,-.069,.35,.50,.032);
  box('#8b3f29',0,.50,-.037,.033,.24,.033);
  for(const [x,y,r] of [[0,.70,.16],[-.09,.63,.13],[.09,.63,.13],[-.12,.56,.088],[.12,.56,.088]]){
   orb('#d75a32',x,y,-.034,r,.108,.047);
  }
 }else{
  box('#375848',0,.10,0,.58,.19,.50);
  orb('#fff1ae',0,.40,0,.37,.49,.34);
  for(const x of [-.22,.22])for(const z of [-.19,.19])box('#437460',x,.40,z,.065,.53,.061);
  box('#31594d',0,.69,0,.53,.12,.46);box('#739888',0,.81,0,.33,.10,.31);
  for(const [x,z] of [[-.16,.14],[.11,.16],[.16,-.12]]){
   orb('#397158',x,.76,z,.17,.07,.12);orb('#e85f68',x,.80,z,.061,.057,.059);
  }
 }
}
