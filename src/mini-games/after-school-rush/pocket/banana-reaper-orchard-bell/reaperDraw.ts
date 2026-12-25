import type {ReaperView} from './reaperCore';
export type Palette='original'|'pocket';
export type Scene='title'|'select'|'field';
type Ink={bg:string;soil:string;border:string;ink:string;muted:string;leaf:string;green:string;gold:string;shadow:string;white:string;bad:string;accent:string};
const color:Ink={bg:'#1a2731',soil:'#30433d',border:'#6c8879',ink:'#f7ecce',muted:'#90a79a',leaf:'#6ea16d',green:'#779845',gold:'#f8c954',shadow:'#be8740',white:'#fff3ac',bad:'#bd7863',accent:'#b5e1cb'};
const mono:Ink={bg:'#16251e',soil:'#293c2c',border:'#708b6a',ink:'#e9f3d7',muted:'#8a9d80',leaf:'#7ca15b',green:'#66894e',gold:'#d6e6a3',shadow:'#879e65',white:'#f6f8db',bad:'#a1bd89',accent:'#f2f6d2'};
const copy=[
 {title:'実りの鐘',start:'Aで開始',select:'園を選ぶ',best:'記録',score:'点',goal:'実',pick:'A収穫 B観察',ready:'適期',green:'未熟',late:'過熟',empty:'育成',win:'収穫便 完了！',loss:'早採りが多すぎる',time:'時間切れ',next:'A 次の園',retry:'A 再挑戦',ripe:'適期 +3',early:'早採り -2',miss:'過熟 0',void:'待って 0'},
 {title:'ORCHARD BELL',start:'A START',select:'CHOOSE ORCHARD',best:'BEST',score:'PTS',goal:'RIPE',pick:'A PICK  B CHECK',ready:'RIPE',green:'GROW',late:'LATE',empty:'REST',win:'HARVEST CLEAR!',loss:'EARLY PICKS LOST',time:'TIME OVER',next:'A NEXT ORCHARD',retry:'A RETRY',ripe:'RIPE +3',early:'EARLY -2',miss:'LATE 0',void:'WAIT 0'},
 {title:'みのりの かね',start:'Aで はじめる',select:'えんを えらぶ',best:'きろく',score:'てん',goal:'み',pick:'Aとる Bかんさつ',ready:'てきき',green:'まだ',late:'おそい',empty:'まつ',win:'しゅうかく クリア！',loss:'はやどりが おおすぎる',time:'じかんぎれ',next:'A つぎの えん',retry:'A もういちど',ripe:'とれた +3',early:'はやどり -2',miss:'おそい 0',void:'まつ 0'},
]as const;
const glyph:Record<string,string>={A:'010101111101101',B:'110101110101110',C:'011100100100011',D:'110101101101110',E:'111100110100111',F:'111100110100100',G:'011100101101011',H:'101101111101101',I:'111010010010111',J:'001001001101010',K:'101101110101101',L:'100100100100111',M:'101111111101101',N:'101111111111101',O:'010101101101010',P:'110101110100100',Q:'010101101111011',R:'110101110101101',S:'011100010001110',T:'111010010010010',U:'101101101101111',V:'101101101101010',W:'101101111111101',X:'101101010101101',Y:'101101010010010',Z:'111001010100111','0':'111101101101111','1':'010110010010111','2':'110001010100111','3':'110001010001110','4':'101101111001001','5':'111100110001110','6':'011100110101010','7':'111001010010010','8':'010101010101010','9':'010101011001110','/':'001001010100100','+':'000010111010000','-':'000000111000000','!':'010010010000010',':':'000010000010000','.':'000000000000010','×':'000101010101000','?':'110001010000010','○':'010101101101010','✓':'000001101010000','=':'000111000111000'};
function box(c:CanvasRenderingContext2D,t:string,x:number,y:number,w:number,h:number){c.fillStyle=t;c.fillRect(Math.round(x),Math.round(y),w,h);}
function tiny(c:CanvasRenderingContext2D,t:string,x:number,y:number,p:string,scale=1,align:CanvasTextAlign='left'){
 const txt=t.toUpperCase(),w=txt.length*4*scale-scale;let a=align==='right'?x-w:align==='center'?x-Math.floor(w/2):x;
 for(const ch of txt){const map=glyph[ch];if(map)for(let z=0;z<15;z++)if(map[z]==='1')box(c,p,a+(z%3)*scale,y+Math.floor(z/3)*scale,scale,scale);a+=4*scale;}
}
function txt(c:CanvasRenderingContext2D,t:string,x:number,y:number,p:string,size=7,align:CanvasTextAlign='left'){if(/^[A-Z0-9 +\-\/!?:.×✓○=]+$/i.test(t)){tiny(c,t,x,y+1,p,size>=12?2:1,align);return;}c.fillStyle=p;c.font='bold '+size+'px "Noto Sans CJK JP",sans-serif';c.textAlign=align;c.textBaseline='top';c.fillText(t,x,y);}
function branch(c:CanvasRenderingContext2D,p:Ink,x:number,y:number){box(c,p.shadow,x+5,y+1,2,12);box(c,p.leaf,x+2,y+1,8,2);box(c,p.leaf,x,y+2,4,2);box(c,p.leaf,x+8,y+2,4,2);box(c,p.muted,x+3,y,3,1);box(c,p.muted,x+7,y,3,1);}
function fruit(c:CanvasRenderingContext2D,p:Ink,x:number,y:number,phase:number,kind:number){
 branch(c,p,x,y);
 if(phase===0){box(c,p.border,x+3,y+10,5,2);box(c,p.muted,x+4,y+13,3,1);return;}
 if(phase===1){box(c,p.green,x+7,y+3,2,6);box(c,p.green,x+5,y+8,3,2);box(c,p.green,x+2,y+9,4,1);box(c,p.muted,x+2,y+8,2,1);box(c,p.bg,x+7,y+5,1,2);return;}
 if(phase===2){
  box(c,p.shadow,x+7,y+3,3,6);box(c,p.shadow,x+5,y+8,5,3);box(c,p.shadow,x+2,y+10,6,2);
  box(c,p.gold,x+7,y+3,2,5);box(c,p.gold,x+5,y+7,4,3);box(c,p.gold,x+2,y+9,5,2);box(c,p.white,x+7,y+4,1,3);box(c,p.white,x+4,y+9,2,1);
  if(kind){box(c,p.gold,x+9,y+5,2,5);box(c,p.gold,x+6,y+10,5,2);box(c,p.white,x+9,y+6,1,2);}
  box(c,p.white,x+1,y+6,1,2);box(c,p.white,x,y+7,3,1);return;
 }
 box(c,p.shadow,x+7,y+3,2,6);box(c,p.shadow,x+4,y+8,6,3);box(c,p.bad,x+2,y+10,5,2);box(c,p.bg,x+7,y+5,1,1);box(c,p.bg,x+5,y+9,1,1);box(c,p.bg,x+3,y+10,1,1);
 box(c,p.bad,x+9,y+2,1,1);box(c,p.bad,x+11,y+2,1,1);box(c,p.bad,x+10,y+3,1,1);box(c,p.bad,x+9,y+4,1,1);box(c,p.bad,x+11,y+4,1,1);
}
function heart(c:CanvasRenderingContext2D,p:Ink,x:number,y:number,on:boolean){let k=on?p.gold:p.border;box(c,k,x+1,y,2,1);box(c,k,x+4,y,2,1);box(c,k,x,y+1,7,2);box(c,k,x+1,y+3,5,1);box(c,k,x+2,y+4,3,1);box(c,k,x+3,y+5,1,1);}
function base(c:CanvasRenderingContext2D,p:Ink){box(c,p.bg,0,0,128,64);for(let x=2;x<128;x+=9){box(c,p.soil,x,61,1,1);box(c,p.soil,x+3,63,2,1);}}
function outline(c:CanvasRenderingContext2D,p:Ink,x:number,y:number,w:number,h:number,active:boolean){
 box(c,p.soil,x,y,w,h);box(c,p.border,x,y,w,1);box(c,p.border,x,y+h-1,w,1);box(c,p.border,x,y,1,h);box(c,p.border,x+w-1,y,1,h);
 if(active){for(const [xx,yy] of [[x,y],[x+w-5,y],[x,y+h-5],[x+w-5,y+h-5]]){box(c,p.accent,xx,yy,5,active?1:0);box(c,p.accent,xx===x?xx:xx+4,yy,1,5);} }
}
export function drawReaper(c:CanvasRenderingContext2D,o:{scene:Scene;palette:Palette;locale:number;selected:number;open:number;best:number;scores:number[];resume:number;view?:ReaperView}){
 const p=o.palette==='pocket'?color:mono,l=copy[o.locale]??copy[0];base(c,p);
 if(o.scene==='title'){
  for(let i=0;i<3;i++){fruit(c,p,10+i*45,34,i===0?1:i===1?2:3,i%2);}
  box(c,p.soil,6,7,116,24);box(c,p.accent,6,7,116,1);box(c,p.border,6,30,116,1);
  txt(c,'BANANA REAPER',64,10,p.gold,12,'center');txt(c,l.title,64,24,p.ink,7,'center');txt(c,l.start,64,54,p.ink,8,'center');return;
 }
 if(o.scene==='select'){
  txt(c,l.select,3,0,p.ink,7);txt(c,l.best+' '+o.best,125,0,p.gold,7,'right');
  for(let i=0;i<8;i++){const x=4+(i%4)*31,y=12+Math.floor(i/4)*21,available=i<o.open;outline(c,p,x,y,27,18,i===o.selected);txt(c,String(i+1),x+13,y+1,available?p.ink:p.muted,8,'center');txt(c,available?(o.scores[i]?String(o.scores[i]):i===o.resume?'○':'-'):'×',x+13,y+10,available?p.gold:p.muted,7,'center');}
  txt(c,l.start,64,56,p.ink,7,'center');return;
 }
 const v=o.view;if(!v)return;
 box(c,p.bg,0,0,128,10);txt(c,l.score+' '+v.score+'/'+v.target,2,1,p.gold,7);txt(c,v.ripe+'/'+v.goal,72,1,p.ink,7,'center');for(let i=0;i<3;i++)heart(c,p,103+i*8,1,i<3-v.early);
 for(let i=0;i<6;i++){
  const [phase,timer,span,serial,kind]=v.plots[i],x=2+i%3*42,y=11+Math.floor(i/3)*22,selected=i===v.cursor;outline(c,p,x,y,40,20,selected);
  fruit(c,p,x+2,y+3,phase,kind);
  const label=phase===0?l.empty:phase===1?l.green:phase===2?l.ready:l.late;
  txt(c,label,x+17,y+4,phase===2?p.white:phase===3?p.bad:p.muted,7);
  box(c,p.bg,x+17,y+14,19,3);box(c,p.border,x+17,y+14,19,1);
  const amount=phase===1?Math.max(1,Math.min(17,Math.floor((span-timer)*17/span))):phase===0?0:Math.max(1,Math.min(17,Math.ceil(timer*17/span)));
  if(amount)box(c,phase===2?p.gold:phase===3?p.bad:p.green,x+18,y+15,amount,1);
  if(phase===2){box(c,p.white,x+14,y+4,1,2);box(c,p.white,x+13,y+5,3,1);}
 }
 box(c,p.bg,0,54,128,10);
 const f=v.plots[v.cursor];
 if(v.feedback>0){txt(c,v.lastKind===1?l.ripe:v.lastKind===-1?l.early:v.lastKind===-2?l.miss:l.void,64,55,v.lastKind===1?p.gold:v.lastKind===-1?p.bad:p.ink,8,'center');}
 else if(v.inspect){txt(c,(f[0]===0?l.empty:f[0]===1?l.green:f[0]===2?l.ready:l.late)+' '+Math.ceil(f[1]/60),64,55,p.accent,8,'center');}
 else txt(c,l.pick,64,55,p.ink,7,'center');
 if(v.status){box(c,p.bg,6,20,116,25);box(c,p.accent,6,20,116,1);box(c,p.border,6,44,116,1);txt(c,v.status===1?l.win:v.status===2?l.loss:l.time,64,23,p.gold,8,'center');txt(c,v.trial?String(v.score):v.status===1?l.next:l.retry,64,35,p.ink,7,'center');}
}
