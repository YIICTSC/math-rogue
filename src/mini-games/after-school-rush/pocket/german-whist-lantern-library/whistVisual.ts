import {cardNumber,cardSuit,type WhistFrame} from './whistCore';
export type WhistPalette='original'|'pocket';
export type WhistScene='cover'|'select'|'table';
type Ink=string;
const evening=['#161d28','#263849','#45606c','#a5b8b5','#fff8da','#f6db98'] as const;
const silvery=['#20242b','#383f49','#555e65','#acb7bb','#fafcf5','#dfe6db'] as const;
const jewels=[['#285956','#8ce6bd'],['#773d61','#f6a9c1'],['#3a5190','#b1ddff'],['#7c531f','#ffd67c']] as const;
const emblems=[
 ['00100','01110','11111','00100','01110'],
 ['01010','11111','11111','01110','00100'],
 ['00100','01110','11011','01110','00100'],
 ['10101','01110','11111','01110','10101'],
] as const;
const glyph:Readonly<Record<string,string>>={
 "も":"01000/11110/01000/11110/01100","り":"10010/10010/01010/00010/01100","の":"01110/10101/10101/11001/00010",
 "あ":"00100/11111/00100/11111/10101","か":"01001/11101/01010/10010/10100","い":"10001/10001/10001/10100/01000",
 "し":"10000/10000/10000/10001/01110","ょ":"00000/00111/00100/01110/10101","こ":"11110/00010/00000/10000/01111",
 "え":"01110/00000/11110/00100/11011","ら":"01110/10000/11110/00001/01110","ぶ":"01101/00010/10101/00100/10001",
 "つ":"00000/11110/00001/00010/00100","ぎ":"01101/00110/11111/00100/01110","め":"01010/11010/10111/11001/01110",
 "き":"01110/11111/00100/10000/01110","ふ":"01100/00100/01110/00100/11011","だ":"01011/11100/01010/01000/10011",
 "て":"11111/00010/00100/01000/00110","ち":"00100/11111/01100/00010/01100","と":"01100/01000/00110/01000/00111",
 "た":"01000/11110/01011/01000/10011","ま":"01110/00100/11111/00100/11011","け":"10010/10111/10010/10010/10100",
 "く":"00010/00100/01000/00100/00010","れ":"01000/11010/01101/01001/10010","よ":"00100/00111/00100/11100/10111",
 "ろ":"01110/00010/00100/01110/00001","ミ":"11100/00010/11000/00110/00001","ニ":"00000/01110/00000/00000/11111",
 "ク":"00100/01111/10001/00010/01100","リ":"10010/10010/00010/00100/11000","ア":"11111/00001/00110/00100/01000",
 "う":"00110/00000/01110/10001/00110","や":"01010/11111/01001/01000/00100","す":"00100/11111/01100/00100/01100",
 "み":"01110/00010/11111/10101/10010","な":"01001/11100/01010/10111/11010","は":"10010/10111/10010/10110/11011",
};
const words=[
 ['あかりの しょこ','LANTERN LIBRARY'],['えらぶ','CHOOSE'],['ふだあつめ','DRAFT'],['てんとり','SCORE'],['きりふだ','TRUMP'],
 ['かち','WIN'],['まけ','LOSS'],['つぎ','NEXT'],['やすみ','PAUSE'],['あなた','YOU'],['あいて','RIVAL'],
 ['ミニ','MINI'],['クリア','CLEAR'],['おなじ しるし','FOLLOW SUIT'],['まけた','TRY AGAIN']
] as const;
const extra={ "ん":"01000/01000/11100/10101/10010","る":"01110/00010/11110/10101/01110","お":"01001/11100/01110/11001/01010","じ":"10011/10001/10000/10001/01110"};
const kana:Readonly<Record<string,string>>={...glyph,...extra};
export const whistHasFullKana=()=>words.every(row=>[...row[0]].every(c=>c===' '||Object.hasOwn(kana,c)));
export function drawWhist(ctx:CanvasRenderingContext2D,scene:WhistScene,f:WhistFrame,selection:number,unlocked:number,paused:boolean,help:boolean,ink:WhistPalette,japanese:boolean,beat:number){
 const [base,felt,frame,slate,paper,brass]=ink==='pocket'?evening:silvery;
 const pair=(i:number):readonly [Ink,Ink]=>ink==='pocket'?jewels[i]:[felt,paper];
 const rect=(col:Ink,x:number,y:number,w=1,h=1)=>{ctx.fillStyle=col;ctx.fillRect(x,y,w,h);};
 const box=(col:Ink,x:number,y:number,w:number,h:number)=>{rect(col,x,y,w);rect(col,x,y+h-1,w);rect(col,x,y,1,h);rect(col,x+w-1,y,1,h);};
 const text=(s:string,x:number,y:number,col:Ink=paper,sz=7)=>{ctx.font='bold '+sz+'px monospace';ctx.fillStyle=col;ctx.textBaseline='top';ctx.fillText(s,x,y);};
 const word=(id:number,x:number,y:number,col:Ink=paper)=>{if(!japanese){text(words[id][1],x,y,col,6);return;}[...words[id][0]].forEach((q,j)=>kana[q]?.split('/').forEach((line,yy)=>[...line].forEach((v,xx)=>{if(v==='1')rect(col,x+j*6+xx,y+yy);})));};
 function token(s:number,x:number,y:number,col:Ink,scale=1){emblems[s]?.forEach((line,j)=>[...line].forEach((v,i)=>{if(v==='1')rect(col,x+i*scale,y+j*scale,scale,scale);}));}
 function card(c:number,x:number,y:number,{selected=false,dim=false,wide=false}={}){
  const width=wide?19:22,height=wide?20:19;
  if(c<0){
   rect(frame,x+1,y+1,width-2,height-2);box(slate,x,y,width,height);
   for(let dy=4;dy<height-2;dy+=4)for(let dx=4;dx<width-2;dx+=4)rect(felt,x+dx,y+dy,2,2);
   return;
  }
  const suit=cardSuit(c),[dark,bright]=pair(suit);
  rect(base,x+1,y+1,width,height);rect(dim?felt:paper,x+1,y+1,width-2,height-2);box(selected?brass:slate,x,y,width,height);
  rect(dim?frame:dark,x+2,y+9,width-4,height-11);
  text(cardNumber(c),x+3,y+2,dim?slate:base,7);
  token(suit,x+width-8,y+3,dim?slate:dark);
  token(suit,x+Math.floor((width-5)/2),y+11,dim?slate:bright);
  if(dim){rect(slate,x+2,y+height-3,width-4);rect(slate,x+2,y+height-4,2);}
 }
 rect(base,0,0,128,64);rect(felt,3,3,122,58);box(frame,3,3,122,58);
 for(let y=6;y<60;y+=5)for(let x=5+(y%2)*2;x<125;x+=5)rect(frame,x,y);
 if(scene==='cover'){
  rect(base,8,9,112,48);box(slate,8,9,112,48);
  for(let x=15;x<117;x+=9){const tall=7+((x*5)%8);rect(pair(Math.floor(x/9)%4)[0],x,31-tall,6,tall);rect(brass,x,25,4);}
  rect(slate,14,31,101,2);rect(felt,16,34,97,18);box(frame,16,34,97,18);
  for(let i=0;i<4;i++){const x=19+(i%2)*85,y=14+Math.floor(i/2)*29;rect(base,x,y,10,11);box(slate,x,y,10,11);token(i,x+2,y+3,pair(i)[1]);}
  word(0,31,39,brass);text('A  >',53,49,paper,7);return;
 }
 if(scene==='select'){
  rect(base,9,10,110,44);box(frame,9,10,110,44);word(1,14,15,brass);
  text(String(selection+1)+' / 5',86,15,paper,7);
  for(let i=0;i<5;i++){const x=14+21*i,lit=i<unlocked;box(i===selection?brass:slate,x,29,16,15);
    rect(lit?pair(i%4)[0]:base,x+2,31,12,11);token(i%4,x+5,34,lit?pair(i%4)[1]:frame);}
  text('A  OK     B   <',22,47,slate,7);return;
 }
 const draw=f.trick<f.draft,show=f.phase===1,terminal=f.phase>=2;
 rect(base,5,5,118,9);
 word(draw?2:3,7,7,brass);
 text(String(draw?f.trick+1:Math.min(f.scoring,f.trick-f.draft+1))+'/'+(draw?f.draft:f.scoring),45,7,paper,6);
 word(4,73,7,slate);token(f.trump,101,7,pair(f.trump)[1]);
 if(f.brief)word(11,109,7,slate);
 const spark=beat%2===0?brass:slate;
 rect(frame,5,17,118,20);rect(felt,6,18,116,18);
 word(9,8,20,slate);word(10,8,28,slate);
 text(String(f.player),28,19,paper,7);text(String(f.rival),28,27,paper,7);
 if(show){
  card(f.chosen,47,17,{wide:true,selected:f.winner===0});
  card(f.other,69,17,{wide:true,selected:f.winner===1});
  if(f.gained>=0){rect(brass,94,18);card(f.gained,98,17,{wide:true});}
  else {word(f.winner===0?5:6,100,21,f.winner===0?brass:paper);text('A  >',102,29,paper,6);}
 }else{
  rect(f.leader===0?brass:slate,40,18,2,3);
  rect(f.leader===1?brass:slate,40,28,2,3);
  card(f.rivalLead,69,17,{wide:true});
  if(draw){card(f.prize,98,17,{wide:true,selected:true});text(String(f.stock),90,29,paper,6);}
  else {box(frame,98,18,19,18);token(f.trump,103,23,pair(f.trump)[1],2);}
  if(f.rivalLead>=0){text('>',58,23,brass,9);}
 }
 const offset=Math.min(Math.max(0,f.cursor-2),Math.max(0,f.cards-5));
 for(let i=offset;i<Math.min(f.cards,offset+5);i++){
  const y=i===f.cursor?42:44, x=6+(i-offset)*23;
  card(f.hand[i],x,y,{selected:i===f.cursor,dim:!show&&!f.valid[i]});
  if(f.cursor===i){rect(spark,x+9,y-2,4);rect(spark,x+10,y-3,2);}
 }
 if(f.cards>5)text(String(f.cursor+1),121,54,brass,6);
 if(help||paused||terminal){
  rect(base,25,17,78,24);box(brass,25,17,78,24);
  word(paused?8:terminal?(f.phase===2?12:14):13,31,23,brass);
  if(terminal)text(String(f.player)+' : '+String(f.rival)+'     A',31,32,paper,7);
  else text(paused?'MENU  >':'B   <',31,32,paper,7);
 }
}
