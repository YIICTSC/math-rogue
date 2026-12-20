import {drawLcdKana,hasLcdKana} from '../lcdKana';
import {LogixPhase,type LogixPalette,type LogixScreen} from './logixCore';
const ascii:Readonly<Record<string,readonly number[]>>={
 A:[2,5,7,5,5],B:[6,5,6,5,6],C:[7,4,4,4,7],D:[6,5,5,5,6],E:[7,4,6,4,7],F:[7,4,6,4,4],G:[7,4,5,5,7],H:[5,5,7,5,5],
 I:[7,2,2,2,7],J:[1,1,1,5,7],K:[5,5,6,5,5],L:[4,4,4,4,7],M:[5,7,7,5,5],N:[5,7,7,7,5],O:[7,5,5,5,7],P:[6,5,6,4,4],
 Q:[7,5,5,7,1],R:[6,5,6,5,5],S:[7,4,7,1,7],T:[7,2,2,2,2],U:[5,5,5,5,7],V:[5,5,5,5,2],W:[5,5,7,7,5],X:[5,5,2,5,5],Y:[5,5,2,2,2],Z:[7,1,2,4,7],
 '0':[7,5,5,5,7],'1':[2,6,2,2,7],'2':[7,1,7,4,7],'3':[7,1,7,1,7],'4':[5,5,7,1,1],'5':[7,4,7,1,7],'6':[7,4,7,5,7],'7':[7,1,1,1,1],'8':[7,5,7,5,7],'9':[7,5,7,1,7],
 '/':[1,1,2,4,4],'+':[0,2,7,2,0],'!':[2,2,2,0,2],'?':[7,1,3,0,2],':':[0,2,0,2,0],' ':[],
};

const mine:Readonly<Record<string,readonly string[]>>={
 'ロ':['0000000','0111110','0100010','0100010','0100010','0100010','0111110'],
 'ジ':['0100101','0010000','1100000','0000001','0000010','0001100','1110000'],
 'ズ':['0111101','0000101','0000100','0001000','0010100','0100010','1000001'],
 'め':['0100100','0100100','0011100','0110110','1010101','1010001','0100010'],
 'え':['0011100','0000000','0111110','0001000','0011000','0100100','1000011'],
 'け':['0100100','0100100','0111111','0100100','0100100','0001000','0110000'],
 'は':['0100100','0100100','0111110','0100100','0100100','0101110','0110101'],
 'ひ':['0000000','1011000','0110010','0010001','0100000','0100010','0011100'],
 'ょ':['0000000','0000000','0001000','0001110','0001000','0011100','0010010'],
 'ま':['0001000','0111110','0001000','0111110','0001000','0111100','0110010'],
 'ぼ':['0100101','0101000','0111110','0101000','0101110','0110101','0100010'],
 'ッ':['0000000','0000000','0100100','0100101','0000001','0000010','0001100'],
 'ウ':['0001000','1111111','1000001','0000001','0000010','0000100','0011000'],
 'ヲ':['0111110','0000010','0111110','0000010','0000100','0001000','0110000'],
 'ュ':['0000000','0000000','0111100','0000100','0000100','0000100','1111110'],
 'す':['0000100','1111111','0000100','0011100','0101100','0010100','0001000'],
 'ず':['0000101','1111100','0000100','0011100','0101100','0010100','0001000'],
 'ぶ':['0010101','0000000','0001000','0100101','1001001','1001001','0011000'],
 'か':['0100000','0111010','1101010','0101001','1001001','1001000','0011000'],
 'ぺ':['0000011','0000101','0010011','0101000','1000100','0000010','0000001'],
 'き':['0010000','1111100','0001000','1111110','0001000','0100000','0011100'],
 'ン':['0000000','0100000','0110001','0000010','0000100','0011000','1100000'],
 'ラ':['0111110','0000000','1111111','0000001','0000010','0000100','0011000'],
 'ミ':['1111000','0000110','0110000','0001100','1100000','0011100','0000011'],
};
const cpy={
 title:['LOGIX','ロジックス'],sub:['CIRCUIT LAB','かいろ きょうしつ'],begin:['A START','A はじめる'],open:['A PLAY','A はじめる'],
 wire:['WIRE','せん'],menu:['MENU','メニュー'],test:['TEST','テスト'],table:['TARGET','もくひょう'],
 help:['GATES','ゲート'],reset:['RESET','やりなおし'],back:['LEVELS','めん せんたく'],
 input:['IN','いり'],goal:['GOAL','めあて'],output:['OUT','でる'],
 lamp:['LAMP','ランプ'],sw:['SWITCH','スイッチ'],clear:['CLEAR','クリア'],ready:['READY','よーい'],
 retry:['TRY AGAIN','もういちど'],finish:['ALL CLEAR','ぜんぶ クリア'],confirm:['RESET?','やりなおす?'],yes:['A YES  B BACK','A はい  B もどる'],
 incomplete:['WIRE FIRST','せんを つなぐ'],next:['A NEXT','A つぎへ'],lock:['LOCK','ロック'],
} as const;
const more:Readonly<Record<string,readonly string[]>>={
 'で':['1111101','0000101','0001000','0010000','0100000','0100000','0011110'],
 'ろ':['0111100','0000100','0001000','0111100','0000010','0000010','0011100'],
 'メ':['0000010','0100010','0010100','0001000','0010100','0100010','1000000'],
 'ニ':['0000000','0111110','0000000','0000000','0000000','1111111','0000000'],
 'テ':['0111110','0000000','1111111','0001000','0001000','0010000','1100000'],
 'チ':['0000010','0011100','0001000','1111111','0001000','0010000','1100000'],
 'へ':['0000000','0010000','0101000','1000100','0000010','0000001','0000000'],
 'プ':['1111101','0000101','0000010','0000010','0000100','0001000','0110000'],
 'や':['0101000','0101110','1110001','0010001','0010110','0010000','0001000'],
 'ぜ':['0000101','0100100','1111110','0100100','0101000','0100000','0011110'],
 'を':['0111110','0010000','0111001','0001010','0011100','0100000','0011110'],
 'ぐ':['0000101','0001000','0010000','0100000','0010000','0001000','0000100'],
};
const allowed=(x:string)=>Object.hasOwn(ascii,x)||Object.hasOwn(mine,x)||Object.hasOwn(more,x)||hasLcdKana(x);
export const logixKanaComplete=()=>Object.values(cpy).every(([,s])=>[...s].every(allowed));
const labels=['AND','NAND','OR','NOR','XOR','XNOR','NOT','','I','O','L'];
const kits=[
 ['#151515','#222222','#3d3d3d','#888888','#d4d4d4','#fafafa'],
 ['#142124','#243639','#395a5b','#769091','#d5e5ad','#fff0bd'],
]as const;
const width=(s:string,k=1)=>Math.max(0,[...s].reduce((l,x)=>l+(Object.hasOwn(ascii,x)?4:8),0)-1)*k;
const loc=(n:number)=>[13+29*Math.floor(n/3),19+(n%3)*17] as const;
const bits=(value:number,n:number)=>Array.from({length:n},(_,i)=>(value>>i)&1).join('');
export function renderLogix(ctx:CanvasRenderingContext2D,s:LogixScreen,palette:LogixPalette,jp:boolean,trial=false){
 const [night,panel,quiet,wire,text,white]=kits[palette==='pocket'?1:0];
 const rect=(x:number,y:number,w:number,h:number,c:string)=>{if(w>0&&h>0){ctx.fillStyle=c;ctx.fillRect(x,y,w,h);}};
 const L=(k:keyof typeof cpy)=>cpy[k][jp?1:0];
 const word=(str:string,x:number,y:number,k=1,c:string=text)=>{
  for(const ch of str){
   if(Object.hasOwn(ascii,ch)){
    ascii[ch].forEach((bits,dy)=>{for(let dx=0;dx<3;dx++)if(bits&(4>>dx))rect(x+dx*k,y+dy*k,k,k,c);});x+=4*k;
   }else{
    const g=mine[ch]??more[ch];
    if(g)g.forEach((r,dy)=>{for(let dx=0;dx<7;dx++)if(r[dx]==='1')rect(x+dx*k,y+dy*k,k,k,c);});
    else drawLcdKana(ctx,ch,x,y,c,k);
    x+=8*k;
   }
  }
 };
 const center=(title:string,y:number,k=1)=>word(title,(128-width(title,k))>>1,y,k,white);
 const edge=(x:number,y:number,w:number,h:number,c:string)=>{
  rect(x,y,w,1,c);rect(x,y+h-1,w,1,c);rect(x,y,1,h,c);rect(x+w-1,y,1,h,c);
 };
 const seg=(x1:number,y1:number,x2:number,y2:number,c:string,preview:boolean)=>{
   if(preview){
    if(x1===x2)for(let y=Math.min(y1,y2);y<=Math.max(y1,y2);y+=2)rect(x1,y,1,1,c);
    else for(let x=Math.min(x1,x2);x<=Math.max(x1,x2);x+=2)rect(x,y1,1,1,c);
   }else if(x1===x2)rect(x1,Math.min(y1,y2),1,Math.abs(y1-y2)+1,c);
   else rect(Math.min(x1,x2),y1,Math.abs(x1-x2)+1,1,c);
 };
 rect(0,0,128,64,night);
 if(s.phase===LogixPhase.Title||s.phase===LogixPhase.Select||s.phase===LogixPhase.Done||s.phase===LogixPhase.Reset){
  for(let j=0;j<3;j++){seg(3,16+j*12,12+j*5,16+j*12,quiet,false);seg(12+j*5,16+j*12,12+j*5,28+j*8,quiet,false);
   seg(125,16+j*12,116-j*5,16+j*12,quiet,false);seg(116-j*5,16+j*12,116-j*5,28+j*8,quiet,false);}
  rect(21,8,86,48,panel);edge(21,8,86,48,wire);
  const title=s.phase===LogixPhase.Done?L('finish'):s.phase===LogixPhase.Reset?L('confirm'):L('title');
  center(title,14,!jp&&s.phase===LogixPhase.Title?2:1);
  const desc=s.phase===LogixPhase.Select?String(s.stage+1)+' / '+s.levels:L('sub');center(desc,32);
  center(s.phase===LogixPhase.Reset?L('yes'):L(s.phase===LogixPhase.Select?'open':'begin'),45);return;
 }
 if(s.phase===LogixPhase.Menu){
  center(L('menu'),1);
  const items=['test','table','help','reset','back']as const;
  items.forEach((v,i)=>{const y=13+i*9;if(i===s.menu){rect(16,y-1,96,9,quiet);rect(12,y+3,3,2,text);}word(L(v),20,y,1,text);});
  return;
 }
 if(s.phase===LogixPhase.Results){
  word(L(s.complete?'clear':!s.tested?'table':s.wired?'retry':'incomplete'),1,1,1,white);
  if(!s.complete||!trial){const a=s.complete?L('next'):'B';word(a,127-width(a),1);}
  word(L('input'),4,10);word(L('goal'),33,10);if(s.tested){word(L('output'),66,10);word(String(s.matched)+'/'+s.rows,103,11);}
  for(let i=0;i<s.rows;i++){
    const y=17+i*6;
    if(i===s.row)rect(1,y,126,5,panel);
    word(bits(i,s.ins),4,y);
    word(bits(s.target[i],s.outs),33,y);
    if(s.tested){word(bits(s.actual[i],s.outs),66,y);word(s.status[i]?'OK':'X',103,y,1,s.status[i]?white:wire);}
  }
  return;
 }
 if(s.phase===LogixPhase.Help){
  const k=s.row,title=labels[k];word(L('help')+' '+title,6,2,1,white);
  word('A B',25,14);word(L('output'),46,14);
  const masks=[8,7,14,1,6,9,1];
  for(let i=0;i<(k===6?2:4);i++)word((k===6?String(i)+'   ':String(i>>1)+' '+String(i&1)+' ')+String((masks[k]>>i)&1),25,24+i*8);
  return;
 }
 word(L('title')+' '+String(s.stage+1),1,1);
 if(s.holding){const t=L('wire')+' '+(s.pin===2?'O':String(s.pin+1));word(t,127-width(t),1,1,white);}
 else {const t=bits(s.on,s.ins)+' / '+bits(s.lit,s.outs);word(t,127-width(t),1);}
 rect(3,12,1,43,wire);rect(6,12,1,43,quiet);
 const route=(from:number,to:number,port:number,preview=false)=>{
  const [x,y]=loc(to),ty=y+(to>=9||s.gate[to]===6?0:port?3:-3);
  const [sx,sy]=from>=20?[from===21?3:6,ty]:loc(from);
  const near=from>=20?sx:sx+(from<3?6:11);
  const dest=x-(to>=9?8:to<3?6:11);
  const cx=from>=20?near:Math.min(dest-2,near+2+(from%3)*2);
  const tint=preview?white:(from===21||s.outputs[from])?text:quiet;
  seg(near,sy,cx,sy,tint,preview);seg(cx,sy,cx,ty,tint,preview);seg(cx,ty,dest,ty,tint,preview);
 };
 for(const [i,j,k] of s.wires)route(i,j,k);
 if(s.preview)route(...s.preview,true);
 for(let i=0;i<12;i++){
   const [x,y]=loc(i),g=s.gate[i],w=i<3?11:i>=9?15:21;
   if(g===7&&!s.edit[i])continue;
   const sx=x-(w>>1);
   if(g===7){
     edge(sx,y-5,w,11,panel);rect(x,y,1,1,quiet);
   }else{
     rect(sx,y-5,w,11,panel);edge(sx,y-5,w,11,s.outputs[i]?text:wire);
     const name=i<3?String((s.on>>i)&1):i>=9?String((s.lit>>(i-9))&1):labels[g];
     word(name,x-(width(name)>>1),y-2,1,s.outputs[i]?white:text);
   }
   if(s.cursor===i){edge(sx-2,y-7,w+4,15,white);if(s.holding){const py=y+(s.pin===2?0:g===6?0:s.pin?3:-3);rect(s.pin===2?sx+w:sx-1,py-1,2,3,white);}}
 }
 const m=L('menu');const mx=126-width(m);
 if(s.cursor===12){rect(mx-2,56,128-mx+2,8,quiet);rect(mx-3,57,1,5,white);}
 word(m,mx,56,1,s.cursor===12?white:text);
}
