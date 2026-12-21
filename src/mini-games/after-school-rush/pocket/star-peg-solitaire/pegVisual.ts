import {drawLcdKana,hasLcdKana} from '../lcdKana';
import {PegPhase,type PegPalette,type PegScreen} from './pegCore';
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
 ペ:['0000110','0010101','0011010','0101000','1000100','0000010','0000001'],
 グ:['0010101','0011100','0100010','1000010','0000100','0001000','0110000'],
 ソ:['1000001','0100001','0000010','0000010','0000100','0001000','0110000'],
 テ:['0111110','0000000','1111111','0001000','0001000','0010000','0100000'],
 ィ:['0000000','0000010','0000100','0001100','0010100','0000100','0000100'],
 ば:['0101010','0100000','0111110','0100100','0100100','0101110','0110101'],
 ぶ:['0010101','0000000','0011000','0000100','0101010','1001001','0010000'],
 と:['0100000','0100100','0011000','0100000','1000000','1000001','0111110'],
 き:['0010000','1111100','0010000','0111110','0001000','0100000','0011100'],
 れ:['0100000','1110100','0101010','0110010','1100010','0100010','0100001'],
 は:['0100100','0100100','0111110','0100100','0100100','0101110','0110101'],
 づ:['0000101','0111000','1000100','0000010','0000010','0000100','0011000'],
 そ:['0111100','0001000','0010000','0111111','0001000','0010000','0011100'],
 び:['0000101','0110001','0010010','0100010','1000001','1000001','0111110'],
 べ:['0000101','0000000','0010000','0101000','1000100','0000010','0000001'],
 か:['0010010','0010001','0111001','0010100','0100100','0100100','1001000'],
 ら:['0011100','0000010','0100000','0111100','0100010','0000010','0011100'],
 え:['0011000','0000000','0111110','0001100','0010100','0100100','1000011'],
 ひ:['0110001','0010010','0100010','1000010','1000010','0100100','0011000'],
 が:['0010101','0010000','1111001','0010100','0100100','0100100','1001000'],
};
const labels={
 title:'ペグソリティア',name:'ほしのばん',about:'あそびかた',play:'あそぶ',pick:'えらぶ',undo:'もどす',
 trial:'おためし',clear:'クリア',leave:'ひとつのこす',center:'まんなか',time:'じかんぎれ',new:'はじめ',resume:'つづき',stuck:'とべない',
 finished:'おしまい',remain:'のこり',
} as const;
export const pegKanaComplete=()=>[...Object.values(labels),'とぶ'].every(s=>[...s].every(c=>!!extra[c]||hasLcdKana(c)));
type C=CanvasRenderingContext2D;
const f=(c:C,x:number,y:number,w:number,h:number,k:string)=>{c.fillStyle=k;c.fillRect(x,y,w,h);};
const themes={
 original:{base:'#131a1d',shadow:'#39434a',edge:'#84928c',peg:'#f2f5db'},
 pocket:{base:'#211832',shadow:'#423761',edge:'#9bc8a6',peg:'#ffd891'},
};
export function renderPeg(c:C,s:PegScreen,palette:PegPalette,kana:boolean,untimedTrial=false){
 const p=themes[palette];
 const rect=(x:number,y:number,w:number,h:number,k:string)=>{
  f(c,x,y,w,1,k);f(c,x,y+h-1,w,1,k);f(c,x,y,1,h,k);f(c,x+w-1,y,1,h,k);
 };
 const corners=(x:number,y:number,k:string)=>{
  for(const dx of [0,5])for(const dy of [0,5]){
   f(c,x+dx,y+(dy?7:0),3,1,k);f(c,x+(dx?7:0),y+dy,1,3,k);
  }
 };
 const ascii=(str:string,x:number,y:number,k=p.peg,scale=1)=>{
  [...str].forEach((ch,index)=>(glyph[ch]??[]).forEach((row,j)=>{
   for(let i=0;i<3;++i)if(row&(4>>i))f(c,x+scale*(index*4+i),y+scale*j,scale,scale,k);
  }));
 };
 const word=(ja:string,en:string,x:number,y:number,k=p.peg)=>{
  if(!kana){ascii(en,x,y+1,k);return;}
  [...ja].forEach((ch,index)=>{
   const ex=extra[ch];if(!ex){drawLcdKana(c,ch,x+index*8,y,k);return;}
   ex.forEach((line,j)=>[...line].forEach((n,i)=>{if(n==='1')f(c,x+index*8+i,y+j,1,1,k);}));
  });
 };
 const mid=(ja:string,en:string,y:number,k=p.peg)=>word(ja,en,(128-(kana?8*ja.length:4*en.length))>>1,y,k);
 const star=(x:number,y:number,ink:string,body:string)=>{
  f(c,x+2,y,1,1,ink);f(c,x+1,y+1,3,1,ink);f(c,x,y+2,5,1,ink);
  f(c,x+2,y+2,1,1,body);f(c,x+1,y+3,3,1,ink);f(c,x+2,y+4,1,1,body);
 };
 f(c,0,0,128,64,p.base);rect(0,0,128,64,p.shadow);
 if(s.phase===PegPhase.Title||s.phase===PegPhase.Rules){
  rect(5,4,118,56,p.edge);rect(8,7,112,50,p.shadow);
  if(s.phase===PegPhase.Rules){
   mid(labels.leave,'LEAVE ONE STAR',11,p.peg);mid(labels.center,'IN THE CENTER',22,p.edge);
   for(const x of [39,48])star(x,35,p.peg,p.edge);rect(62,34,7,7,p.edge);f(c,55,37,5,1,p.edge);
   ascii('A',16,48);word(labels.new,'NEW',23,47);ascii('B',72,48);word(labels.resume,'CONTINUE',79,47);
  }else{
   mid(labels.title,'PEG SOLITAIRE',12,p.peg);mid(labels.name,'STAR LANTERNS',23,p.edge);
   for(const [x,y] of [[41,35],[52,32],[62,35],[72,32],[83,35]])star(x,y,p.peg,p.edge);
   ascii('A',14,48);word(labels.about,'RULES',21,47);ascii('B',78,48);word(labels.play,'PLAY',85,47);
  }
  return;
 }
 const ox=5,oy=4;
 rect(3,2,60,60,p.shadow);
 for(let i=0;i<49;++i){
  const x=ox+(i%7)*8,y=oy+(i/7|0)*8;
  if(s.tiles[i]===2){if((i%4)===0)f(c,x+3,y+3,1,1,p.shadow);continue;}
  f(c,x+1,y+1,6,6,p.shadow);f(c,x+2,y+2,4,4,p.base);
  if(i===24){
   f(c,x+3,y+1,2,1,p.edge);f(c,x+3,y+6,2,1,p.edge);
   f(c,x+1,y+3,1,2,p.edge);f(c,x+6,y+3,1,2,p.edge);
  }else if(s.tiles[i]===0)f(c,x+3,y+3,1,1,p.edge);
  if(s.tiles[i]===1)star(x+2,y+1,p.peg,p.edge);
  if(i===s.selected)rect(x,y,8,8,(s.ticks/30|0)%2?p.edge:p.peg);
  if(i===s.cursor)corners(x,y,p.peg);
 }
 f(c,66,4,1,56,p.shadow);
 word(s.trial?labels.trial:labels.name,s.trial?'TRIAL':'STAR BOARD',71,4,p.edge);
 if(!s.trial)ascii(String(s.stage+1)+'/'+String(s.levels),104,15,p.edge);
 word(labels.remain,'LEFT',71,17,p.edge);
 ascii(String(Math.max(0,s.pegs-1)),72,26,p.peg,2);
 if(s.phase===PegPhase.Clear||s.phase===PegPhase.Finished){
  word(s.phase===PegPhase.Finished?labels.finished:labels.clear,s.phase===PegPhase.Finished?'ALL CLEAR':'CLEAR',71,42);
  star(115,43,p.peg,p.edge);
  if(s.phase===PegPhase.Finished)ascii('A/B',72,53,p.edge);
  return;
 }
 if(s.phase===PegPhase.TimeUp){word(labels.time,'TIME UP',71,42);return;}
 if(s.warning===1||s.warning===2)word(s.warning===2?labels.center:labels.stuck,s.warning===2?'WRONG SPOT':'NO JUMPS',71,41);
 else{
  ascii('A',72,42,p.edge);word(s.selected>=0?'とぶ':labels.pick,s.selected>=0?'JUMP':'PICK',79,41);
 }
 ascii('B',72,53,p.edge);word(labels.undo,'UNDO',79,52);
 if(s.trial&&!untimedTrial){
  ascii(String(Math.ceil(s.remaining/60)),113,29,p.peg);
  f(c,110,37,11,1,p.shadow);f(c,110,37,Math.ceil(11*s.remaining/(29*60)),1,p.edge);
 }
}
