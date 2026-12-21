import { chromium } from 'playwright';
import assert from 'node:assert/strict';
const base=process.env.STARLIT_BASE||'http://127.0.0.1:4173';
const selected=process.env.STARLIT_CASE;
for(const [width,height] of [[1240,854],[390,844],[844,390]].filter(([w])=>!selected||selected===String(w))){
 const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 try{
  const p=await browser.newPage({viewport:{width,height},hasTouch:width!==1240,isMobile:width!==1240}); const errors=[];const touch=width!==1240?await p.context().newCDPSession(p):null;
  p.on('pageerror', e=>errors.push(e.message));
  await p.goto(base+'/?adminDebug=1&play=starlit-bell');await p.getByRole('button',{name:'旅をはじめる'}).click();
  const app=p.locator('.bell-app');
  await app.locator('canvas').waitFor();await p.screenshot({path:'test-results/starlit-town-'+width+'.png'});
  const get=async(axis)=>Number(await app.getAttribute('data-bell-'+axis));
  async function axis(axis,target,minus,plus){
    const key=(await get(axis))>target?minus:plus;
    if(width===1240)await p.keyboard.down(key);
    else{const b=p.getByRole('button',{name:({a:'左',d:'右',w:'上',s:'下'})[key],exact:true});const r=await b.boundingBox();await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:r.x+r.width/2,y:r.y+r.height/2,id:1}]});}
    try{await p.waitForFunction(([a,v,less])=>{const n=Number(document.querySelector('.bell-app')?.getAttribute('data-bell-'+a));return less?n<=v:n>=v;},[axis,target,key===minus],{timeout:20000});}catch(e){throw Error('Movement blocked: '+axis+' '+target+' (x='+await get('x')+', z='+await get('z')+')',{cause:e});}
    finally{if(width===1240)await p.keyboard.up(key);else await touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});}
  }
  const go=async(x,z)=>{if(Math.abs(x-await get('x'))>.29)await axis('x',x,'a','d');if(Math.abs(z-await get('z'))>.29)await axis('z',z,'w','s');};
  await go(7,9.8);await p.getByRole('button',{name:/宿屋/}).click();await p.getByRole('button',{name:'つぎへ'}).click();await p.getByRole('button',{name:'とじる'}).click();
  assert.equal(await app.getAttribute('data-bell-phase'),'1');
  assert.equal(await app.getAttribute('data-bell-room'),'inn');
  await p.screenshot({path:'test-results/starlit-inn-'+width+'.png'});
  await go(7,12.2);await p.getByRole('button',{name:/宿の外へ出る/}).click();await p.waitForFunction(()=>document.querySelector('.bell-app').dataset.bellRoom==='field'&&Number(document.querySelector('.bell-app').dataset.bellZ)<10.05);
  await go(10.2,8.9);await go(13,4.7);await p.getByRole('button',{name:/石灯籠を読む/}).click();await p.getByRole('button',{name:'とじる'}).click();
  await go(18,.6);await p.screenshot({path:'test-results/starlit-forest-'+width+'.png'});await p.getByRole('button',{name:/星のかけらを拾う/}).click();await p.getByRole('button',{name:'とじる'}).click();
  await go(24,-6.5);await p.screenshot({path:'test-results/starlit-shrine-'+width+'.png'});
  await p.getByRole('button',{name:/鐘の祠を調べる/}).click();await p.getByRole('button',{name:'とじる'}).click();
  await p.screenshot({path:'test-results/starlit-battle-'+width+'.png'});
  for(const name of ['こうげき','まもる','星火','こうげき','まもる','星火'])await p.getByRole('button',{name,exact:true}).click();
  await p.getByRole('button',{name:'つぎへ'}).click();await p.getByRole('button',{name:'とじる'}).click();
  assert.equal(await app.getAttribute('data-bell-phase'),'3');
  await go(24,9.0);for(let tries=0;tries<3;tries++){const z=await get('z');if(z>=7.7&&z<=10.45)break;await axis('z',9.05,'w','s');}await axis('x',7,'a','d');
  await p.getByRole('button',{name:/ミナと話す/}).click();await p.getByRole('button',{name:'つぎへ'}).click();await p.getByRole('button',{name:'とじる'}).click();await p.getByRole('dialog',{name:'第一章 完'}).waitFor();
  await p.reload();await p.getByRole('button',{name:'つづきから'}).click();await p.getByRole('dialog',{name:'第一章 完'}).waitFor();
  assert.deepEqual(errors,[]);
 }finally{await browser.close();}
}

if(!selected||selected==='fallback') {const soft=await chromium.launch({args:['--disable-webgl']});try {const p=await soft.newPage({viewport:{width:390,height:844}});const errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto(base+'/?adminDebug=1&play=starlit-bell');await p.getByRole('button',{name:'旅をはじめる'}).click();await p.getByText(/軽量表示/).waitFor();await p.keyboard.down('w');await p.waitForFunction(()=>Number(document.querySelector('.bell-app')?.dataset.bellZ)<10);await p.keyboard.up('w');await p.getByRole('button',{name:/宿屋/}).click();await p.getByRole('dialog',{name:'会話'}).waitFor();assert.deepEqual(errors,[]);await p.screenshot({path:'test-results/starlit-fallback.png'});}finally{await soft.close();}
}
