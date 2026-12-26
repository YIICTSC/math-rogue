import type {CarryPalette,CarryScene,CarryState} from './carryCore';
const words={
 title:['積み段の運搬小屋','STAIR CARRY','つみだんの こや'],
 subtitle:['木箱で階段を作ろう','BUILD THE STEPS','はこで かいだん'],
 titleKey:['A 開始　B 説明','A START  B GUIDE','A はじめる  B せつめい'],
 guide:['左右：歩く　下：反転','L/R WALK  DOWN TURN','さゆう あるく  した むき'],
 guide2:['A 持つ　B 置く','A LIFT     B DROP','A もつ     B おく'],
 guide3:['上：一段上る','UP: CLIMB ONE STEP','うえ いちだん のぼる'],
 guide4:['二段は箱で足場！','STACK BOXES FOR STEPS','はこで あしば！'],
 select:['運搬小屋を選ぶ','SELECT ROOM','こやを えらぶ'],
 next:['A 次の小屋　B 一覧','A NEXT     B LIST','A つぎ     B えらぶ'],
 start:['A 開始　B 説明','A PLAY     B HELP','A はじめる B せつめい'],
 clear:['運搬完了！','STAIRS CLEAR!','うんぱん クリア！'],
 retry:['A 再挑戦　B 一覧','A RETRY    B LIST','A もういちど B えらぶ'],
 lost:['手数切れ','OUT OF MOVES','てかず ぎれ'],
 timed:['時間切れ','TIME OVER','じかん ぎれ'],
 pause:['休憩中','PAUSED','おやすみ'],
 resume:['A 再開　B 一覧','A RESUME   B LIST','A つづき   B えらぶ'],
 done:['全小屋 完了！','ALL 8 COMPLETE!','ぜんぶ クリア！'],
 short:['出口へ','TO EXIT','でぐちへ'],
 moves:['残','LEFT','のこり'],
 held:['持','LOAD','もつ'],
 room:['小屋','ROOM','こや'],
 record:['最少手数','BEST STEPS','さいしょう てかず'],
 nodata:['未記録','NO RECORD','まだ きろくなし']
} as const;
type Ink={sky:string;back:string;earth:string;brick:string;mortar:string;box:string;edge:string;stripe:string;player:string;face:string;exit:string;text:string;shadow:string};
const mono:Ink={sky:'#191d1c',back:'#313631',earth:'#414740',brick:'#5e6659',mortar:'#90998b',box:'#d5ddca',edge:'#f4f8ed',stripe:'#51594d',player:'#f0f5e7',face:'#292f27',exit:'#f2f8e2',text:'#ecf5e7',shadow:'#151915'};
const color:Ink={sky:'#172842',back:'#203b52',earth:'#35415e',brick:'#576784',mortar:'#8295ae',box:'#e2ac59',edge:'#ffe2a1',stripe:'#86572f',player:'#6fd8b3',face:'#193c45',exit:'#f7e9b0',text:'#e9f6f0',shadow:'#122035'};
export function drawCarry(c:CanvasRenderingContext2D,scene:CarryScene,s:CarryState|undefined,stage:number,open:number,best:number,records:number[],lang:number,palette:CarryPalette,freeze:boolean,cut:boolean,notice:number){
 const p=palette==='pocket'?mono:color,w=(k:keyof typeof words)=>words[k][lang===1?1:lang===2?2:0];
 c.imageSmoothingEnabled=false;c.clearRect(0,0,128,64);
 function f(x:number,y:number,a:number,b:number,col:string){c.fillStyle=col;c.fillRect(x,y,a,b);}
 function txt(t:string,x:number,y:number,col=p.text,px=8,align:CanvasTextAlign='left'){c.textBaseline='top';c.textAlign=align;c.font=px+'px sans-serif';c.fillStyle=col;c.fillText(t,x,y,Math.max(1,align==='center'?126:128-x));}
 function box(x:number,y:number,held=false){f(x+1,y+1,6,6,p.shadow);f(x,y,7,7,p.box);f(x,y,7,1,p.edge);f(x,y,1,7,p.edge);f(x+6,y+1,1,6,p.stripe);f(x+1,y+6,5,1,p.stripe);f(x+2,y+2,3,1,p.stripe);f(x+3,y+3,1,3,p.stripe);if(held)f(x+2,y+4,3,1,p.edge);}
 function brick(x:number,y:number){f(x,y,8,8,p.earth);f(x+1,y+1,6,6,p.brick);f(x,y,8,1,p.mortar);f(x+2,y+4,5,1,p.earth);f(x+(y%16?3:5),y+4,1,3,p.earth);}
 function player(x:number,y:number,dir:number,held:boolean){if(held){box(x,y-8,true);f(x+1,y-1,1,4,p.player);f(x+5,y-1,1,4,p.player);}
  f(x+2,y,4,3,p.player);f(x+(dir>0?5:2),y+1,1,1,p.face);f(x+1,y+3,6,2,p.player);f(x+2,y+5,4,1,p.player);f(x+1,y+6,2,2,p.player);f(x+5,y+6,2,2,p.player);f(x+(dir>0?7:0),y+4,1,1,p.player);
 }
 function door(x:number,y:number){f(x,y+1,8,7,p.shadow);f(x+1,y,6,1,p.exit);f(x,y+2,1,6,p.exit);f(x+7,y+2,1,6,p.exit);f(x+2,y+2,4,1,p.exit);f(x+5,y+4,1,1,p.exit);f(x+1,y+7,6,1,p.exit);}
 f(0,0,128,64,p.sky);
 if(scene==='title'){f(1,1,126,62,p.back);f(2,2,124,60,p.sky);txt(w('title'),64,4,p.text,10,'center');txt(w('subtitle'),64,16,p.text,8,'center');
  for(let x=8;x<112;x+=8)brick(x,46);for(let x=72;x<112;x+=8){brick(x,38);brick(x,30);}box(56,38);box(64,30);player(48,38,1,true);door(96,22);txt(w('titleKey'),64,54,p.text,8,'center');return;}
 if(scene==='guide'){txt(w('guide'),64,3,p.text,8,'center');txt(w('guide2'),64,14,p.text,8,'center');txt(w('guide3'),64,25,p.text,8,'center');txt(w('guide4'),64,36,p.text,8,'center');txt(w('start'),64,52,p.text,8,'center');return;}
 if(scene==='levels'){txt(w('select'),64,2,p.text,9,'center');for(let i=0;i<8;i++){const xx=8+(i%4)*30,yy=16+Math.floor(i/4)*15;f(xx,yy,22,12,i===stage?p.box:p.back);txt(i<open?String(i+1):'·',xx+11,yy+2,i===stage?p.shadow:p.text,8,'center');}
  const r=records[stage];txt(r?w('record')+' '+r:w('nodata'),64,48,p.text,8,'center');txt(w('start'),64,56,p.text,7,'center');return;}
 if(scene==='complete'){txt(w('done'),64,14,p.text,10,'center');txt('BEST '+best,64,32,p.text,8,'center');txt(w('next'),64,48,p.text,8,'center');return;}
 if(!s)return;
 // Draw the exact same discrete tile geometry used by the original core. All
 // permanent columns, removable boxes, overhead rails and standing heights
 // share one coordinate transform; no decorative collision surfaces.
 for(let x=0;x<16;x++){if(x>0&&x<15){for(let y=10;y<56;y+=12){if((x+y)%4===0)f(x*8+4,y,1,1,p.back);}if(x%4===0){f(x*8+1,19,6,10,p.back);f(x*8+3,21,1,7,p.sky);}}
  if(s.beams[x]){f(x*8,8,8,2,p.mortar);f(x*8+1,10,6,1,p.earth);}
  for(let y=7-s.base[x];y<7;y++)brick(x*8,8+y*8);
  for(let k=0;k<s.boxes[x];k++)box(x*8,8+(6-s.base[x]-k)*8);
 }
 door(s.exit*8,8+(6-s.base[s.exit])*8);
 player(s.x*8,8+(6-s.height)*8,s.face,!!s.held);
 if(notice===7)f(s.x*8+3,8+(6-s.height)*8-3,2,2,p.box);
 f(0,0,128,8,p.shadow);txt(stage===8?w('short'):w('room')+' '+(s.level+1),1,0,p.text,7);txt(w('moves')+' '+Math.max(0,s.limit-s.moves),64,0,p.text,7,'center');if(s.held){txt(w('held'),104,0,p.text,7);box(120,0,true);}else txt(s.left>=0?String(Math.ceil(s.left*.12))+'s':'',103,0,p.text,7);
 if(s.phase||freeze||cut){f(7,19,114,27,p.shadow);f(8,20,112,1,p.mortar);f(8,44,112,1,p.mortar);
  txt(cut||s.phase===3?w('timed'):freeze?w('pause'):s.phase===1?w('clear'):w('lost'),64,23,p.text,9,'center');
  txt(stage===8?s.phase===1?'✓':cut||s.phase===3?'…':'×':freeze?w('resume'):s.phase===1?w('next'):w('retry'),64,36,p.edge,8,'center');
 }
}
