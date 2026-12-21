export const ridgeMaps=[{"kana":"ひなたの かいだん","en":"Sunledge Steps","rows":["0112#2","011223","0#0112"],"start":[0,12],"goal":[10,16],"fuel":[9,9],"rope":4,"plan":[32,4,16,2,16,32,2,16,2,16,2,16,8,16,2,16,32,2,16,2,16,8,16,2,16],"stats":{"pos":[10,16],"fuel":[2,1],"high":4,"distmax":4}},{"kana":"かぜの わたり","en":"Windward Pass","rows":["#22110","233210","221#00"],"start":[11,17],"goal":[7,13],"fuel":[9,9],"rope":4,"plan":[32,1,16,4,16,32,4,16,1,16,1,16,1,16,32,1,16,1,16,1,16,8,16,32,1,16,8,16],"stats":{"pos":[7,13],"fuel":[0,0],"high":6,"distmax":4}},{"kana":"ふたつの さか","en":"Twin Slopes","rows":["012210","0##210","011211"],"start":[12,6],"goal":[3,9],"fuel":[10,10],"rope":5,"plan":[2,16,2,16,32,8,16,2,16,32,2,16,4,16,4,16,32,2,16,2,16,4,16],"stats":{"pos":[3,9],"fuel":[3,3],"high":4,"distmax":5}},{"kana":"あさつゆの こみち","en":"Dewbank Path","rows":["023331","0#2220","011110"],"start":[6,12],"goal":[9,15],"fuel":[8,10],"rope":4,"plan":[32,2,16,32,8,16,32,2,16,2,16,32,2,16,2,16,4,16,2,16],"stats":{"pos":[9,15],"fuel":[1,6],"high":3,"distmax":4}},{"kana":"かすみの たに","en":"Misty Divide","rows":["012#32","001232","0#0221"],"start":[0,6],"goal":[9,16],"fuel":[10,11],"rope":4,"plan":[32,2,16,32,2,16,2,16,8,16,2,16,32,2,16,8,16,2,16,2,16],"stats":{"pos":[9,16],"fuel":[3,3],"high":5,"distmax":4}},{"kana":"こぐれの いわだな","en":"Amber Rock Shelf","rows":["1110#0","223210","221110"],"start":[17,11],"goal":[8,2],"fuel":[11,10],"rope":4,"plan":[1,16,32,1,16,1,16,4,16,1,16,32,1,16,1,16,4,16],"stats":{"pos":[8,2],"fuel":[4,3],"high":5,"distmax":4}},{"kana":"ほしの とうげ","en":"Star Ridge","rows":["0#2210","111#21","123320"],"start":[12,6],"goal":[10,4],"fuel":[12,12],"rope":5,"plan":[32,2,16,32,2,16,2,16,2,16,2,16,4,16,32,2,16,4,16,2,16,2,16],"stats":{"pos":[10,4],"fuel":[5,6],"high":3,"distmax":5}},{"kana":"よあけの ふたみ","en":"Dawn Twin View","rows":["012310","122#21","133221"],"start":[0,6],"goal":[10,4],"fuel":[12,13],"rope":5,"plan":[32,2,16,32,2,16,2,16,2,16,2,16,8,16,32,2,16,4,16,2,16,2,16],"stats":{"pos":[10,4],"fuel":[3,6],"high":6,"distmax":5}},{"kana":"はじめの とうげ","en":"Practice Ridge","rows":["012#21","012212","0#1101"],"start":[6,12],"goal":[9,15],"fuel":[6,7],"rope":4,"plan":[2,16,32,4,16,32,2,16,32,2,16,32,2,16,32,2,16,8,16,2,16],"stats":{"pos":[9,15],"fuel":[1,0],"high":4,"distmax":4}}];
export const ridgeFields=["phase","tick","p0","p1","fuel0","fuel1","lead","preview","cost","reason","span","nextspan","max","stage","goal0","goal1","score","left","steps","serial","evt","swaps","loss"];
const keys={1:[-1,0],2:[1,0],4:[0,-1],8:[0,1]};
function len(board,a,b){
 return Math.abs(a%6-b%6)+Math.abs(Math.floor(a/6)-Math.floor(b/6))+Math.abs(+board[a]- +board[b]);
}
export function ropeState(stage,host){
 const r=ridgeMaps[stage],board=r.rows.join('');
 const span=len(board,...r.start);
 return {phase:0,tick:0,p0:r.start[0],p1:r.start[1],fuel0:r.fuel[0],fuel1:r.fuel[1],lead:0,preview:-1,cost:0,reason:0,span,nextspan:span,max:r.rope,stage,goal0:r.goal[0],goal1:r.goal[1],score:0,left:stage===8?(host?-1:360):1650,steps:0,serial:0,evt:0,swaps:0,loss:0};
}
export function ropeOracle(s,down){
 const r=ridgeMaps[s.stage],board=r.rows.join('');
 const ping=(e)=>{s.evt=e;++s.serial;};
 const cancel=()=>{s.preview=-1;s.cost=0;s.reason=0;s.nextspan=s.span;};
 if(s.phase)return 0;
 s.tick++;
 if(s.left>0&&--s.left===0){ping(7);return s.phase=3;}
 if(down&32){s.lead=1-s.lead;s.swaps++;cancel();ping(2);return 0;}
 const dir=down&15;
 if(dir){
  cancel();
  if(!keys[dir]){s.reason=1;return 0;}
  const [dx,dy]=keys[dir],pos=s['p'+s.lead], other=s['p'+(1-s.lead)],x=pos%6+dx,y=Math.floor(pos/6)+dy;
  if(x<0||x>5||y<0||y>2){s.reason=1;return 0;}
  const p=y*6+x;s.preview=p;
  if(board[p]==='#'||p===other){s.reason=1;return 0;}
  s.cost=1+Math.max(0,+board[p]- +board[pos]);s.nextspan=len(board,p,other);
  s.reason=s.nextspan>s.max?2:s.cost>s['fuel'+s.lead]?3:0;
  return 0;
 }
 if(!(down&16))return 0;
 if(s.preview<0||s.reason||s.cost===0){ping(3);return 0;}
 s['p'+s.lead]=s.preview;s['fuel'+s.lead]-=s.cost;s.span=s.nextspan;s.steps++;cancel();
 if(s.p0===s.goal0&&s.p1===s.goal1){s.score=210+8*(s.fuel0+s.fuel1);ping(6);return s.phase=1;}
 if(!s['fuel'+s.lead]&&s['p'+s.lead]!==s['goal'+s.lead]){s.loss=1;ping(4);return s.phase=2;}
 ping(s['p'+s.lead]===s['goal'+s.lead]?5:1);return 0;
}
