export const phaseRailSave='learning-rogue:phase-rail-workshop:v1';
export const phaseKeys={1:'ArrowLeft',2:'ArrowRight',16:'z',32:'x',64:'Escape'};
export function phaseRailDriver({host,hold,advance,reach}){
 const attr=k=>host.getAttribute('data-ph-'+k),want=(k,v)=>reach(async()=>await attr(k)===String(v),'phase rail '+k+'='+v);
 const num=async k=>{const s=await attr(k);if(s===null)throw Error('missing Phase Rail '+k);return Number(s);};
 async function press(mask,ms=52){const up=await hold(mask);await advance(ms);await up();await advance(56);}
 async function walk(px){
  if((await num('x'))>=px*8)return;
  const up=await hold(2);try{await reach(async()=>await num('x')>=px*8,'reached x='+px,235);}finally{await up();}
  await advance(54);
 }
 async function waitGround(){await want('ground',1);}
 async function switchAt(which){
  await walk(await num('s'+which));await waitGround();await want('near',which);
  const flags=await num('flags'),toggles=await num('toggles');await press(32);await want('toggles',toggles+1);await want('flags',flags^(1<<which));
 }
 async function lip(which){
  const end=await num(which?'d':'b'),lo=await num(which?'y1':'y0'),hi=await num(which?'y2':'y1');
  await walk(end-7);
  const before=await num('jumps');
  if(hi<lo){const up=await hold(18);await advance(45);await up();await advance(16);
    const right=await hold(2);try{await reach(async()=>await num('x')>=(end+3)*8,'real jump clears raised solid lip '+end,230);}finally{await right();}
    await advance(48);await want('jumps',before+1);await waitGround();
  }else{await walk(end+3);await waitGround();}
 }
 async function one(){await switchAt(0);await walk((await num('a'))+8);await want('crossed',1);}
 async function finish(){
  if(!((await num('crossed'))&1))await one();
  await lip(0);await switchAt(1);await walk((await num('c'))+8);await want('crossed',3);
  await lip(1);await walk(122);await want('phase',1);
 }
 async function fallOnce(){
  const falls=await num('falls'),up=await hold(2);
  try{await want('falls',falls+1);}finally{await up();}await advance(64);
 }
 return {attr,want,num,press,walk,waitGround,switchAt,lip,one,finish,fallOnce};
}
