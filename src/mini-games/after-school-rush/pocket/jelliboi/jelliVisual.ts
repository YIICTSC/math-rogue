import {drawLcdKana,hasLcdKana} from '../lcdKana';
import {JelliPhase as P,type JelliPalette,type JelliScreen} from './jelliCore';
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
 オ:['0001000','1111111','0001000','0011000','0101000','1001000','0011000'],
 テ:['0111110','0000000','1111111','0001000','0001000','0010000','0100000'],
 ッ:['0000000','0000000','0101001','0101001','0000010','0000100','0011000'],
 ナ:['0001000','0001000','1111111','0001000','0001000','0010000','0100000'],
 か:['0010010','0010001','1111001','0010100','0100100','0100100','1001000'],
 ぜ:['0000101','0100100','1111111','0100100','0101100','0100000','0011110'],
 え:['0011000','0000000','0111110','0001100','0010100','0100100','1000011'],
 ね:['0100000','1110000','0101100','0110010','1100010','0101010','0101101'],
 に:['0100000','0101110','0100000','0100000','0100000','1001000','0000110'],
 わ:['0100000','1110000','0101100','0110010','1100010','0100010','0101100'],
 ひ:['0110001','0010010','0100010','0100010','1000010','1000010','0111100'],
 と:['0100000','0100100','0011000','0100000','1000000','1000001','0111110'],
 け:['1000100','1000100','1011111','1000100','1000100','1000100','0001000'],
 ぶ:['0010101','0000000','0011000','0000100','0101010','1001001','0010000'],
 は:['0100100','0100100','0111110','0100100','0100100','0101110','0110101'],
 を:['0010000','1111100','0100000','0111010','1001100','0010100','0001110'],
 そ:['0111100','0001000','0010000','0111111','0010000','0100000','0011100'],
 だ:['0010101','1111000','0010010','0100100','0100000','1010001','1001110'],
 づ:['0000101','0111000','1000100','0000010','0000010','0000100','0011000'],
 や:['0100100','0100010','1111110','0100010','0010100','0010000','0001000'],
 れ:['0100000','1110100','0101010','0110010','1100010','0100010','0100001'],
 ら:['0011100','0000010','0100000','0111100','0010010','0000010','0011100'],
 き:['0010000','1111100','0010000','1111110','0001000','0100000','0011100'],
 ち:['0010000','1111110','0100000','0111100','0000010','0000010','0111100'],
 め:['0100100','0100100','0011100','0110110','1010101','1010000','0101010'],
 ぐ:['0000101','0001000','0010000','0100000','0010000','0001000','0000100'],
 げ:['1000101','1000000','1011111','1000010','1000010','1010010','0001100'],
 ポ:['0001011','0001011','1111110','0001000','0101010','1001001','0011000'],
 プ:['0000011','1111011','0001000','0001000','0010000','0100000','1000000'],
};

const words={
 title:['ひかりの しおじ','LANTERN TIDE'],start:['はじめる','START'],choose:['しおじを えらぶ','CHOOSE A CURRENT'],
 larva:['ようせい','LARVA'],polyp:['ポリプ','POLYP'],strob:['こくらげ','JELLY BUD'],adult:['くらげ','MEDUSA'],
 pearl:['しんじゅ','PEARLS'],dash:['およぐ','PULSE'],sink:['しずむ','DIVE'],grow:['そだつ','GROW'],ready:['Bで およぐ','B SWIMS'],
 wait:['おやすみ','PAUSED'],clear:['クリア','CLEAR'],next:['つぎの しおじ','NEXT CURRENT'],loss:['おしまい','WASHED ASHORE'],
 retry:['もういちど','TRY AGAIN'],time:['じかんぎれ','TIME UP'],end:['うみの たび おわり','CURRENTS COMPLETE'],
} as const;
const aliases:Readonly<Record<string,readonly string[]>>={
 ...extra,'B':['1111000','1000100','1111000','1000100','1000100','1000100','1111000'],
 'で':['0000101','1111000','0001000','0010000','0100000','0100000','0011100'],
 'ず':['0001011','1111000','0001000','0011100','0011100','0001000','0010000'],
 'む':['0010000','1111110','0010000','0111100','1010010','0110001','0011110'],
 'べ':['0000101','0000000','0010000','0101000','1000100','0000010','0000001'],
 'び':['0110101','0010000','0100010','0100010','1000010','1000010','0111100'],
};
export const jelliKanaComplete=()=>Object.values(words).every(([s])=>[...s].every(ch=>hasLcdKana(ch)||ch in aliases));
type C=CanvasRenderingContext2D;
const palettes={
 original:['#182628','#374947','#788b78','#bac6a1','#f2f0cb'],
 pocket:['#142438','#25495d','#5a9da0','#a9ddbe','#ffe9a2'],
} as const;
type Ink = (typeof palettes)[JelliPalette][number];
export function renderJelli(ctx:C,s:JelliScreen,p:JelliPalette,kana:boolean){
 const [deep,bank,kelp,foam,light]=palettes[p];
 const f=(x:number,y:number,w:number,h:number,color:Ink=light)=>{ctx.fillStyle=color;ctx.fillRect(x|0,y|0,w,h);};
 const line=(x:number,y:number,x2:number,y2:number,color:Ink=foam)=>{
   let dx=Math.abs(x2-x),sx=x<x2?1:-1,dy=-Math.abs(y2-y),sy=y<y2?1:-1,e=dx+dy;
   for(let n=0;n<140;n++){f(x,y,1,1,color);if(x===x2&&y===y2)break;const a=e*2;if(a>=dy){e+=dy;x+=sx;}if(a<=dx){e+=dx;y+=sy;}}
 };
 const latin=(str:string,x:number,y:number,color:Ink=light)=>[...str].forEach((ch,n)=>(glyph[ch]??[]).forEach((row,j)=>{
   for(let i=0;i<3;i++)if(row&(4>>i))f(x+n*4+i,y+j,1,1,color);
 }));
 const word=(pair:readonly[string,string],x:number,y:number,color:Ink=light)=>{
  if(!kana){latin(pair[1],x,y+1,color);return;}
  [...pair[0]].forEach((ch,i)=>{const a=aliases[ch],xx=x+i*8;if(!a){drawLcdKana(ctx,ch,xx,y,color);return;}
   a.forEach((row,j)=>[...row].forEach((v,k)=>{if(v==='1')f(xx+k,y+j,1,1,color);}));});
 };
 const mid=(pair:readonly[string,string],y:number,col:Ink=light)=>word(pair,(128-(kana?pair[0].length*8:pair[1].length*4))>>1,y,col);
 const outline=(x:number,y:number,w:number,h:number,c:Ink=kelp)=>{f(x,y,w,1,c);f(x,y+h-1,w,1,c);f(x,y,1,h,c);f(x+w-1,y,1,h,c);};
 function glint(x:number,y:number,c:Ink=light){f(x,y-3,1,7,c);f(x-3,y,7,1,c);f(x-1,y-1,3,3,c);}
 function jelly(x:number,y:number,shape:number,face:number,pulse:number,clock:number){
  if(shape===0){f(x-5,y+1,6,2,foam);f(x-2,y-1,5,4,kelp);f(x+1,y-2,3,3,light);f(x+3,y-1,1,1,deep);return;}
  if(shape===1){f(x-4,y+2,9,2,kelp);f(x-1,y-2,3,5,foam);for(let i=0;i<5;i++)line(x,y-1,x+i*2-4,y-5-i%2,light);return;}
  if(pulse){const a=(9-pulse)*2;f(x-(face===1?-1:1)*(7+a),y,5,1,foam);f(x-(face===1?-1:1)*(10+a),y+3,4,1,kelp);}
  f(x-4,y-2,8,1,foam);f(x-6,y-1,12,4,foam);f(x-7,y+3,14,1,light);
  f(x-4,y,4,1,light);f(x-3,y+1,2,1,light);f(x+(face===1?-5:4),y+1,1,1,deep);
  const n=clock%24<12?1:-1;
  for(const i of [-5,-2,2,5]){line(x+i,y+4,x+i+n,y+(shape===3?9:6),i%2?light:kelp);}
 }
 f(0,0,128,64,deep);
 for(let i=0;i<25;i++){
  const x=(i*53+s.course*7+Math.floor(s.elapsed/(12+i%3)))%128,y=13+(i*23)%43;
  f(x,y,1,i%7===0?2:1,i%5?bank:kelp);
 }
 for(let x=0;x<128;x+=3){
  const h=(x*5+s.course*11)%9+(x/3%9<4?5:1);
  f(x,63-h,3,h,bank);
  if(x%9===0){line(x+1,61,x+1+(x%2?3:-3),60-h,kelp);f(x+1,60-h,2,1,foam);}
 }
 if(s.phase===P.Title||s.phase===P.Shelf){
  outline(4,4,120,56,kelp);mid(words.title,11);
  jelly(57,30,3,3,0,16);jelly(75,26,2,1,0,0);glint(41,26);glint(91,37,foam);
  if(s.phase===P.Title){f(32,46,64,11,bank);mid(words.start,48);latin('A',104,49,foam);}
  else{mid(words.choose,41);latin(String(s.selected+1)+'/'+String(s.open),60,53);}
  return;
 }
 f(0,0,128,11,deep);f(0,10,128,1,kelp);word([words.larva,words.polyp,words.strob,words.adult][s.form],3,1);
 word(words.pearl,62,1,foam);latin(String(s.pearls)+'/'+String(s.need),109,3);
 f(s.goal,13,1,43,s.pearls>=s.need?light:kelp);f(s.goal+3,17,1,39,bank);
 if(s.pearls>=s.need){line(s.goal,15,s.goal+8,15,light);line(s.goal+8,15,s.goal+5,13,light);}
 for(const a of s.lights)if(a.active)glint(a.x,a.y);
 for(const a of s.fish)if(a.active){
  f(a.x-5,a.y-2,9,5,kelp);f(a.x+4,a.y-3,3,7,foam);f(a.x-4,a.y-1,1,1,deep);f(a.x-2,a.y+2,3,1,light);
 }
 jelly(s.x,s.y,s.form,s.dir,s.burst,s.elapsed);
 if(s.form!==3){f(3,59,38,3,bank);f(3,59,Math.min(38,s.growth+4),3,foam);word(s.form===2&&s.age>30?words.ready:words.grow,48,56,foam);}
 else{word(words.dash,2,56,foam);word(words.sink,83,56,foam);latin('B',34,57,light);latin('A',113,57,light);}
 if(s.phase!==P.Play){
  const phase=s.phase;f(13,20,102,27,deep);outline(13,20,102,27,foam);
  mid(phase===P.Clear?words.clear:phase===P.Time?words.time:phase===P.Pause?words.wait:phase===P.Finish?words.end:words.loss,25);
  if(!s.trial&&phase!==P.Pause)mid(phase===P.Clear?words.next:words.retry,36,foam);
 }
}
