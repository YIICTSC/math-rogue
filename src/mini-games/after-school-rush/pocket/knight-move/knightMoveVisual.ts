import {drawLcdKana,hasLcdKana} from '../lcdKana';
import {KnightPhase,type KnightPalette,type KnightScreen} from './knightMoveCore';
const ascii:Readonly<Record<string,readonly number[]>>={
 A:[2,5,7,5,5],B:[6,5,6,5,6],C:[7,4,4,4,7],D:[6,5,5,5,6],E:[7,4,6,4,7],F:[7,4,6,4,4],G:[7,4,5,5,7],H:[5,5,7,5,5],
 I:[7,2,2,2,7],J:[1,1,1,5,7],K:[5,5,6,5,5],L:[4,4,4,4,7],M:[5,7,7,5,5],N:[5,7,7,7,5],O:[7,5,5,5,7],P:[6,5,6,4,4],
 Q:[7,5,5,7,1],R:[6,5,6,5,5],S:[7,4,7,1,7],T:[7,2,2,2,2],U:[5,5,5,5,7],V:[5,5,5,5,2],W:[5,5,7,7,5],X:[5,5,2,5,5],Y:[5,5,2,2,2],Z:[7,1,2,4,7],
 '0':[7,5,5,5,7],'1':[2,6,2,2,7],'2':[7,1,7,4,7],'3':[7,1,7,1,7],'4':[5,5,7,1,1],'5':[7,4,7,1,7],'6':[7,4,7,5,7],'7':[7,1,1,1,1],'8':[7,5,7,5,7],'9':[7,5,7,1,7],
 '/':[1,1,2,4,4],'+':[0,2,7,2,0],'!':[2,2,2,0,2],'?':[7,1,3,0,2],':':[0,2,0,2,0],' ':[],
};

const glyphs:Readonly<Record<string,readonly string[]>>={
  "ナ": [
    "0010000",
    "0010000",
    "1111111",
    "0010000",
    "0010000",
    "0100000",
    "1000000"
  ],
  "ブ": [
    "1111101",
    "0000101",
    "0000010",
    "0000010",
    "0000100",
    "0001000",
    "0110000"
  ],
  "と": [
    "0100000",
    "0100000",
    "0010000",
    "0001000",
    "0010000",
    "0100001",
    "0011110"
  ],
  "び": [
    "0100101",
    "1110100",
    "0100100",
    "1000010",
    "1000000",
    "1000001",
    "0111110"
  ],
  "は": [
    "0100100",
    "0100100",
    "0111110",
    "0100100",
    "0100100",
    "0101110",
    "0110101"
  ],
  "へ": [
    "0000000",
    "0010000",
    "0101000",
    "1000100",
    "0000010",
    "0000001",
    "0000000"
  ],
  "や": [
    "0101000",
    "0101110",
    "1110001",
    "0010001",
    "0010110",
    "0010000",
    "0001000"
  ],
  "づ": [
    "0000101",
    "0111110",
    "1000001",
    "0000001",
    "0000010",
    "0000100",
    "0011000"
  ],
  "け": [
    "0100100",
    "0100100",
    "0111111",
    "0100100",
    "0100100",
    "0001000",
    "0110000"
  ],
  "ぜ": [
    "0000101",
    "0100100",
    "1111110",
    "0100100",
    "0101000",
    "0100000",
    "0011110"
  ],
  "ぶ": [
    "0010101",
    "0000000",
    "0001000",
    "0100101",
    "1001001",
    "1001001",
    "0011000"
  ]
};
const pairs={
 "title": [
  "KNIGHT MOVE",
  "ナイトムーブ"
 ],
 "sub": [
  "STONE DOJO",
  "とびいし"
 ],
 "start": [
  "A START",
  "A はじめる"
 ],
 "select": [
  "A PLAY",
  "A はじめる"
 ],
 "level": [
  "LEVEL",
  "レベル"
 ],
 "score": [
  "SCORE",
  "スコア"
 ],
 "ready": [
  "READY",
  "よーい"
 ],
 "clear": [
  "CLEAR",
  "クリア"
 ],
 "fall": [
  "FALL",
  "おちた"
 ],
 "next": [
  "A NEXT",
  "A つぎへ"
 ],
 "retry": [
  "B RETRY",
  "B もういちど"
 ],
 "back": [
  "STAGES",
  "めん せんたく"
 ],
 "again": [
  "RESET",
  "やりなおし"
 ],
 "pause": [
  "PAUSE",
  "いちじていし"
 ],
 "resume": [
  "RESUME",
  "つづける"
 ],
 "finish": [
  "ALL CLEAR",
  "ぜんぶ クリア"
 ]
} as const;
const isAscii=(c:string)=>Object.hasOwn(ascii,c);
const textWidth=(s:string,k=1)=>Math.max(0,[...s].reduce((v,c)=>v+(isAscii(c)?4:8),0)-1)*k;
export const knightKanaComplete=()=>Object.values(pairs).every(([,s])=>[...s].every(c=>isAscii(c)||hasLcdKana(c)||!!glyphs[c]));
const inks=[
 ['#151515','#262626','#484848','#747474','#b4b4b4','#fafafa','#d7d7d7'],
 ['#152427','#253b38','#43644e','#688c75','#abc990','#faf0c2','#eeac65'],
]as const;
const knight=[
 '.....##....','....####...','...####.#..','..########.','..#######..','...###.....',
 '...#####...','..######...','..#..##.#..','.##..####..','.##....##..',
];
const Bx=18,By=16,cell=11;
export function renderKnight(ctx:CanvasRenderingContext2D,s:KnightScreen,palette:KnightPalette,jp:boolean){
 const [night,deep,dust,tone,soft,white,beacon]=inks[palette==='pocket'?1:0];
 const r=(x:number,y:number,w:number,h:number,c:string)=>{if(w>0&&h>0){ctx.fillStyle=c;ctx.fillRect(x,y,w,h);}};
 const L=(k:keyof typeof pairs)=>pairs[k][jp?1:0];
 const text=(str:string,x:number,y:number,k=1,c:string=white)=>{
  for(const ch of str){
   if(isAscii(ch)){
    ascii[ch].forEach((n,dy)=>{for(let dx=0;dx<3;dx++)if(n&(4>>dx))r(x+dx*k,y+dy*k,k,k,c);});x+=4*k;
   }else{
    const own=glyphs[ch];
    if(own)own.forEach((row,dy)=>{for(let dx=0;dx<7;dx++)if(row[dx]==='1')r(x+dx*k,y+dy*k,k,k,c);});
    else drawLcdKana(ctx,ch,x,y,c,k);
    x+=8*k;
   }
  }
 };
 const center=(s:string,y:number,k=1)=>text(s,(128-textWidth(s,k))>>1,y,k);
 const edge=(x:number,y:number,w:number,h:number,c:string)=>{
  r(x,y,w,1,c);r(x,y+h-1,w,1,c);r(x,y,1,h,c);r(x+w-1,y,1,h,c);
 };
 const spark=(x:number,y:number,c:string)=>{
  for(let z=-3;z<=3;z++){const m=3-Math.abs(z);r(x-m,y+z,m*2+1,1,c);}
  r(x,y,1,1,night);
 };
 const figure=(x:number,y:number,c:string,flip=false)=>{
   for(let j=0;j<knight.length;j++)for(let i=0;i<knight[j].length;i++){
     if(knight[j][i]==='#')r(x+(flip?knight[j].length-1-i:i),y+j,1,1,c);
   }
 };
 r(0,0,128,64,night);
 if(s.phase===KnightPhase.Title||s.phase===KnightPhase.Shelf||s.phase===KnightPhase.Ending){
   for(let i=0;i<18;i++)r((i*69+15)%128,9+(i*7)%49,1,1,tone);
   edge(13,7,102,50,dust);
   center(s.phase===KnightPhase.Ending?L('finish'):L('title'),13,!jp&&s.phase!==KnightPhase.Ending?2:1);
   if(s.phase===KnightPhase.Shelf){
     center(L('level')+' '+String(s.stage+1)+' / '+s.levels,29);
     if(s.stage>0)text('L',6,36);if(s.stage+1<s.unlocked&&s.stage+1<s.levels)text('R',120,36);
   }else{
     figure(59,29,soft);
   }
   center(L(s.phase===KnightPhase.Shelf?'select':'start'),46);return;
 }
 for(let y=0;y<4;y++)for(let x=0;x<8;x++){
   const t=s.tiles[y*8+x],px=Bx+x*cell,py=By+y*cell;
   if(t===0){
     edge(px,py,10,10,deep);r(px+1,py+1,1,1,tone);r(px+8,py+8,1,1,tone);
   }else{
     r(px,py,10,10,t===1?deep:t===2?dust:tone);
     edge(px,py,10,10,t===1?tone:t===2?soft:white);
     if(t===1){
       r(px+3,py+3,1,3,soft);r(px+4,py+5,3,1,soft);r(px+6,py+6,1,2,soft);
     }else if(t===2){
       r(px+2,py+3,6,1,tone);r(px+2,py+6,6,1,tone);
     }
   }
 }
 if(s.bx>=0&&s.phase!==KnightPhase.Result)spark(Bx+s.bx*cell+5,By+s.by*cell+5,beacon);
 if(s.phase===KnightPhase.Moving&&!s.wait){
  const x=Bx+cell*s.tx,y=By+cell*s.ty;
  for(const [dx,dy] of [[0,0],[8,0],[0,8],[8,8]]){r(x+dx,y+dy,3,1,white);r(x+dx,y+dy,1,3,white);}
 }
 const t=s.phase===KnightPhase.Moving?s.rad/768:0;
 const x=Math.round(Bx+cell*(s.x+(s.tx-s.x)*t)),y=Math.round(By+cell*(s.y+(s.ty-s.y)*t));
 const dive=s.phase===KnightPhase.Falling?Math.round((60-s.timer)/4):0;
 if(s.phase!==KnightPhase.Result){
  const py=Math.max(10,y-4-Math.round(64*t*(1-t)))+dive;
  r(x+2,y+8,7,2,night);figure(x,py,white,s.tx<s.x);
 }
 r(0,0,128,12,night);
 text(L('level')+' '+String(s.stage+1),1,1);
 const score=L('score')+' '+String(s.score);text(score,127-textWidth(score),1);
 const count=String(s.beacons)+'/'+s.goal;
 spark(52,4,beacon);text(count,58,2,1,soft);
 if(s.phase===KnightPhase.Ready||s.phase===KnightPhase.Result||s.phase===KnightPhase.Falling||s.phase===KnightPhase.Pause){
   r(16,18,96,39,night);edge(16,18,96,39,soft);
   if(s.phase===KnightPhase.Pause){
    const keys=['resume','again','back']as const;
    keys.forEach((k,i)=>{const y=23+i*10;if(s.menu===i)r(23,y+1,3,3,beacon);text(L(k),29,y);});
   }else{
    const won=s.outcome===1,p=s.phase===KnightPhase.Ready;
    center(L(p?'ready':won?'clear':'fall'),23,!jp?2:1);
    center(p?String(Math.ceil(s.timer/60)):s.trial?count:L(won?'next':'retry'),43);
   }
 }
}
