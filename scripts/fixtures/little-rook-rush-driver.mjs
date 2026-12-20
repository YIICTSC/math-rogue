import assert from 'node:assert/strict';
const saveKey='learning-rogue:little-rook-studio:v1';
export function rookRushDriver({page,host,tap,reach}){
 const attr=k=>host.getAttribute('data-lr-'+k), num=async k=>Number(await attr(k));
 const want=(k,v)=>reach(async()=>await attr(k)===String(v),'Little Rook '+k+'='+v);
 const pulse=async bit=>tap(bit,54);
 const record=()=>page.evaluate(k=>localStorage.getItem(k),saveKey);
 const sq=s=>s.charCodeAt(0)-97+8*(8-Number(s[1]));
 async function cursor(s){
  const to=sq(s);
  for(let i=0;i<18;i++){
   const a=await num('cursor');if(a===to)return;
   const x=a%8,tx=to%8,bit=x<tx?2:x>tx?1:(a>>3)<(to>>3)?8:4;
   const delta={1:-1,2:1,4:-8,8:8}[bit];
   await pulse(bit);await want('cursor',a+delta);
  }
  assert.equal(await num('cursor'),to,'genuine D-pad reaches '+s);
 }
 async function select(s){
  await want('gap',0);await cursor(s);await pulse(16);await want('selected',sq(s));
 }
 async function action(from,to,result,whileSelected){
  await select(from);await cursor(to);
  const dst=sq(to),list=await attr('legal'),candidates=(list?list.split(','):[]).map(Number);
  assert.equal(candidates.includes(dst),result!=='reject','visual legal marks must agree with actual '+from+' to '+to);
  const before={done:await num('done'),reject:await num('reject'),wrong:await num('wrong'),moves:await num('moves'),
   cells:await attr('cells'),tries:await num('tries')};
  await whileSelected?.();
  await pulse(16);
  if(result==='reject'){
   await want('reject',before.reject+1);await want('selected',sq(from));await want('tries',before.tries);await want('moves',before.moves);
   assert.equal(await attr('cells'),before.cells);assert.equal(await num('done'),before.done);
   await pulse(32);await want('selected',-1);
  }else{
   await want('moves',before.moves+1);
   if(result==='wrong'){await want('wrong',before.wrong+1);await want('done',before.done);await want('tries',before.tries-1);}
   if(result==='solve'){await want('done',before.done+1);await want('qualified',true);}
  }
 }
 return {attr,num,want,cursor,pulse,select,action,record};
}
