import assert from 'node:assert/strict';
export function roundPower(p,c,field,previous,advanced=true,forceTie){
 const loss=(a,b)=>a[0]!==b[0]&&b[2]>0?b[2]===1?1:2:0;
 const a=p[1]+(advanced?Number(p[0]===field)-loss(p,c):0),b=c[1]+(advanced?Number(c[0]===field)-loss(c,p):0);
 return {p:a,c:b,tied:Number(a===b),winner:a===b?(forceTie??previous):Number(a>b)};
}
export function boardOracle(cards,hand,last,forceTie){
 const n=hand.length,cache=new Map(),finish=(1<<n)-1;
 function visit(mask,round,previous){
  if(mask===finish)return {max:0,min:0,winning:[],losing:[],ties:0};
  const key=(mask<<1)|previous;if(cache.has(key))return cache.get(key);
  let high=-1,low=99,winning=[],losing=[],ties=0;
  const [,opp,field]=hand[round];
  for(let i=0;i<n;i++)if(!(mask&(1<<i))){
   const {winner,tied}=roundPower(cards[hand[i][0]],cards[opp],field,previous,true,forceTie);
   const q=visit(mask|(1<<i),round+1,winner);
   if(q.max+winner>high||(q.max+winner===high&&q.ties+tied>ties)){
    high=q.max+winner;winning=[i,...q.winning];ties=q.ties+tied;
   }
   if(q.min+winner<low){low=q.min+winner;losing=[i,...q.losing];}
  }
  const result={max:high,min:low,winning,losing,ties};cache.set(key,result);return result;
 }
 return visit(0,0,last);
}
export const fixtureCards=c=>Array.from({length:24},(_,i)=>Array.from({length:3},(_,k)=>c.fr_card(i,k)));
export const fixtureHand=c=>Array.from({length:c.fr_get(2)},(_,i)=>Array.from({length:3},(_,k)=>c.fr_hand(i,k)));
export const vector=c=>[
 ...Array.from({length:28},(_,i)=>c.fr_get(i)),
 ...Array.from({length:8},(_,i)=>[...Array.from({length:3},(_,j)=>c.fr_hand(i,j)),...Array.from({length:4},(_,j)=>c.fr_preview(i,j))]).flat()
].join(' ');
export function playLights(c,course,trial,win){
 c.fr_begin(course,Number(trial));
 const cards=fixtureCards(c),hand=fixtureHand(c),solved=boardOracle(cards,hand,c.fr_get(6));
 const route=win?solved.winning:solved.losing,tape=[];
 for(const [r,i] of route.entries()){
  assert.equal(c.fr_get(0),0);
  for(let k=0;k<8&&c.fr_get(4)!==i;k++){c.fr_command(2);tape.push(2);}
  assert.equal(c.fr_get(4),i);assert(!(c.fr_get(5)&(1<<i)));
  const [a,b,winner,tie]=Array.from({length:4},(_,j)=>c.fr_preview(i,j));
  c.fr_command(5);tape.push(5);assert.equal(c.fr_get(0),1);assert.equal(c.fr_get(9),r+1);
  assert.equal(c.fr_get(17),a);assert.equal(c.fr_get(18),b);assert.equal(c.fr_get(19),winner);assert.equal(c.fr_get(20),tie);
  for(let n=0;n<15;n++){c.fr_tick();tape.push(0);}
 }
 assert.equal(c.fr_get(0),win?2:3);
 return {tape,route,solved,score:c.fr_get(27),won:c.fr_get(7),tiesWon:c.fr_get(23),rounds:c.fr_get(2)};
}
