import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {WebSocket} from 'ws';
const proc=spawn(process.execPath,['server/dist/index.mjs'],{env:{...process.env,PORT:'10127'},stdio:['ignore','pipe','pipe']});
const clients=[],logs=[];proc.stderr.on('data',s=>logs.push(String(s)));
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function wait(fn,label,attempts=150){for(let i=0;i<attempts;i++){const v=fn();if(v)return v;await sleep(40);}throw Error('Missing '+label);}
try{
 for(let i=0;i<150;i++){try{if((await fetch('http://127.0.0.1:10127/health')).ok)break;}catch{}await sleep(50);}
 async function connect(packet){
   const ws=new WebSocket('ws://127.0.0.1:10127/online'),messages=[];clients.push(ws);
   ws.on('message',raw=>messages.push(JSON.parse(raw.toString())));
   await new Promise((res,rej)=>{ws.once('open',res);ws.once('error',rej);});
   ws.send(JSON.stringify({type:'connect',protocol:1,...packet}));
   const connected=await wait(()=>messages.find(p=>p.type==='connected'),'connected');
   const init=await wait(()=>messages.find(p=>p.type==='init'),'world init');
   return {ws,messages,id:connected.id,code:connected.code,init,send:action=>ws.send(JSON.stringify({type:'action',action}))};
 }
 const host=await connect({create:true,name:'Voice host',setup:{visualTheme:'high-school',mode:'MULTIPLICATION',answerMode:'CHOICE',difficultyLevel:1}});
 const peer=await connect({code:host.code,name:'Voice peer'});
 const latest=c=>c.messages.filter(p=>p.type==='state').at(-1)?.state||c.init.world;
 host.send({type:'rpg-start'});await wait(()=>latest(host).started,'real room started');
 const config={enabled:true,engine:'original',pitch:1.35,rate:.9,style:'warm',timbre:0,intonation:.6};
 host.send({type:'town-resident-create',name:'Voice resident',portrait:'sprites/rpg/npcs/mina.webp',personality:1,birthday:5,voice:config});
 const created=await wait(()=>latest(peer).town?.customResidents?.find(r=>r.name==='Voice resident'),'custom resident state');
 const id=created.id;const asset=await wait(()=>peer.messages.find(p=>p.type==='resident-assets'&&p.residents.some(r=>r.id===id)),'resident appearance asset');
 assert.equal(asset.residents.find(r=>r.id===id).portrait,'sprites/rpg/npcs/mina.webp');
 assert.deepEqual(created.voice,config);assert.equal('portrait' in created,false,'small tick does not leak/copy images');
 // The real create-resident action places the NPC adjacent to the host.
 // This exercises actual distance validation instead of asserting a distant
 // built-in NPC accepts the old test's town-talk from the starting tile.
 host.send({type:'town-encounter',target:id});
 await wait(()=>latest(host).town.encounters?.[host.id]?.target===id,'nearby encounter admitted');
 host.send({type:'town-word-teach',target:id,word:{text:'青い空',reading:'あおいそら',genre:'nature'}});
 await wait(()=>latest(peer).town.people[id].words?.[0]?.reading==='あおいそら','explicit reading propagated');
 host.send({type:'town-talk',target:id});
 const talk=await wait(()=>latest(peer).social?.talks?.find(t=>t.people.includes(id)&&t.people.includes(host.id)),'host-authored resident talk on guest');
 assert(!talk.people.includes(peer.id),'unrelated guest must not speak this dialogue');
 assert(talk.lines.some(l=>l.speaker===id&&typeof l.hiragana==='string'&&l.hiragana.length>0));
 assert.deepEqual(latest(host).social.talks.find(t=>t.id===talk.id),talk);
 host.send({type:'town-encounter',target:null});
 await wait(()=>!latest(peer).town.encounters?.[host.id],'encounter ended on both clients');
 const late=await connect({code:host.code,name:'Voice reconnect'});
 const r=late.init.world.town.customResidents.find(r=>r.id===id);
 assert.equal(r.portrait,'sprites/rpg/npcs/mina.webp');assert.deepEqual(r.voice,config);
 assert(late.init.world.social.talks.some(t=>t.id===talk.id),'late join preserves history; client deduplicates on admission');
 host.send({type:'town-resident-edit',id,name:'Voice resident',personality:1,birthday:5,voice:{...config,engine:'device'}});
 await wait(()=>latest(peer).town.customResidents.find(r=>r.id===id)?.voice.engine==='device','explicit device voice preserved across clients');
 console.log('Real RPG server: host+guest+late join; near resident, authoritative talk and learned reading, explicit voice settings, resident assets and encounter closure preserved.');
}finally{
 for(const ws of clients)ws.close();proc.kill('SIGTERM');await new Promise(r=>proc.once('exit',r));
 if(logs.length)console.log(logs.join('').slice(-1500));
}
