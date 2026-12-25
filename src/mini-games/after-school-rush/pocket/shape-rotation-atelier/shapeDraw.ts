import type {ShapePalette,ShapeScene,ShapeState} from './shapeCore';

/* Eight independently designed, asymmetric parts, all pivoting on cell 4. */
export const shapeMasks=[
 [1,4,5], [0,1,4,7], [1,4,5,8], [0,3,4,5,6],
 [1,2,4,7,8], [0,1,2,4,6], [0,1,3,4,5], [1,3,4,7,8]
] as const;
export function rotatedCells(kind:number,direction:number):number[]{
 return [...shapeMasks[kind]].map(cell=>{let x=cell%3,y=Math.floor(cell/3);
  for(let k=0;k<direction;k++){const nx=2-y;y=x;x=nx;}return y*3+x;
 }).sort((a,b)=>a-b);
}
type Ink={bg:string;paper:string;rule:string;ink:string;focus:string;ok:string;warn:string;colors:string[]};
const original:Ink={bg:'#101a2b',paper:'#26374d',rule:'#516880',ink:'#f6f0db',focus:'#ffca68',ok:'#87db98',warn:'#ff817e',colors:['#68d8bc','#e9a55e','#83b5fd','#e09ad9','#f5d572','#86d88a','#fab1ae','#bec5ff']};
const pocket:Ink={bg:'#162b38',paper:'#31505b',rule:'#52747b',ink:'#e9efd1',focus:'#f6d875',ok:'#a5da98',warn:'#faaf84',colors:['#94d4bd','#eac981','#91c9dc','#d6b2cf','#f1df92','#aadb94','#e6b5a6','#a6bef0']};
const palette=(p:ShapePalette)=>p==='pocket'?pocket:original;

/* Tiny original rect-only pixel characters, including the in-game kana HUD.
   Canonical play capture does not use system font rasterization. */
const bitFont:Record<string,string[]>={
 '0':['111','101','101','101','111'],'1':['010','110','010','010','111'],'2':['111','001','111','100','111'],'3':['111','001','111','001','111'],'4':['101','101','111','001','001'],'5':['111','100','111','001','111'],'6':['111','100','111','101','111'],'7':['111','001','010','010','010'],'8':['111','101','111','101','111'],'9':['111','101','111','001','111'],'/':['001','001','010','100','100'],'-':['000','000','111','000','000'],
 W:['101','101','101','111','101'],O:['111','101','101','101','111'],R:['110','101','110','101','101'],K:['101','101','110','101','101'],M:['101','111','111','101','101'],D:['110','101','101','101','110'],E:['111','100','110','100','111'],L:['100','100','100','100','111'],F:['111','100','110','100','100'],T:['111','010','010','010','010'],A:['010','101','111','101','101'],B:['110','101','110','101','110'],
 'か':['01000','11110','01010','01011','01001','10001','10010'],
 'た':['01000','11110','01000','01111','01000','10000','10111'],
 'ち':['01000','11111','01000','01110','00001','10001','01110'],
 'み':['01110','00010','01010','11111','10101','10101','01010'],
 'ほ':['10111','10100','10111','10100','10100','10110','10001'],
 'ん':['01000','01000','10000','10100','11010','10010','10001'],
 'の':['01110','10101','10101','10101','11001','10001','01110'],
 'こ':['00000','01110','00010','00000','10000','10000','01111'],
 'り':['10010','10010','10010','10010','01010','00010','01100'],
 '形':['1111001','0101010','1111100','0101001','0101010','0101100','1010000'],
 '見':['0111110','0100010','0111110','0100010','0111110','0010100','1100111'],
 '本':['0001000','1111111','0011100','0101010','1001001','0011100','0001000'],
 '残':['1110100','0101111','0100010','1101111','0110010','0010101','1100010'],
};
function textWidth(s:string){return [...s].reduce((n,c)=>n+(bitFont[c]?.[0].length??3)+1,0)-1;}
function pixelText(c:CanvasRenderingContext2D,s:string,x:number,y:number,color:string){
 c.fillStyle=color;let at=x;
 for(const ch of s){const glyph=bitFont[ch];if(glyph){for(let j=0;j<glyph.length;j++){for(let i=0;i<glyph[j].length;i++)if(glyph[j][i]==='1')c.fillRect(at+i,y+j,1,1);}at+=glyph[0].length+1;}else at+=4;}
}
function outline(c:CanvasRenderingContext2D,x:number,y:number,w:number,h:number,color:string){
 c.fillStyle=color;c.fillRect(x,y,w,1);c.fillRect(x,y+h-1,w,1);c.fillRect(x,y,1,h);c.fillRect(x+w-1,y,1,h);
}
function star(c:CanvasRenderingContext2D,x:number,y:number,on:boolean,ink:Ink){
 c.fillStyle=on?ink.focus:ink.rule;
 for(const [a,b] of [[2,0],[2,1],[0,2],[1,2],[2,2],[3,2],[4,2],[1,3],[2,3],[3,3],[1,4],[3,4]])c.fillRect(x+a,y+b,1,1);
}
function localized(c:CanvasRenderingContext2D,s:string,x:number,y:number,color:string,size=9){
 c.fillStyle=color;c.font=size+'px "Noto Sans CJK JP", sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(s,x,y,122);
}
function drawPart(c:CanvasRenderingContext2D,kind:number,dir:number,x:number,y:number,unit:number,ink:Ink){
 c.fillStyle=ink.colors[kind];
 for(const k of rotatedCells(kind,dir))c.fillRect(x+(k%3)*unit,y+Math.floor(k/3)*unit,unit,unit);
 /* Dark pivot remains visible without relying on palette differentiation. */
 c.fillStyle=ink.bg;c.fillRect(x+unit+Math.floor((unit-1)/2),y+unit+Math.floor((unit-1)/2),1,1);
}
const lcdCopy={
 title:['形合わせの工作盤','ROTATION ATELIER','かたちあわせ'],subtitle:['見本の向きをそろえよう','Match the model','みほんと むきを そろえよう'],
 choose:['コースを選ぶ','CHOOSE COURSE','コースを えらぶ'],info1:['十字で部品を選ぶ','D-pad: select','じゅうじで えらぶ'],
 info2:['A 左回転 / B 右回転','A left / B right','Aで ひだり Bで みぎ'],info3:['手数内に全部そろえる','Match all within budget','てすうないに そろえよう'],
 work:['形','WORK','かたち'],model:['見本','MODEL','みほん'],remain:['残り','LEFT','のこり'],
 done:['ぴったり！','MATCHED!','ぴったり！'],lost:['手数切れ','NO MOVES','てすうぎれ'],pause:['一時停止','PAUSED','おやすみ'],cut:['時間切れ','TIME OVER','じかんぎれ'],all:['全コース達成','ALL CLEAR','ぜんぶ クリア']
} as const;
export function drawShape(c:CanvasRenderingContext2D,scene:ShapeScene,s:ShapeState|undefined,stage:number,open:number,best:number,lang:number,p:ShapePalette,paused=false,cut=false){
 const ink=palette(p),t=(k:keyof typeof lcdCopy)=>lcdCopy[k][lang];c.imageSmoothingEnabled=false;c.clearRect(0,0,128,64);
 c.fillStyle=ink.bg;c.fillRect(0,0,128,64);
 if(scene!=='field'||!s){
  if(scene==='title'){
   drawPart(c,0,0,8,8,4,ink);drawPart(c,4,3,108,8,4,ink);
   localized(c,t('title'),64,24,ink.ink,10);localized(c,t('subtitle'),64,36,ink.ink,8);localized(c,'A  ►    B  ?',64,52,ink.focus,10);
  }else if(scene==='levels'){
   localized(c,t('choose'),64,7,ink.ink,9);
   for(let i=0;i<8;i++){const x=9+(i%4)*28,y=15+Math.floor(i/4)*16;outline(c,x,y,25,14,i===stage?ink.focus:ink.rule);pixelText(c,String(i+1),x+10,y+4,i<open?ink.ink:ink.rule);}
   pixelText(c,'A',10,51,ink.focus);pixelText(c,String(best),78,52,ink.ink);
  }else if(scene==='info'){
   localized(c,t('info1'),64,13,ink.ink,9);localized(c,t('info2'),64,30,ink.ink,9);localized(c,t('info3'),64,46,ink.ink,9);
  }else{
   localized(c,t('all'),64,18,ink.ink,10);pixelText(c,String(best),64-Math.floor(textWidth(String(best))/2),35,ink.focus);for(let i=0;i<3;i++)star(c,52+i*9,46,true,ink);
  }
  return;
 }
 // Fixed workbench and miniature target. Matching geometry must be visible in
 // monochrome, irrespective of the distinct accent hues.
 const cellW=s.cols===2?33:s.cols===3?22:17, miniW=s.cols===2?18:s.cols===3?13:10;
 pixelText(c,t('work'),4,2,ink.ink);pixelText(c,t('model'),83,2,ink.ink);
 c.fillStyle=ink.rule;c.fillRect(77,10,1,42);
 for(let i=0;i<s.count;i++){
  const row=Math.floor(i/s.cols),col=i%s.cols;
  const wx=4+col*cellW,wy=12+row*20,ww=cellW-2;
  const mx=83+col*miniW,my=15+row*17,mw=miniW-1;
  c.fillStyle=ink.paper;c.fillRect(wx,wy,ww,18);c.fillRect(mx,my,mw,14);
  const selected=i===s.cursor,solved=s.orient[i]===s.target[i];
  outline(c,wx,wy,ww,18,selected?ink.focus:solved?ink.ok:ink.rule);
  if(selected){c.fillStyle=ink.focus;c.fillRect(wx,wy,3,3);c.fillRect(wx+ww-3,wy+15,3,3);}
  drawPart(c,s.shapes[i],s.orient[i],wx+Math.floor((ww-12)/2),wy+3,4,ink);
  const small=s.cols===4?2:3;
  drawPart(c,s.shapes[i],s.target[i],mx+Math.floor((mw-3*small)/2),my+Math.floor((14-3*small)/2),small,ink);
  if(solved){c.fillStyle=ink.ok;c.fillRect(wx+ww-4,wy+2,2,2);}
 }
 c.fillStyle=ink.rule;c.fillRect(2,53,124,1);
 pixelText(c,t('remain'),4,56,ink.ink);pixelText(c,String(s.remaining),33,57,s.remaining<=1?ink.warn:ink.focus);
 pixelText(c,String(s.matched)+'/'+String(s.count),54,57,ink.ink);
 const needed=s.orient.reduce((sum,r,i)=>sum+Math.min((r-s.target[i]+4)%4,(s.target[i]-r+4)%4),0),projected=s.moves+needed;
 const possible=s.phase===1?s.stars:s.phase===2||projected>s.budget?0:projected===s.minimum?3:projected===s.minimum+1?2:1;
 for(let i=0;i<3;i++)star(c,96+9*i,56,i<possible,ink);
 if(cut||paused||s.phase!==0){
  c.fillStyle=ink.bg;c.fillRect(8,18,112,28);outline(c,8,18,112,28,cut||s.phase===2?ink.warn:ink.focus);
  localized(c,cut?t('cut'):paused?t('pause'):s.phase===1?t('done'):t('lost'),64,27,ink.ink,9);
  if(s.phase===1&&!cut){for(let i=0;i<3;i++)star(c,52+i*9,35,i<s.stars,ink);}
  else localized(c,'A / B',64,37,ink.focus,8);
 }
}
