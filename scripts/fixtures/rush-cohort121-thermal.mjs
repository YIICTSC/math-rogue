export const W=7,H=5;
export const TRIAL=['......T','..V..V.','So.V...','...V...','.....VT'].join('');
export const BOARDS=[
 ['....V.T','..V....','So.V.V.','.##....','....V.T'],
 ['...#..T','..V#V..','So.....','.#V..#.','.#....T'],
 ['..V...T','.#...V.','SoV#...','....V..','..V...T'],
 ['.....VT','..#V...','So...#.','..V#...','....V.T'],
 ['....#.T','..V...V','So.V#..','.#...V.','..V...T'],
 ['..#...T','..V.V..','So..#..','.V#....','..V.V.T'],
 ['..V.V.T','.#..#..','SoV....','.#..V#.','...V..T'],
 ['...V..T','.#...#.','SoV.V..','..#..V.','....V.T'],
].map(a=>a.join(''));
export const MASK={ArrowLeft:1,ArrowRight:2,ArrowUp:4,ArrowDown:8,z:16,x:32};
const pos=(x,y)=>y*W+x;
const X=i=>i%W,Y=i=>i/W|0;
const start=pos(0,2),clue=pos(1,2);
const neigh=(i,j)=>Math.abs(X(i)-X(j))<=1&&Math.abs(Y(i)-Y(j))<=1&&i!==j;
export function movement(from,to){
 const a=[];
 for(let x=X(from),k=x>X(to)?-1:1;x!==X(to);x+=k)a.push(k<0?'ArrowLeft':'ArrowRight');
 for(let y=Y(from),k=y>Y(to)?-1:1;y!==Y(to);y+=k)a.push(k<0?'ArrowUp':'ArrowDown');
 return a;
}
function route(board,goal,skip=-1){
 const launched=new Map([[start,-1]]),queue=[start];
 for(let h=0;h<queue.length&&!launched.has(goal);h++){
  const i=queue[h],x=X(i),y=Y(i);
  for(const [dx,dy] of [[1,0],[0,1],[0,-1],[-1,0]]){
   const tx=x+dx,ty=y+dy,p=pos(tx,ty);if(tx<0||tx>=W||ty<0||ty>=H||p===skip||launched.has(p)||'V#'.includes(board[p]))continue;
   queue.push(p);launched.set(p,i);
  }
 }
 if(!launched.has(goal))throw Error('No physical path for this board');
 const tiles=[];for(let p=goal;p!==start;p=launched.get(p))tiles.unshift(p);
 return tiles;
}
export function thermalTape(stage=-1,kind='solve'){
 const board=stage<0?TRIAL:BOARDS[stage];
 const goals=[...board].flatMap((v,i)=>v==='T'?[i]:[]);
 const hot=[...board].flatMap((v,i)=>v==='V'?[i]:[]);
 if(!board||board.length!==35||goals.length!==2)throw Error('Bad board');
 let current=clue;
 const inputs=[],move=(i)=>{inputs.push(...movement(current,i));current=i;};
 const op=(i,k)=>{move(i);inputs.push(k);};
 const markNear=()=>{for(const i of hot.filter(i=>neigh(i,clue)))op(i,'x');};
 if(kind==='disconnected'){for(const i of goals)op(i,'z');return inputs;}
 if(kind==='twoHeat'){op(hot[0],'z');op(hot[1],'z');return inputs;}
 if(kind==='wrongMatchedCount'){op(pos(1,1),'x');op(clue,'z');return inputs;}
 if(kind==='clueMismatch'){op(clue,'z');return inputs;}
 if(kind==='survey'||kind==='solve'){markNear();op(clue,'z');if(kind==='survey')return inputs;}
 if(kind==='connectWithoutSweep'||kind==='lateSweep'){
  // Leave one safe neighbor unscanned so connectivity alone does not cheat
  // the explicit calibrated sweep requirement. Late sweep starts at second goal.
  if(kind==='lateSweep')current=goals[1];
  else {
   for(const i of new Set(goals.flatMap(g=>route(board,g,pos(0,1)))))if(board[i]!=='o')op(i,'z');
   move(goals[1]);return inputs;
  }
  markNear();op(clue,'z');return inputs;
 }
 const done=new Set([start,clue,...(kind==='solve'?[...board].flatMap((v,i)=>v==='.'&&neigh(i,clue)?[i]:[]):[])]);
 for(const i of new Set(goals.flatMap(g=>route(board,g))))if(!done.has(i))op(i,'z');
 return inputs;
}
export function thermalDriver({hit,advance,read}){
 const go=async tape=>{for(const key of tape){await hit(key);await advance(62);}};
 return {go,tape:(stage=-1,kind='solve')=>go(thermalTape(stage,kind)),read};
}
export const thermalThumbRecipe={
 id:'lab/pocket-thermal-specimen-trail',shell:'.thermal-specimen-trail',ready:{attr:'data-thermal-scene',equals:'field'},
 phase:{attr:'data-thermal-phase',values:['0']},witness:{attr:'data-thermal-calibration',min:1},
 input:thermalTape(-1,'survey').map(key=>({keys:[key],ms:62,after:36})),
 evidence:'A real flag matches the displayed heat count; the safe connected survey glows while both destination beacons remain live.',
};
