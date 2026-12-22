import {rooms,type TraitFrame,type Palette,type Scene} from './traitCore';

export function drawTrait(c:CanvasRenderingContext2D,scene:Scene,m:TraitFrame|undefined,stage:number,open:number,best:number,ja:boolean,palette:Palette,paused:boolean,cut:boolean){
 const mono=palette==='original',bg=mono?'#14241c':'#1b1634',plate=mono?'#293f32':'#332952',panel=mono?'#405747':'#443761';
 const edge=mono?'#86a48c':'#9175b1',chalk=mono?'#edf0d1':'#f7f0d7',gold=mono?'#dce7a1':'#ffd379';
 const jade=mono?'#bed398':'#9de0ba',rose=mono?'#c6ae9d':'#f495ad',shadow=mono?'#182a23':'#221b3c';
 const box=(x:number,y:number,w:number,h:number,hue:string)=>{c.fillStyle=hue;c.fillRect(x,y,w,h);};
 const text=(s:string,x:number,y:number,n=7,h=chalk)=>{c.fillStyle=h;c.font='bold '+n+'px "Noto Sans CJK JP","Yu Gothic","Hiragino Sans",sans-serif';c.textBaseline='top';c.fillText(s,x,y);};
 function stain(bits:number,x:number,y:number,hue=chalk){
  const round=!(bits&4);
  box(x+(round?1:0),y,round?9:11,1,hue);box(x+(round?1:0),y+7,round?9:11,1,hue);
  box(x,y+1,1,6,hue);box(x+10,y+1,1,6,hue);
  if(bits&2){box(x+3,y+2,1,4,hue);box(x+5,y+2,1,4,hue);box(x+7,y+2,1,4,hue);}
  else {box(x+3,y+2,2,2,hue);box(x+6,y+4,2,2,hue);}
  if(bits&1){box(x+8,y+1,2,3,gold);box(x+7,y+2,3,1,gold);}
  else{box(x+8,y+1,2,2,jade);box(x+9,y+2,1,1,shadow);}
 }
 const terms=ja?['しるし','もよう','かたち']:['MARK','TEX','FORM'];
 c.imageSmoothingEnabled=false;box(0,0,128,64,bg);
 if(scene!=='field'||!m){
  box(4,4,120,56,plate);box(4,5,120,1,edge);box(4,58,120,1,edge);
  box(9,15,28,34,panel);c.save();c.translate(10,18);c.scale(2,2);stain(5,1,1,gold);stain(2,1,8,jade);c.restore();
  if(scene==='title'){
   text(ja?'みっつの':'THREE-TRAIT',42,14,8,gold);text(ja?'しるしわけ':'SORTING DESK',42,28,8);
   text(ja?'Aで はじめる':'A: START',42,46,7,jade);return;
  }
  if(scene==='complete'){text(ja?'ぜんぶ クリア':'ALL DESKS',42,21,9,gold);text(ja?'Aで えらぶ':'A: DESKS',42,43,7);return;}
  text(ja?'ひょうほんだい':'DESKS',42,10,8,gold);text((stage+1)+' / '+open,99,11,6,jade);
  text(rooms[stage][ja?'ka':'en'],42,28,8);text((ja?'ベスト ':'BEST ')+best,42,44,7,edge);return;
 }
 const table=rooms[m.room],slots=[m.tray0,m.tray1,m.tray2],tags=[m.tag0,m.tag1,m.tag2];
 box(0,0,128,9,panel);box(0,8,128,1,edge);text(ja?'ひょうほんの しるし':'SPECIMEN TRAITS',3,0,7,chalk);
 for(let k=0;k<m.ink;k++)box(81+k*7,3,5,3,gold);
 if(m.left>=0)text(Math.ceil(m.left/30)+'s',107,1,7,chalk);
 for(let row=0;row<m.groups;row++){
  const y=10+row*10,sel=m.row===row,icons=table.pairs[row],id=slots[row],tag=tags[row];
  box(1,y,126,9,sel?panel:plate);box(1,y,2,9,sel?gold:edge);
  text(String(row+1),5,y+1,6,sel?gold:edge);
  stain(icons[0],16,y+1);stain(icons[1],32,y+1);
  if(id>=0)stain(table.pool[id],54,y+1,jade);else{box(54,y+1,11,1,edge);box(54,y+7,11,1,edge);box(59,y+3,2,2,edge);}
  box(73,y,1,9,edge);text(terms[tag],79,y+1,7,sel?gold:chalk);
  for(let k=0;k<3;k++){box(107+k*6,y+2,4,5,tag===k?gold:shadow);if(tag!==k)box(108+k*6,y+4,2,1,edge);}
 }
 const selected=m.row===m.groups;
 box(1,41,126,9,selected?panel:shadow);box(1,41,2,9,selected?gold:edge);
 text(ja?'A けんさ':'A: INSPECT',6,42,7,selected?gold:chalk);
 const status=m.fault===1?(ja?'まだ から':'EMPTY'):m.fault===2?(ja?'しるしちがい':'TRAIT MISMATCH'):m.fault===3?(ja?'しるしが おなじ':'LABEL USED TWICE'):m.event===5?(ja?'ふだは しようちゅう':'TILE IN USE'):'';
 text(status||((slots.slice(0,m.groups).filter(n=>n>=0).length)+' / '+m.groups),53,42,6,status?rose:jade);
 for(let k=0;k<6;k++){
  const x=3+k*21,used=!!(m.used&(1<<k)),sel=m.token===k&&!selected;
  box(x,51,18,12,sel?panel:plate);if(sel){box(x,51,18,1,gold);box(x,62,18,1,gold);}
  stain(table.pool[k],x+3,53,used?edge:chalk);
  if(used){box(x+2,58,14,2,shadow);box(x+5,59,7,1,edge);}
 }
 if(paused||cut||m.phase){
  box(12,22,104,22,shadow);box(12,22,104,1,edge);box(12,43,104,1,edge);
  text(paused?(ja?'いちじていし':'PAUSE'):cut||m.phase===3?(ja?'じかんぎれ':'TIME'):
      m.phase===1?(ja?'しるしわけ せいこう':'SORTING CLEAR'):(ja?'けんさふだ ぎれ':'NO SLIPS LEFT'),18,28,8,m.phase===1?jade:chalk);
 }
}
