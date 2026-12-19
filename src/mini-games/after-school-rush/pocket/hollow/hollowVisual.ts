import {HOLLOW_H,HOLLOW_W,hollowColumn,type HollowScreen} from './hollowCore';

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
function letters(g:CanvasRenderingContext2D,text:string,x:number,y:number,k=1,c=tones.paper){
  for(const [i,letter] of [...text].entries()){
    const rows=glyphs[letter];if(!rows)continue;
    rows.forEach((row,yy)=>{
      for(let xx=0;xx<3;xx++)if(row&(4>>xx))ink(g,x+(i*4+xx)*k,y+yy*k,k,k,c);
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
function traveler(g:CanvasRenderingContext2D,s:HollowScreen){
  const frame=poses[s.stride===0?0:(s.stride>>1)%2+1];
  for(const outline of [true,false]){
    for(const [j,row] of frame.entries())for(const [i,key] of [...row].entries()){
      const color=spriteInk[key];if(!color)continue;
      const x=s.x+(s.right?i:row.length-1-i),y=s.y+j;
      if(outline){ink(g,x-1,y,3,1,tones.shadow);ink(g,x,y-1,1,3,tones.shadow);}
      else ink(g,x,y,1,1,color);
    }
  }
}
const clip=(value:number)=>Math.max(0,Math.min(HOLLOW_H,value));
export function renderHollow(g:CanvasRenderingContext2D,s:HollowScreen,override?:'PAUSE'|'CLEAR'){
  ink(g,0,0,HOLLOW_W,HOLLOW_H,tones.dark);
  const cols=s.columns.map(hollowColumn);
  for(let x=0;x<HOLLOW_W;x++){
    const c=cols[x];if(!c)continue;
    const prev=cols[x-1]??c,next=cols[x+1]??c,top=clip(c.top),bottom=clip(c.bottom);
    ink(g,x,0,1,top,tones.roof);ink(g,x,bottom,1,HOLLOW_H-bottom,tones.wall);
    // Existing cave geometry determines every boundary. Patterns and lights are original.
    for(let y=1;y<top-1;y++){
      if((x+2*y)%9===0&&((x>>2)+y)%2===0)ink(g,x,y,1,1,'#4b4b4b');
    }
    for(let y=bottom+1;y<HOLLOW_H;y++){
      if((x+2*y)%7===0&&(y%3)!==1)ink(g,x,y,1,1,tones.fossil);
    }
    const lip=Math.max(1,top-Math.min(clip(prev.top),clip(next.top))+1);
    const sill=Math.max(1,Math.max(clip(prev.bottom),clip(next.bottom))-bottom+1);
    ink(g,x,Math.max(0,top-lip),1,Math.min(lip,top),c.refuge?'#d4d4d4':'#bababa');
    ink(g,x,bottom,1,Math.min(sill,HOLLOW_H-bottom),c.refuge?'#e0e0e0':'#adadad');
    if(c.debris>=top&&c.debris<bottom)ink(g,x,c.debris,1,1,'#9a9a9a');
    // Dark fossil pores below the path, never bright enough to obscure a traveler.
    if((x%23===8||x%23===9)&&bottom<54)ink(g,x,bottom+7,1,2,'#6b6b6b');
  }
  if(s.phase!==3)traveler(g,s);
  const score=String(s.score).slice(-5), cycle=String(s.cycle).slice(-5);
  const left=Math.max(measure('SCORE'),measure(score,2)),right=Math.max(measure('CYCLE'),measure(cycle,2));
  ink(g,0,0,left+4,18,tones.shadow);ink(g,HOLLOW_W-right-4,0,right+4,18,tones.shadow);
  letters(g,'SCORE',2,1,1,'#c7c7c7');letters(g,score,2,7,2);
  letters(g,'CYCLE',HOLLOW_W-2-measure('CYCLE'),1,1,'#c7c7c7');
  letters(g,cycle,HOLLOW_W-2-measure(cycle,2),7,2);
  if(s.phase===1&&s.pressure>960){
    // A quiet, non-flashing pressure cue. Closing cadence itself is never altered.
    ink(g,56,1,16,7,tones.shadow);letters(g,'SEAL',56,2);
  }
  const badge=override??(s.phase===0?'READY':s.phase===2?'FALL':s.phase===3?'RETRY':'');
  if(badge){
    const w=measure(badge,2), x=(HOLLOW_W-w)>>1,y=override==='PAUSE'?24:11;
    ink(g,x-3,y-2,w+6,14,tones.shadow);ink(g,x-3,y-2,w+6,1,'#c2c2c2');ink(g,x-3,y+11,w+6,1,'#c2c2c2');
    letters(g,badge,x,y,2);
  }
}
