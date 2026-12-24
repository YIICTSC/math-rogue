import type {StarView} from './starCore';
export type Palette='original'|'pocket';
export type Scene='title'|'levels'|'field';
type Screen={locale:number;palette:Palette;scene:Scene;stage:number;open:number;best:number;pause:boolean;view?:StarView;flash:boolean};
const badge=[
 ['00100','01110','11111','00100','00100'],['10001','01010','00100','01010','10001'],
 ['01110','11011','10001','11011','01110'],['00100','01010','10001','01010','00100'],
 ['10001','11011','10101','11011','10001'],['00100','01110','11111','01110','00100'],
 ['11111','10001','10101','10001','11111'],['10001','11001','10101','10011','10001'],
 ['01111','01000','01110','00010','11110'],['01110','10001','10101','10001','01110']
];
const digits=['111101101101111','010110010010111','111001111100111','111001111001111','101101111001001','111100111001111','111100111101111','111001010010010','111101111101111','111101111001111'];
export function drawStar(g:CanvasRenderingContext2D,s:Screen){
 g.imageSmoothingEnabled=false;
 const [bg,slate,ink,edge,you,them,select,quiet]=s.palette==='pocket'?
  ['#172137','#2c3856','#f7edd0','#8fa8c0','#80ead3','#ffb788','#ffea8f','#798aa6']:
  ['#202d27','#384a3a','#ebf4cd','#9bad8e','#e7f5cb','#a9bb91','#f5f8d6','#839578'];
 const tr=(ja:string,en:string,kana:string)=>[ja,en,kana][s.locale];
 const rect=(x:number,y:number,w:number,h:number,c:string)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};
 const txt=(t:string,x:number,y:number,h=6,c=ink)=>{g.fillStyle=c;g.font='bold '+h+'px "Noto Sans CJK JP","Yu Gothic",sans-serif';g.textBaseline='alphabetic';g.fillText(t,x,y)};
 const digit=(n:number,x:number,y:number,c:string)=>{[...digits[n]].forEach((bit,i)=>{if(bit==='1')rect(x+i%3,y+Math.floor(i/3),1,1,c)})};
 const icon=(id:number,x:number,y:number,c:string)=>{badge[id-1]?.forEach((row,j)=>[...row].forEach((v,i)=>{if(v==='1')rect(x+i,y+j,1,1,c)}))};
 function card(id:number,owner:number,values:number[],x:number,y:number,w:number,h:number,focus=false){
   const border=owner===0?you:them,base=s.palette==='pocket'?(owner===0?'#294a58':'#604449'):(owner===0?'#314736':'#455340');
   rect(x,y,w,h,focus?select:border);
   rect(x+1,y+1,w-2,h-2,base);
   // Two corner bars for the player, single crossed corner for the rival: visible in monochrome.
   if(owner===0){rect(x+2,y+2,3,1,border);rect(x+2,y+4,3,1,border)}else{
     rect(x+2,y+2,1,1,border);rect(x+4,y+2,1,1,border);rect(x+3,y+3,1,1,border);rect(x+2,y+4,1,1,border);rect(x+4,y+4,1,1,border);
   }
   const cx=x+Math.floor(w/2),cy=y+Math.floor(h/2);
   digit(values[0],cx-1,y+1,ink);digit(values[1],x+w-4,cy-2,ink);
   digit(values[2],cx-1,y+h-6,ink);digit(values[3],x+1,cy-2,ink);
   icon(id,cx-2,cy-2,border);
 }
 rect(0,0,128,64,bg);
 if(s.scene!=='field'||!s.view){
   for(let i=0;i<4;i++){rect(4+i*2,10+i*3,29,36,edge);rect(5+i*2,11+i*3,27,34,slate)}
   card(1,0,[3,8,4,7],10,19,25,29,true);
   txt(tr('星札の盤','STARCARD','ほしふだの ばん'),43,15,9,you);
   if(s.scene==='levels'){
     txt(tr('対局を選ぶ','SELECT MATCH','たいきょくを えらぶ'),43,29,7);
     txt((s.stage+1)+' / '+s.open+'   A: '+tr('開始','PLAY','はじめる'),43,44,7,select);
     txt(tr('最高','BEST','ベスト')+' '+s.best,43,56,6,ink);
   }else{
     txt(tr('シングル・エネアド','SINGLE ENNEAD','シングル・エネアド'),42,29,6);
     txt(tr('Aで対局','A: START','Aで たいきょく'),43,45,8,select);
   }
   return;
 }
 const v=s.view;
 txt(tr('自分','YOU','じぶん')+' '+v.player,1,6,6,you);
 txt(tr('星札','COURT','ほしふだ')+' '+(v.level===8?'3':v.level+1),50,6,6,select);
 txt(tr('相手','RIVAL','あいて')+' '+v.rival,100,6,6,them);
 const x0=34,y0=8,cw=20,ch=18;
 for(let j=0;j<9;j++){
   const x=x0+(j%3)*cw,y=y0+Math.floor(j/3)*ch,on=v.mode===1&&v.cursor===j;
   if(v.cells[j])card(v.cells[j],v.owners[j],v.deck[v.cells[j]-1],x,y,cw-1,ch-1,on);
   else{rect(x,y,cw-1,ch-1,on?select:edge);rect(x+1,y+1,cw-3,ch-3,bg);rect(x+8,y+7,3,1,quiet);rect(x+9,y+6,1,3,quiet)}
   if(s.flash&&(v.flips&(1<<j))){rect(x+1,y+1,cw-3,2,select);rect(x+1,y+ch-4,cw-3,2,select)}
   if(v.last===j){rect(x+16,y+1,2,2,select)}
 }
 // enlarged selected card: all four independently useful edges are visible.
 if(!(v.used&(1<<v.pick))){card(v.pick+1,0,v.deck[v.pick],3,13,27,28,v.mode===0);txt('#'+(v.pick+1),8,12,5,select)}
 else txt(tr('配置済','PLACED','おいた'),2,24,6,quiet);
 for(let i=0;i<5;i++){
   const x=2+i*6,u=!!(v.used&(1<<i));rect(x,44,5,8,i===v.pick?select:edge);
   rect(x+1,45,3,6,u?bg:slate);if(u){rect(x+1,47,3,1,quiet)}else digit(i+1,x+1,45,you)
 }
 const right=100;
 for(let i=0;i<5;i++){
   const y=11+i*8,u=!!(v.used&(1<<(i+5)));
   rect(right,y,26,7,u?slate:edge);rect(right+1,y+1,24,5,bg);
   if(!u){const ds=v.deck[i+5];ds.forEach((n,k)=>digit(n,right+2+k*6,y+1,them));}
   else txt('—',right+9,y+5,5,quiet)
 }
 const rule=v.rule===0?tr('強い辺','HIGH','つよい'):v.rule===1?tr('同点も','TIES','おなじも'):tr('1→9','1 > 9','1→9');
 txt(rule,98,59,5,select);
 const mode=v.invalid?tr('空所へ','EMPTY!','あきへ'):v.mode===0?tr('札選択','PICK','ふだ'):v.mode===1?tr('A配置','A PLACE','Aでおく'):tr('相手手番','RIVAL','あいて');
 txt(mode,1,59,5,v.invalid?them:ink);
 if(s.pause||v.phase){
   rect(10,13,108,38,select);rect(12,15,104,34,bg);rect(14,17,100,30,slate);
   const label=s.pause?tr('一時停止','PAUSED','いちじていし'):v.phase===1?tr('勝利！','VICTORY!','かった！'):v.phase===3?tr('時間切れ','TIME OVER','じかんぎれ'):v.player===v.rival?tr('引き分け','DRAW','ひきわけ'):tr('敗北','DEFEAT','まけた');
   txt(label,20,30,10,v.phase===1?you:ink);
   if(v.phase===1||v.phase===2){txt(tr('星札','CARDS','ほしふだ')+' '+v.player+' : '+v.rival,20,42,8,you);if(v.phase===1)txt('+'+v.score,87,42,6,select)}
 }
}
