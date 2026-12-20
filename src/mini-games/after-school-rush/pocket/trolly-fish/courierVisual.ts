import {drawLcdKana,hasLcdKana} from '../lcdKana';
import {CourierPhase as P,type CourierPalette,type CourierScreen} from './courierCore';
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



const more:Readonly<Record<string,readonly string[]>>={
 ...extra,'ぞ':['0000101','0111000','0001000','0010000','1111110','0100000','0011100'],
 'ぼ':['0100101','0111100','0100100','0111100','0100100','0101110','0110101'],
 'び':['0110101','0010000','0100010','0100010','1000010','1000010','0111100'],
 'へ':['0000000','0010000','0101000','1000100','0000010','0000001','0000000'],
};
const words={
 title:['あかりの かぜびん','LANTERN CURRENT'],start:['はじめる','START'],choose:['こーすを えらぶ','CHOOSE ROUTE'],
 chain:['れんぞく','CHAIN'],total:['はこ','BOXES'],mode0:['とめる','STILL'],mode1:['まもる','GUARD'],mode2:['ひきよせ','BEACON'],
 pause:['おやすみ','PAUSED'],clear:['クリア','CLEAR'],next:['つぎへ','NEXT'],time:['じかんぎれ','TIME UP'],
 drop:['おしまい','GROUNDED'],retry:['もういちど','TRY AGAIN'],end:['すべて とどいた','ALL DELIVERED'],bonus:['ボーナス','BONUS'],
} as const;
const glyphPlus:Readonly<Record<string,readonly string[]>>={
 ...more,'ー':['0000000','0000000','0000000','0111110','0000000','0000000','0000000'],
 'ボ':['0001011','0001000','1111111','0001000','0101010','1001001','0011000'],
 'べ':['0000101','0000000','0010000','0101000','1000100','0000010','0000001'],
};
export const courierKanaComplete=()=>Object.values(words).every(([s])=>[...s].every(ch=>hasLcdKana(ch)||ch in glyphPlus));
type C=CanvasRenderingContext2D;
const palettes={
 original:['#202b24','#455849','#788b68','#b2c396','#f0e8bf'],
 pocket:['#222a4a','#4a5475','#78a296','#dbd3a4','#fff2b6'],
} as const;
type Ink=(typeof palettes)[CourierPalette][number];
export function renderCourier(c:C,s:CourierScreen,p:CourierPalette,kana:boolean){
 const [dusk,cloud,bank,sea,ink]=palettes[p];
 const f=(x:number,y:number,w:number,h:number,color:Ink=ink)=>{c.fillStyle=color;c.fillRect(x|0,y|0,w,h);};
 const border=(x:number,y:number,w:number,h:number,col:Ink=bank)=>{f(x,y,w,1,col);f(x,y+h-1,w,1,col);f(x,y,1,h,col);f(x+w-1,y,1,h,col);};
 const latin=(t:string,x:number,y:number,col:Ink=ink)=>[...t].forEach((ch,n)=>(glyph[ch]??[]).forEach((row,j)=>{for(let i=0;i<3;i++)if(row&(4>>i))f(x+n*4+i,y+j,1,1,col);}));
 const word=(pair:readonly[string,string],x:number,y:number,col:Ink=ink)=>{
  if(!kana){latin(pair[1],x,y+1,col);return;}
  [...pair[0]].forEach((ch,i)=>{const a=glyphPlus[ch],xx=x+i*8;if(!a){drawLcdKana(c,ch,xx,y,col);return;}a.forEach((row,j)=>[...row].forEach((v,k)=>{if(v==='1')f(xx+k,y+j,1,1,col);}));});
 };
 const mid=(pair:readonly[string,string],y:number,col:Ink=ink)=>word(pair,(128-(kana?pair[0].length*8:pair[1].length*4))>>1,y,col);
 function parcel(x:number,y:number){f(x-2,y-4,5,1,ink);f(x-3,y-3,7,6,sea);f(x-2,y-2,5,4,cloud);f(x-1,y-2,3,4,ink);f(x,y-1,1,2,dusk);}
 function gear(x:number,y:number){border(x-3,y-3,7,7,sea);f(x-1,y-2,3,5,ink);f(x-2,y-1,5,3,ink);f(x,y,1,1,dusk);}
 function ridge(x:number,y:number){
  f(x-5,y-1,10,3,bank);f(x-3,y-4,6,1,sea);f(x-4,y-3,8,2,sea);f(x-4,y+2,8,1,sea);f(x-2,y+3,5,1,bank);
  f(x-4,y-2,1,5,dusk);f(x+2,y-2,1,4,dusk);f(x-1,y-2,2,2,ink);
 }
 function courier(x:number,y:number,age:number){
  f(x-7,y-1,15,3,sea);f(x-5,y+2,11,2,bank);f(x-4,y-2,8,1,ink);f(x,y-5,3,3,ink);f(x+2,y-4,1,1,dusk);
  f(x-2,y-4,1,3,bank);f(x-2,y-5,2,1,sea);
  if(age%12<6){f(x-11,y+1,2,1,sea);f(x-14,y+2,2,1,bank);}else f(x-9,y+2,3,1,sea);
 }
 f(0,0,128,64,dusk);
 for(let n=0;n<26;n++){
  const x=((n*39+s.style*6-(s.frame>>(n%3+1)))%128+128)%128,y=13+n*27%39;
  f(x,y,n%4?2:8,1,n%7?cloud:bank);if(n%7===0)f(x+2,y+1,4,1,cloud);
 }
 for(let x=0;x<129;x+=4){
  const h=(x*5+s.style*11)%9+(x/4%11<5?5:1);f(x,63-h,4,h,cloud);
  if(x%12===0){f(x+1,61-h,1,h+1,bank);f(x,58-h,4,3,bank);f(x+1,59-h,2,1,sea);}
 }
 if(s.phase===P.Title||s.phase===P.Shelf){
  border(4,4,120,56,bank);mid(words.title,10);
  courier(55,31,s.frame);parcel(77,27);parcel(92,35);ridge(102,22);
  if(s.phase===P.Title){f(31,46,66,11,cloud);mid(words.start,48);latin('A',102,49,sea);}
  else{mid(words.choose,41);latin(String(s.selected+1)+'/'+String(s.open),59,52);}
  return;
 }
 f(0,0,128,10,dusk);f(0,9,128,1,bank);
 word(words.chain,2,1,ink);latin(String(s.chain)+'/'+String(s.chainGoal),35,2,sea);
 word(words.total,64,1,ink);latin(String(s.hits)+'/'+String(s.goal),82,2,sea);
 for(let i=0;i<3;i++){border(111+i*5,2,4,5,cloud);if(i<s.hull)f(112+i*5,3,2,3,ink);}
 for(const a of s.objects)if(a.active){
  if(a.kind===0)parcel(a.x,a.y);else if(a.kind===1)ridge(a.x,a.y);else gear(a.x,a.y);
 }
 if(s.hurt%6<3)courier(s.x,s.y,s.frame);
 if(s.skills[1])border(s.x-10,s.y-7,21,15,ink);
 if(s.skills[0])f(2,11,124,1,bank);
 if(s.skills[2]){f(s.x+9,s.y-2,5,1,ink);f(s.x+10,s.y+2,5,1,ink);}
 f(0,56,128,8,dusk);f(0,56,128,1,bank);
 word([words.mode0,words.mode1,words.mode2][s.mode],3,57,sea);latin('B',51,58,ink);
 for(let i=0;i<4;i++){border(67+i*5,58,4,4,cloud);if(i<s.energy)f(68+i*5,59,2,2,ink);}
 if(s.skills[s.mode])f(96,59,s.skills[s.mode],2,sea);
 if(s.bonus&&s.frame%90<40){f(49,13,31,9,cloud);mid(words.bonus,14,ink);}
 if(s.phase!==P.Play){
  f(13,20,102,27,dusk);border(13,20,102,27,sea);
  mid(s.phase===P.Clear?words.clear:s.phase===P.Time?words.time:s.phase===P.Pause?words.pause:s.phase===P.Finish?words.end:words.drop,25);
  if(!s.trial&&s.phase!==P.Pause)mid(s.phase===P.Clear?words.next:words.retry,36,sea);
 }
}
