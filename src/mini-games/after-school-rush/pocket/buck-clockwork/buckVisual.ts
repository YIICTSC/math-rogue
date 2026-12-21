import {drawLcdKana,hasLcdKana} from '../lcdKana';
import {BuckPhase,type BuckPalette,type BuckScreen} from './buckCore';
// Original 128 x 64 pixels: brass festival booth, spring cat, and placards.
const tiny:Readonly<Record<string,readonly number[]>>={
 '0':[7,5,5,5,7],'1':[2,6,2,2,7],'2':[7,1,7,4,7],'3':[7,1,7,1,7],'4':[5,5,7,1,1],
 '5':[7,4,7,1,7],'6':[7,4,7,5,7],'7':[7,1,1,1,1],'8':[7,5,7,5,7],'9':[7,5,7,1,7],
 '/':[1,1,2,4,4],':':[0,2,0,2,0],'-':[0,0,7,0,0],'+':[0,2,7,2,0],'!':[2,2,2,0,2],
 A:[2,5,7,5,5],B:[6,5,6,5,6],C:[7,4,4,4,7],D:[6,5,5,5,6],E:[7,4,7,4,7],F:[7,4,7,4,4],
 G:[7,4,5,5,7],H:[5,5,7,5,5],I:[7,2,2,2,7],J:[3,1,1,5,2],K:[5,5,6,5,5],L:[4,4,4,4,7],
 M:[5,7,7,5,5],N:[5,7,7,7,5],O:[7,5,5,5,7],P:[7,5,7,4,4],Q:[7,5,5,7,2],R:[6,5,6,5,5],
 S:[7,4,7,1,7],T:[7,2,2,2,2],U:[5,5,5,5,7],V:[5,5,5,5,2],W:[5,5,7,7,5],X:[5,5,2,5,5],
 Y:[5,5,2,2,2],Z:[7,1,2,4,7],
};

const own:Readonly<Record<string,readonly number[]>>={
 れ:[16,16,54,56,80,81,82],ウ:[8,8,127,65,2,4,24],ろ:[56,8,16,60,2,2,28],か:[16,16,121,22,20,20,40],ら:[28,4,32,60,2,2,28],ロ:[0,62,34,34,34,62,0],
 デ:[123,0,126,8,8,16,32],オ:[4,4,127,12,20,36,68],ミ:[96,24,2,80,12,32,12],
 ひ:[0,74,82,66,66,36,24],だ:[18,126,40,48,16,36,35],え:[56,0,120,16,56,38,67],
 っ:[0,0,0,30,33,2,12],ご:[0,59,0,64,64,33,30],は:[36,36,47,36,36,58,39],
 ラ:[62,0,127,1,2,4,24],ン:[0,33,18,2,4,8,48],ぶ:[25,5,8,20,82,82,12],
 ゆ:[0,74,92,106,74,52,16],ふ:[24,4,8,20,82,82,12],に:[64,75,64,64,64,69,58],ぜ:[9,125,8,62,8,34,28], そ:[28,2,4,127,8,16,14],や:[8,12,34,126,34,16,16],
 ビ:[37,5,36,60,32,32,31],ド:[69,5,64,112,76,64,64],き:[8,62,8,62,4,32,30],
};
const J={title:'からくりロデオ',start:'A はじめる',wait:'まって',show:'おせ',good:'よし',bad:'ミス',late:'おそい',
 win:'クリア',lose:'おしまい',time:'じかんぎれ',finish:'ぜんぶクリア',shift:'ラウンド',back:'B もどる',
 stage:'ラウンド',best:'きろく',record:'スコア',directions:['ひだり','みぎ','うえ','した','A','B'],rates:['ふつう','ゆっくり','さらに ゆっくり']} as const;
const E={title:'CLOCKWORK RODEO',start:'A START',wait:'READY',show:'PRESS',good:'NICE',bad:'MISS',late:'LATE',
 win:'CLEARED',lose:'GAME OVER',time:'TIME UP',finish:'ALL CLEAR',shift:'SHIFT',back:'B BACK',
 stage:'SHIFT',best:'BEST',record:'SCORE',directions:['LEFT','RIGHT','UP','DOWN','A','B'],rates:['ORIGINAL','STEADY','RELAXED']} as const;
const palettes={
 ink:['#102024','#273739','#52736b','#7f9f91','#e5f7ea','#ffffff','#a7dccc','#193433'],
 jade:['#121e2a','#25334a','#547982','#8cb0a3','#f1e9ce','#fff9e8','#d0ddb3','#2c485f'],
 sunset:['#2b1d30','#523042','#825165','#d08c73','#fff0c6','#fff8e5','#ffd292','#543243'],
 fog:['#1a1b28','#2e3853','#556288','#99a6c3','#f2efd5','#fffdea','#a3ded8','#34496a'],
 mint:['#192a2a','#2a4a44','#536f56','#9ab675','#fbf3d5','#fffbe6','#ead29b','#344834'],
} as const;
const pick=['jade','sunset','fog','mint'] as const;
type Ink=CanvasRenderingContext2D;
const add=(c:Ink,p:string,x:number,y:number,w:number,h:number)=>{c.fillStyle=p;c.fillRect(x,y,w,h);};
const stroke=(c:Ink,p:string,x:number,y:number,w:number,h:number)=>{
 add(c,p,x,y,w,1);add(c,p,x,y+h-1,w,1);add(c,p,x,y,1,h);add(c,p,x+w-1,y,1,h);
};
const face=(ch:string)=>tiny[ch.toUpperCase()];
const wide=(s:string)=>[...s].reduce((w,ch)=>w+(ch===' '?3:face(ch)?4:8),0)-(s.length?1:0);
function txt(c:Ink,s:string,x:number,y:number,p:string){
 for(const ch of s){
  if(ch===' '){x+=3;continue;}
  const roman=face(ch);
  if(roman){
   for(let iy=0;iy<5;iy++)for(let ix=0;ix<3;ix++)if(roman[iy]&(4>>ix))add(c,p,x+ix,y+iy+1,1,1);x+=4;
  }else{
   if(hasLcdKana(ch))drawLcdKana(c,ch,x,y,p);
   else{
    const jp=own[ch];if(!jp)throw Error('Missing Clockwork glyph '+ch);
    for(let iy=0;iy<7;iy++)for(let ix=0;ix<7;ix++)if(jp[iy]&(64>>ix))add(c,p,x+ix,y+iy,1,1);
   }
   x+=8;
  }
 }
}
const center=(c:Ink,s:string,y:number,p:string,cx=64)=>txt(c,s,Math.floor(cx-wide(s)/2),y,p);
function arrow(c:Ink,bit:number,col:string,x:number,y:number){
  if(bit===16||bit===32) {
   const spr=face(bit===16?'A':'B');for(let iy=0;iy<5;iy++)for(let ix=0;ix<3;ix++)if(spr[iy]&(4>>ix))add(c,col,x+3*ix,y+3*iy,3,3);return;
  }
  const left=bit===1,right=bit===2,up=bit===4,down=bit===8;
  for(let i=0;i<=6;i++){
   if(left||right)add(c,col,x+(left?i:12-i),y+7-i,1,2*i+1);
   if(up||down)add(c,col,x+6-i,y+(up?i:12-i),2*i+1,1);
  }
  if(left||right)add(c,col,x+(left?6:0),y+5,7,5);
  else add(c,col,x+4,y+(up?6:0),5,7);
}
function machine(c:Ink,p:readonly string[],x:number,y:number,style:number){
  const shift=style===1?1:style===2?-1:0;
  add(c,p[1],x+4,y+34,42,2);add(c,p[2],x+9,y+31,32,3);
  for(let i=0;i<3;i++){
    add(c,i%2?p[2]:p[6],x+21+i%2*4,y+22+i*2+shift,8,1);
    add(c,p[3],x+21+i%2*4,y+23+i*2+shift,1,1);
  }
  add(c,p[4],x+11,y+15+shift,27,7);
  add(c,p[6],x+8,y+16+shift,6,4);
  add(c,p[6],x+34,y+13+shift,9,8);
  add(c,p[4],x+34,y+11+shift,6,4);
  add(c,p[3],x+35,y+8+shift,2,4);add(c,p[3],x+40,y+9+shift,2,4);
  add(c,p[0],x+39,y+14+shift,2,2);add(c,p[0],x+36,y+18+shift,5,1);
  add(c,p[2],x+16,y+13+shift,12,3);add(c,p[0],x+22,y+14+shift,2,1);
  add(c,p[4],x+19,y+6+shift,8,7);add(c,p[0],x+24,y+9+shift,2,2);
  add(c,p[3],x+17,y+5+shift,13,1);
  add(c,p[6],x+18,y+1+shift,9,5);add(c,p[4],x+19,y+2+shift,5,1);
  add(c,p[4],x+26,y+9+shift,7,2);
  add(c,p[3],x+12,y+22+shift,3,1);add(c,p[3],x+32,y+22+shift,3,1);
}
export function drawBuck(c:Ink,s:BuckScreen,palette:BuckPalette,ja:boolean,still:boolean,untimedTrial=false){
 const t=ja?J:E, p=palettes[palette==='pocket'?pick[s.stage%4]:'ink'];
 // Backdrop remains steady: no strobes, flashes, pulse or color-dependent cue.
 add(c,p[0],0,0,128,64);
 for(let x=0;x<128;x+=8){
  add(c,x%16===0?p[2]:p[1],x,0,8,3);add(c,p[1],x,5,4,1);
 }
 for(let x=3;x<124;x+=11){
  add(c,p[1],x,12,1,39);add(c,p[1],x+1,13,1,1);add(c,p[2],x+1,14,1,1);
 }
 add(c,p[1],0,51,128,13);add(c,p[3],0,51,128,1);
 const body=still?0:s.phase===BuckPhase.Wait&&s.result===1?1:s.phase===BuckPhase.Wait&&s.result>1?2:0;
 if(s.phase===BuckPhase.Title){
  add(c,p[0],3,5,122,12);stroke(c,p[3],3,4,122,13);center(c,t.title,7,p[5]);
  machine(c,p,7,15,0);
  add(c,p[0],59,20,63,29);stroke(c,p[3],59,20,63,29);
  center(c,t.shift+' '+String(s.stage+1)+'/8',23,p[4],91);
  const name=t.rates[s.rate]; if(wide(name)>58)center(c,ja?'ゆっくり 2':'RELAXED',33,p[4],91);else center(c,name,33,p[4],91);
  center(c,t.start,42,p[5],91);
  center(c,t.best+' '+String(s.progress)+'/8',54,p[5]); return;
 }
 if(s.phase>=BuckPhase.Win){
  machine(c,p,5,15,0);add(c,p[0],52,16,73,34);stroke(c,p[4],52,16,73,34);
  const title=s.phase===BuckPhase.Win?t.win:s.phase===BuckPhase.Finish?t.finish:s.phase===BuckPhase.Time?t.time:t.lose;
  center(c,title,22,p[5],89);
  center(c,t.record+' '+s.score,35,p[5],89);
  center(c,s.trial?s.hits+'/'+s.goal:(s.phase===BuckPhase.Finish?t.back:(ja?'A つぎ   B もどる':'A NEXT   B BACK')),55,p[4]);return;
 }
 add(c,p[0],0,4,128,9);txt(c,String(s.hits)+'/'+s.goal,4,5,p[5]);txt(c,String(s.score),43,5,p[5]);
 for(let i=0;i<3;i++) {
  const x=102+i*8;stroke(c,p[5],x,5,6,6);
  if(i<s.strikes){add(c,p[5],x+1,6,1,1);add(c,p[5],x+2,7,2,2);add(c,p[5],x+4,9,1,1);add(c,p[5],x+4,6,1,1);add(c,p[5],x+1,9,1,1);}
  else add(c,p[6],x+2,7,2,2);
 }
 machine(c,p,4,15,body);
 add(c,p[0],54,15,69,34);stroke(c,p[4],54,15,69,34);
 if(s.phase===BuckPhase.Play&&s.prompt){
  add(c,p[5],58,19,25,25);arrow(c,s.prompt,p[0],s.prompt<16?64:66,s.prompt<16?25:24);
  const choice=t.directions[Math.log2(s.prompt)];
  txt(c,t.show,88,23,p[5]);txt(c,choice,88,34,p[5]);
  stroke(c,p[3],5,55,118,5);const remain=Math.max(0,s.window-s.age);
  add(c,p[5],6,56,Math.round(116*remain/Math.max(1,s.window)),3);
 }else{
  const label=s.result===1?t.good:s.result===2?t.bad:s.result===3?t.late:t.wait;
  center(c,label,23,p[5],89);
  if(s.result===1)center(c,Math.max(0,s.reaction)+' MS',35,p[5],89);
  if(s.trial&&!untimedTrial)center(c,Math.max(0,Math.ceil((26000-s.elapsed)/1000))+' S',54,p[4]);
  else center(c,t.shift+' '+(s.stage+1)+'/8',54,p[4]);
 }
}

export function buckKanaComplete(){
 const all=[J.title,J.start,J.wait,J.show,J.good,J.bad,J.late,J.win,J.lose,J.time,J.finish,J.shift,J.back,J.best,J.record,...J.directions,...J.rates,'A つぎ   B もどる'];
 return all.every(s=>[...s].every(ch=>ch===' '||!!face(ch)||hasLcdKana(ch)||Object.hasOwn(own,ch)));
}
