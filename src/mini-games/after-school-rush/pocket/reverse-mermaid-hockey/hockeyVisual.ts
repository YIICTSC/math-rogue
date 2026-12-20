import {HockeyPhase,type HockeyPalette,type HockeyScreen} from './hockeyCore';
type Page = 'cover'|'courts'|'match'|'ending';
type Colors = readonly [bg:string,low:string,mid:string,ink:string];
const pockets:readonly Colors[] = [
 ['#101e2c','#26556a','#7fc1b4','#fff2c5'],
 ['#231d36','#4d4270','#a6a0de','#fbf1d4'],
 ['#251a2f','#783d60','#f0a395','#ffe7bf'],
 ['#102630','#35576e','#bbaf86','#fff3cb'],
];
const mono:Colors=['#0c1416','#34464a','#8caaac','#fff9e1'];
const kana:Record<string,readonly string[]>={
 'サ':['01010','11111','01010','00010','00100'],
 'ー':['00000','00000','11111','00000','00000'],
 'ブ':['10010','01101','00011','00100','01000'],
 'コ':['11111','00001','00001','00001','11111'],
 'ト':['01000','01000','01110','01000','01000'],
 'ま':['01110','11111','01110','11110','11011'],
 'け':['10010','11111','10010','10010','00100'],
 'か':['01001','11101','01010','10010','10100'],
 'ち':['01000','11111','01000','01110','00110'],
 'や':['01010','11111','01001','01000','00100'],
 'す':['00100','11111','00100','01100','00100'],
 'み':['01110','00010','11111','10101','01001'],
 'え':['01110','00000','11110','00100','01011'],
 'ら':['01110','10000','11110','00001','01110'],
 'ぶ':['01101','00010','10101','00100','10001'],
 'つ':['00000','11110','00001','00010','00100'],
 'ぎ':['00101','11110','01110','00010','01100'],
 'ぜ':['01011','11110','01010','01000','01111'],
 'ん':['01000','01000','11100','10101','10010'],
 'ク':['00100','01111','10001','00010','01100'],
 'リ':['10001','10001','10001','00010','00100'],
 'ア':['11111','00001','00110','00100','01000'],
 'り':['10010','10010','01010','00010','00100'],
 'ひ':['11001','01010','10011','10010','01100'],
 'ば':['10101','10110','11111','10110','10101'],
 'ろ':['01110','00100','01110','00001','01110'],
};
const messages=[['サーブ','SERVE'],['かち','WIN'],['まけ','LOSS'],['やすみ','PAUSE'],['コート えらぶ','SELECT COURT'],['ぜん コート クリア','ALL COURTS CLEAR'],['つぎ コート','NEXT COURT'],['ひろば','RINK']];
const simpleText=(c:CanvasRenderingContext2D,label:string,x:number,y:number,ink:string)=>{
  c.fillStyle=ink;
  if ([...label].every(ch=>ch===' '||ch in kana)){
    const w=[...label].reduce((n,ch)=>n+(ch===' '?4:6),-1); let at=Math.round(x-w/2);
    for(const ch of label){
      if(ch===' '){at+=4;continue;}
      kana[ch].forEach((line,j)=>[...line].forEach((bit,i)=>{if(bit==='1')c.fillRect(at+i,y+j,1,1);}));
      at+=6;
    }
  }else{
    c.font='bold 7px monospace';c.textBaseline='top';c.textAlign='center';c.fillText(label,x,y);
  }
};
export function hockeyKanaComplete() { return messages.every(([a])=>[...a].every(ch=>ch===' '||ch in kana)); }

export function renderHockey(c:CanvasRenderingContext2D, page:Page, s:HockeyScreen|undefined, inkMode:HockeyPalette, jp:boolean, selected:number, unlocked:number){
  const court=(page==='match'?s?.court:selected)??0;
  const [bg,low,mid,ink]=inkMode==='pocket'?pockets[court]:mono;
  const f=(color:string,x:number,y:number,w:number,h:number)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
  const line=(color:string,x1:number,y1:number,x2:number,y2:number)=>{c.strokeStyle=color;c.lineWidth=1;c.beginPath();c.moveTo(x1+.5,y1+.5);c.lineTo(x2+.5,y2+.5);c.stroke();};
  const label=(i:number,x:number,y:number)=>simpleText(c,messages[i][jp?0:1],x,y,ink);
  const blip=(x:number,y:number,color:string,size=1)=>{f(color,x-size,y,size*2+1,1);f(color,x,y-size,1,size*2+1);};
  const hoop=(x:number,y:number,flip:boolean,face:boolean,t:number)=>{
    // Upright split tails and a helmet at opposing orientations, redrawn for GAKURO POCKET.
    const p=(u:number,v:number,w:number,h:number,color:string)=>f(color,x+(flip?12-u-w:u),y+v,w,h);
    p(9,0,3,24,mid);
    for(let i=1;i<23;i+=4)p(11,i,1,2,ink);
    p(1,5,5,5,mid);p(2,3,3,2,mid);p(3,6,3,2,ink);
    p(1,10,6,6,ink);p(4,10,4,3,mid);p(2,13,4,2,bg);
    p(2,16,4,3,mid);p(1,19,3,2,mid);p(0,20+(t%12<6?0:1),2,2,mid);
    p(4,19,3,2,mid);p(6,20+(t%12<6?1:0),1,2,mid);p(7,12,2,2,ink);
    if(face)p(1,1,2,2,ink);
  };
  f(bg,0,0,128,64);
  if(page==='cover'||page==='courts'||page==='ending'){
    for(let i=0;i<43;i++){const x=(19+17*i)%128,y=(5+11*i*i)%64;if((y<15||y>46)&&i%3!==1)f(i%4===0?mid:low,x,y,1,1);}
    for(let x=0;x<128;x+=4)f(low,x,59+(x%19>10?2:0),3,1);
    if(page==='cover'){
      hoop(13,18,false,true,0);hoop(103,18,true,true,5);
      f(low,33,14,62,29);f(bg,35,16,58,25);
      simpleText(c,'REVERSE',64,18,ink);simpleText(c,'MERMAID',64,26,ink);simpleText(c,'HOCKEY',64,34,ink);
      label(7,64,49);simpleText(c,'A / B',64,55,ink);
    }else if(page==='courts'){
      label(4,64,7);
      for(let i=0;i<4;i++){
       const x=9+i*29,open=i<unlocked;
       f(i===selected?ink:low,x-1,23,25,23);f(bg,x,24,23,21);
       if(open){
        f(mid,x+3,28,17,1);f(mid,x+3,38,17,1);blip(x+11,33,ink,2);
        simpleText(c,String(i+1),x+11,47,ink);
       }else{
        f(low,x+6,31,10,7);f(low,x+8,28,6,4);f(bg,x+9,29,4,2);f(ink,x+11,33,1,2);
       }
      }
    }else{
      for (const [x,y] of [[12,9],[26,14],[114,10],[102,20],[9,48],[117,52],[27,53],[94,50]])blip(x,y,mid,2);
      hoop(22,23,false,true,0);hoop(94,23,true,true,5);blip(64,23,ink,5);label(5,64,48);
    }
    return;
  }
  if(!s)return;
  for(let i=0;i<21;i++){
    const x=(18+11*i+court*7)%111+9,y=(20+13*i*i+court*3)%46+9;
    if(Math.abs(x-64)<51&&Math.abs(y-32)>11) f(low,x,y,1+(i%5===0?1:0),1);
  }
  f(low,4,3,120,1);f(low,4,63,120,1);f(low,3,4,1,59);f(low,124,4,1,59);
  for(let y=13;y<53;y+=4)f(low,63,y,1,2);
  for(const dir of [-1,1])for(let i=0;i<5;i++){
   const x=64+dir*(i<2?9:7-i),y=26+i*3;f(low,x,y,1,2);
  }
  for(const x of [4,116])for(const y of [4,52]){
   f(low,x,y,8,8);f(mid,x,y,8,1);f(mid,x,y+7,8,1);f(mid,x,y,1,8);f(mid,x+7,y,1,8);
   for(let i=2;i<7;i+=2){f(ink,x+i,y+2,1,1);f(mid,x+i-1,y+5,1,1);}
  }
  for(let i=0;i<4;i++){
    f(i<s.score?ink:low,45+i*3,4,2,2);
    f(i<s.rival?ink:low,72+i*3,4,2,2);
  }
  simpleText(c,String(s.score)+' : '+String(s.rival),64,7,ink);
  hoop(s.paddleX+4,s.paddleY,false,s.lastTouch>0,s.ticks);hoop(94,s.rivalY,true,s.lastTouch<0,s.ticks+6);
  f(low,15,60,15,2);f(ink,15,60,Math.floor(s.charge*15/20),2);
  if(s.charge>=20)blip(33,60,ink);
  if(s.active){
   const x=s.x+3,y=s.y+3;
   if(s.lastTouch===2){line(mid,Math.max(4,x-16),y,x,y);line(low,Math.max(4,x-10),y-2,x,y-2);}
   else if(s.vx)f(low,Math.min(122,Math.max(6,x-Math.sign(s.vx)*5)),Math.min(60,Math.max(4,y-Math.sign(s.vy))),3,1);
  }
  f(ink,s.x+2,s.y,3,7);f(ink,s.x,s.y+2,7,3);f(mid,s.x+2,s.y+2,3,3);
  if(s.goal){
    const x=s.goal>0?115:12;
    for (let i=0;i<7;i++)blip(x+((i*7)%9)-4,13+i*6,ink,1);
  }
  const end=s.phase===HockeyPhase.Clear||s.phase===HockeyPhase.Loss;
  const notice=s.phase===HockeyPhase.Serve&&!s.delay?0:s.phase===HockeyPhase.Paused?3:s.phase===HockeyPhase.Clear?1:s.phase===HockeyPhase.Loss?2:-1;
  if(notice>=0){
    f(bg,41,24,46,end?19:13);f(mid,41,24,46,1);f(low,41,end?42:36,46,1);
    label(notice,64,28);
    if(end&&!s.trial&&s.phase===HockeyPhase.Clear&&s.court<3)label(6,64,35);
  }
}
