const $=id=>document.getElementById(id);
const keyStore='island-gift-lab:key:v1',operationStore='island-gift-lab:operation:v1';
const ITEMS={'paper-shell':'かみの貝がら','foam-leaf':'ふわふわの葉','chalk-star':'チョークの星'};
const STATES={offered:'返事を待っています',accepted:'受け取り済み',declined:'受け取りを見送りました',
 canceled:'提示を取り消しました',expired:'期限が切れました'};
const RESULTS={offered:'おみやげを提示しました。相手の返事を待ちます。',accepted:'受け取りました。持ち物を確認できます。',
 declined:'受け取りを見送りました。持ち物は変わりません。',canceled:'提示を取り消しました。持ち物は変わりません。',
 expired:'期限が切れたため、受け取れません。', 'already-final':'このおみやげは既に処理されました。',
 'already-offered':'そのおみやげは返事を待っています。','not-owner':'そのおみやげは今は持っていません。',
 'request-conflict':'前の操作と一致しません。表示を確かめてからやり直してください。',
 'not-authorized':'この役では、その操作はできません。','invalid-command':'その操作は実行できません。'};
let key=sessionStorage.getItem(keyStore),view=null,pending=null,busy=false,serial=0,lastView='',dialogAction=null,joining=false;
try{pending=JSON.parse(sessionStorage.getItem(operationStore)||'null');}catch{sessionStorage.removeItem(operationStore);}
const requestId=()=>{const ids=crypto.getRandomValues(new Uint32Array(2));return 'r-'+String((BigInt(ids[0])<<32n|BigInt(ids[1]))%10_000_000_000n);};
const note=(message='',error=false)=>{$('notice').textContent=message;$('notice').dataset.kind=error?'error':'normal';};
function element(tag,text,className){
 const n=document.createElement(tag);if(text)n.textContent=text;if(className)n.className=className;return n;
}
function button(text,act,focuskey){
 const n=element('button',text);n.type='button';n.disabled=Boolean(pending);n.dataset.offerAction=focuskey;
 n.addEventListener('click',act);return n;
}
function confirm(title,text,actionLabel,action){
 $('confirm-title').textContent=title;$('confirm-description').textContent=text;$('do-confirm').textContent=actionLabel;
 dialogAction=action;$('confirm').showModal();$('decline-confirm').focus();
}
$('confirm').addEventListener('close',()=>{dialogAction=null;});
$('decline-confirm').addEventListener('click',()=>$('confirm').close());
$('do-confirm').addEventListener('click',()=>{const run=dialogAction;$('confirm').close();if(run)void run();});
function listed(section,offers,body){
 const ul=$(section);
 if(!offers.length){ul.replaceChildren(element('li','まだありません'));return;}
 ul.replaceChildren(...offers.map(o=>{
  const li=element('li');li.dataset.status=o.status;li.dataset.item=o.item;
  li.append(element('strong',ITEMS[o.item]),element('span',STATES[o.status]));
  if(o.status==='offered'){
   const actions=element('div',null,'row-actions');actions.append(...body(o));li.append(actions);
  }
  return li;
 }));
}
function render(force=false){
 $('join').hidden=Boolean(view);
 $('room').hidden=!view;
 if(!view)return;
 const signature=JSON.stringify([view,Boolean(pending),busy]);
 if(!force&&signature===lastView)return;
 lastView=signature;
 const focused=document.activeElement?.dataset.offerAction;
 $('role').textContent=view.role==='host'?'ホストの試験画面':'ゲストの試験画面';
 $('held').replaceChildren(...view.items.map(id=>{const li=element('li',ITEMS[id]);li.dataset.item=id;return li;}));
 if(!view.items.length)$('held').append(element('li','持ち物はありません'));
 const {value:selection}=$('pick');
 const available=view.items.filter(id=>!view.offers.some(o=>o.direction==='sent'&&o.status==='offered'&&o.item===id));
 $('pick').replaceChildren(...available.map(id=>{const opt=element('option',ITEMS[id]);opt.value=id;return opt;}));
 if(available.includes(selection))$('pick').value=selection;
 if(!available.length)$('pick').append(element('option','今は送れるおみやげがありません'));
 $('pick').disabled=!available.length||Boolean(pending);
 $('offer-button').disabled=!available.length||Boolean(pending);
 const lastFirst=(a,b)=>b.until-a.until;
 listed('incoming',view.offers.filter(o=>o.direction==='received').sort(lastFirst),o=>[
  button('受け取る',()=>confirm('受け取りますか？',ITEMS[o.item]+'が試験の持ち物に入ります。','受け取りを承認',()=>queue({type:'accept',offer:o.offer})),o.offer+':accept'),
  button('見送る',()=>confirm('受け取りを見送りますか？','おみやげは相手のもののままです。','見送る',()=>queue({type:'reject',offer:o.offer})),o.offer+':reject'),
 ]);
 listed('sent',view.offers.filter(o=>o.direction==='sent').sort(lastFirst),o=>[
  button('提示を取り消す',()=>confirm('提示を取り消しますか？','相手がまだ承認していなければ、自分の持ち物のままです。','提示を取り消す',()=>queue({type:'cancel',offer:o.offer})),o.offer+':cancel'),
 ]);
 $('uncertain').hidden=!pending||busy;
 $('retry').disabled=busy;
 if(focused){
  const next=[...document.querySelectorAll('[data-offer-action]')].find(n=>n.dataset.offerAction===focused&&!n.disabled);
  next?.focus({preventScroll:true});
 }
}
async function fetchState(active){
 const r=await fetch('/gift-lab/state',{headers:{Authorization:'Bearer '+active},cache:'no-store'});
 if(r.status===403)return null;
 if(!r.ok)throw Error('not available');
 return r.json();
}
async function refresh({quiet=false}={}){
 if(!key)return false;
 const token=key,index=++serial;
 try{
  const data=await fetchState(token);
  if(key!==token||index!==serial)return false;
  if(!data){
   reset();
   note('試験コードを確認して、もう一度入ってください。',true);return false;
  }
  view=data;render();return true;
 }catch{
  if(!quiet&&key===token)note('試験の部屋に接続できません。接続後にもう一度入ってください。',true);
  return false;
 }
}
function reset(){
 ++serial;key=null;view=null;pending=null;busy=false;lastView='';
 sessionStorage.removeItem(keyStore);sessionStorage.removeItem(operationStore);
 $('key').value='';render();
}
$('join-form').addEventListener('submit',async ev=>{
 ev.preventDefault();if(joining)return;
 const value=$('key').value.trim().toUpperCase();
 if(!/^[0-9A-F]{32}$/.test(value)){note('試験招待コードを確認してください。',true);return;}
 joining=true;
 try{
  const data=await fetchState(value);
  if(!data){note('その試験コードでは入れません。',true);return;}
  if(key!==value){pending=null;sessionStorage.removeItem(operationStore);}
  key=value;sessionStorage.setItem(keyStore,key);view=data;$('key').value='';render();
  note('試験に入りました。試験専用のおみやげが表示されます。');$('exit').focus({preventScroll:true});
 }catch{note('試験の部屋に接続できません。時間をおいて試してください。',true);}
 finally{joining=false;}
});
$('exit').addEventListener('click',()=>{
 if(busy)return;
 confirm('試験から退出しますか？','返事待ちの提示は残ります。取り消すには「送ったおみやげ」から操作してください。','退出する',()=>{
  reset();note('退出しました。返事待ちの提示はそのままです。');$('key').focus({preventScroll:true});
 });
});
$('offer-form').addEventListener('submit',ev=>{
 ev.preventDefault();const item=$('pick').value;
 if(!ITEMS[item]||busy||pending)return;
 confirm('相手に提示しますか？',ITEMS[item]+'は、相手が受け取るまで自分の持ち物です。','相手に提示する',()=>queue({type:'offer',item}));
});
function queue(c){
 if(!key||busy||pending)return;
 pending={...c,request:requestId()};
 sessionStorage.setItem(operationStore,JSON.stringify(pending));
 return submit();
}
async function submit(){
 if(!key||!pending||busy)return;
 busy=true;const token=key,c=pending;render();
 try{
  const r=await fetch('/gift-lab/command',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(c)});
  if(!r.ok)throw Error('not available');
  const res=await r.json();
  if(key!==token)return;
  sessionStorage.removeItem(operationStore);pending=null;
  note(RESULTS[res.status]||'結果が確かめられませんでした。',!['offered','accepted','declined','canceled'].includes(res.status));
  await refresh({quiet:true});
 }catch{
  if(key===token)note('応答を確認できませんでした。同じ操作を再確認できます。',true);
 }finally{
  busy=false;render();
 }
}
$('retry').addEventListener('click',submit);
void refresh();
setInterval(()=>{if(view&&!busy)void refresh({quiet:true});},800);
