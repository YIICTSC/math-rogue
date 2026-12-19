import {drawLcdKana,hasLcdKana} from '../lcdKana';
import {STAR_W,STAR_H,type StarScreen,type StarPalette,type StarLanguage} from './starcrossCore';
type Plot=(x:number,y:number,w:number,h:number,c:string)=>void;
const inks={
 original:{night:'#141414',board:'#212121',void:'#1c1c1c',line:'#555',darkLine:'#353535',done:'#575757',chalk:'#e9e9e9',star:'#fafafa',muted:'#aaa',marker:'#838383',ring:'#fff'},
 pocket:{night:'#0d1826',board:'#192940',void:'#152133',line:'#496783',darkLine:'#304863',done:'#315f62',chalk:'#eee0a7',star:'#ffe296',muted:'#a9c1c4',marker:'#8da5ae',ring:'#fff5cc'},
}as const;
const letters:Readonly<Record<string,readonly number[]>>={
 '0':[7,5,5,5,7],'1':[2,6,2,2,7],'2':[7,1,7,4,7],'3':[7,1,7,1,7],'4':[5,5,7,1,1],
 '5':[7,4,7,1,7],'6':[7,4,7,5,7],'7':[7,1,1,1,1],'8':[7,5,7,5,7],'9':[7,5,7,1,7],
 '?':[7,1,3,0,2],'/':[1,1,2,4,4],'+':[0,2,7,2,0],'<':[1,2,4,2,1],'>':[4,2,1,2,4],
 A:[2,5,7,5,5],B:[6,5,6,5,6],C:[7,4,4,4,7],D:[6,5,5,5,6],E:[7,4,6,4,7],F:[7,4,6,4,4],
 G:[7,4,5,5,7],H:[5,5,7,5,5],I:[7,2,2,2,7],J:[1,1,1,5,7],K:[5,5,6,5,5],L:[4,4,4,4,7],
 M:[5,7,7,5,5],N:[5,7,7,7,5],O:[7,5,5,5,7],P:[7,5,7,4,4],R:[6,5,6,5,5],S:[7,4,7,1,7],
 T:[7,2,2,2,2],U:[5,5,5,5,7],V:[5,5,5,5,2],W:[5,5,7,7,5],X:[5,5,2,5,5],Y:[5,5,2,2,2],
};
const tiny:Readonly<Record<string,readonly number[]>>={
 '0':[3,3,3,3],'1':[2,3,2,2],'2':[3,1,2,3],'3':[3,1,3,1],'4':[2,3,1,1],
 '5':[3,2,3,1],'6':[2,3,3,3],'7':[3,1,1,1],'8':[3,3,3,3],'9':[3,3,1,3],
};
const copy={
 title:['STARCROSS','ほしよみ'],show:['LIGHT THE STARS','ほしを ともす'],start:['A START','A はじめる'],
 level:['LEVEL','レベル'],choose:['A PLAY','A あそぶ'],leave:['LEAVE?','やめる?'],yes:['A LEAVE','A もどる'],no:['B RESUME','B さいかい'],
 clear:['STAR FOUND','ほしぞら'],next:['A NEXT','A つぎへ'],trial:['CLEAR','クリア'],complete:['ALL STARS','ぜんめん クリア'],
}as const;
type Line=keyof typeof copy;
const own:Readonly<Record<string,readonly string[]>>={
 'は':['1000100','1000100','1011110','1000100','1000100','1001110','1001011'],
 'を':['0111110','0010000','0111001','0001010','0011100','0100000','0011110'],
 'そ':['0011000','0001000','0010000','1111110','0011000','0100000','0011100'],
 'ぶ':['0010101','0000000','0001000','0100101','1001001','1001001','0011000'],
 'や':['0101000','0100010','1111101','0010001','0010110','0010000','0001000'],
 'か':['0100000','0100010','1111101','0100101','0100100','1000100','1001000'],
 'ぞ':['0010101','0001000','0010000','1111110','0011000','0100000','0011100'],
 'ら':['0011100','0000000','0100000','0111100','1000010','0000010','0111100'],
 'へ':['0000000','0010000','0101000','1000100','0000010','0000001','0000000'],
 'ぜ':['0000101','0100100','1111110','0100100','0101000','0100000','0011110'],
 'と':['0100000','0100000','0010000','0001000','0010000','0100000','0011110'],
};
const ascii=(ch:string)=>ch===' '||Object.hasOwn(letters,ch);
const measure=(s:string,k=1)=>Math.max(0,[...s].reduce((n,ch)=>n+(ascii(ch)?4:8),0)-1)*k;
export const starKanaComplete=()=>Object.values(copy).every(([,text])=>[...text].every(ch=>ascii(ch)||Object.hasOwn(own,ch)||hasLcdKana(ch)));
export function starViewport(s:StarScreen){
 const cell=s.n<6?8:s.n<8?6:5;
 const lc=(x:number)=>String(x).length*4+1;
 const side=Math.max(11,...s.rows.map((row)=>row.reduce((n,k)=>n+lc(k),0)+3));
 const above=Math.max(1,...s.cols.map(a=>a.length));
 const gy=4+above*6,gx=4+side;
 // A five-pixel clue glyph needs a blank scanline even on narrow grids.
 const rowStep=Math.max(6,cell);
 const rows=Math.min(s.n,Math.max(1,Math.floor((63-gy)/rowStep)));
 const from=Math.max(0,Math.min(s.n-rows,s.y-Math.floor(rows/2)));
 return {cell,rowStep,gx,gy,side,rows,from};
}
export function renderStarCross(ctx:CanvasRenderingContext2D,s:StarScreen,palette:StarPalette='original',language:StarLanguage='en',trial=false){
 const c=inks[palette],jp=language==='kana';
 const p:Plot=(x,y,w,h,col)=>{
  if(w<1||h<1||x>=STAR_W||y>=STAR_H||x+w<=0||y+h<=0)return;
  const b=Math.min(STAR_W,x+w),r=Math.min(STAR_H,y+h);x=Math.max(0,x);y=Math.max(0,y);
  ctx.fillStyle=col;ctx.fillRect(x,y,b-x,r-y);
 };
 const label=(k:Line)=>copy[k][jp?1:0];
 const text=(s:string,x:number,y:number,n=1,col:string=c.chalk)=>{
  for(const ch of s){
   if(ascii(ch)){
    (letters[ch]??[]).forEach((row,yy)=>{for(let xx=0;xx<3;xx++)if(row&(4>>xx))p(x+xx*n,y+yy*n,n,n,col);});
    x+=4*n;
   }else {
    const glyph=own[ch];
    if(glyph)glyph.forEach((row,yy)=>{for(let xx=0;xx<7;xx++)if(row[xx]==='1')p(x+xx*n,y+yy*n,n,n,col);});
    else drawLcdKana({fillStyle:col,fillRect:(a,b,w,h)=>p(a,b,w,h,col)},ch,x,y,col,n);
    x+=8*n;
   }
  }
 };
 const center=(s:string,y:number,large=false)=>{
  const k=large&&measure(s,2)<=105?2:1;text(s,(128-measure(s,k))>>1,y,k);
 };
 const box=(x:number,y:number,w:number,h:number)=>{
  p(x,y,w,h,c.night);p(x,y,w,1,c.line);p(x,y+h-1,w,1,c.line);
 };
 const numeral=(v:number,centerX:number,y:number,span:number,col:string=c.chalk)=>{
  const str=String(v);
  if(str.length===1||span>=7){
   text(str,centerX-Math.floor(measure(str)/2),y,1,col);return;
  }
  const left=centerX-2;
  for(let d=0;d<str.length;d++){
   const bits=tiny[str[d]];
   bits.forEach((row,j)=>{for(let i=0;i<2;i++)if(row&(2>>i))p(left+3*d+i,y+j,1,1,col);});
  }
 };
 p(0,0,128,64,c.night);
 if(s.phase<=1||s.phase===5){
  for(let i=1;i<39;i++){
   const x=(i*29)%128,y=(i*i*11)%63;p(x,y,1,1,i%7===0?c.line:c.darkLine);
  }
  box(11,10,106,45);
  const lines=s.phase===5?[label('complete'),'',label('yes')]
   :s.phase===1?[label('level')+' '+s.stage,s.previewSize+' X '+s.previewSize,label('choose')]
   :[label('title'),label('show'),label('start')];
  center(lines[0],14,true);center(lines[1],34);center(lines[2],47);
  if(s.phase===1){if(s.stage>1)text('<',4,21,2);if(s.stage<s.unlocked)text('>',119,21,2);}
  return;
 }
 const n=s.n,{cell,rowStep,gx,gy,rows,from}=starViewport(s);
 const paneRight=gx+cell*n;
 p(gx-1,gy-1,1,(rows-1)*rowStep+cell+2,c.line);p(gx-1,gy-1,n*cell+2,1,c.line);
 for(let j=0;j<n;j++){
   const ax=gx+j*cell,col=s.cols[j],q=col.length?col:[0];
   if(s.colDone[j])p(ax,1,cell-1,gy-2,c.done);
   const cy=gy-q.length*6;
   for(const [i,val] of q.entries())numeral(val,ax+Math.floor(cell/2),cy+i*6,cell);
 }
 for(let i=0;i<rows;i++){
  const y=from+i,ay=gy+i*rowStep,clues=s.rows[y].length?s.rows[y]:[0],sep=gx-2;
  if(s.rowDone[y])p(1,ay,gx-2,cell-1,c.done);
  let left=sep-clues.reduce((sum,k)=>sum+String(k).length*4+1,0);
  for(const v of clues){const q=String(v);text(q,left,ay,1);left+=q.length*4+1;}
  for(let x=0;x<n;x++){
    const ax=gx+x*cell,id=y*n+x,cellState=s.grid[id];
    p(ax,ay,cell-1,cell-1,(x+y)%2===0?c.board:c.void);
    const half=(cell-1)>>1;
    if(cellState===1){
      p(ax+1,ay+1,cell-3,cell-3,c.star);
      if(cell>6){p(ax+half,ay,1,cell-1,c.chalk);p(ax,ay+half,cell-1,1,c.chalk);}
    }else if(cellState===2){
      for(let k=1;k<cell-2;k++){p(ax+k,ay+k,1,1,c.marker);p(ax+(cell-2-k),ay+k,1,1,c.marker);}
    }
    if(s.x===x&&s.y===y&&s.phase===2){
      p(ax,ay,2,1,c.ring);p(ax+cell-3,ay,2,1,c.ring);p(ax,ay+cell-2,2,1,c.ring);p(ax+cell-3,ay+cell-2,2,1,c.ring);
      p(ax,ay+1,1,1,c.ring);p(ax+cell-2,ay+cell-3,1,1,c.ring);
    }
  }
 }
 if(rows<n){
  if(from>0){p(paneRight+4,gy+1,1,1,c.chalk);p(paneRight+3,gy+2,3,1,c.chalk);}
  if(from+rows<n){p(paneRight+3,gy+(rows-1)*rowStep+cell-4,3,1,c.chalk);p(paneRight+4,gy+(rows-1)*rowStep+cell-3,1,1,c.chalk);}
 }
 const xR=paneRight+8;
 if(xR+23<128){
   const caption=label('level');text(caption,127-measure(caption),1,1,c.muted);
   const count=s.stage+'/'+s.stageCount;text(count,127-measure(count),11,1,c.muted);
   const match=s.matched+'/'+2*n;text(match,127-measure(match),21,1,c.chalk);
 }
 if(s.chord){p(4,62,62,2,c.line);p(4,62,Math.floor(s.chord*62/64),2,c.chalk);}
 if(s.phase===3||s.phase===4){
  box(20,17,88,35);
  center(label(s.phase===3?'leave':trial?'trial':'clear'),23,true);
  if(s.phase===3){text(label('yes'),24,42);text(label('no'),104-measure(label('no')),42);}
  else center(trial?String(s.expected)+' / '+s.expected:label('next'),42);
 }
}
