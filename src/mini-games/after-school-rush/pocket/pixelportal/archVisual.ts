import {drawLcdKana,hasLcdKana} from '../lcdKana';
import {ArchPhase as P,type ArchPalette,type ArchScreen} from './archCore';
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
 title:['しおかえし けんきゅうしつ','TIDAL ARCHES LAB'],start:['はじめる','START'],choose:['へやを えらぶ','CHOOSE ROOM'],
 flow:['そのまま','CARRY'],flip:['はんてん','FLIP'],chip:['ひかり','LIGHT'],goal:['でぐち','GATE'],ready:['おためし','TRIAL'],
 pause:['おやすみ','PAUSED'],clear:['クリア','CLEAR'],next:['つぎへ','NEXT'],time:['じかんぎれ','TIME UP'],
 drop:['したに おちた','IN THE TRENCH'],retry:['もういちど','TRY AGAIN'],end:['けんきゅう おわり','LAB COMPLETE'],
} as const;
const more:Readonly<Record<string,readonly string[]>>={
 ...extra,
 'へ':['0000000','0010000','0101000','1000100','0000010','0000001','0000000'],
 'で':['0000101','1111000','0001000','0010000','0100000','0100000','0011100'],
};
export const archKanaComplete=()=>Object.values(words).every(([s])=>[...s].every(ch=>hasLcdKana(ch)||ch in more));
type C=CanvasRenderingContext2D;
const palettes={
 original:['#192720','#394b3d','#768b69','#b0c39b','#f1ecca'],
 pocket:['#1b2932','#344d5b','#719993','#add3a1','#ffe6a3'],
} as const;
type Ink=(typeof palettes)[ArchPalette][number];
export function renderArch(ctx:C,s:ArchScreen,p:ArchPalette,kana:boolean){
 const [sea,rail,moss,glow,light]=palettes[p];
 const f=(x:number,y:number,w:number,h:number,color:Ink=light)=>{ctx.fillStyle=color;ctx.fillRect(x|0,y|0,w,h);};
 const rect=(x:number,y:number,w:number,h:number,c:Ink=moss)=>{f(x,y,w,1,c);f(x,y+h-1,w,1,c);f(x,y,1,h,c);f(x+w-1,y,1,h,c);};
 const ascii=(t:string,x:number,y:number,color:Ink=light)=>{
  [...t].forEach((ch,n)=>(glyph[ch]??[]).forEach((row,j)=>{for(let i=0;i<3;i++)if(row&(4>>i))f(x+n*4+i,y+j,1,1,color);}));
 };
 const word=(pair:readonly[string,string],x:number,y:number,color:Ink=light)=>{
  if(!kana){ascii(pair[1],x,y+1,color);return;}
  [...pair[0]].forEach((ch,i)=>{const a=more[ch],xx=x+i*8;if(!a){drawLcdKana(ctx,ch,xx,y,color);return;}
   a.forEach((row,j)=>[...row].forEach((v,k)=>{if(v==='1')f(xx+k,y+j,1,1,color);}));});
 };
 const mid=(pair:readonly[string,string],y:number,c:Ink=light)=>word(pair,(128-(kana?pair[0].length*8:pair[1].length*4))>>1,y,c);
 function sparkle(x:number,y:number,c:Ink=light){f(x,y-3,1,7,c);f(x-3,y,7,1,c);f(x-1,y-1,3,3,c);}
 // A diamond arch with a tactile tag: flat equals preserve, chevrons invert.
 function gate(x:number,y:number,flip:boolean,c:Ink=light){
  const yr=y|0,xr=x|0;
  f(xr-5,yr-2,1,5,c);f(xr+5,yr-2,1,5,c);
  for(let n=0;n<4;n++){f(xr-4+n,yr-3-n,1,1,c);f(xr+4-n,yr-3-n,1,1,c);f(xr-4+n,yr+3+n,1,1,c);f(xr+4-n,yr+3+n,1,1,c);}
  if(flip){f(xr,yr-2,1,1,c);f(xr-1,yr-1,3,1,c);f(xr-1,yr+1,3,1,c);f(xr,yr+2,1,1,c);}
  else{f(xr-2,yr-1,5,1,c);f(xr-2,yr+1,5,1,c);}
 }
 function walker(x:number,y:number,sign:number,move:number){
  const px=x|0,py=y|0;f(px-3,py-5,7,4,glow);f(px-2,py-6,5,1,light);f(px+(sign<0?-2:1),py-4,2,2,sea);
  f(px-2,py-1,5,2,light);f(px-3,py+1,2,1,glow);f(px+(move%12<6?1:2),py+1,2,1,glow);
 }
 function bank(a:number,b:number,y:number){
  f(a,y,b-a,1,light);f(a,y+1,b-a,3,moss);f(a,y+4,b-a,3,rail);
  for(let u=a+2;u<b;u+=5)f(u,y+4,1,2,moss);
 }
 f(0,0,128,64,sea);
 for(let n=0;n<27;n++){const x=(n*37+s.feature*11)%128,y=13+(n*17)%45;f(x,y,1,n%5===0?2:1,rail);}
 for(let x=3;x<125;x+=12){f(x,60,6,1,moss);f(x+3,62,5,1,rail);}
 if(s.phase===P.Title||s.phase===P.Shelf){
  rect(4,4,120,56,moss);mid(words.title,10);
  gate(38,31,false,glow);gate(88,31,true,light);walker(59,33,1,0);sparkle(70,24,glow);
  if(s.phase===P.Title){f(32,46,64,11,rail);mid(words.start,48);ascii('A',105,49,glow);}
  else{mid(words.choose,41);ascii(String(s.selected+1)+'/'+String(s.open),60,53);}
  return;
 }
 f(62,11,4,47,rail);for(let y=12;y<58;y+=4)f(63,y,2,1,moss);
 bank(1,s.floorEnd,s.floorY);bank(s.deckStart,127,s.deckY);
 if(s.feature%3===0)bank(50,59,55);if(s.feature%3===1)bank(69,77,56);if(s.feature%3===2)bank(49,59,57);
 gate(s.entryX,s.entryY,s.inverted,glow);gate(s.outX,s.outY,s.inverted,s.cool&&s.frame%4<2?moss:light);
 if(!s.chip)sparkle(s.chipX,s.chipY,light);
 const flag=s.chip?light:moss;
 f(s.doorX-3,s.doorY-7,7,1,flag);f(s.doorX-4,s.doorY-6,1,8,flag);f(s.doorX+4,s.doorY-6,1,8,flag);f(s.doorX-4,s.doorY+2,9,1,flag);
 if(s.chip){f(s.doorX-1,s.doorY-3,4,1,light);f(s.doorX+2,s.doorY-4,1,3,light);}
 walker(s.x,s.y,s.vx<0?-1:1,s.frame);
 f(0,0,128,10,sea);f(0,9,128,1,moss);
 word(s.inverted?words.flip:words.flow,3,1);word(words.chip,69,1,s.chip?light:glow);ascii(s.chip?'1/1':'0/1',109,2,light);
 if(s.cool){f(46,6,17,2,rail);f(46,6,s.cool+2,2,glow);}
 if(s.phase!==P.Play){
  f(13,20,102,27,sea);rect(13,20,102,27,glow);
  mid(s.phase===P.Clear?words.clear:s.phase===P.Time?words.time:s.phase===P.Pause?words.pause:s.phase===P.Finish?words.end:words.drop,25);
  if(!s.trial&&s.phase!==P.Pause)mid(s.phase===P.Clear?words.next:words.retry,36,glow);
 }
}
