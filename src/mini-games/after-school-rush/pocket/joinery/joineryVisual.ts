import {drawLcdKana,hasLcdKana} from '../lcdKana';
import {GRID_W,GRID_H,JOIN_W,JOIN_H,type JoineryScreen,type JoinPalette,type JoinLanguage} from './joineryCore';
type Plot=(x:number,y:number,w:number,h:number,c:string)=>void;
const colors={
 original:{dark:'#141414',board:'#222222',faint:'#4a4a4a',target:'#696969',edge:'#9a9a9a',paper:'#f4f4f4',selected:'#fff',invalid:'#adadad',pieces:['#ebebeb','#d8d8d8','#f1f1f1','#cdcdcd','#dedede']},
 pocket:{dark:'#171b2b',board:'#232a3a',faint:'#435169',target:'#687d92',edge:'#9da7a7',paper:'#f3e5b9',selected:'#fff6bb',invalid:'#e49f85',pieces:['#e2b175','#8cb9a8','#bac0e2','#a992b0','#e0a78d']},
}as const;
const marks:Record<string,readonly number[]>={
 '0':[7,5,5,5,7],'1':[2,6,2,2,7],'2':[7,1,7,4,7],'3':[7,1,7,1,7],'4':[5,5,7,1,1],
 '5':[7,4,7,1,7],'6':[7,4,7,5,7],'7':[7,1,1,1,1],'8':[7,5,7,5,7],'9':[7,5,7,1,7],
 '/':[1,1,2,4,4],'?':[7,1,3,0,2],'<':[1,2,4,2,1],'>':[4,2,1,2,4],
 A:[2,5,7,5,5],B:[6,5,6,5,6],C:[7,4,4,4,7],D:[6,5,5,5,6],E:[7,4,6,4,7],F:[7,4,6,4,4],
 G:[7,4,5,5,7],H:[5,5,7,5,5],I:[7,2,2,2,7],J:[1,1,1,5,7],K:[5,5,6,5,5],L:[4,4,4,4,7],
 M:[5,7,7,5,5],N:[5,7,7,7,5],O:[7,5,5,5,7],P:[7,5,7,4,4],R:[6,5,6,5,5],S:[7,4,7,1,7],T:[7,2,2,2,2],
 U:[5,5,5,5,7],V:[5,5,5,5,2],W:[5,5,7,7,5],X:[5,5,2,5,5],Y:[5,5,2,2,2],
};
const copy={
 title:['JOINERY LAB','つぎいた'],subtitle:['SHAPE WORKSHOP','かたちの こうぼう'],start:['A SELECT','A えらぶ'],quick:['B START','B はじめる'],
 choose:['CHOOSE LEVEL','レベルを えらぶ'],level:['LEVEL','レベル'],pick:['B PICK','B つかむ'],
 place:['B PUT','B おく'],turn:['A TURN','A まわす'],fit:['FIT','あう'],aim:['MOVE','うごかす'],
 leave:['LEAVE?','やめる?'],yes:['A LEAVE','A もどる'],no:['B RESUME','B さいかい'],
 clear:['CLEAR','クリア'],next:['A NEXT','A つぎへ'],trial:['ALL FIT','ぜんぶ あう'],
 complete:['ALL CLEAR','ぜんめん クリア'],
}as const;
type CopyKey=keyof typeof copy;
const extra:Record<string,readonly string[]>={
 'か':['0100000','0100010','1111101','0100101','0100100','1000100','1001000'],
 'ぼ':['1000101','1000100','1011110','1011110','1000100','1001110','1001011'],
 'は':['1000100','1000100','1011110','1000100','1000100','1001110','1001011'],
 'を':['0111110','0010000','0111001','0001010','0011100','0100000','0011110'],
 'え':['0011100','0000000','0111110','0001000','0011000','0100100','1000011'],
 'ら':['0011100','0000000','0100000','0111100','1000010','0000010','0111100'],
 'ぶ':['0010101','0000000','0001000','0100101','1001001','1001001','0011000'],
 'む':['0100000','1110000','0100010','1110001','1010000','0110001','0011110'],
 'わ':['0100000','1111100','0100010','0110010','1100010','0100100','0100000'],
 'ご':['0000110','0111001','0000000','0000000','0000000','0100000','0011110'],
 'や':['0101000','0100010','1111101','0010001','0010110','0010000','0001000'],
 'へ':['0000000','0010000','0101000','1000100','0000010','0000001','0000000'],
 'ぜ':['0000101','0100100','1111110','0100100','0101000','0100000','0011110'],
};
const ascii=(ch:string)=>ch===' '||Object.hasOwn(marks,ch);
const advance=(ch:string)=>ascii(ch)?4:8;
const width=(s:string,k=1)=>Math.max(0,[...s].reduce((n,ch)=>n+advance(ch),0)-1)*k;
export const joinKanaComplete=()=>Object.values(copy).every(([,s])=>[...s].every(ch=>ascii(ch)||Object.hasOwn(extra,ch)||hasLcdKana(ch)));
const ids=[3,4,5,6,9];
export function renderJoinery(ctx:CanvasRenderingContext2D,s:JoineryScreen,mode:JoinPalette='original',locale:JoinLanguage='en',trial=false){
 const c=colors[mode],kana=locale==='kana';
 const p:Plot=(x,y,w,h,ink)=>{
   if(w<1||h<1||x>=JOIN_W||y>=JOIN_H||x+w<=0||y+h<=0)return;
   const b=Math.min(JOIN_W,x+w),r=Math.min(JOIN_H,y+h);x=Math.max(0,x);y=Math.max(0,y);
   ctx.fillStyle=ink;ctx.fillRect(x,y,b-x,r-y);
 };
 const label=(k:CopyKey)=>copy[k][kana?1:0];
 const text=(s:string,x:number,y:number,n=1,col:string=c.paper)=>{
   for(const ch of s){
     if(ascii(ch)){
       (marks[ch]??[]).forEach((row,yy)=>{for(let xx=0;xx<3;xx++)if(row&(4>>xx))p(x+xx*n,y+yy*n,n,n,col);});
     }else if(extra[ch]){
       extra[ch].forEach((row,yy)=>{for(let xx=0;xx<7;xx++)if(row[xx]==='1')p(x+xx*n,y+yy*n,n,n,col);});
     }else {
       drawLcdKana({fillStyle:col,fillRect:(a,b,w,h)=>p(a,b,w,h,col)},ch,x,y,col,n);
     }
     x+=advance(ch)*n;
   }
 };
 const center=(word:string,y:number,hero=false)=>{
   const k=hero&&width(word,2)<=106?2:1;text(word,(128-width(word,k))>>1,y,k);
 };
 const frame=(x:number,y:number,w:number,h:number)=>{
   p(x,y,w,h,c.dark);p(x,y,w,1,c.edge);p(x,y+h-1,w,1,c.edge);
 };
 p(0,0,128,64,c.dark);
 if(s.phase<=1||s.phase===6){
   for(let x=0;x<128;x+=4){p(x,3,2,1,c.faint);p(x+1,60,2,1,c.faint);}
   const lines=s.phase===6?[label('complete'),'' ,label('yes')]:s.phase===1?[label('level')+' '+s.stage,label('choose'),label('quick')]:[label('title'),label('start'),label('quick')];
   center(lines[0],13,true);if(lines[1])center(lines[1],35);center(lines[2],49);
   if(s.phase===1){
     if(s.stage>1)text('<',9,21,2);if(s.stage<s.unlocked)text('>',113,21,2);
   }
   return;
 }
 const bx=13,by=8,n=6;
 p(0,0,128,8,c.board);
 text(label('level')+' '+s.stage,2,1);
 const total=s.filled+'/'+s.needed;text(total,126-width(total),1);
 for(let y=0;y<GRID_H;y++)for(let x=0;x<GRID_W;x++){
   const i=y*GRID_W+x,ax=bx+x*n,ay=by+y*n,who=s.grid[i],goal=s.target[i];
   if(goal){
     p(ax,ay,n,n,c.target);p(ax+1,ay+1,n-2,n-2,c.board);
   }else if(x<4||x>12){p(ax+1,ay+2,1,1,c.faint);}
   if(who<0)continue;
   const pos=ids.indexOf(who),picked=who===s.holding;
   const shade=mode==='original'&&picked?'#858585':c.pieces[Math.max(0,pos)];
   p(ax+1,ay+1,n-2,n-2,shade);
   // A different carving per shape, even with the monochrome LCD.
   if(pos===0)p(ax+2,ay+2,1,1,c.dark);
   if(pos===1)p(ax+3,ay+1,1,2,c.dark);
   if(pos===2){p(ax+2,ay+2,1,2,c.dark);p(ax+4,ay+3,1,1,c.dark);}
   if(pos===3)p(ax+1,ay+4,3,1,c.dark);
   if(pos===4){p(ax+2,ay+2,3,1,c.dark);p(ax+2,ay+4,3,1,c.dark);}
   if(picked){
     const stroke=(s.fit&(1<<who))?c.selected:c.invalid;
     p(ax,ay,2,1,stroke);p(ax+n-2,ay+n-1,2,1,stroke);p(ax,ay+1,1,1,stroke);
   }
 }
 if(s.phase===2||s.phase===3){
   const ax=bx+s.x*n,ay=by+s.y*n;
   for(const [a,b] of [[0,0],[n-2,0],[0,n-1],[n-2,n-1]])p(ax+a,ay+b,2,1,c.selected);
   p(ax,ay+1,1,1,c.selected);p(ax+n-1,ay+n-2,1,1,c.selected);
   // Compact in-game guides have their own inset; the deepest center target remains unobscured.
   if(s.y<6&&s.count<5){
     frame(36,55,56,9);
     center(label(s.phase===3?'turn':'pick'),56);
   }
 }
 if(s.phase===4||s.phase===5){
   frame(21,17,86,33);
   center(label(s.phase===4?'leave':'clear'),23,true);
   if(s.phase===4){text(label('yes'),25,41);text(label('no'),104-width(label('no')),41);}
   else center(label(trial?'trial':'next'),41);
 }
}
