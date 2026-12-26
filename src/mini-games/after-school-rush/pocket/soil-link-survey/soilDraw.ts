import type {SoilPalette,SoilScene,SoilState} from './soilCore';
import {drawLcdKana} from '../lcdKana';
const words={
 title:['土層つなぎの観察路','SOIL LINK SURVEY','どそう つなぎの かんさつろ'],
 subtitle:['土のつながりを観察','OBSERVE SOIL LINKS','つちの つながり'],
 start:['A 開始　B 説明','A START  B GUIDE','A はじめる B せつめい'],
 guide:['十字：進む・軟土を掘る','D-PAD MOVE AND CUT SOIL','じゅうじで すすむ'],
 guide2:['A 切断予測　B 支持図','A CUT PREDICT  B SUPPORT','A よそく B つながり'],
 guide3:['岩と縦横につながる土は落ちない','LINKED SOIL STAYS IN PLACE','いわに つながると おちない'],
 guide4:['土が先、クローラーが後','SOIL FIRST, CRAWLER SECOND','つちが さき、クローラーが あと'],
 guide5:['1・2で停止して出口へ','SETTLE ON 1 & 2 THEN EXIT','ふたつの しるしから でぐちへ'],
 select:['観察路を選ぶ','SELECT SURVEY','みちを えらぶ'],
 record:['最少手数','BEST MOVES','さいしょう てかず'],
 resume:['続きから','RESUME','つづきから'],
 nodata:['未記録','NO RECORD','まだ きろくなし'],
 next:['A 次の道　B 一覧','A NEXT  B LIST','A つぎ B えらぶ'],
 clear:['観察完了！','SURVEY COMPLETE!','かんさつ クリア！'],
 retry:['A 再挑戦　B 一覧','A RETRY B LIST','A もういちど B えらぶ'],
 crush:['土塊で道がふさがった','SOIL CLOSED THE ROUTE','つちで みちが ふさがった'],
 budget:['手数切れ','OUT OF MOVES','てかず ぎれ'],
 stranded:['進めない','ROUTE BLOCKED','すすめない'],
 timed:['時間切れ','TIME OVER','じかん ぎれ'],
 pause:['休憩中','PAUSED','おやすみ'],
 paused:['A 再開　B 一覧','A RESUME B LIST','A つづき B えらぶ'],
 done:['全観察路 完了！','ALL 8 COMPLETE!','ぜんぶ クリア！']
} as const;
type Ink={bg:string;grid:string;shade:string;rock:string;rockLine:string;soil:string;soilLine:string;loose:string;looseLine:string;head:string;tail:string;eye:string;sample:string;exit:string;text:string;bright:string};
const color:Ink={bg:'#132c38',grid:'#25414b',shade:'#0c1d27',rock:'#53717a',rockLine:'#87a7a6',soil:'#a16b43',soilLine:'#dfab69',loose:'#ebaf58',looseLine:'#784626',head:'#97d77d',tail:'#4b9b68',eye:'#10272c',sample:'#e3f1a1',exit:'#85d6db',text:'#f5eccc',bright:'#fff8d8'};
const mono:Ink={bg:'#17211b',grid:'#303c33',shade:'#101813',rock:'#69796c',rockLine:'#b4c6ac',soil:'#506352',soilLine:'#acbaa3',loose:'#dce7c8',looseLine:'#455447',head:'#f5f6df',tail:'#bdc7a5',eye:'#13221b',sample:'#f9faef',exit:'#dbe9cc',text:'#f5f7e9',bright:'#fffdf3'};
const glyph:Record<string,string>={'0':'111101101101111','1':'010110010010111','2':'111001111100111','3':'111001111001111','4':'101101111001001','5':'111100111001111','6':'111100111101111','7':'111001010010010','8':'111101111101111','9':'111101111001111','S':'111100111001111','O':'111101101101111','I':'111010010010111','L':'100100100100111','M':'101111111101101','V':'101101101101010','R':'110101110101101','E':'111100110100111','C':'111100100100111','A':'010101111101101','B':'110101110101110','/':'001001010100100','-':'000000111000000','+':'000010111010000','!':'010010010000010','?':'111001011000010',' ':'000000000000000'};
export function drawSoil(c:CanvasRenderingContext2D,scene:SoilScene,s:SoilState|undefined,stage:number,open:number,best:number,records:number[],resumeStage:number,lang:number,palette:SoilPalette,freeze:boolean,cut:boolean){
 const p=palette==='pocket'?mono:color,w=(k:keyof typeof words)=>words[k][lang===1?1:lang===2?2:0];
 c.imageSmoothingEnabled=false;c.clearRect(0,0,128,64);
 function f(x:number,y:number,a:number,b:number,col:string){c.fillStyle=col;c.fillRect(x,y,a,b);}
 function pixel(label:string,x:number,y:number,col=p.text){for(const ch of label.toUpperCase()){
  const g=glyph[ch]??glyph['?'];for(let j=0;j<15;j++)if(g[j]==='1')f(x+j%3,y+Math.floor(j/3),1,1,col);x+=4;
 }}
 function txt(t:string,x:number,y:number,col=p.text,px=8,align:CanvasTextAlign='left'){c.textBaseline='top';c.textAlign=align;c.font=px+'px sans-serif';c.fillStyle=col;c.fillText(t,x,y,Math.max(1,align==='center'?126:128-x));}
 function rock(x:number,y:number){f(x,y,9,9,p.rock);f(x,y,9,1,p.rockLine);f(x,y+1,1,8,p.rockLine);f(x+1,y+4,7,1,p.shade);f(x+4,y+4,1,4,p.shade);}
 function soil(x:number,y:number,anchored:boolean){f(x,y,9,9,anchored?p.soil:p.loose);const ink=anchored?p.soilLine:p.looseLine;
  f(x,y,9,1,ink);f(x,y+1,1,8,ink);
  if(anchored){f(x+3,y+3,1,1,ink);f(x+6,y+6,2,1,ink);}
  else{for(let yy=2;yy<8;yy++)for(let xx=2;xx<8;xx++)if((xx+yy)%4===0)f(x+xx,y+yy,1,1,ink);}
 }
 function border(x:number,y:number,col:string){f(x,y,9,1,col);f(x,y+8,9,1,col);f(x,y+1,1,7,col);f(x+8,y+1,1,7,col);}
 function marker(x:number,y:number,number:number){
  f(x+2,y,5,1,p.sample);f(x+1,y+1,7,7,p.sample);f(x+2,y+8,5,1,p.sample);f(x+2,y+2,5,5,p.shade);pixel(String(number),x+3,y+2,p.bright);
 }
 function creature(x:number,y:number,head:boolean,d=2){
  const col=head?p.head:p.tail;f(x+1,y+2,7,5,col);f(x+2,y+1,5,7,col);f(x+3,y+7,1,1,p.eye);f(x+6,y+7,1,1,p.eye);
  if(head){if(d===1||d===2){const nx=d===1?x+2:x+6;f(nx,y+3,1,2,p.eye);f(nx,y+1,1,1,p.bright);}else{const ny=d===4?y+2:y+6;f(x+3,ny,1,1,p.eye);f(x+5,ny,1,1,p.eye);}}
  else{f(x+4,y+2,1,5,p.eye);}
 }
 f(0,0,128,64,p.bg);
 if(scene==='title'){
  f(0,0,128,30,p.shade);txt(w('title'),64,3,p.bright,10,'center');txt(w('subtitle'),64,17,p.text,8,'center');
  for(let x=10;x<=108;x+=9)rock(x,48);for(let i=0;i<4;i++)soil(18+i*9,34,true);
  for(let i=0;i<3;i++)soil(78+i*9,37,false);
  creature(38,25,true,2);creature(29,25,false);marker(69,39,1);
  txt(w('start'),64,57,p.bright,7,'center');return;
 }
 if(scene==='guide'){txt(w('guide'),64,3,p.bright,8,'center');txt(w('guide2'),64,13,p.text,7,'center');txt(w('guide3'),64,24,p.text,7,'center');txt(w('guide4'),64,35,p.text,7,'center');txt(w('guide5'),64,46,p.bright,7,'center');txt(w('start'),64,57,p.text,7,'center');return;}
 if(scene==='levels'){txt(w('select'),64,1,p.bright,9,'center');for(let i=0;i<8;i++){const x=5+(i%4)*30,y=13+Math.floor(i/4)*16;f(x,y,27,14,i===stage?p.sample:i<open?p.rock:p.shade);pixel(i<open?String(i+1):'-',x+12,y+4,i===stage?p.shade:p.text);if(resumeStage===i)f(x+22,y+2,3,3,p.bright);}
  txt(resumeStage===stage?w('resume'):records[stage]?w('record')+' '+records[stage]:w('nodata'),64,47,p.text,8,'center');txt(w('start'),64,56,p.text,7,'center');return;}
 if(scene==='complete'){txt(w('done'),64,12,p.bright,10,'center');txt(w('record')+' '+best,64,31,p.text,8,'center');txt(w('next'),64,50,p.text,8,'center');return;}
 if(!s)return;
 f(0,0,128,8,p.shade);
 if(lang===1){pixel(stage===8?'SOIL':'S'+(s.level+1),1,1);pixel('M '+Math.max(0,s.limit-s.moves),38,1);}
 else if(lang===2){drawLcdKana(c,'つち',1,0,p.text);drawLcdKana(c,'のこり',28,0,p.text);pixel(String(Math.max(0,s.limit-s.moves)),54,1);}
 else{txt('土層',1,0,p.text,7);txt('残',30,0,p.text,7);pixel(String(Math.max(0,s.limit-s.moves)),42,1);}
 if(stage!==8)pixel(String(s.level+1),18,1);
 pixel(String(s.sampleCount)+'/2',74,1,p.bright);
 if(s.detach)pixel('L',90,1,p.sample);if(s.preview)pixel('A',99,1,p.bright);if(s.overlay)pixel('B',107,1,p.bright);
 if(s.motion===1)pixel('S',120,1,p.loose);else if(s.motion===2)pixel('C',120,1,p.head);
 for(let i=0;i<84;i++){
  const x=1+(i%14)*9,y=9+Math.floor(i/14)*9;
  if(s.rock[i])rock(x,y);else if(s.earth[i]){soil(x,y,!!s.support[i]);if(s.overlay){if(s.support[i]){f(x+4,y+3,1,4,p.bright);f(x+2,y+4,5,1,p.bright);}else{f(x+4,y+2,1,4,p.eye);f(x+3,y+5,3,1,p.eye);f(x+4,y+6,1,1,p.eye);}}}
  else{f(x,y,1,1,p.grid);}
  if(s.predict[i]===1){f(x+1,y+1,2,1,p.bright);f(x+6,y+7,2,1,p.bright);}if(s.predict[i]===2)border(x,y,p.bright);
  if(i===s.sample1&&!(s.got&1))marker(x,y,1);if(i===s.sample2&&!(s.got&2))marker(x,y,2);
  if(i===s.exit){border(x,y,p.exit);f(x+2,y+2,5,5,p.shade);pixel('E',x+3,y+2,p.exit);if(s.got!==3||!s.detach){f(x+1,y+1,2,1,p.exit);f(x+6,y+7,2,1,p.exit);}}
 }
 const hx=1+(s.head%14)*9,hy=9+Math.floor(s.head/14)*9,tx=1+(s.tail%14)*9,ty=9+Math.floor(s.tail/14)*9;
 if(hy===ty)f(Math.min(hx,tx)+4,hy+4,10,2,p.tail);else f(hx+4,Math.min(hy,ty)+4,2,10,p.tail);
 creature(tx,ty,false);creature(hx,hy,true,s.face);
 if(s.phase||freeze||cut){f(5,18,118,29,p.shade);f(6,19,116,1,p.rockLine);f(6,45,116,1,p.rockLine);
  txt(cut||s.phase===3?w('timed'):freeze?w('pause'):s.phase===1?w('clear'):s.reason===1?w('crush'):s.reason===2?w('budget'):w('stranded'),64,22,p.text,9,'center');
  txt(stage===8?s.phase===1?'✓':cut||s.phase===3?'…':'×':freeze?w('paused'):s.phase===1?w('next'):w('retry'),64,35,p.bright,8,'center');
 }
}
