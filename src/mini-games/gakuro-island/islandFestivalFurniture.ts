/** Original festival souvenirs. All occupy one tile and fit both rooms. */
export const FESTIVAL_FURNITURE={
 festivalBlossomVase:{event:'sakura',name:['桜あかりの花器','Blossom lantern vase','さくらあかりの かき'],icon:'🌸'},
 festivalFireworkFrame:{event:'fireworks',name:['港の花火かざり','Harbor firework display','みなとの はなびかざり'],icon:'🎆'},
 festivalMapleStand:{event:'autumn',name:['紅葉の標本台','Maple-leaf display stand','こうようの ひょうほんだい'],icon:'🍁'},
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
