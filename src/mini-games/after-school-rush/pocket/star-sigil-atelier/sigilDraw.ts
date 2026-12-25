import type {Palette,Scene,SigilState} from './sigilCore';
const words={
 title:['星紋の製図室','STAR SIGIL','せいもんの せいずしつ'],choose:['図案を選ぶ','CHOOSE DESIGN','ずあんを えらぶ'],go:['A 開始','A START','A はじめる'],
 target:['見本','MODEL','みほん'],drawing:['作図','PRINT','ずあん'],ink:['インク','INK','インク'],move:['移動','MOVE','いどう'],shape:['形','FORM','かたち'],size:['大きさ','SIZE','おおきさ'],rotate:['向き','TURN','むき'],undo:['戻す','UNDO','もどす'],
 mode:['B 切替','B MODE','B かえる'],stamp:['A 確定','A STAMP','A おす'],erase:['A 戻す','A UNDO','A もどす'],wrong:['余分','EXTRA','よぶん'],
 end:['完成！','MATCHED!','クリア！'],loss:['インク切れ','OUT OF INK','インクなし'],time:['時間切れ','TIME OVER','じかんぎれ'],pause:['一時停止','PAUSE','おやすみ'],menu:['B 一覧','B LIST','B えらぶ'],again:['A 再挑戦','A RETRY','A もういちど'],next:['A 次','A NEXT','A つぎ'],done:['全図案完成！','ALL MATCHED!','ぜんぶ クリア！'],best:['記録','BEST','きろく']
} as const;
const forms=['□','△','◇','━','┗'];
export function drawSigil(c:CanvasRenderingContext2D,scene:Scene,s:SigilState|undefined,stage:number,unlocked:number,best:number,lang:number,palette:Palette,paused:boolean,cut:boolean){
 const mono=palette==='original',bg=mono?'#dce6bd':'#e4eef2',ink=mono?'#283b31':'#23435f',accent=mono?'#6d8060':'#6b9aaa',warning=mono?'#283b31':'#a54748',light=mono?'#c1d2a0':'#c2d8de';
 const t=(k:keyof typeof words)=>words[k][lang]??words[k][0];
 const rect=(x:number,y:number,w:number,h:number,fill=ink)=>{c.fillStyle=fill;c.fillRect(x,y,w,h);};
 const label=(v:string,x:number,y:number,size=8,color=ink)=>{c.font=size+'px "Noto Sans CJK JP",sans-serif';c.textBaseline='top';c.fillStyle=color;c.fillText(v,x,y);};
 const center=(v:string,y:number,size=9,color=ink)=>{c.font=size+'px "Noto Sans CJK JP",sans-serif';label(v,Math.max(0,Math.floor((128-c.measureText(v).width)/2)),y,size,color);};
 const border=(x:number,y:number,w:number,h:number,col=ink)=>{rect(x,y,w,1,col);rect(x,y+h-1,w,1,col);rect(x,y,1,h,col);rect(x+w-1,y,1,h,col);};
 rect(0,0,128,64,bg);c.imageSmoothingEnabled=false;
 if(scene==='title'){
  border(2,2,124,60);center(t('title'),7,12);
  border(44,24,40,17);rect(62,20,4,25);rect(41,31,46,3);rect(48,26,32,1,accent);rect(48,39,32,1,accent);
  center(t('go'),49,8);return;
 }
 if(scene==='levels'){center(t('choose'),3,9);for(let i=0;i<8;i++){let x=7+i%4*30,y=15+Math.floor(i/4)*16;border(x,y,24,12);if(i===stage)rect(x+1,y+1,22,10,ink);label(i<unlocked?String(i+1):'--',x+6,y+1,8,i===stage?bg:ink);}center(t('best')+' '+best+'  '+t('go'),49,8);return;}
 if(scene==='complete'){center(t('done'),16,12);center(t('best')+' '+best,34,9);center(t('menu'),48,8);return;}
 if(!s)return;
 label(t('target'),4,1,8);label(t('drawing'),87,1,8);
 label(t('ink')+' '+s.ink+'/'+s.maxInk,44,1,7);
 function board(x:number,y:number,mask:number[],draft?:number[]){
  border(x-1,y-1,41,41,accent);
  for(let row=0;row<13;row++)for(let col=0;col<13;col++){
   let p=x+col*3,q=y+row*3;
   if(mask[row]&(1<<col))rect(p,q,3,3,ink);
   else if(draft&&(draft[row]&(1<<col))){rect(p+1,q+1,1,1,ink);if((row+col)%2===0)rect(p,q,1,1,accent);}
   else if((row===6&&col%3===0)||(col===6&&row%3===0))rect(p+1,q+1,1,1,light);
  }
 }
 board(2,11,s.target);board(87,11,s.drawing,s.preview);
 // This center column is a readable status legend, not a hint or recipe.
 label(t('shape')+' '+forms[s.shape],45,12,7);
 label(t('size')+' '+s.size,45,22,7);
 label(t('rotate')+' '+(s.rot*90)+'°',45,32,7);
 label('('+s.x+','+s.y+')',49,42,7);
 const active=[t('move'),t('shape'),t('size'),t('rotate'),t('undo')][s.mode];
 rect(2,52,33,11,ink);label(active,4,54,7,bg);label(t('mode'),37,54,7);
 label(s.mode===4?t('erase'):t('stamp'),72,54,7);
 if(s.extra)label('!'+s.extra,110,54,7,warning);else label(s.correct+'/'+s.total,105,54,6);
 if(s.phase||paused||cut){
  rect(11,14,106,36,bg);border(11,14,106,36);
  center(t(cut?'time':paused?'pause':s.phase===1?'end':'loss'),17,11);
  if(!cut&&!paused)center(s.phase===1?t('best')+' '+s.score:t('wrong')+' '+s.extra,31,8);
  center(t(cut||paused?'menu':s.phase===1?'next':'again'),40,7);
 }
}
