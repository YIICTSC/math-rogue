import {ROOMS,type LibraryFrame,type LibraryInk} from './libraryCore';
export type LibraryScene='cover'|'select'|'aisles'|'end';
const glyph:Record<string,string>={"の":"01110/10101/10101/11001/00010","し":"10000/10000/10000/10001/01110","こ":"01111/00000/00000/10000/01111","は":"10010/10111/10010/10111/11011","い":"10001/10001/10001/10100/01000","る":"01110/00010/11110/10101/01110","え":"01110/00000/11110/00100/11011","ら":"01110/10000/11110/00001/01110","ぶ":"01101/00010/10101/00100/10001","か":"01001/11101/01010/10010/10100","き":"01111/00100/11111/00100/01011","ク":"00100/01111/10001/00010/01100","リ":"10010/10010/00010/00100/01000","ア":"11111/00001/00110/00100/01000","お":"01001/11100/01110/01001/10110","ま":"01110/00100/11111/00100/11011","や":"01010/11111/01001/01000/00100","す":"00100/11111/00100/01100/00100","み":"01110/00010/11111/10101/10010","ぜ":"10011/10100/11110/10100/01110","ん":"01000/01000/11100/10101/10010","ち":"00100/11111/01000/01111/00110","つ":"01110/10001/00001/00010/01100","よ":"00100/00111/00100/11100/11011","く":"00010/00100/01000/00100/00010","じ":"10011/10000/10000/10001/01110","び":"10011/01000/10100/10101/01010","め":"01010/11110/10101/11001/01010","も":"01000/11110/01000/11110/01110","ど":"01011/01000/01110/10000/01111","ゆ":"00100/10111/11001/10111/00100","ゅ":"00000/00100/10111/10101/01110","う":"01110/00000/11111/00010/00100","り":"10010/10010/01010/00010/01100","ぼ":"01011/10111/10101/11101/11110","て":"11111/00010/00100/00100/00011","ろ":"01110/00100/01110/00001/01110","ぎ":"01011/11100/01000/11100/01110","れ":"01000/11010/01101/01001/01001","ひ":"11001/01010/01010/01010/00100"};
const more:Record<string,string>={'と':'01000/01010/00100/01000/01110','け':'10100/10111/10100/10010/01001','が':'01011/11100/01010/10010/10100','さ':'01000/11111/00100/01000/00110','め':'01010/11110/10101/11001/01010','へ':'00000/00100/01010/10001/00000','ぞ':'01101/00101/11110/01000/00110','ご':'01101/00001/00000/10000/01111','た':'01000/11100/01011/10000/10011','あ':'00100/11111/00100/01110/10101','ば':'10011/10111/10101/11101/11110','ふ':'01100/00010/00100/10101/10001'};
const words=[
 ['としょしつの へんきゃくびん','AFTER-SCHOOL LIBRARY'],
 ['はじめる','START'],['へやを えらぶ','CHOOSE A ROOM'],['ほん','BOOKS'],
 ['のこり','STEPS'],['おやすみ','PAUSED'],['クリア','DELIVERED'],['みちが おわり','NO STEPS LEFT'],
 ['じかんぎれ','TIME UP'],['ぜんぶ クリア','ALL DELIVERED'],['もちもの','CARRY'],
 ['ほんを とる','PICK UP'],['ほんを とどける','DELIVER'],['いまは おけない','NOT HERE'],
 ['ほんを もどす','RETURNED'],['とどけた','DELIVERED'],
] as const;
Object.assign(glyph,more,{'ほ':'10111/10111/10100/10111/10110','な':'01001/11100/01010/10010/00111','ょ':'00000/00100/00111/00100/01110','ゃ':'00000/01000/11100/01010/01000','を':'01110/00100/01111/01010/00111','わ':'01000/11000/01110/11001/01010'});
export const allLibraryKana=()=>words.every(([j])=>[...j].every(k=>k===' '||Object.hasOwn(glyph,k)));
const palettes=[
 ['#161b1d','#2d3436','#4b5352','#79827b','#b3b9a9','#eef2df','#f8f4de','#dfd3a9','#cce1d7'],
 ['#15212d','#2d4347','#3f5960','#788d82','#a9b9a2','#edf0ce','#fff4d1','#f8c979','#9ddbcc'],
 ['#201a30','#3c304c','#584864','#846f93','#bdabc4','#f0dfe6','#fff2d9','#fbb795','#c5bbf6'],
 ['#102a36','#23434b','#37616a','#6a8990','#9ab8b5','#dfefd7','#fff2cc','#f5cc74','#8ddad1'],
 ['#2b2024','#493238','#6b4e50','#9b7577','#c6a59b','#f6e2cc','#fff1d3','#f7a679','#e4c9f2'],
] as const;
export function drawLibrary(c:CanvasRenderingContext2D,scene:LibraryScene,s:LibraryFrame|undefined,room:number,open:number,pause:boolean,ink:LibraryInk,jp:boolean,clock:number){
 const [dark,wood,edge,paper,soft,floor,ivory,amber,mint]=palettes[ink==='original'?0:1+room%4];
 const px=(color:string,x:number,y:number,w=1,h=1)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
 const box=(color:string,x:number,y:number,w:number,h:number)=>{px(color,x,y,w);px(color,x,y+h-1,w);px(color,x,y,1,h);px(color,x+w-1,y,1,h);};
 const text=(str:string,x:number,y:number,color:string=ivory)=>{c.font='bold 7px monospace';c.textBaseline='top';c.fillStyle=color;c.fillText(str,x,y);};
 function label(i:number,x:number,y:number,color:string=ivory){
  const [ja,en]=words[i];if(!jp){text(en,x,y,color);return;}
  let off=x;for(const char of ja){if(char===' '){off+=3;continue;}glyph[char]?.split('/').forEach((line,dy)=>[...line].forEach((p,dx)=>{if(p==='1')px(color,off+dx,y+dy);}));off+=6;}
 }
 function mark(k:number,x:number,y:number,color:string,scale=1){
  const shapes=[['010','111','010'],['111','101','111'],['100','110','111']];
  shapes[k]?.forEach((r,dy)=>[...r].forEach((v,dx)=>{if(v==='1')px(color,x+dx*scale,y+dy*scale,scale,scale);}));
 }
 function book(k:number,x:number,y:number,bright:string,scale=1){
  px(dark,x,y,6*scale,7*scale);px(bright,x+scale,y+scale,4*scale,5*scale);
  px(soft,x+scale,y+6*scale,4*scale,scale);px(wood,x+scale,y+scale,scale,5*scale);
  mark(k,x+2*scale,y+2*scale,dark,scale);
 }
 function learner(x:number,y:number){
  px(dark,x+1,y,5,7);px(ivory,x+2,y+1,3,2);px(mint,x+2,y+3,3,3);
  px(dark,x+1,y+6,2);px(dark,x+4,y+6,2);px(amber,x+5,y+3,2,3);
 }
 c.imageSmoothingEnabled=false;px(dark,0,0,128,64);
 if(scene!=='aisles'||!s){
  // After-school room: original window lattice and shelf silhouettes.
  for(let i=0;i<7;i++){const x=4+i*18;px(wood,x,36,16,24);for(let j=0;j<3;j++){px(edge,x+1,37+j*7,14,5);for(let b=0;b<4;b++)px((b+j+i)%3===0?amber:paper,x+2+b*3,38+j*7,1,4);}}
  px(soft,0,60,128);px(edge,0,61,128,3);
  px(wood,10,6,108,28);box(paper,10,6,108,28);px(edge,12,8,104,24);
  if(scene==='cover'){label(0,16,12);label(1,17,24,amber);book(0,88,41,mint,2);book(1,104,42,amber,2);}
  else if(scene==='select'){
   label(2,16,11);
   for(let n=0;n<ROOMS;n++){const x=15+n*12,co=n===room?amber:n<open?ivory:paper;box(co,x,22,10,9);text(String(n+1),x+3,23,co);}
   const lamp=Math.floor(clock/11)%2;px(lamp?amber:soft,90,40,15,4);learner(75,47);
  }else{label(9,17,16,amber);book(2,100,42,mint,2);}
  return;
 }
 const a=s.a;
 const pop=(m:number)=>((m&1)+((m>>1)&1)+((m>>2)&1));
 label(3,3,2);text(pop(a[5])+'/'+pop(a[6]),19,0,amber);
 label(4,48,2);text(String(a[7]),69,0,a[7]<5?amber:ivory);
 for(let k=0;k<3;k++)mark(k,96+k*9,2,a[4]&(1<<k)?mint:paper);
 const X=10,Y=9,U=9;
 for(let i=0;i<60;i++){
  const x=X+i%12*U,y=Y+Math.floor(i/12)*U,t=s.tiles[i],pickup='ABC'.indexOf(t),dest='abc'.indexOf(t);
  px(t==='#'?wood:floor,x,y,U,U);
  if(t==='#'){px(edge,x,y,9,1);px(paper,x+2,y+2,2,5);px(soft,x+5,y+2,1,5);px(dark,x+1,y+7,7,1);}
  else{
   px(soft,x+1,y+8,7,1);if(i%3===0)px(soft,x+8,y+2);
   if(pickup>=0){
    if(((a[4]|a[5])&(1<<pickup))===0)book(pickup,x+1,y,amber);else box(paper,x+2,y+1,5,6);
   }
   if(dest>=0){box(edge,x,y,9,8);px((a[5]&(1<<dest))?mint:wood,x+1,y+1,7,6);mark(dest,x+3,y+2,(a[5]&(1<<dest))?dark:ivory);}
  }
 }
 learner(X+a[2]*U+1,Y+a[3]*U);
 // Context of the tile under the character stays visible in the lower HUD.
 const tile=String.fromCharCode(a[19]),pick='ABC'.indexOf(tile),desk='abc'.indexOf(tile);
 label(pick>=0?11:desk>=0?12:10,10,56,ivory);
 if(pick>=0||desk>=0)mark(Math.max(pick,desk),64,57,mint);
 text((pick>=0||desk>=0)?'A':pop(a[4])+'/'+a[8],75,54,amber);
 if(a[17]){px(edge,98,58,20,2);px(a[1]>550?amber:mint,98,58,Math.ceil(20*(a[17]-a[1])/a[17]),2);}
 if(pause||a[0]){
  px(dark,17,21,94,24);box(a[0]===1?amber:paper,17,21,94,24);
  label(pause?5:a[0]===1?6:a[0]===2?7:8,23,28,a[0]===1?amber:ivory);
  if(a[0]===1)text(String(a[13]),83,35,mint);
 }
}
