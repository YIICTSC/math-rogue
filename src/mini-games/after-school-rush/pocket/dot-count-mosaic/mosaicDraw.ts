import type {MosaicPalette,MosaicScene,MosaicState} from './mosaicCore';
const labels={
 title:['点紋の近傍推理','DOT-COUNT MOSAIC','てんもんの きんぼうすいり'],
 objective:['四隅の数を合わせる','MATCH CORNER COUNTS','よすみの かずを あわせる'],
 level:['工房の盤','STUDIO BOARD','こうぼうの ばん'],
 clear:['完成！','COMPLETE!','できた！'],
 fail:['確認回数を使い切った','NO CHECKS LEFT','かくにん おわり'],
 check:['確認','CHECK','かくにん'],
 match:['一致','MATCH','いっち'],
 score:['得点','SCORE','てん'],
 time:['時間切れ','TIME OVER','じかんぎれ'],
 pause:['一時停止','PAUSED','おやすみ'],
 next:['A 次へ  B 一覧','A NEXT  B LIST','A つぎへ  B えらぶ'],
 retry:['A 再挑戦  B 一覧','A RETRY  B LIST','A もういちど  B えらぶ'],
 all:['全８盤完成！','ALL 8 COMPLETE!','8ばん ぜんぶ できた！'],
 almost:['まだ合わない','NOT YET','まだ ちがう'],
 start:['A はじめる','A START','A はじめる'],
 choose:['A 開始  B 戻る','A PLAY  B BACK','A はじめる  B もどる'],
 toggleA:['A 点','A DOT','A てん'],toggleB:['B 確認','B CHECK','B かくにん'],
} as const;
const glyph=['111101101101111','010110010010111','111001111100111','111001111001111','101101111001001','111100111001111','111100111101111','111001001001001','111101111101111','111101111001111'];
const colors=(pal:MosaicPalette)=>pal==='pocket'?{bg:'#101d2a',grid:'#557286',ink:'#eef9db',dim:'#a9c2c6',dot:'#ffd266',match:'#99dfbf',cursor:'#ff925f',bad:'#ff9eaa',panel:'#203b4c'}:{bg:'#162321',grid:'#557061',ink:'#e5f1d7',dim:'#aabca7',dot:'#e5f1d7',match:'#becfb3',cursor:'#f7fff2',bad:'#b8c8b1',panel:'#253a31'};
export function drawMosaic(g:CanvasRenderingContext2D,scene:MosaicScene,q:MosaicState|undefined,stage:number,open:number,best:number,lang:number,palette:MosaicPalette,pause:boolean,cut:boolean){
 const c=colors(palette),t=(k:keyof typeof labels)=>labels[k][lang]??labels[k][0];
 g.imageSmoothingEnabled=false;g.fillStyle=c.bg;g.fillRect(0,0,128,64);g.textBaseline='top';g.textAlign='left';g.font='8px "Noto Sans CJK JP", sans-serif';
 const text=(s:string,x:number,y:number,ink=c.ink)=>{g.fillStyle=ink;g.fillText(s,x,y);};
 const fill=(x:number,y:number,w:number,h:number,ink:string)=>{g.fillStyle=ink;g.fillRect(x,y,w,h);};
 const digit=(n:number,x:number,y:number,ink:string)=>{const bits=glyph[n];if(!bits)return;for(let i=0;i<15;i++)if(bits[i]==='1')fill(x+i%3,y+Math.floor(i/3),1,1,ink);};
 const outline=(x:number,y:number,w:number,h:number,ink:string)=>{fill(x,y,w,1,ink);fill(x,y+h-1,w,1,ink);fill(x,y,1,h,ink);fill(x+w-1,y,1,h,ink);};
 const dot=(x:number,y:number,on:boolean)=>{if(on){fill(x-2,y-1,5,3,c.dot);fill(x-1,y-2,3,5,c.dot);}else{fill(x-1,y,3,1,c.dim);fill(x,y-1,1,3,c.dim);}};
 if(scene==='title'){
  text(t('title'),4,3);fill(3,13,122,1,c.grid);
  for(let y=0;y<3;y++)for(let x=0;x<4;x++)dot(9+x*14,20+y*10,(x+y*2)%3===0);
  for(let y=0;y<2;y++)for(let x=0;x<3;x++){outline(11+x*14,21+y*10,11,9,c.grid);digit((x+y)%4,15+x*14,23+y*10,c.match);}
  text(t('objective'),4,51);text(t('start'),78,21);text('BEST',80,34,c.dim);text(String(best),80,44);
  return;
 }
 if(scene==='levels'){
  text(t('level'),4,2);
  for(let i=0;i<8;i++){const x=5+(i%4)*30,y=16+Math.floor(i/4)*16;outline(x,y,26,13,i===stage?c.cursor:c.grid);digit(i+1,x+5,y+4,i<open?c.ink:c.dim);if(i<open)fill(x+16,y+5,4,4,c.match);else fill(x+16,y+6,4,2,c.dim);}
  text(t('choose'),4,53);return;
 }
 if(scene==='complete'){text(t('all'),7,13);text(t('score')+' '+best,7,30);text(t('next'),7,47);return;}
 if(!q)return;
 const dx=Math.min(22,Math.floor(65/(q.width-1))),dy=Math.min(23,Math.floor(48/(q.height-1))),x0=6,y0=6;
 for(let y=0;y<q.height-1;y++)for(let x=0;x<q.width-1;x++){
  const i=y*(q.width-1)+x,X=x0+x*dx,Y=y0+y*dy,ok=q.counts[i]===q.clues[i];
  outline(X+2,Y+2,dx-3,dy-3,c.grid);
  const cx=X+Math.floor(dx/2)-1,cy=Y+Math.floor(dy/2)-3;
  digit(q.clues[i],cx,cy,ok?c.match:c.ink);
  if(ok)fill(cx-1,cy+6,5,1,c.match);
  else if(q.feedback===1){fill(cx-2,cy+6,1,1,c.bad);fill(cx+4,cy+6,1,1,c.bad);}
 }
 for(let y=0;y<q.height;y++)for(let x=0;x<q.width;x++){const i=y*q.width+x;dot(x0+x*dx,y0+y*dy,!!(q.board&(1<<i)));}
 const cx=x0+(q.cursor%q.width)*dx,cy=y0+Math.floor(q.cursor/q.width)*dy;
 for(const [a,b] of [[-4,-4],[2,-4],[-4,2],[2,2]]){fill(cx+a,cy+b,3,1,c.cursor);fill(cx+a+(a===2?2:0),cy+b,1,3,c.cursor);}
 fill(77,0,51,64,c.panel);fill(77,0,1,64,c.grid);
 text(t('match'),81,3,c.dim);text(q.satisfied+'/'+q.total,81,12);
 text(t('check'),81,25,c.dim);for(let i=0;i<3;i++){outline(82+i*12,35,8,7,c.ink);if(i<q.remaining)fill(84+i*12,37,4,3,c.dot);else{fill(84+i*12,37,4,1,c.bad);fill(84+i*12,39,4,1,c.bad);}}
 text(t('toggleA'),81,47);text(t('toggleB'),81,55);
 if(q.feedback===1&&q.phase===0)fill(121,13,4,4,c.bad);
 if(q.phase||pause||cut){
  fill(4,17,120,31,c.panel);outline(4,17,120,31,c.cursor);
  text(cut?t('time'):pause?t('pause'):q.phase===1?t('clear'):t('fail'),9,21);
  if(q.phase===1)text(t('score')+' '+q.score,9,31);
  if(!q.trial&&!cut)text(pause?'A / B':q.phase===1?t('next'):t('retry'),9,40);
 }
}
