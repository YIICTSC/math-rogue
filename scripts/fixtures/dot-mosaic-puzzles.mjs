// Independent authored test systems and exact row-mask solver; production core contains only clue counts.
export const puzzles=[
  {
    "w": 4,
    "h": 4,
    "clues": [
      0,
      2,
      3,
      1,
      3,
      3,
      1,
      3,
      4
    ]
  },
  {
    "w": 4,
    "h": 4,
    "clues": [
      0,
      1,
      3,
      2,
      1,
      1,
      2,
      1,
      0
    ]
  },
  {
    "w": 5,
    "h": 4,
    "clues": [
      3,
      3,
      4,
      2,
      2,
      2,
      4,
      2,
      2,
      3,
      3,
      1
    ]
  },
  {
    "w": 5,
    "h": 4,
    "clues": [
      2,
      1,
      0,
      1,
      1,
      0,
      0,
      0,
      2,
      0,
      1,
      1
    ]
  },
  {
    "w": 5,
    "h": 4,
    "clues": [
      0,
      2,
      4,
      4,
      1,
      2,
      3,
      4,
      1,
      1,
      2,
      3
    ]
  },
  {
    "w": 5,
    "h": 5,
    "clues": [
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      3,
      3,
      3,
      3,
      4,
      3,
      2,
      3,
      4
    ]
  },
  {
    "w": 5,
    "h": 5,
    "clues": [
      1,
      3,
      4,
      2,
      3,
      4,
      4,
      2,
      2,
      3,
      3,
      1,
      2,
      3,
      2,
      1
    ]
  },
  {
    "w": 5,
    "h": 5,
    "clues": [
      2,
      2,
      2,
      2,
      1,
      0,
      2,
      3,
      1,
      1,
      2,
      1,
      1,
      3,
      3,
      1
    ]
  },
  {
    "w": 4,
    "h": 3,
    "clues": [
      2,
      0,
      1,
      3,
      1,
      0
    ]
  }
];
export function solveCounts(w,h,clues){
 const solutions=[],rows=Array.from({length:1<<w},(_,i)=>i);
 const count=(a,b,x)=>((a>>x)&1)+((a>>(x+1))&1)+((b>>x)&1)+((b>>(x+1))&1);
 function dfs(y,previous,board){
  if(solutions.length>1)return;
  if(y===h){solutions.push(board);return;}
  for(const next of rows){
   if(y>0&&Array.from({length:w-1},(_,x)=>count(previous,next,x)).some((n,x)=>n!==clues[(y-1)*(w-1)+x]))continue;
   dfs(y+1,next,board|(next<<(y*w)));
  }
 }
 dfs(0,0,0);return solutions;
}
export const solutionMasks=puzzles.map(p=>{const a=solveCounts(p.w,p.h,p.clues);if(a.length!==1)throw Error('authored mosaic must be unique');return a[0];});
