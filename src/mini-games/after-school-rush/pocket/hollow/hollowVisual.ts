import {HOLLOW_H,HOLLOW_W,hollowColumn,type HollowScreen} from './hollowCore';
import {drawLcdKana,lcdKanaWidth} from '../lcdKana';

export type HollowPalette='original'|'pocket';
export type HollowLcdLanguage='en'|'kana';
type Raster=(x:number,y:number,w:number,h:number,shade:string)=>void;

// Quiet shale/lichen Pocket palette. Every contour and dither stays in
// exactly the same location, with a separate lightness step for refuges.
const pocketInk:Readonly<Record<string,string>>={
  '#121212':'#111c1a','#070707':'#080e0d','#f6f6f6':'#f6e9b3',
  '#343434':'#35413c','#222222':'#2a3829','#484848':'#495438','#4b4b4b':'#566357',
  '#d4d4d4':'#d3dfb8','#bababa':'#aeb694','#e0e0e0':'#dbe6c3','#adadad':'#abb484',
  '#9a9a9a':'#a49e88','#6b6b6b':'#74765b','#c7c7c7':'#d8ca8f','#c2c2c2':'#d6c996',
};
const tones={dark:'#121212',shadow:'#070707',paper:'#f6f6f6',roof:'#343434',wall:'#222222',fossil:'#484848'};
const glyphs:Record<string,readonly number[]>={
  '0':[7,5,5,5,7],'1':[2,6,2,2,7],'2':[7,1,7,4,7],'3':[7,1,7,1,7],'4':[5,5,7,1,1],
  '5':[7,4,7,1,7],'6':[7,4,7,5,7],'7':[7,1,1,1,1],'8':[7,5,7,5,7],'9':[7,5,7,1,7],
  A:[2,5,7,5,5],C:[7,4,4,4,7],D:[6,5,5,5,6],E:[7,4,6,4,7],F:[7,4,6,4,4],I:[7,2,2,2,7],
  L:[4,4,4,4,7],O:[7,5,5,5,7],P:[7,5,7,4,4],R:[6,5,6,5,5],S:[7,4,7,1,7],T:[7,2,2,2,2],U:[5,5,5,5,7],Y:[5,5,2,2,2],
};
const ink=(g:CanvasRenderingContext2D,x:number,y:number,w:number,h:number,c:string)=>{
  if(w<=0||h<=0||x>=HOLLOW_W||y>=HOLLOW_H||x+w<=0||y+h<=0)return;
  g.fillStyle=c;g.fillRect(x,y,w,h);
};
const measure=(s:string,k=1)=>(s.length*4-1)*k;
function letters(plot:Raster,text:string,x:number,y:number,k=1,c=tones.paper){
  for(const [i,letter] of [...text].entries()){
    const rows=glyphs[letter];if(!rows)continue;
    rows.forEach((row,yy)=>{
      for(let xx=0;xx<3;xx++)if(row&(4>>xx))plot(x+(i*4+xx)*k,y+yy*k,k,k,c);
    });
  }
}
// New tiny Bioclub Mentor sprite from the authorized Learning Rogue reference.
// The ponytail, parka, and satchel have distinct silhouettes, even in grayscale.
const poses=[
  ['..hhh...','.HHhHF..','HhHHFF..','.SSjTc..','SSjCCF..','.ScCCc..','..c.BB..','.BB..B..'],
  ['..hhh...','.HHhHF..','HhHHFF..','.SSjTc..','SSjCCF..','.ScCCc..','..BcBB..','..B.....'],
  ['..hhh...','.HHhHF..','HhHHFF..','.SSjTc..','SSjCCF..','.Sccc...','...BBc..','...B.B..'],
] as const;
const spriteInk:Record<string,string>={
  h:'#bababa',H:'#777777',F:'#f4f4f4',S:'#9f9f9f',j:'#d3d3d3',
  T:'#fbfbfb',c:'#818181',C:'#c6c6c6',B:'#e5e5e5',
};
const pocketScout:Readonly<Record<string,string>>={
  h:'#cbab83',H:'#79544c',F:'#fde4b6',S:'#ba9569',j:'#d5b778',
  T:'#f3dd9b',c:'#697852',C:'#a6b786',B:'#dccc9d',
};
function traveler(plot:Raster,s:HollowScreen,palette:HollowPalette){
  const frame=poses[s.stride===0?0:(s.stride>>1)%2+1];
  for(const outline of [true,false]){
    for(const [j,row] of frame.entries())for(const [i,key] of [...row].entries()){
      const color=(palette==='pocket'?pocketScout:spriteInk)[key];if(!color)continue;
      const x=s.x+(s.right?i:row.length-1-i),y=s.y+j;
      if(outline){plot(x-1,y,3,1,tones.shadow);plot(x,y-1,1,3,tones.shadow);}
      else plot(x,y,1,1,color);
    }
  }
}
const clip=(value:number)=>Math.max(0,Math.min(HOLLOW_H,value));
export function renderHollow(g:CanvasRenderingContext2D,s:HollowScreen,override?:'PAUSE'|'CLEAR',palette:HollowPalette='original',language:HollowLcdLanguage='en'){
  const plot:Raster=palette==='pocket'
    ?(x,y,w,h,color)=>ink(g,x,y,w,h,pocketInk[color]??color)
    :(x,y,w,h,color)=>ink(g,x,y,w,h,color);
  plot(0,0,HOLLOW_W,HOLLOW_H,tones.dark);
  const cols=s.columns.map(hollowColumn);
  for(let x=0;x<HOLLOW_W;x++){
    const c=cols[x];if(!c)continue;
    const prev=cols[x-1]??c,next=cols[x+1]??c,top=clip(c.top),bottom=clip(c.bottom);
    plot(x,0,1,top,tones.roof);plot(x,bottom,1,HOLLOW_H-bottom,tones.wall);
    // Existing cave geometry determines every boundary. Patterns and lights are original.
    for(let y=1;y<top-1;y++){
      if((x+2*y)%9===0&&((x>>2)+y)%2===0)plot(x,y,1,1,'#4b4b4b');
    }
    for(let y=bottom+1;y<HOLLOW_H;y++){
      if((x+2*y)%7===0&&(y%3)!==1)plot(x,y,1,1,tones.fossil);
    }
    const lip=Math.max(1,top-Math.min(clip(prev.top),clip(next.top))+1);
    const sill=Math.max(1,Math.max(clip(prev.bottom),clip(next.bottom))-bottom+1);
    plot(x,Math.max(0,top-lip),1,Math.min(lip,top),c.refuge?'#d4d4d4':'#bababa');
    plot(x,bottom,1,Math.min(sill,HOLLOW_H-bottom),c.refuge?'#e0e0e0':'#adadad');
    if(c.debris>=top&&c.debris<bottom)plot(x,c.debris,1,1,'#9a9a9a');
    // Dark fossil pores below the path, never bright enough to obscure a traveler.
    if((x%23===8||x%23===9)&&bottom<54)plot(x,bottom+7,1,2,'#6b6b6b');
  }
  if(s.phase!==3)traveler(plot,s,palette);
  const score=String(s.score).slice(-5), cycle=String(s.cycle).slice(-5);
  if(language==='kana'){
    const kana=(word:string,x:number,y:number,color:string=tones.paper,scale=1)=>
      drawLcdKana(g,word,x,y,palette==='pocket'?(pocketInk[color]??color):color,scale);
    const scoreLabel='スコア',cycleLabel='サイクル';
    const left=Math.max(lcdKanaWidth(scoreLabel),measure(score,2)),right=Math.max(lcdKanaWidth(cycleLabel),measure(cycle,2));
    plot(0,0,left+4,18,tones.shadow);plot(HOLLOW_W-right-4,0,right+4,18,tones.shadow);
    kana(scoreLabel,2,1,'#c7c7c7');letters(plot,score,2,8,2);
    kana(cycleLabel,HOLLOW_W-2-lcdKanaWidth(cycleLabel),1,'#c7c7c7');
    letters(plot,cycle,HOLLOW_W-2-measure(cycle,2),8,2);
    if(s.phase===1&&s.pressure>960){
      const notice='しまる', w=lcdKanaWidth(notice), x=(HOLLOW_W-w)>>1;
      plot(x-2,0,w+4,9,tones.shadow);kana(notice,x,1);
    }
    const badge=override==='PAUSE'?'いちじていし':override==='CLEAR'?'クリア'
      :s.phase===0?'よーい':s.phase===2?'おしまい':s.phase===3?'さいちょうせん':'';
    if(badge){
      const w=lcdKanaWidth(badge,2),x=(HOLLOW_W-w)>>1,y=23;
      plot(x-3,y-2,w+6,18,tones.shadow);plot(x-3,y-2,w+6,1,'#c2c2c2');
      plot(x-3,y+15,w+6,1,'#c2c2c2');kana(badge,x,y,tones.paper,2);
    }
    return;
  }
  const left=Math.max(measure('SCORE'),measure(score,2)),right=Math.max(measure('CYCLE'),measure(cycle,2));
  plot(0,0,left+4,18,tones.shadow);plot(HOLLOW_W-right-4,0,right+4,18,tones.shadow);
  letters(plot,'SCORE',2,1,1,'#c7c7c7');letters(plot,score,2,7,2);
  letters(plot,'CYCLE',HOLLOW_W-2-measure('CYCLE'),1,1,'#c7c7c7');
  letters(plot,cycle,HOLLOW_W-2-measure(cycle,2),7,2);
  if(s.phase===1&&s.pressure>960){
    // A quiet, non-flashing pressure cue. Closing cadence itself is never altered.
    plot(56,1,16,7,tones.shadow);letters(plot,'SEAL',56,2);
  }
  const badge=override??(s.phase===0?'READY':s.phase===2?'FALL':s.phase===3?'RETRY':'');
  if(badge){
    const w=measure(badge,2), x=(HOLLOW_W-w)>>1,y=override==='PAUSE'?24:11;
    plot(x-3,y-2,w+6,14,tones.shadow);plot(x-3,y-2,w+6,1,'#c2c2c2');plot(x-3,y+11,w+6,1,'#c2c2c2');
    letters(plot,badge,x,y,2);
  }
}
