import {drawLcdKana,hasLcdKana} from '../lcdKana';
import type {GearFrame,Palette,Scene} from './gearCore';

const enGlyph:Record<string,string>={A:'75755',B:'65656',C:'74447',D:'65556',E:'74647',F:'74644',G:'74557',H:'55755',I:'72227',J:'31156',K:'55655',L:'44447',M:'77755',N:'57775',O:'75557',P:'75744',Q:'75573',R:'75655',S:'74617',T:'72222',U:'55557',V:'55552',W:'55777',X:'55255',Y:'55222',Z:'71247','0':'75557','1':'26227','2':'71147','3':'71317','4':'55711','5':'74617','6':'74757','7':'71222','8':'75757','9':'75717','/':'11244',':':'02020','!':'22202','-':'00700','+':'02720','?':'61102','.':'00002'};
const extra:Record<string,string[]>={
 'き':['0010000','0111110','0001000','1111111','0000100','0100000','0011110'],
 'け':['0100100','0100100','0101111','0100100','0100100','1000100','0001000'],
 'で':['0000101','1111100','0001000','0010000','0010000','0010000','0001110'],
 'は':['0100100','0100100','0101111','0100100','0101100','0110101','0001100'],
 'ふ':['0011000','0001000','0001000','0000100','0101001','1011001','0001100'],
 'プ':['0000011','1111101','0000100','0000100','0001000','0010000','1100000'],
 'フ':['1111110','0000010','0000010','0000100','0001000','0010000','0100000'],
 '゜':['0110000','1001000','1001000','0110000','0000000','0000000','0000000'],
 'っ':['0000000','0000000','0111100','1000010','0000010','0000100','0011000'],
 'ゃ':['0000000','0010000','0010110','1111001','0010110','0001000','0001000'],
 'ぜ':['0000101','0101000','1111110','0101000','0101000','0100000','0011110'],
 'そ':['0011100','0001000','0010000','1111110','0010000','0100000','0011110'],
 'に':['0100000','0101110','0100000','0100000','0101000','0101000','1001110'],
 'ょ':['0000000','0001000','0001110','0001000','0001000','0111100','0010010'],
 'ぼ':['0000101','0101110','0100100','0101111','0100100','0110101','0001100'],
};
const names=[['そうじ','SWEEPER'],['リフト','LIFT'],['プレス','PRESS'],['じしゃく','MAGNET'],['せんぷうき','FAN'],['しれい','CONSOLE']] as const;
// Hiragana composition of voicing glyphs, not an imported font.
extra['れ']=['0100000','0101100','1110010','0110010','1100010','0100010','0100001'];
extra['ぷ']=['0011011','0001011','0001000','0000100','0101001','1011001','0001100'];
extra['リ']=['0100010','0100010','0100010','0000010','0000100','0001000','0110000'];
function text(c:CanvasRenderingContext2D,s:string,x:number,y:number,ink:string,alt=false){
 let at=x;
 for(const ch of s){
  if(ch===' '){at+=alt?4:5;continue;}
  const rows=extra[ch],bits=enGlyph[ch];c.fillStyle=ink;
  if(bits){[...bits].forEach((n,i)=>{for(let j=0;j<3;j++)if(+n&(4>>j))c.fillRect(at+j,y+i+1,1,1);});at+=4;}
  else{
   if(rows)rows.forEach((r,i)=>{for(let j=0;j<7;j++)if(r[j]==='1')c.fillRect(at+j,y+i,1,1);});
   else drawLcdKana(c,ch,at,y,ink);at+=8;
  }
 }
}
export function gearCopyCovered(){
 return [...names.map(x=>x[0]),'ぎあ きゅうじょ','きゅうじょ できた','じかんぎれ','もういちど','いちじていし','えらぶ','よける','しゅうり','とじる','ぜんぶ できた'].every(label=>
  [...label].every(ch=>ch===' '||Object.hasOwn(extra,ch)||Object.hasOwn(enGlyph,ch)||hasLcdKana(ch)));
}
extra['か']=['0010000','0111100','1010010','0010010','0100010','0100010','1001100'];
extra['ぎ']=['0010101','0111100','0001000','1111100','0000100','0100000','0011110'];
extra['ば']=['0000101','0100100','0101111','0100100','0101100','0110101','0001100'];
extra['え']=['0011000','0000000','0111110','0000100','0011100','0100110','1000011'];
extra['ら']=['0011000','0001000','0100000','0111100','1000010','0000010','0011100'];
extra['と']=['0100000','0100000','0010110','0011000','0100000','1000000','0111110'];
extra['ぶ']=['0011010','0001000','0001000','0000100','0101001','1011001','0001100'];
type Theme={back:string;panel:string;line:string;ink:string;soft:string;light:string;alert:string;rail:string};
const themes:Record<Palette,Theme>={
 original:{back:'#0d171b',panel:'#16272b',line:'#354d49',ink:'#edffdd',soft:'#97b19c',light:'#f1ffe4',alert:'#cbedbd',rail:'#202d2a'},
 pocket:{back:'#121631',panel:'#203450',line:'#3c5b78',ink:'#fff1cb',soft:'#a2c9cf',light:'#8cf7c3',alert:'#ff987a',rail:'#24394b'},
};
function robot(c:CanvasRenderingContext2D,which:number,x:number,y:number,p:Theme,lamp:number){
 const F=(a:number,b:number,w:number,h:number,col:string)=>{c.fillStyle=col;c.fillRect(x+a,y+b,w,h);};
 const forms=[[16,12],[12,19],[17,15],[14,14],[20,13],[17,20]];
 const [w,h]=forms[which];const z=-Math.floor(w/2),top=-h;
 F(z+2,top,w-4,h-1,p.ink);F(z,top+3,w,h-8,p.ink);F(z+2,top+2,w-4,h-5,p.panel);
 F(z+3,-2,4,2,p.soft);F(-z-7,-2,4,2,p.soft);
 if(which===0){F(z+1,-4,w-2,3,p.soft);for(let j=z+2;j<-z;j+=3)F(j,-1,1,2,p.ink);}
 if(which===1){F(-7,top+3,2,10,p.soft);F(5,top+3,2,10,p.soft);F(-2,top-3,4,3,p.ink);}
 if(which===2){F(z-1,top+1,w+2,3,p.soft);F(z+2,top-3,w-4,3,p.ink);F(-2,top-4,4,1,p.ink);}
 if(which===3){F(z-2,top+4,4,3,p.light);F(-z-1,top+3,3,3,p.light);F(-3,-3,6,3,p.soft);}
 if(which===4){F(-1,top-4,2,6,p.soft);F(-7,top-3,14,2,p.ink);F(z+4,-4,w-8,3,p.line);}
 if(which===5){F(z+2,top-4,1,6,p.light);F(-z-3,top-4,1,6,p.alert);F(z-2,top+3,4,6,p.ink);F(-z-1,top+4,3,5,p.ink);}
 F(-4,top+5,2,1,p.ink);F(2,top+5,2,1,p.ink);
 if(lamp>=0){const d=lamp-y;F(-3,d-2,7,5,p.back);F(-2,d-2,5,1,p.light);F(-2,d+2,5,1,p.light);F(-3,d-1,1,3,p.light);F(3,d-1,1,3,p.light);F(-1,d-1,3,3,p.light);}
}
function mechanic(c:CanvasRenderingContext2D,x:number,y:number,face:number,tick:number,p:Theme){
 const f=(dx:number,dy:number,w:number,h:number,col:string)=>{c.fillStyle=col;c.fillRect(x+dx,y+dy,w,h);};
 f(-4,-10,9,3,p.ink);f(-3,-12,6,2,p.ink);f(-4,-7,8,4,p.light);f(-3,-5,6,3,p.ink);
 f(face===1?2:-3,-8,1,1,p.back);f(face===1?4:-5,-8,2,2,p.soft);
 f(-3,-3,2,tick%14<7?3:2,p.ink);f(1,-3,2,tick%14<7?2:3,p.ink);
 f(face===1?-7:4,-7,3,4,p.soft);f(face===1?-8:7,-9,2,2,p.light);
}
export function drawGear(c:CanvasRenderingContext2D,scene:Scene,m:GearFrame|undefined,stage:number,cleared:number,
 best:number,ja:boolean,palette:Palette,pause:boolean,cut:boolean){
 const p=themes[palette]; const t=(j:string,e:string,x:number,y:number,col=p.ink)=>text(c,ja?j:e,x,y,col,!ja);
 const f=(x:number,y:number,w:number,h:number,col:string)=>{c.fillStyle=col;c.fillRect(x,y,w,h);};
 const rect=(x:number,y:number,w:number,h:number,col:string)=>{f(x,y,w,1,col);f(x,y+h-1,w,1,col);f(x,y,1,h,col);f(x+w-1,y,1,h,col);};
 const diamond=(x:number,y:number,col:string)=>{f(x-2,y,5,1,col);f(x-1,y-1,3,3,col);f(x,y-2,1,5,col);};
 c.imageSmoothingEnabled=false;f(0,0,128,64,p.back);
 if(scene==='title'){
  for(let x=3;x<127;x+=10){f(x,1,1,57,p.panel);f(x,10,2,1,p.line);}
  rect(4,3,120,58,p.soft);f(8,7,112,15,p.panel);t('ぎあ きゅうじょ','GEAR RESCUE',14,11);
  mechanic(c,25,45,1,7,p);robot(c,2,103,47,p,37);diamond(71,38,p.light);f(48,38,20,1,p.soft);
  text(c,'A START',51,50,p.light,true);return;
 }
 if(scene==='complete'){
  rect(5,6,118,52,p.soft);t('ぜんぶ できた','ALL SIX RESCUED',19,16,p.light);
  for(let i=0;i<6;i++){robot(c,i,15+i*19,46,p,-1);diamond(15+i*19,53,p.light);}return;
 }
 if(scene==='map'){
  t('えらぶ','SELECT A ROBOT',4,3,p.light);
  for(let i=0;i<6;i++){
   const x=4+i*20,locked=i===5&&(cleared&31)!==31,here=i===stage;
   f(x,14,18,29,here?p.line:p.panel);rect(x,14,18,29,here?p.light:p.line);
   if(locked){rect(x+6,22,6,7,p.soft);rect(x+5,27,8,8,p.soft);}
   else robot(c,i,x+9,36,p,-1);
   if(cleared&(1<<i))diamond(x+9,39,p.light);
  }
  t(names[stage][0],names[stage][1],4,47);text(c,'B / '+String(best),83,51,p.light,true);
  f(4,61,115,1,p.line);return;
 }
 if(!m)return;
 // Paint frame, scaffolding and stage-personality background without covering the arena.
 f(0,9,128,2,p.rail);f(0,54,128,10,p.rail);f(0,55,128,1,p.soft);
 for(let x=4;x<124;x+=13){
  const height=10+((x+stage*9)%15);f(x,51-height,1,height,p.panel);
  f(x+1,49-height,((x+stage)%7)+3,1,p.panel);
  if((x+stage)%3<1)f(x+2,52-height,1,2,p.line);
  f(x,57,7,1,p.line);f(x+3,61,5,1,p.panel);
 }
 if(stage===1||stage===4)for(let x=16;x<119;x+=21){f(x,11,1,17,p.line);f(x-3,27,7,1,p.panel);}
 if(stage===2||stage===3||stage===5){f(1,34,126,1,p.panel);f(1,44,126,1,p.panel);}
 for(let i=0;i<3;i++){rect(4+i*7,2,5,5,i<3-m.damage?p.ink:p.line);if(i<3-m.damage)f(5+i*7,3,3,3,p.alert);}
 for(let i=0;i<m.need;i++){rect(29+i*7,2,5,5,p.soft);if(i<m.fixed)f(30+i*7,3,3,3,p.light);}
 t(names[stage][0],names[stage][1],81,1,p.ink);
 if(m.left>=0)text(c,String(Math.ceil(m.left/60)),112,57,p.soft,true);
 if(m.phase===0){
  if(stage===4||stage===5&&m.cycle%3!==0){for(let y=13;y<53;y+=4)f(m.mark,y,1,2,p.alert);diamond(m.mark,15,p.alert);}
  else if(stage===3){f(44,22,29,1,p.alert);f(43,21,4,3,p.alert);f(71,21,4,3,p.alert);}
  else{f(m.robot+(m.robot>64?-9:6),45,3,3,p.alert);f(m.robot+(m.robot>64?-13:10),49,2,2,p.soft);}
 }
 for(const o of m.hazards){
  if(o.kind){diamond(o.x,o.y,p.alert);rect(o.x-2,o.y-2,5,5,p.ink);f(o.x,o.y-4,1,2,p.soft);}
  else{const x=o.x-Math.floor(o.w/2),y=o.y-2;rect(x,y,o.w,5,p.alert);f(x+2,y+1,o.w-4,3,p.soft);f(o.x-1,o.y-1,3,3,p.alert);}
 }
 const ry=m.receiver;
 robot(c,stage,m.robot,55,p,m.phase===2&&!m.latched?ry:-1);
 if(m.phase!==2||m.latched){rect(m.robot-2,ry-2,5,5,p.soft);f(m.robot-1,ry,3,1,p.back);}
 if(!m.iframes||Math.floor(m.iframes/5)%2)mechanic(c,m.x,m.feet,m.face,m.ticks,p);
 for(const pulse of m.pulses){f(pulse.x-2,pulse.y,5,1,p.light);f(pulse.x,pulse.y-1,1,3,p.ink);}
 if(!m.outcome&&!pause&&!cut){
  if(m.phase===2&&!m.latched)t('しゅうり','REPAIR',4,56,p.light);
  else if(m.phase===1)t('よける','EVADE',4,56,p.alert);
  else t('とじる','SHUT',4,56,p.soft);
 }
 if(m.outcome||pause||cut){
  const j=pause?'いちじていし':cut||m.outcome===3?'じかんぎれ':m.outcome===1?'きゅうじょ できた':'もういちど';
  const e=pause?'PAUSED':cut||m.outcome===3?'TIME UP':m.outcome===1?'RESCUED!':'TRY AGAIN';
  f(9,18,110,24,p.back);rect(9,18,110,24,p.ink);t(j,e,16,24,m.outcome===1?p.light:p.ink);
  text(c,'A / B',16,33,p.soft,true);
 }
}
