import {lexicon} from './lexicon';
import type {LewordView} from './lewordCore';
export type Palette='original'|'pocket';
export type LewordScene='title'|'levels'|'field'|'complete';
type Props={scene:LewordScene;stage:number;open:number;best:number;cleared:number;view?:LewordView;lang:number;palette:Palette;pause:boolean};
const local=(a:readonly string[],l:number)=>a[Math.min(2,l)]??a[0];
export function drawLeword(ctx:CanvasRenderingContext2D,v:Props){
 const pocket=v.palette==='pocket',bg=pocket?'#152b2c':'#172316',paper=pocket?'#d2e5bd':'#d8e2b0',line=pocket?'#557b78':'#56734b',fill=pocket?'#a4e3a4':'#c3e296',wrong=pocket?'#efce83':'#f7de9c',dim=pocket?'#83938d':'#75876b';
 const box=(x:number,y:number,w:number,h:number,c:string)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h)};
 const text=(s:string,x:number,y:number,n=8,c=paper,align:CanvasTextAlign='left')=>{ctx.fillStyle=c;ctx.font=n+'px "Noto Sans CJK JP", monospace';ctx.textAlign=align;ctx.textBaseline='top';ctx.fillText(s,x,y)};
 const frame=(x:number,y:number,w:number,h:number,c=line)=>{ctx.strokeStyle=c;ctx.strokeRect(x+.5,y+.5,w-1,h-1)};
 const glyph=(n:number)=>n>0?String.fromCodePoint(n):'';
 box(0,0,128,64,bg);ctx.imageSmoothingEnabled=false;const l=v.lang,theme=lexicon[Math.max(0,Math.min(8,v.stage))];
 if(v.scene==='title'){frame(2,2,124,60,fill);text('LeWord',64,6,15,fill,'center');text(local(['ことばの観測室','VOCABULARY LAB','ことばの かんそくしつ'],l),64,29,9,paper,'center');
  for(let i=0;i<5;i++){frame(37+i*11,42,10,11,i===2?fill:line);if(i===2)box(38+i*11,43,8,9,fill);if(i===1)box(38+i*11,49,8,2,wrong);}
  text(local(['A：課題へ','A: SELECT','A：かだいへ'],l),64,55,7,paper,'center');return;}
 if(v.scene==='levels'){text(local(['ことばの課題','WORD BANKS','ことばの かだい'],l),4,2,9,fill);for(let i=0;i<8;i++){const x=4+(i%4)*30,y=15+(i>>2)*17;const allowed=i<v.open;frame(x,y,28,15,i===v.stage?fill:line);if(i===v.stage)box(x+1,y+1,26,13,line);text(allowed?String(i+1).padStart(2,'0'):'--',x+4,y+2,9,allowed?paper:dim);if(v.cleared&(1<<i))text('✓',x+17,y+3,9,fill);}
  text(local(theme.theme,l),64,50,9,paper,'center');text('A   B',64,59,5,paper,'center');return;}
 if(v.scene==='complete'){text(local(['全課題達成！','ALL BANKS CLEAR','ぜんぶ クリア！'],l),64,18,12,fill,'center');text('BEST '+v.best,64,35,9,paper,'center');return;}
 if(!v.view){text('…',64,24,16);return;}
 const {state:s,keys,current,history,marks}=v.view,english=s.english===1;
 const words=english?theme.en:theme.ja;
 if(s.help){text(local(['ことば候補','WORD BANK','ことば こうほ'],l),3,2,9,fill);text(local(theme.theme,l),125,2,8,paper,'right');
  for(let i=0;i<6;i++){const x=3+(i%2)*63,y=14+(i>>1)*13;frame(x,y,60,12);text(words[i],x+30,y+2,8,paper,'center');}
  text(local(['A/Bで閉じる','A/B: CLOSE','A/Bで とじる'],l),64,55,7,paper,'center');return;}
 text(local(theme.theme,l),2,0,8,fill);text((s.turn)+'/'+s.limit,65,0,7,paper,'right');
 for(let row=0;row<s.limit;row++){
  for(let col=0;col<5;col++){const x=2+col*12,y=9+row*9;
   const done=row<s.turn,live=row===s.turn&&s.phase===0;
   if(done){const f=marks[row*5+col];box(x,y,11,8,f===2?fill:f===1?wrong:dim);
    // Placement and shape encode marks as well as color.
    if(f===1)box(x,y,2,8,bg);else if(f===0)box(x+2,y+6,7,1,bg);
    text(glyph(history[row*5+col]),x+6,y,7,bg,'center');
   }else{frame(x,y,11,8,live?paper:line);if(live&&current[col])text(glyph(current[col]),x+6,y,7,paper,'center');}
  }
 }
 text(local(['かな字盤','LETTER KEYS','かな ぶんじ'],english?1:l),68,0,7,paper);
 for(let n=0;n<keys.length;n++){const x=67+n%6*10,y=10+Math.floor(n/6)*10;frame(x,y,10,10,n===s.cursor?fill:line);if(n===s.cursor)box(x+1,y+1,8,8,fill);text(glyph(keys[n]),x+5,y+1,7,n===s.cursor?bg:paper,'center');}
 if(s.invalid)text(local(['候補外','NOT IN BANK','こうほがい'],l),96,52,8,wrong,'center');
 else if(!s.phase)text(s.len===5?local(['A提出','A: OK','A おくる'],l):'A +  B -',96,52,7,paper,'center');
 if(s.phase){box(64,7,63,53,bg);frame(64,7,63,53,s.phase===1?fill:wrong);
  text(s.phase===1?local(['正解！','CLEAR!','せいかい！'],l):s.phase===2?local(['残り0','NO TRIES','あと 0'],l):local(['時間切れ','TIME UP','じかんぎれ'],l),96,12,9,s.phase===1?fill:wrong,'center');
  if(s.answer>=0){text(words[s.answer],96,29,8,paper,'center');if(s.phase===1)text('+'+s.score,96,43,9,fill,'center');}
 }
 if(v.pause){box(21,22,86,20,bg);frame(21,22,86,20,fill);text(local(['一時停止','PAUSED','いちじていし'],l),64,27,9,paper,'center');}
}
