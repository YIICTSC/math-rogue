export const fields=["phase","stage","age","px","py","carry","own","quota","assembly","assemblyGoal","marks","marksNeed","pauses","pauseNeed","charges","pauseTicks","integrity","initialIntegrity","reason","score","moveCd","globeX","globeY","globeCd","noise","robots","tokenCount","robotDelay","globeDelay","host","tagFlash","ownFlash","bot0X","bot0Y","bot0Carry","bot0Cd","bot0Rest","bot1X","bot1Y","bot1Carry","bot1Cd","bot1Rest","token0X","token0Y","token0State","token0Tag","token1X","token1Y","token1State","token1Tag","token2X","token2Y","token2State","token2Tag","token3X","token3Y","token3State","token3Tag","token4X","token4Y","token4State","token4Tag","token5X","token5Y","token5State","token5Tag","token6X","token6Y","token6State","token6Tag","token7X","token7Y","token7State","token7Tag","token8X","token8Y","token8State","token8Tag","token9X","token9Y","token9State","token9Tag","token10X","token10Y","token10State","token10Tag","token11X","token11Y","token11State","token11Tag"];
export const readCore=e=>Object.fromEntries(fields.map((k,i)=>[k,e.survey_get(i)]));
export const bots=s=>Array.from({length:s.robots},(_,i)=>({x:s['bot'+i+'X'],y:s['bot'+i+'Y'],c:s['bot'+i+'Carry'],cd:s['bot'+i+'Cd'],rest:s['bot'+i+'Rest'],i}));
export const tokens=s=>Array.from({length:s.tokenCount},(_,i)=>({x:s['token'+i+'X'],y:s['token'+i+'Y'],state:s['token'+i+'State'],tag:s['token'+i+'Tag'],i}));
export const distance=(a,b)=>Math.abs(a.x-b.x)+Math.abs(a.y-b.y);
const moves=[[-1,0,1],[1,0,2],[0,-1,4],[0,1,8]];
const pos=s=>({x:s.px,y:s.py});
const active=s=>s.assembly>=s.assemblyGoal;
export function route(s,target,avoid=true){
 const from=pos(s),g={x:s.globeX,y:s.globeY},bad=active(s)&&!s.pauseTicks&&!s.noise&&avoid;
 if(distance(from,target)===0)return 0;
 const key=(p)=>p.y*15+p.x,q=[{...from,first:0}],seen=new Set([key(from)]);
 for(let i=0;i<q.length;i++){
  const at=q[i];for(const [dx,dy,mask] of moves){const p={x:at.x+dx,y:at.y+dy,first:at.first||mask};if(p.x<0||p.x>14||p.y<0||p.y>6||seen.has(key(p)))continue;
   if(bad&&p.x>2&&distance(p,g)<=1&&distance(p,target)!==0)continue;
   if(distance(p,target)===0)return p.first;seen.add(key(p));q.push(p);
  }
 }
 // If the globe blocks the desired path, use a temporarily broader route to a safe dock.
 return avoid?route(s,target,false):0;
}
export function choose(s,{markOnly=false,waitDock=false,ignorePause=false}={}){
 if(s.phase)return [0,0];const p=pos(s),b=bots(s),g={x:s.globeX,y:s.globeY};
 if(s.marks<s.marksNeed){const carrying=b.filter(x=>x.c>=0);const near=carrying.find(x=>distance(p,x)<=1);if(near)return [0,16];
  const target=(carrying.length?carrying:b).sort((x,y)=>distance(p,x)-distance(p,y))[0];return [route(s,target),0];}
 if(markOnly)return [0,0];
 if(s.carry>=0)return [route(s,{x:1,y:3}),0];
 if(!ignorePause&&active(s)&&s.charges>0&&!s.pauseTicks&&(s.pauses<s.pauseNeed||p.x>2&&distance(p,g)<=2))return [0,32];
 if(waitDock||s.own>=s.quota)return [route(s,{x:1,y:3}),0];
 const loose=tokens(s).filter(x=>x.state===0).sort((a,b)=>{
  const cost=t=>distance(p,t)+distance(t,{x:1,y:3})+(active(s)&&!s.pauseTicks&&t.x>2?Math.max(0,5-distance(t,g))*8:0);
  return cost(a)-cost(b)||a.i-b.i;
 });if(loose.length)return [route(s,loose[0]),0];return [route(s,{x:1,y:3}),0];
}
export function makeSurveyDriver(probe,tick){
 async function wait(pred,limit=2500,chooseInput=()=>[0,0]){let s=await probe();for(let i=0;i<limit&&!pred(s);i++){if(s.phase)break;const [h,e]=chooseInput(s);s=await tick(h,e);}if(!pred(s))throw Error('Survey driver did not reach expected state '+JSON.stringify({age:s.age,phase:s.phase,reason:s.reason,own:s.own,assembly:s.assembly,marks:s.marks,pauses:s.pauses,px:s.px,py:s.py}));return s;}
 const mark=()=>wait(s=>s.marks>0,600,s=>choose(s,{markOnly:true}));
 const finish=()=>wait(s=>s.phase!==0,2500,s=>choose(s));
 const dock=()=>wait(s=>s.px===1&&s.py===3,300,s=>[route(s,{x:1,y:3}),0]);
 return {read:probe,wait,mark,finish,dock};
}
