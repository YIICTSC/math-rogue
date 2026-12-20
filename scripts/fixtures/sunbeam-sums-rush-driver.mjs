import assert from 'node:assert/strict';
export const sunbeamSave='learning-rogue:sunbeam-sums:v1';
export function sunbeamDriver({host,tap,advance,reach}){
 const attr=n=>host.getAttribute('data-sun-'+n),want=(k,v)=>reach(async()=>await attr(k)===String(v),'Sunbeam '+k+'='+v);
 async function n(k){const raw=await attr(k);assert(raw!==null&&/^-?\d+$/.test(raw),'live Sunbeam value '+k);return Number(raw);}
 async function options(){const a=(await attr('options')??'').split(',').map(Number);assert.equal(a.length,5);assert.equal(new Set(a).size,5);return a;}
 async function moveTo(next){
  const pre=await n('choice');
  const right=(next-pre+5)%5, mask=right<=2?2:1;
  for(let i=0;i<Math.min(right,5-right);i++){
   await tap(mask,45);await want('choice',(pre+(mask===2?i+1:4-i)+5)%5);
  }
 }
 async function answer(correct=true){
  await want('feedback',0);
  const [a,b,op,choice]=await Promise.all(['a','b','op','choice'].map(n)),solution=[a+b,a-b,a*b,a/b][op];
  const list=await options(),target=list.indexOf(solution);assert(target>=0,'answer is present exactly once');
  await moveTo(correct?target:(choice===target?(target+1)%5:choice));
  const counter=correct?'correct':'wrong',count=await n(counter),before=await n('time');
  await tap(16,45);await want(counter,count+1);
  const gain=await n('gain'),after=await n('time'),max=await n('max');
  if(correct){assert(gain>0&&gain<=135);assert(after>before&&after<=max,'accepted arithmetic answer restores time, bounded by cap');}
  else{assert.equal(gain,0);assert(after<before,'wrong answer consumes time');}
  return {gain,solution};
 }
 return {n,want,attr,moveTo,answer,tap,advance};
}
