import {drawLcdKana,hasLcdKana,lcdKanaWidth} from '../lcdKana';
export type PulseCore={pulse_begin:(stage:number,seed:number,short:number)=>void;pulse_step:(edge:number)=>number;pulse_get:(index:number)=>number;pulse_end:()=>void};
export type PulsePalette='original'|'pocket';
export type PulseScene='title'|'select'|'field';
export type PulseRecord={open:number;cleared:boolean[];best:number[]};
export const pf={phase:0,stage:1,short:2,age:3,y:4,dir:5,delivered:6,goal:7,hp:8,score:9,accepted:10,rejected:11,slots:12,event:13,remaining:14,misses:15,blocked:16,reason:17,flash:18,seed:19,lastY:20,damage:21,total:22,pulses:24,objects:32,count:92} as const;
// Independently hand-drawn 7×7 missing kana, matched to the existing owned LCD.
const extra:Record<string,readonly string[]>={
 'ひ':['1100010','0100010','0100101','1000101','1000100','1000100','0011000'],
 'か':['0010000','1111010','0011010','0101001','0101000','1001000','0010000'],
 'は':['0100100','0100100','1011110','1000100','1000100','1001001','0001100'],
 'き':['0010000','1111110','0001000','1111110','0000100','0100000','0011100'],
 'ろ':['0111100','0001000','0010000','0111100','1000010','0000010','0011100'],
 'ぱ':['0100101','0100101','1011110','1000100','1000100','1001001','0001100'],
 'っ':['0000000','0000000','0000000','0111100','0000100','0000100','0011000'],
 'パ':['0000101','0000101','0100000','1010000','1001000','1000100','1000010'],
 'ブ':['0000101','1111110','0000010','0000100','0001000','0010000','0100000'],
 'プ':['0000101','1111101','0000010','0000100','0001000','0010000','0100000'],
 'フ':['1111110','0000010','0000100','0000100','0001000','0010000','0100000'],
};
export const pulseLcdWords=['ひかり','はんてん','おくる','コース','スタート','えらぶ','きろく','まつ','せいこう','しっぱい','つぎ','おわり','いちじ','もどる'] as const;
extra['え']=['0011000','0000000','0111100','0001000','0011000','0101010','1000110'];
extra['ら']=['0011000','0000000','0100000','0101100','0110010','0000010','0011100'];
extra['わ']=['0010000','1010000','1111100','0110010','1010001','0010001','0010110'];
extra['ぶ']=['0010101','0001000','0001000','0100100','1001010','0001001','0011000'];
export function hasPulseKana(s:string){return [...s].every(ch=>hasLcdKana(ch)||Object.hasOwn(extra,ch));}
function kana(ctx:CanvasRenderingContext2D,label:string,x:number,y:number,color:string){
 ctx.fillStyle=color;[...label].forEach((c,i)=>{
  if(hasLcdKana(c)){drawLcdKana(ctx,c,x+i*8,y,color);return;}
  extra[c]?.forEach((row,dy)=>[...row].forEach((p,dx)=>{if(p==='1')ctx.fillRect(x+i*8+dx,y+dy,1,1);}));
 });
}
const letters:Record<string,string>={
 '0':'111101101101111','1':'010110010010111','2':'111001111100111','3':'111001111001111','4':'101101111001001','5':'111100111001111','6':'111100111101111','7':'111001001001001','8':'111101111101111','9':'111101111001111',
 'A':'010101111101101','B':'110101110101110','C':'111100100100111','D':'110101101101110','E':'111100110100111','F':'111100110100100','G':'111100101101111','H':'101101111101101','I':'111010010010111','J':'001001001101111','K':'101101110101101','L':'100100100100111','M':'101111111101101','N':'101111111111101','O':'111101101101111','P':'111101111100100','Q':'111101101011001','R':'110101110101101','S':'111100111001111','T':'111010010010010','U':'101101101101111','V':'101101101101010','W':'101101111111101','X':'101101010101101','Y':'101101010010010','Z':'111001010100111',
 ' ':'000000000000000','-':'000000111000000','/':'001001010100100',':':'000010000010000','!':'010010010000010','+':'000010111010000',
};
function text(ctx:CanvasRenderingContext2D,s:string,x:number,y:number,c:string,scale=1){
 ctx.fillStyle=c;[...s.toUpperCase()].forEach((ch,i)=>{const g=letters[ch];if(g)for(let p=0;p<15;p++)if(g[p]==='1')ctx.fillRect(x+(i*4+p%3)*scale,y+Math.floor(p/3)*scale,scale,scale);});
}
function fill(c:CanvasRenderingContext2D,p:string,x:number,y:number,w:number,h:number){c.fillStyle=p;c.fillRect(x,y,w,h);}
function box(c:CanvasRenderingContext2D,p:string,x:number,y:number,w:number,h:number){fill(c,p,x,y,w,1);fill(c,p,x,y+h-1,w,1);fill(c,p,x,y,1,h);fill(c,p,x+w-1,y,1,h);}
function center(c:CanvasRenderingContext2D,jp:string,en:string,y:number,english:boolean,color:string,scale=1){
 if(english){const width=en.length*4*scale-scale;text(c,en,Math.floor((128-width)/2),y,color,scale);}
 else kana(c,jp,Math.floor((128-lcdKanaWidth(jp))/2),y,color);
}
const mono={bg:'#1a2022',panel:'#293436',line:'#465054',ink:'#f4f4e3',mid:'#bdc9c3',bright:'#fcfff1',mist:'#c8cccf',mistDark:'#353d40',core:'#f5f9ed',accent:'#d0dbd2',warn:'#f0f4dc'};
const pocket={bg:'#10273e',panel:'#1d4057',line:'#29566b',ink:'#daf2ec',mid:'#86afb1',bright:'#fcffca',mist:'#d98eac',mistDark:'#492c53',core:'#ffe28b',accent:'#92e6d2',warn:'#ffd2a3'};
const themes=['#16384d','#193653','#2b2953','#214451','#352a4e','#19444d','#292c4a','#20334a'];
type Colors=typeof mono;
function lens(c:CanvasRenderingContext2D,x:number,y:number,p:Colors,flash=false){
 // The player is an optical head mounted to a vertical measuring rail.
 fill(c,p.mid,x-4,y-4,7,9);fill(c,p.ink,x-3,y-6,5,2);fill(c,p.ink,x-3,y+5,5,2);
 fill(c,p.panel,x-3,y-3,7,7);box(c,p.core,x-1,y-3,7,7);fill(c,flash?p.bright:p.accent,x+1,y-1,3,3);
 fill(c,p.ink,x-5,y-1,1,3);
}
function receiver(c:CanvasRenderingContext2D,x:number,y:number,p:Colors,drift=false){
 fill(c,p.accent,x-3,y-5,7,1);fill(c,p.accent,x-3,y+5,7,1);
 fill(c,p.accent,x-5,y-3,1,7);fill(c,p.accent,x+5,y-3,1,7);
 fill(c,p.accent,x-4,y-4,1,1);fill(c,p.accent,x+4,y-4,1,1);fill(c,p.accent,x-4,y+4,1,1);fill(c,p.accent,x+4,y+4,1,1);
 fill(c,p.bright,x-1,y-1,3,3);if(drift){fill(c,p.mid,x-1,y-7,3,1);fill(c,p.mid,x-1,y+7,3,1);}
}
function mist(c:CanvasRenderingContext2D,x:number,y:number,p:Colors){
 fill(c,p.mistDark,x-5,y-5,11,11);box(c,p.mist,x-5,y-5,11,11);
 for(let j=0;j<9;j+=3)for(let i=0;i<9;i++)if((i+j)%3===0)fill(c,p.mist,x-4+i,y-4+j,1,1);
 fill(c,p.mist,x-2,y-2,5,1);fill(c,p.mist,x,y-3,1,5);
}
function signal(c:CanvasRenderingContext2D,x:number,y:number,p:Colors){fill(c,p.accent,x-6,y,7,1);fill(c,p.bright,x-1,y-1,3,3);fill(c,p.bright,x-2,y,5,1);}
export function drawPulse(c:CanvasRenderingContext2D,scene:PulseScene,v:number[],pick:number,records:PulseRecord,lang:string,palette:PulsePalette,paused:boolean){
 const en=lang==='ENGLISH',p=palette==='pocket'?pocket:mono;
 c.imageSmoothingEnabled=false;fill(c,p.bg,0,0,128,64);
 if(scene==='title'){
  box(c,p.ink,3,3,122,58);fill(c,p.panel,5,5,118,54);
  // Original neon rail diagram; no source icon, art, or title treatment.
  fill(c,p.mid,12,13,1,34);lens(c,16,31,p,true);
  for(let k=23;k<49;k+=8)signal(c,k,31,p);receiver(c,64,31,p);mist(c,102,28,p);receiver(c,108,42,p,true);
  text(c,'OBS',50,8,p.bright,2);
  center(c,'ひかり はんてん','PULSE REVERSAL',48,en,p.ink);
  center(c,'スタート','A START',56,en,p.bright);
  return;
 }
 if(scene==='select'){
  center(c,'コース えらぶ','CHOOSE COURSE',3,en,p.ink);
  for(let i=0;i<8;i++){
   const x=5+(i%4)*31,y=15+(i>>2)*19,open=i<records.open;
   fill(c,open?p.panel:p.bg,x,y,25,15);box(c,i===pick?p.bright:p.mid,x,y,25,15);
   text(c,String(i+1),x+4,y+5,open?p.ink:p.mid);
   if(!open)text(c,'X',x+16,y+5,p.mid);else if(records.cleared[i])text(c,'+',x+16,y+5,p.accent);
  }
  text(c,'BEST '+String(records.best[pick]??0),4,57,p.mid);
  if(en)text(c,'A START',96,57,p.bright);else text(c,'A',108,57,p.bright);
  return;
 }
 const age=v[pf.age]??0,stage=v[pf.stage]??0;
 fill(c,palette==='pocket'?themes[stage]??p.panel:p.panel,0,11,128,44);
 // Low contrast moving scan grid and layered rail, not a copied scene.
 for(let x=-((age>>2)%16);x<128;x+=16)fill(c,p.line,x,12,1,42);
 for(let y=13;y<54;y+=9)fill(c,p.line,0,y,128,1);
 fill(c,p.mid,7,12,1,42);for(let y=13;y<=51;y+=5)fill(c,p.ink,8,y,2,1);
 fill(c,p.bg,0,0,128,11);fill(c,p.bg,0,55,128,9);
 if(en)text(c,'OBS',3,3,p.ink);else kana(c,'ひかり',2,1,p.ink);
 text(c,String(v[pf.delivered]??0)+'/'+String(v[pf.goal]??0),35,3,p.bright);
 text(c,'S'+String((v[pf.stage]??0)+1),62,3,p.mid);
 for(let i=0;i<3;i++){box(c,p.ink,103+i*8,2,6,7);if(i<(v[pf.hp]??0))fill(c,p.core,104+i*8,3,4,5);}
 c.save();c.beginPath();c.rect(0,11,128,44);c.clip();
 for(let i=0;i<12;i++){const at=pf.objects+i*5;if(!v[at])continue;const x=v[at+1],y=v[at+2];if(v[at+3]===1)receiver(c,x,y,p,!!v[at+4]);else mist(c,x,y,p);}
 for(let i=0;i<2;i++){const at=pf.pulses+i*3;if(v[at])signal(c,v[at+1],v[at+2],p);}
 lens(c,14,v[pf.y]??32,p,(v[pf.flash]??0)>0);
 const y=v[pf.y]??32,dir=v[pf.dir]??0;
 if(dir)for(let i=0;i<3;i++)fill(c,p.ink,4+i,y+dir*(4-i),1,1);
 if(v[pf.damage])box(c,p.warn,0,11,128,44);
 c.restore();
 // High contrast visual slot inventory: a filled square is in transit.
 text(c,'A',2,57,p.ink);for(let i=0;i<2;i++){box(c,p.bright,9+i*8,56,6,7);if(v[pf.pulses+i*3])fill(c,p.accent,10+i*8,57,4,5);}
 if(v[pf.slots]===2){if(en)text(c,'WAIT',28,57,p.warn);else kana(c,'まつ',27,55,p.warn);}
 else if(en)text(c,'TURN+LIGHT',28,57,p.accent);
 else kana(c,'はんてん',28,55,p.accent);
 text(c,String(v[pf.score]??0),102,57,p.ink);
 const phase=v[pf.phase]??0;
 if(phase||paused){
  fill(c,p.bg,19,20,90,24);box(c,p.ink,19,20,90,24);
  center(c,paused?'いちじ':phase===1?'せいこう':phase===2?'しっぱい':'おわり',paused?'PAUSED':phase===1?'CLEAR':phase===2?'NO SIGNAL':'ENDED',24,en,phase===1?p.accent:p.warn);
  text(c,String(v[pf.delivered]??0)+'/'+String(v[pf.goal]??0),58,35,p.ink);
 }
}
