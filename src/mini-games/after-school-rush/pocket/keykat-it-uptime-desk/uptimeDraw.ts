import {drawLcdKana,hasLcdKana,lcdKanaWidth} from '../lcdKana';
export type UptimeCore={uptime_begin:(short:number,stage:number,seed:number)=>void;uptime_tick:(edge:number)=>number;uptime_end:()=>void;uptime_get:(field:number)=>number};
export type UptimePalette='original'|'pocket';
export type UptimeScene='title'|'select'|'field';
export type UptimeRecords={open:number;best:number[];average:number[];repairs:number[];completed:number};
export const uf={phase:0,age:1,stage:2,short:3,cursor:4,count:5,active:6,fault:7,off:8,boot:9,restored:10,goal:11,minAge:12,interval:13,next:14,average:15,score:16,cue:17,minActive:18,seed:19,fails:20,activeTime:21,unique:22,uniqueMask:23,bootTicks:24,left:25,state:32,remain:44,countFields:56} as const;
const more:Readonly<Record<string,string>>={
 'か':'0010000/1111010/0011010/0101001/0101001/1001000/0010000',
 'わ':'0010000/0011100/0110010/1010010/0010010/0010010/0010100',
 'れ':'0010000/1011100/0110010/0010010/0010010/1010010/1010001',
 'き':'0010000/1111110/0001000/1111110/0000100/0100000/0011100',
 'へ':'0000000/0000000/0100000/1010000/1001000/0000100/0000010',
 'オ':'0000100/1111111/0001100/0010100/0100100/1000100/0001100',
 'フ':'1111110/0000010/0000010/0000100/0001000/0010000/0100000',
 'ン':'1000000/0100001/0000010/0000100/0001000/0010000/1100000',
 'や':'0100100/0101010/1110110/0100010/0010000/0010000/0001000',
 'だ':'0010101/1111000/0010000/0101110/0100000/1001000/1000011',
 'け':'0100100/0100100/1011111/1000100/1000100/1001000/0010000',
 'ば':'0100101/0100000/1011110/1000100/1000100/1001001/0001100',
 'く':'0000100/0001000/0010000/0100000/0010000/0001000/0000100',
 'え':'0011000/0000000/0111100/0001000/0011000/0101010/1000110',
 'ん':'0010000/0010000/0100000/0110000/1001000/1001010/0000100',
 'び':'1100101/0001000/1000101/1000100/1000100/0100100/0011000',
 'ぶ':'0010101/0001000/0001000/0100100/1001001/0101001/0001000',
 'ね':'0010000/1011000/0110100/0011010/0010010/0010110/0010101',
 'ひ':'1100010/0100001/1000001/1000010/1000010/0100100/0011000',
 'み':'1111000/0001000/0010100/0111110/1010101/1010000/0100000',
 'お':'0010010/1111001/0010000/0111100/1010010/1010010/0100100',
 'ほ':'0101111/0100100/0101111/0100100/0100100/1010110/1010101',
 'メ':'0000100/0100100/0010100/0011000/0010100/0100010/1000000',
 'ニ':'0000000/0111110/0000000/0000000/0000000/1111111/0000000',
 'ュ':'0000000/0000000/0000000/0111100/0001000/0001000/0111100',
 'ど':'0100101/0100000/0010000/0011000/0100000/1000000/0111110',
 'そ':'0111110/0001000/0010000/1111110/0001000/0010000/0001110',
 'む':'0010000/1111100/0010010/0110001/1010000/1001001/0011110',
 'と':'0100000/0100000/0010000/0011000/0100000/1000000/0111110',
 'ぜ':'0100111/0100100/1111111/0100100/0101000/0100000/0011110',
 'ら':'0011000/0000100/0100000/0111100/1000010/0000010/0111100',
 'ろ':'0111100/0001000/0010000/0111100/1000010/0000010/0011100',
 'ド':'0100101/0100000/0101000/0100100/0100010/0100000/0100000',
 'デ':'0000101/1111000/0000000/1111110/0001000/0010000/0100000',
 'も':'0010000/0111100/0010000/0111100/0010001/0010010/0001110',
};
const letters:Readonly<Record<string,string>>={
 '0':'111101101101111','1':'010110010010111','2':'111001111100111','3':'111001111001111','4':'101101111001001','5':'111100111001111','6':'111100111101111','7':'111001001001001','8':'111101111101111','9':'111101111001111',
 'A':'010101111101101','B':'110101110101110','C':'111100100100111','D':'110101101101110','E':'111100110100111','F':'111100110100100','G':'111100101101111','H':'101101111101101','I':'111010010010111','J':'001001001101111','K':'101101110101101','L':'100100100100111','M':'101111111101101','N':'101111111111101','O':'111101101101111','P':'110101110100100','Q':'111101101111001','R':'110101110101101','S':'111100111001111','T':'111010010010010','U':'101101101101111','V':'101101101101010','W':'101101111111101','X':'101101010101101','Y':'101101010010010','Z':'111001010100111',
 '%':'101001010100101','/':'001001010100100','-':'000000111000000',':':'000010000010000','+':'000010111010000','!':'010010010000010','>':'100010001010100','*':'000101010101000'
};
export const uptimeLcdWords=['まなび','たんまつ','デスク','スタート','えらぶ','きろく','かどう','しゅうり','へいきん','こしょう','オフ','きどう','なおす','まもろう','クリア','おわり','もどる','やすむ','つぎ','きりかえ','ぜんぶ','つくえ','とめる','いれる','オン'] as const;
export function hasUptimeKana(s:string){return [...s].every(c=>hasLcdKana(c)||Object.hasOwn(more,c));}
const P={
 original:{base:'#142025',panel:'#2e3b3e',edge:'#d4e2d8',minor:'#adc0b9',empty:'#526466',ink:'#131b20',ok:'#d3e9d1',fault:'#3e5052',warning:'#f6f2d9',boot:'#91acaa',select:'#fffdf1'},
 pocket:{base:'#172b3c',panel:'#28445a',edge:'#d0f1e9',minor:'#9cc6c1',empty:'#3b6473',ink:'#15283b',ok:'#8ee6bb',fault:'#713e4a',warning:'#ffce6b',boot:'#65b7df',select:'#fff1a9'}
};
type Colors=typeof P.original;
const fill=(ctx:CanvasRenderingContext2D,c:string,x:number,y:number,w:number,h:number)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h);};
function border(ctx:CanvasRenderingContext2D,c:string,x:number,y:number,w:number,h:number){fill(ctx,c,x,y,w,1);fill(ctx,c,x,y+h-1,w,1);fill(ctx,c,x,y,1,h);fill(ctx,c,x+w-1,y,1,h);}
function ascii(ctx:CanvasRenderingContext2D,s:string,x:number,y:number,c:string,scale=1){
 ctx.fillStyle=c;[...s.toUpperCase()].forEach((ch,i)=>{const g=letters[ch];if(g)for(let a=0;a<15;a++)if(g[a]==='1')ctx.fillRect(x+(i*4+a%3)*scale,y+Math.floor(a/3)*scale,scale,scale);});
}
function kana(ctx:CanvasRenderingContext2D,s:string,x:number,y:number,c:string){
 ctx.fillStyle=c;[...s].forEach((ch,i)=>{
  if(hasLcdKana(ch))drawLcdKana(ctx,ch,x+i*8,y,c);
  else more[ch]?.split('/').forEach((line,yy)=>[...line].forEach((p,xx)=>{if(p==='1')ctx.fillRect(x+i*8+xx,y+yy,1,1);}));
 });
}
const aw=(s:string,n=1)=>Math.max(0,s.length*4-1)*n;
function word(ctx:CanvasRenderingContext2D,en:boolean,jp:string,eng:string,x:number,y:number,c:string){if(en)ascii(ctx,eng,x,y+1,c);else kana(ctx,jp,x,y,c);}
function center(ctx:CanvasRenderingContext2D,en:boolean,jp:string,eng:string,y:number,c:string,scale=1){
 if(en)ascii(ctx,eng,Math.floor((128-aw(eng,scale))/2),y,c,scale);else kana(ctx,jp,Math.floor((128-lcdKanaWidth(jp))/2),y,c);
}
function check(ctx:CanvasRenderingContext2D,c:string,x:number,y:number){fill(ctx,c,x,y+2,2,1);fill(ctx,c,x+1,y+3,1,1);fill(ctx,c,x+2,y+2,1,1);fill(ctx,c,x+3,y+1,1,1);fill(ctx,c,x+4,y,1,1);}
function monitor(ctx:CanvasRenderingContext2D,c:Colors,x:number,y:number,state:number,remain:number,id:number,selected=false){
 // New tabletop-terminal silhouette. Shapes remain clear without hue.
 fill(ctx,c.panel,x,y,20,14);if(selected)border(ctx,c.select,x,y,20,14);
 const sx=x+4,sy=y+2;fill(ctx,c.edge,sx,sy,12,8);
 fill(ctx,state===0?c.ok:state===1?c.fault:state===2?c.ink:c.boot,sx+1,sy+1,10,6);
 fill(ctx,c.minor,sx+4,sy+8,4,1);fill(ctx,c.minor,sx+2,sy+9,8,1);
 if(state===0){check(ctx,c.ink,sx+3,sy+2);fill(ctx,c.ink,sx+9,sy+3,1,2);}
 else if(state===1){fill(ctx,c.warning,sx+5,sy+1,2,3);fill(ctx,c.warning,sx+5,sy+5,2,1);fill(ctx,c.warning,sx+2,sy+5,1,1);fill(ctx,c.warning,sx+9,sy+5,1,1);}
 else if(state===2){fill(ctx,c.empty,sx+3,sy+4,6,1);}
 else {
  fill(ctx,c.ink,sx+2,sy+2,8,4);border(ctx,c.edge,sx+2,sy+2,8,4);
  fill(ctx,c.ok,sx+3,sy+3,Math.max(1,Math.min(6,Math.ceil((12-remain)/2))),2);
 }
 // Position marker, distinct from status; two corner dots show selection.
 if(selected){fill(ctx,c.select,x+1,y+1,2,2);fill(ctx,c.select,x+17,y+11,2,2);}
 if(id>=0)ascii(ctx,String(id+1),x+1,y+8,c.minor);
}
function bar(ctx:CanvasRenderingContext2D,c:Colors,x:number,y:number,pct:number){
 fill(ctx,c.empty,x,y,26,5);fill(ctx,pct<40?c.warning:c.ok,x+1,y+1,Math.floor(24*pct/100),3);fill(ctx,c.edge,x+7,y,1,5);
}
export function paintUptime(ctx:CanvasRenderingContext2D,scene:UptimeScene,v:number[],stage:number,rec:UptimeRecords,lang:string,palette:UptimePalette,pause:boolean){
 const en=lang==='ENGLISH',c=P[palette]??P.original;ctx.imageSmoothingEnabled=false;fill(ctx,c.base,0,0,128,64);
 if(scene==='title'){
  border(ctx,c.edge,2,2,124,60);
  for(let i=0;i<4;i++)monitor(ctx,c,20+23*i,9,i===1?1:i===2?3:0,i===2?4:0,-1,i===1);
  if(en){center(ctx,true,'','KEYKAT IT',29,c.edge,2);center(ctx,true,'','UPTIME DESK',43,c.edge,1);}
  else{center(ctx,false,'まなびたんまつ','',29,c.edge);center(ctx,false,'デスク','',40,c.edge);}
  ascii(ctx,'A',36,55,c.select);word(ctx,en,'スタート','START',46,53,c.select);
  return;
 }
 if(scene==='select'){
  word(ctx,en,'つくえ','DESK',7,2,c.edge);
  word(ctx,en,'きろく','RECORD',86,2,c.edge);
  for(let i=0;i<8;i++){
   const x=4+(i%4)*19,y=16+Math.floor(i/4)*17,on=i+1<=rec.open,selected=i+1===stage;
   fill(ctx,c.panel,x,y,16,14);if(selected)border(ctx,c.select,x,y,16,14);
   ascii(ctx,on?String(i+1):'-',x+5,y+4,on?c.edge:c.minor,1);
  }
  const best=rec.best[stage-1]||0;
  ascii(ctx,String(best),88,18,c.select);ascii(ctx,'AVG',89,30,c.minor);ascii(ctx,String(rec.average[stage-1]||0)+'%',91,38,c.edge);
  ascii(ctx,'A',11,55,c.select);word(ctx,en,'えらぶ','START',19,53,c.select);
  ascii(ctx,'B',80,55,c.edge);word(ctx,en,'もどる','BACK',88,53,c.edge);return;
 }
 const n=v[uf.count],active=v[uf.active],pct=n?Math.floor(active*100/n):0,at=v[uf.cursor];
 fill(ctx,c.panel,95,0,33,64);
 word(ctx,en,'たんまつ','TERMINALS',2,1,c.edge);
 ascii(ctx,'D'+stage,40,2,c.minor);ascii(ctx,'MIN25%',65,2,c.minor);
 for(let i=0;i<n;i++)monitor(ctx,c,2+23*(i%4),(n===12?9:14)+Math.floor(i/4)*(n===12?15:18),v[uf.state+i],v[uf.remain+i],i,i===at);
 word(ctx,en,'かどう','UPTIME',97,2,c.edge);ascii(ctx,String(pct)+'%',98,11,c.select);bar(ctx,c,98,18,pct);
 word(ctx,en,'しゅうり','FIXED',96,25,c.edge);ascii(ctx,String(v[uf.unique])+'/'+v[uf.goal],102,34,c.select);
 word(ctx,en,'へいきん','AVERAGE',96,42,c.edge);ascii(ctx,String(v[uf.average])+'%',101,51,c.minor);
 const state=v[uf.state+at];const labels=[['かどう','WORKS'],['こしょう','FAULT'],['オフ','OFF'],['きどう','BOOT']] as const;
 word(ctx,en,labels[state]?.[0]??'かどう',labels[state]?.[1]??'WORKS',3,56,c.edge);
 ascii(ctx,'A',37,57,c.select);word(ctx,en,'とめる','OFF',42,55,c.warning);
 ascii(ctx,'B',65,57,c.select);word(ctx,en,'いれる','ON',70,55,c.ok);
 if(pause||v[uf.phase]){
  fill(ctx,c.base,12,19,104,28);border(ctx,c.select,12,19,104,28);
  const phase=v[uf.phase];const words=pause?['やすむ','PAUSE']:phase===1?['クリア','CLEAR']:phase===2?['おわり','OFFLINE']:['おわり','END'];
  center(ctx,en,words[0],words[1],24,c.select,1);
  if(pause){ascii(ctx,'MENU',56,37,c.edge);}
  else{ascii(ctx,'SCORE '+v[uf.score],38,36,c.edge);}
 }
}
