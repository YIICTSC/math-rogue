import {sub,shot,type AlbumCore,type AlbumState,type Palette,type Scene} from './albumCore';
const themes={original:['#e1e8b2','#b5c777','#78934b','#283b35','#315c4b','#814d49','#3e6381','#7b693d'],pocket:['#e5e8db','#b5baaa','#858c80','#24302d','#31443e','#4c5550','#5d675e','#67706a']};
type Colors=string[];
const copy={
 title:[['木陰の観察','写真帳'],['FOLIAGE','PHOTO ALBUM'],['こかげの','しゃしんちょう']],
 levels:['観察地','HABITAT','かんさつち'],film:['残','FILM','のこり'],goal:['種類','KINDS','しゅるい'],
 ready:['静かに待つ','STAY STILL','じっと まつ'],moving:['そっとねらう','MOVE CAREFULLY','そっと ねらう'],
 hidden:['木陰','HIDDEN','こかげ'],emerge:['出てくる','EMERGE','でてくる'],bold:['撮影好機','READY','とれるよ'],retreat:['隠れる','RETREAT','かくれる'],
 album:['写真帳','ALBUM','しゃしんちょう'],empty:['写真なし','NO PHOTOS','しゃしん なし'],new:['新','NEW','しん'],win:['観察成功！','ALBUM CLEAR!','かんさつ クリア！'],lose:['フィルム終了','FILM SPENT','フィルムぎれ'],
 timeout:['時間切れ','TIME OVER','じかんぎれ'],clear:['全観察地達成','ALL 8 COMPLETE','ぜんぶ クリア'],pause:['一時停止','PAUSE','おやすみ'],
 start:['A 開く','A START','A はじめる'],select:['A 開始 B 戻る','A START B BACK','A はじめる B もどる'],review:['A 戻る ←→','A BACK LEFT/RIGHT','A もどる ←→'],
 next:['A 次へ B 一覧','A NEXT B LIST','A つぎ B いちらん'],again:['A 再挑戦 B 一覧','A RETRY B LIST','A もういちど B いちらん'],record:['記録','RECORD','きろく']
} as const;
const names=[['若葉の小径','Leaf path','わかばの こみち'],['木漏れ日','Sun flecks','こもれび'],['草の回廊','Grass lane','くさの かいろう'],['蕾の丘','Bud hill','つぼみの おか'],['三つの木立','Three groves','みっつの こだち'],['朝の葉庭','Morning leaves','あさの はにわ'],['風の枝棚','Wind canopy','かぜの えだだな'],['夕葉の庭','Dusk garden','ゆうばの にわ']];
const cl=(n:number,a:number,b:number)=>Math.max(a,Math.min(b,n));
function rect(c:CanvasRenderingContext2D,x:number,y:number,w:number,h:number,color:string){c.fillStyle=color;c.fillRect(x,y,w,h);}
function text(c:CanvasRenderingContext2D,s:string,x:number,y:number,color:string,size=8,align:CanvasTextAlign='left',max=122){c.font='bold '+size+'px monospace';c.fillStyle=color;c.textAlign=align;c.textBaseline='top';c.fillText(s,x,y,max);}
// Soft scenery is drawn behind the subjects only. Foreground occlusion is
// always the native foliage predicate; visual decoration never changes a score.
function backgroundTone(stage:number,x:number,y:number){
 if(x<0||x>=192||y<0||y>=44)return 1;
 const tree=(x+stage*7)%43,canopy=Math.abs(tree-8);
 if(y<6)return (x+stage+y)%7===0?1:0;
 if(y<17&&canopy<=7&&Math.abs(y-10)+canopy<=10)return (x+y)%4===0?0:1;
 if(tree>=7&&tree<=9&&y>=13&&y<=32)return (x+y)%3===0?1:2;
 if(y>=35){if((x+stage*3)%13===0&&y<=39)return 2;return (x+2*y)%11===0?0:1;}
 return y%12===5&&(x+stage)%17===0?2:1;
}
function background(c:CanvasRenderingContext2D,stage:number,fx:number,fy:number,x0:number,y0:number,w:number,h:number,p:Colors){
 rect(c,x0,y0,w,h,p[1]);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const tone=backgroundTone(stage,fx+x,fy+y);if(tone!==1)rect(c,x0+x,y0+y,1,1,p[tone]);}
}
function drawMask(c:CanvasRenderingContext2D,e:AlbumCore,shape:number,sx:number,sy:number,ox:number,oy:number,color:string,scale=1){
 for(let y=0;y<9;y++)for(let x=0;x<9;x++)if(e.photo_mask(shape,x,y))rect(c,ox+(sx+x-4)*scale,oy+(sy+y-4)*scale,scale,scale,color);
}
/** Actual photo crop re-rendered from the exact captured coordinates and original masks. */
function crop(c:CanvasRenderingContext2D,e:AlbumCore,s:AlbumState,index:number,p:Colors,x0:number,y0:number){
 const cx=shot(s,index,'CamX'),cy=shot(s,index,'CamY'),fx=cx-18,fy=cy-12;
 background(c,s.stage,fx,fy,x0,y0,37,25,p);c.save();c.beginPath();c.rect(x0,y0,37,25);c.clip();
 for(let i=0;i<s.count;i++)drawMask(c,e,sub(s,i,'Shape'),shot(s,index,'S'+i+'X'),shot(s,index,'S'+i+'Y'),x0-fx,y0-fy,p[4+i]);
 for(let y=0;y<25;y++)for(let x=0;x<37;x++){const fol=e.photo_foliage(s.stage,x+fx,y+fy);if(fol)rect(c,x0+x,y0+y,1,1,fol===1?((x+fx+y+fy)%3===0?p[2]:p[3]):p[2]);}
 c.restore();c.strokeStyle=p[3];c.strokeRect(x0-.5,y0-.5,38,26);
}
function album(c:CanvasRenderingContext2D,e:AlbumCore,s:AlbumState,l:number,p:Colors,terminal:boolean,cut:boolean){
 rect(c,0,0,128,64,p[0]);const label=cut?copy.timeout[l]:terminal?(s.phase===1?copy.win[l]:s.reason===2?copy.timeout[l]:copy.lose[l]):copy.album[l];
 text(c,label,64,2,p[3],9,'center');
 if(!s.shots){text(c,copy.empty[l],64,26,p[3],9,'center');}
 else{
  const ix=cl(s.reviewIndex,0,s.shots-1);
  crop(c,e,s,ix,p,5,16);
  text(c,(ix+1)+'/'+s.shots,23,44,p[3],8,'center',38);
  for(let i=0;i<s.count;i++){
   const y=15+i*11, q=shot(s,ix,'Q'+i),newBits=shot(s,ix,'NewBits');
   drawMask(c,e,sub(s,i,'Shape'),53,y+4,0,0,p[4+i]);
   text(c,(i+1)+': '+q+'%'+((newBits&(1<<i))?' +':''),61,y,p[3],8,'left',63);
  }
 }
 text(c,copy.goal[l]+' '+s.marks+'/'+s.goal+'   '+copy.film[l]+' '+s.film,64,51,p[3],7,'center');
 if(!cut&&!(terminal&&s.stage===8))text(c,terminal?(s.phase===1?copy.next[l]:copy.again[l]):copy.review[l],64,58,p[3],6,'center');
}
export function drawAlbum(c:CanvasRenderingContext2D,e:AlbumCore,scene:Scene,s:AlbumState|undefined,stage:number,open:number,best:number,record:number,recordShots:number,lang:number,palette:Palette,pause:boolean,cut:boolean){
 const l=lang===1?1:lang===2?2:0,p=themes[palette]??themes.original;c.imageSmoothingEnabled=false;rect(c,0,0,128,64,p[0]);
 if(scene==='title'){
  rect(c,8,7,112,40,p[1]);rect(c,10,9,108,36,p[0]);drawMask(c,e,0,20,27,0,0,p[4],1);drawMask(c,e,1,108,27,0,0,p[5],1);
  const title=copy.title[l];text(c,title[0],64,13,p[3],12,'center',88);text(c,title[1],64,28,p[3],10,'center',88);text(c,copy.record[l]+' '+best,64,46,p[3],7,'center');text(c,copy.start[l],64,55,p[3],8,'center');return;
 }
 if(scene==='levels'){
  text(c,copy.levels[l]+' '+(stage+1)+'/8',64,4,p[3],10,'center');text(c,names[stage][l],64,18,p[3],10,'center');
  for(let i=0;i<8;i++){const x=16+i*12;rect(c,x,32,9,9,i<open?p[2]:p[1]);if(i===stage){c.strokeStyle=p[3];c.strokeRect(x-.5,31.5,10,10);}}
  text(c,copy.record[l]+' '+record+' / '+recordShots,64,44,p[3],7,'center');text(c,copy.select[l],64,55,p[3],7,'center');return;
 }
 if(scene==='complete'){text(c,copy.clear[l],64,20,p[3],12,'center');text(c,copy.record[l]+' '+best,64,38,p[3],9,'center');text(c,copy.start[l],64,54,p[3],8,'center');return;}
 if(!s)return;
 if(s.review||s.phase||cut){album(c,e,s,l,p,!!s.phase,cut);if(pause){rect(c,13,23,102,21,p[3]);text(c,copy.pause[l],64,28,p[0],9,'center');}return;}
 const scroll=cl(s.camX-64,0,64),top=10,fx=s.camX-18-scroll,fy=s.camY-12+top;
 background(c,s.stage,scroll,0,0,top,128,44,p);
 for(let i=0;i<s.count;i++)drawMask(c,e,sub(s,i,'Shape'),sub(s,i,'X'),sub(s,i,'Y'),-scroll,top,p[4+i]);
 for(let y=0;y<44;y++)for(let x=0;x<128;x++){const fol=e.photo_foliage(s.stage,x+scroll,y);if(fol)rect(c,x,top+y,1,1,fol===1?((x+scroll+y)%3===0?p[2]:p[3]):p[2]);}
 const col=s.flash?p[5]:p[3];for(let i=0;i<37;i+=4){rect(c,fx+i,fy,2,1,col);rect(c,fx+i,fy+24,2,1,col);}for(let i=0;i<25;i+=4){rect(c,fx,fy+i,1,2,col);rect(c,fx+36,fy+i,1,2,col);}
 // Center ticks frame the subject without drawing over its mask.
 const cx=s.camX-scroll,cy=s.camY+top;rect(c,cx-8,cy,3,1,col);rect(c,cx+6,cy,3,1,col);rect(c,cx,cy-8,1,3,col);rect(c,cx,cy+6,1,3,col);
 rect(c,0,0,128,10,p[3]);text(c,copy.film[l]+' '+s.film+'/'+s.maxFilm,2,1,p[0],7,'left',47);text(c,copy.goal[l]+' '+s.marks+'/'+s.goal,64,1,p[0],7,'center',48);text(c,s.threshold+'%',126,1,p[0],7,'right',29);
 rect(c,0,54,128,10,p[0]);
 let near=0,dist=999;for(let i=0;i<s.count;i++){const v=Math.abs(s.camX-sub(s,i,'X'))+Math.abs(s.camY-sub(s,i,'Y'));if(v<dist){dist=v;near=i;}}
 const state=sub(s,near,'State'),lab=dist>32?(s.lastMove?copy.moving[l]:copy.ready[l]):[copy.hidden,copy.emerge,copy.bold,copy.retreat][state][l];
 text(c,lab,2,56,p[3],7,'left',78);
 for(let i=0;i<s.count;i++){const q=sub(s,i,'Qual'),x=128-s.count*18+i*18;text(c,(s.markBits&(1<<i)?'+':q+'%'),x,56,p[3],7,'left',17);}
 if(pause){rect(c,13,23,102,21,p[3]);text(c,copy.pause[l],64,28,p[0],9,'center');}
}
