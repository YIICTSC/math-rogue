import {drawLcdKana,hasLcdKana} from '../lcdKana';
import {FloorPhase,type FloorPalette,type FloorScreen} from './floorFallCore';
const glyph:Readonly<Record<string,readonly number[]>>={
 '0':[7,5,5,5,7],'1':[2,6,2,2,7],'2':[7,1,7,4,7],'3':[7,1,7,1,7],
 '4':[5,5,7,1,1],'5':[7,4,7,1,7],'6':[7,4,7,5,7],'7':[7,1,2,2,2],
 '8':[7,5,7,5,7],'9':[7,5,7,1,7],'/':[1,1,2,4,4],':':[0,2,0,2,0],
 A:[2,5,7,5,5],B:[6,5,6,5,6],C:[7,4,4,4,7],D:[6,5,5,5,6],E:[7,4,6,4,7],F:[7,4,6,4,4],
 G:[7,4,5,5,7],H:[5,5,7,5,5],I:[7,2,2,2,7],J:[1,1,1,5,7],K:[5,5,6,5,5],L:[4,4,4,4,7],
 M:[5,7,7,5,5],N:[5,7,7,7,5],O:[7,5,5,5,7],P:[6,5,6,4,4],Q:[7,5,5,7,1],R:[6,5,6,5,5],
 S:[7,4,7,1,7],T:[7,2,2,2,2],U:[5,5,5,5,7],V:[5,5,5,5,2],W:[5,5,7,7,5],X:[5,5,2,5,5],
 Y:[5,5,2,2,2],Z:[7,1,2,4,7],
};

const extra:Readonly<Record<string,readonly string[]>>={
 ォ:['0000000','0000000','0010100','0011110','0001100','0010100','0101000'],
 ろ:['0111110','0000100','0001000','0011100','0000010','0000010','0111100'],
 か:['0010010','0010001','0111001','0010100','0100100','0100100','1001000'],
 フ:['1111110','0000010','0000010','0000100','0001000','0010000','1100000'],
 ロ:['1111111','1000001','1000001','1000001','1000001','1000001','1111111'],
 は:['0100100','0100100','0111110','0100100','0100100','0101110','0110101'],
 え:['0011000','0000000','0111110','0001100','0010100','0100100','1000011'],
 ら:['0011000','0000100','0100000','0101100','0110010','0000010','0011100'],
 ぶ:['0010101','0000101','0001000','1001001','1010101','0010001','0011000'],
};
const jp={
 title:'フロアフォール',sub:'ちかすいろ',start:'はじめる',select:'えらぶ',
 clear:'クリア',fall:'おちた',again:'もういちど',next:'つぎ',all:'おしまい',lit:'あかり',try:'おためし',
};
export const floorKanaComplete=()=>Object.values(jp).every(w=>[...w].every(c=>extra[c]||hasLcdKana(c)));
type Ink=CanvasRenderingContext2D;
const paint=(c:Ink,x:number,y:number,w:number,h:number,k:string)=>{c.fillStyle=k;c.fillRect(x,y,w,h);};
function print(c:Ink,word:string,x:number,y:number,color:string,ja=false){
 if(ja){
  [...word].forEach((ch,i)=>{
   if(!extra[ch]){drawLcdKana(c,ch,x+i*8,y,color);return;}
   extra[ch].forEach((row,dy)=>[...row].forEach((g,dx)=>{if(g==='1')paint(c,x+i*8+dx,y+dy,1,1,color);}));
  });return;
 }
 [...word].forEach((ch,i)=>(glyph[ch]??[]).forEach((row,dy)=>{
  for(let dx=0;dx<3;dx++)if(row&(4>>dx))paint(c,x+i*4+dx,y+dy,1,1,color);
 }));
}
const outline=(c:Ink,x:number,y:number,w:number,h:number,k:string)=>{
 paint(c,x,y,w,1,k);paint(c,x,y+h-1,w,1,k);paint(c,x,y,1,h,k);paint(c,x+w-1,y,1,h,k);
};
const palette={
 original:{night:'#0c1111',water:'#1a2524',dim:'#3a4a45',stone:'#61716a',soft:'#889890',text:'#d7e6d9',glow:'#f4fff4',dark:'#182322'},
 pocket:{night:'#0b1722',water:'#183348',dim:'#28545b',stone:'#458078',soft:'#76aa91',text:'#d9efd0',glow:'#ffd27e',dark:'#162b3b'},
};
export function renderFloor(c:Ink,s:FloorScreen,mode:FloorPalette,ja:boolean){
 const p=palette[mode];
 const word=(j:string,e:string,x:number,y:number,col=p.text)=>print(c,ja?j:e,x,y,col,ja);
 const centre=(j:string,e:string,y:number,col=p.text)=>word(j,e,Math.floor((129-(ja?j.length*8:e.length*4))/2),y,col);
 const pipe=(x:number,by:number,n:number)=>{
  paint(c,x,by,2,n,p.dim);paint(c,x+2,by,1,n,p.water);
  for(let i=4;i<n;i+=7)paint(c,x-1,by+i,5,1,p.stone);
 };
 const ripple=(x:number,y:number,v:number)=>{
  paint(c,x+2+(v%3),y+4,4,1,p.water);
  paint(c,x+4,y+7,3,1,p.dim);
  if(v%2===0)paint(c,x+1,y+8,2,1,p.water);
 };
 const person=(x:number,y:number,fell:boolean)=>{
  const splash=fell?[[3,0,2],[0,1,2],[8,2,2],[3,3,4],[1,5,6],[4,7,5]]:null;
  if(splash){for(const [dx,dy,w] of splash)paint(c,x+dx,y+dy,w,1,p.glow);return;}
  paint(c,x+3,y+1,4,1,p.text);paint(c,x+2,y+2,6,4,p.text);
  paint(c,x+3,y+3,5,2,p.dark);paint(c,x+6,y+3,2,2,p.glow);
  paint(c,x+2,y+6,6,3,p.soft);paint(c,x,y+5,2,3,p.stone);
  paint(c,x+2,y+9,2,2,p.text);paint(c,x+6,y+9,2,2,p.text);
  paint(c,x+4,y+6,2,1,p.dark);paint(c,x+8,y+6,1,2,p.text);
 };
 const tile=(x:number,y:number,type:number,i:number)=>{
  if(type===0){ripple(x,y,i);return;}
  const station=type>=5, on=type===6;
  paint(c,x+1,y+1,10,10,station?p.water:p.dim);
  paint(c,x+2,y+2,8,7,station?p.dark:p.stone);
  paint(c,x+2,y+1,9,1,p.soft);paint(c,x+1,y+2,1,7,p.soft);
  paint(c,x+2,y+10,8,1,p.dark);
  if(station){
   outline(c,x+3,y+3,6,6,on?p.glow:p.soft);
   paint(c,x+5,y+5,2,2,on?p.glow:p.dim);
   if(on){paint(c,x+5,y+2,2,1,p.glow);paint(c,x+2,y+5,1,2,p.glow);paint(c,x+9,y+5,1,2,p.glow);}
  }else if(type<=3){
   paint(c,x+4,y+3,1,2,p.dark);paint(c,x+5,y+5,2,1,p.dark);paint(c,x+7,y+4,1,1,p.dark);
   if(type===1){paint(c,x+7,y+6,1,2,p.dark);paint(c,x+6,y+8,1,1,p.dark);paint(c,x+2,y+6,2,1,p.dark);}
   if(type===2)paint(c,x+5,y+6,1,2,p.dark);
   for(let j=0;j<type;j++)paint(c,x+3+j*2,y+8,1,1,p.text);
  }else{
   paint(c,x+3,y+3,1,1,p.soft);paint(c,x+8,y+7,1,1,p.soft);
  }
 };
 c.imageSmoothingEnabled=false;paint(c,0,0,128,64,p.night);
 pipe(4,8,49);pipe(121,8,49);
 for(let y=12;y<60;y+=9){ripple(7,y,y%7);ripple(109,y,y%5);}
 if(s.phase===FloorPhase.Title||s.phase===FloorPhase.Ending||s.phase===FloorPhase.Shelf){
  const end=s.phase===FloorPhase.Ending;
  for(let i=0;i<8;i++)tile(16+i*12,46,i%3===0?i%2+5:(i%3===1?4:2),i);
  paint(c,13,4,102,41,p.dark);outline(c,13,4,102,41,p.stone);
  centre(jp.title,'FLOOR FALL',8,p.glow);
  if(s.phase===FloorPhase.Shelf){
   centre(jp.select,'SELECT',19);
   for(let i=0;i<s.levels;i++){
    const x=23+(i%6)*14,y=27+Math.floor(i/6)*8;
    if(i===s.stage)paint(c,x-1,y-1,10,7,p.stone);
    print(c,i<s.unlocked?String(i+1):'X',x,y,i<s.unlocked?p.glow:p.soft);
   }
  }else{
   centre(end?jp.all:jp.sub,end?'ALL CLEAR':'LAMPLIT CISTERN',21);
   print(c,'A',35,36,p.glow);word(end?jp.select:jp.start,end?'SELECT':'START',45,34,p.text);
  }
  person(19,46,false);return;
 }
 paint(c,15,10,98,49,p.dark);outline(c,15,10,98,49,p.dim);
 s.tiles.forEach((t,i)=>tile(16+(i%s.w)*12,11+Math.floor(i/s.w)*12,t,i));
 if(s.phase!==FloorPhase.Fell){
  const bx=16+s.x*12,by=11+s.y*12;
  outline(c,bx,by,12,12,p.glow);
  person(bx+1,by,false);
 }else person(17+s.x*12,12+s.y*12,true);
 if(s.phase===FloorPhase.Won||s.phase===FloorPhase.Fell){
  const won=s.phase===FloorPhase.Won;
  word(won?jp.clear:jp.fall,won?'CLEAR':'FALL',16,1,p.glow);
  const tag=s.trial?'':(won?'A NEXT':'A RETRY');
  if(tag&&ja){print(c,'A',62,3,p.soft);word(won?jp.next:jp.again,tag,69,1);}
  else if(tag)print(c,tag,78,3,p.text);
 }else{
  word(s.trial?jp.try:'フロア',s.trial?'TRIAL':'FLOOR',16,1,p.text);
  if(!s.trial)print(c,String(s.stage+1),42,3,p.glow);
  word(jp.lit,'LAMPS',61,1,p.text);
  print(c,String(s.lit)+'/'+String(s.total),91,3,p.glow);
 }
 for(let i=0;i<s.total;i++){
  const x=16+i*10;paint(c,x,60,8,2,i<s.lit?p.glow:p.dim);
 }
 print(c,String(s.moves),102,59,p.soft);
}
