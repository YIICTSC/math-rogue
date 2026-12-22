import assert from 'node:assert/strict';

export function iceTrayDriver({host,hold,advance,reach}){
 const attr=n=>host.getAttribute('data-ice-'+n);
 const num=async n=>Number(await attr(n));
 const seek=(n,expect)=>reach(async()=>await attr(n)===String(expect),n+'='+expect);
 async function tap(mask,ms=54){
  const stop=await hold(mask);
  try{await advance(ms);}finally{await stop();}
  await advance(46);
 }
 async function select(n){
  let at=await num('cursor');
  for(let i=0;at!==n&&i<12;i++){
   const x=at%6,y=Math.floor(at/6),xx=n%6,yy=Math.floor(n/6);
   const d=x!==xx?(x<xx?2:1):(y<yy?8:4);await tap(d);at=await num('cursor');
  }
  assert.equal(at,n,'D-pad selects the actual shelf cell');
 }
 async function tray(x){
  const old=await num('cursor');let at=await num('tray');
  for(let i=0;at!==x&&i<6;i++){await tap(32|(at<x?2:1));at=await num('tray');}
  assert.equal(at,x,'B + D-pad slides the tray');
  assert.equal(await num('cursor'),old,'sliding tray does not change the selected shelf');
 }
 async function unclip(n){
  await select(n);assert.equal((await attr('board'))[n],'=');
  await tap(16);await seek('pending',n);
 }
 async function first(){
  await tray(1);await unclip(13);await seek('caught',2);await seek('mask',2);
 }
 async function second(){
  await tray(4);await unclip(16);await seek('phase',1);await seek('caught',3);await seek('mask',18);
 }
 async function badFall(){await unclip(13);await seek('phase',2);await seek('miss',2);}
 async function solveStage(){
  const support=[...(await attr('board'))].map((c,i)=>c==='='?i:-1).filter(i=>i>=0).sort((a,b)=>(a%6)-(b%6)||a-b);
  for(const i of support){
   await tray(i%6);await unclip(i);
   const count=await num('removed');await seek('removed',count+1);
   if(await num('phase')===0)await advance(1550);
   if(await num('phase')!==0)break;
  }
  await seek('phase',1);await seek('miss',0);
 }
 return {attr,num,seek,tap,tray,select,unclip,first,second,badFall,solveStage};
}
