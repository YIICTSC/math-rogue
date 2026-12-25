import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {build} from 'esbuild';
const bundle=await build({stdin:{contents:
 "export * from './src/mini-games/pixel-rpg/adventure';export * from './src/mini-games/pixel-rpg/battle';export * from './src/mini-games/pixel-rpg/catalog';export * from './src/mini-games/pixel-rpg/battleSfx';export * from './src/data/attackEffects';",
 resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node',define:{'import.meta.env':'{}'}});
const m=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].text).toString('base64'));
let tested=0;
const choose=(b,t)=>['foe','foes'].includes(t.target)?b.enemies[0].id:b.party[0].id;
function fight(id,region=0,boss=true){const s=m.newAdventure(id,12345,{rateFx:'normal'});const b=m.createBattle(s,{region,variant:0,boss,key:'battle-sfx-check'});b.party[0].energy=5;b.party[0].hp=Math.max(1,b.party[0].max-18);return{b,s};}
function card(b,id,value){const p=b.party[0],serial=++b.serial;p.energy=5;p.hand=[{id:serial,value:{key:id,...value}}];return m.playCard(b,p.id,serial,choose(b,m.inspect(p.hand[0])));}
function plan(b,n,ms=390){assert.notEqual(n,b);const out=m.planTravelerBattleSfx(b,n,ms);assert(out.length>0);assert(out.every(x=>x.at>=0&&(ms===0?x.at===0:x.at<ms)&&x.volume>0&&x.volume<=1&&x.maxDurationMs<=1100));assert(out.every(x=>m.TRAVELER_BATTLE_SFX_ASSETS.includes((x.kind==='attack'?'attack-effects/':'status-effects/')+x.effect)));tested++;return out;}
const key=x=>x.kind+'/'+x.effect;
for(const hero of m.HERO_LIST){
 const {b}=fight(hero.id);const n=card(b,hero.signature.id,{});plan(b,n);
 const fresh=fight(hero.id).b;fresh.party[0].limit=m.LIMIT_MAX;const limit=m.useLimit(fresh,hero.id,choose(fresh,hero.limit));const l=plan(fresh,limit,730);
 if(hero.limit.skill.damage)assert(l.some(x=>x.reason==='finale'),'real damaging finale '+hero.id);
 const guard=fight(hero.id).b;const g=card(guard,'DEFEND',{});assert(plan(guard,g).some(x=>key(x)==='status/block'));
}
for(const job of m.JOB_LIST){
 const {b}=fight(m.HERO_LIST[0].id);b.party[0].hero={...b.party[0].hero,job:job.id};
 for(const tech of [job.signature,job.mastery]){
  const fresh={...b,party:b.party.map(x=>({...x,hand:[],draw:[],discard:[],energy:5,actions:0})),pulses:[]};
  const next=card(fresh,tech.id,{});plan(fresh,next);
 }
}
for(const hero of m.HERO_LIST){
 const {b}=fight(hero.id);const n=card(b,'STRIKE',{element:'steel'});plan(b,n,0);
}
const starter=m.HERO_LIST.find(h=>h.origin==='elementary')??m.HERO_LIST[0],hero=starter.id;
for(const id of ['STRIKE','IRON_WAVE','THUNDERCLAP','TWIN_STRIKE','POISON_STAB','QUICK_SLASH','HS_STARTER_EDGE','HS_STARTER_SPARK','HS_STARTER_HEAT']){
 const {b}=fight(hero);b.party[0].hero={...b.party[0].hero,job:'swordsman'};const t=m.CARDS[id],n=card(b,id,{element:'steel'}),raw=m.getAttackEffectKeyForCard(t.source,t.skill.repeats??1);
 assert(n.pulses.some(p=>p.attackEffect===raw),id+' retains original effect identity');const q=plan(b,n);assert(q.some(c=>c.reason==='pulse'&&(c.effect===(raw==='multihit'?'slash':raw)||c.effect==='critical')),id+' real original recording');
}
{
 const {b}=fight(hero);b.enemies[0].weakness='fire';const n=card(b,'job:mage',{});
 assert(n.pulses.some(p=>p.weakPoint&&p.element==='fire'&&p.value>0));
 const q=plan(b,n);assert(q.some(x=>key(x)==='attack/fire'));assert(q.some(x=>key(x)==='attack/critical'&&x.reason==='weak-point'));
 assert(q.find(x=>x.reason==='weak-point').at>q.find(x=>key(x)==='attack/fire').at);
 const instant=plan(b,n,0);assert(instant.some(x=>key(x)==='attack/fire')&&instant.some(x=>key(x)==='attack/critical'));
 const guard=fight(hero).b;guard.enemies[0].block=999;const stopped=card(guard,'job:mage',{});assert(stopped.pulses.every(x=>!x.weakPoint));assert(plan(guard,stopped).some(x=>key(x)==='status/block'));
}
{
 const {b}=fight(hero);b.party[0].hero={...b.party[0].hero,job:'monk'};const n=card(b,'master:monk',{});
 const hits=n.pulses.filter(p=>p.art==='blade'||p.art==='critical');assert.equal(hits.length,3);
 const q=plan(b,n);assert.equal(q.filter(x=>x.reason==='pulse'&&x.kind==='attack').length,3);assert(new Set(q.map(x=>x.at)).size===q.length);
 const n2={...n,pulses:n.pulses.flatMap(p=>[p,{...p,to:b.enemies[0].id+'-other',id:p.id+1000}])};
 const a=plan(b,n2);assert.equal(a.filter(x=>x.reason==='pulse'&&x.kind==='attack').length,3,'AoE same hits not doubled');
}
for(const intent of ['attack','charge','ward','venom','mirror','seal','summon','shift','jam','heal']){
 const {b}=fight(hero,2,true);b.enemies=b.enemies.slice(0,1);b.enemies[0].intent=intent;b.enemies[0].phase=1;b.enemies[0].hp=Math.round(b.enemies[0].max*.6);
 const n=m.endTurn(b);const q=plan(b,n);
 const expected={attack:'attack/impact',charge:'attack/impact',ward:'status/block',venom:'status/poison',mirror:'status/block',seal:'status/weak',summon:'attack/drain',shift:'attack/shockwave',jam:'status/debuff',heal:'status/heal'}[intent];assert(q.some(x=>key(x)===expected),intent+': '+q.map(key));
}
{
 const {b}=fight(hero,0,true);b.enemies[0].hp=Math.floor(b.enemies[0].max*.5)+1;b.enemies[0].weakness='fire';
 const n=card(b,'job:mage',{});assert(n.pulses.some(x=>x.art==='phase'));assert(n.pulses.some(x=>x.weakPoint));assert(plan(b,n,390).some(x=>key(x)==='attack/shockwave'));
 const b2=fight(hero,0,false).b;b2.enemies[0].hp=1;const n2=card(b2,'STRIKE',{});assert.equal(n2.outcome,'win');assert(plan(b2,n2,580).some(x=>x.reason==='defeat'&&key(x)==='attack/explosion'));assert(plan(b2,n2,0).some(x=>x.reason==='pulse'));
 const b3=fight(hero).b;b3.enemies[0].poison=3;b3.party[0].poison=2;const n3=m.endTurn(b3);assert(n3.pulses.some(p=>p.art==='status'&&p.statusEffect==='poison'&&p.value>0));assert(plan(b3,n3).some(x=>key(x)==='status/poison'));
 assert.deepEqual(m.planTravelerBattleSfx(b3,b3,390),[]);
}
{
 const h2=m.HERO_LIST.find(h=>h.id!==hero).id,s=m.newAdventure(hero,12345),t=m.newAdventure(h2,999);
 s.party=[hero,h2];s.heroes[h2]=t.heroes[h2];s.heroes[hero].job='swordsman';s.heroes[h2].job='archer';const b=m.createBattle(s,{region:0,boss:true,variant:0});
 b.link=m.LINK_MAX;const combo=m.availableCombos(b).find(c=>c.id==='crossfire');assert(combo);const n=m.useCombo(b,combo.id,b.enemies[0].id);assert(n.cue.kind==='link');assert(plan(b,n,730).some(x=>x.reason==='finale'));
}
const android=JSON.parse(await fs.readFile('public/android-asset-pack-manifest.json','utf8')),androidRows=Object.values(android.packs).flatMap(p=>p.files.map(x=>({...x,pack:p.id})));
const web=JSON.parse(await fs.readFile('public/web-asset-manifest.json','utf8')),webRows=Object.values(web.packs).flatMap(p=>p.files.map(x=>({...x,pack:p.id})));
const pinned=[{"path":"public/sfx/attack-effects/slash.mp3","sha":"3406abaf7a310dccf9051d659bfee227161e2246","bytes":27843,"sha256":"344a9cda0e9e9a019bd052667da2fcd0b3052ab603bca4c2db30f5edcde37aaa"},{"path":"public/web-audio/sfx/attack-effects/slash.ogg","sha":"e4b1c0447ab0e1e08d59da3ae08642c421716855","bytes":9234},{"path":"public/sfx/attack-effects/impact.mp3","sha":"66c38f789534bc134b2917ffe93ab009b9e812f7","bytes":15931,"sha256":"8e1600a9af8d3d11483b02f8ee3c5e9b3d2a53d690617a5b63ed6283e925cc0d"},{"path":"public/web-audio/sfx/attack-effects/impact.ogg","sha":"2d8a8b91f9e6bc979598b905f387a1de6663c808","bytes":5178},{"path":"public/sfx/attack-effects/fire.mp3","sha":"dfb635935b246dbbe8bceef4d12e589ebf1080cc","bytes":63580,"sha256":"605bd12c9c84b3a8aece0b57151a0051cb7c687167650cd24dd66ad8a25019b6"},{"path":"public/web-audio/sfx/attack-effects/fire.ogg","sha":"042456f833e6bc9f20e3cd693fd272af8fb6f212","bytes":19792},{"path":"public/sfx/attack-effects/lightning.mp3","sha":"e52b4d45d391cf66dc545336a982dae434ec8eee","bytes":54805,"sha256":"a23c4a230e9482d6e658b85db5b8180c0747e9a2f650f1fd3279a874f992fd73"},{"path":"public/web-audio/sfx/attack-effects/lightning.ogg","sha":"754b75dac706dc06223d6b9d2a481a5631d1c6cf","bytes":22039},{"path":"public/sfx/attack-effects/flash.mp3","sha":"fe27594b13242d7d33a33aa66a3822cf6405add7","bytes":56055,"sha256":"226a13eb477241a8efaa34422addec4c469ae03f359d9c4f62b41ab73cfcfe3f"},{"path":"public/web-audio/sfx/attack-effects/flash.ogg","sha":"58d9f827dd524b21c3c37dafcf87d855d1693c03","bytes":19596},{"path":"public/sfx/attack-effects/wind.mp3","sha":"cc09c382a06792944e1a9ed1fe92baeaf9ef06e0","bytes":60444,"sha256":"920c6da5a51039c9b0e265b418011f93fea4c68b7aaa589b8eb3d7495e5daab9"},{"path":"public/web-audio/sfx/attack-effects/wind.ogg","sha":"1b6097228b94e46b2c9e5499c351dab143257bf3","bytes":17375},{"path":"public/sfx/attack-effects/laser.mp3","sha":"8b8cb2fe4e0e36ad34326867796795d1e6879f10","bytes":99955,"sha256":"3bbfd752ecbdc23176feb11bf240d449465afe2c91f534ebb9b2b3721aaea369"},{"path":"public/web-audio/sfx/attack-effects/laser.ogg","sha":"c22302e04682bd4b083b79c06a0f287046273636","bytes":30903},{"path":"public/sfx/attack-effects/drain.mp3","sha":"d30fa2cc8c5dbe302bd4404af48b3fedb51c0da0","bytes":63576,"sha256":"46e96e62acd0e16cba13415abd5a02fff2683b3934bac04d1502454ac90fcce0"},{"path":"public/web-audio/sfx/attack-effects/drain.ogg","sha":"fae09aded4d0d356b8e4b655449438c9b56da9a3","bytes":18243},{"path":"public/sfx/attack-effects/shockwave.mp3","sha":"7b20b836cbb9016c13627f159b7d8921496c8508","bytes":27841,"sha256":"e39b4f99c55d53dd1261115a086d89f6d023dcd571ea9a85e1bfa026b77d5cfd"},{"path":"public/web-audio/sfx/attack-effects/shockwave.ogg","sha":"bcc597b54ebf74c3d8aa83dd9e0dd404c9b64da5","bytes":8629},{"path":"public/sfx/attack-effects/critical.mp3","sha":"a1e893b50b5711e0d8a9cdb21ce1faeb4656baf6","bytes":27849,"sha256":"ffe67597c521c2e4f4aad326b0d271cd3b6817408d6ae1a4fda8688462d08792"},{"path":"public/web-audio/sfx/attack-effects/critical.ogg","sha":"995ade7a53e28dddffa8380a0cea64981774363e","bytes":8120},{"path":"public/sfx/attack-effects/finisher.mp3","sha":"1c588354dbe16670371ba953df3886a4d6f49495","bytes":14056,"sha256":"85bc016f7cd3523ac635ff73898146deae3264a6adf24dfb678ba29f4ed2484d"},{"path":"public/web-audio/sfx/attack-effects/finisher.ogg","sha":"cfe85b164b92888f7e2d489bcaa4de1e7508d644","bytes":5248},{"path":"public/sfx/attack-effects/explosion.mp3","sha":"9bc33e0f4a1e5fa5e8346f086cfc7e2bf30672d3","bytes":37874,"sha256":"8f7cb05a42c8f3c02faf349cd927f0c86e931c44234fe1c90a1dcdf35a667873"},{"path":"public/web-audio/sfx/attack-effects/explosion.ogg","sha":"44d8c3bfe40b30067cc666bd0499c45c3054cfef","bytes":12102},{"path":"public/sfx/status-effects/block.mp3","sha":"b24ae83097d0474e569c9482781b576b7a0f7619","bytes":45409,"sha256":"c6ea84c6a4b3936e2abe0715096ec292a6c75eedcbe1338fb6c3c7d60065d939"},{"path":"public/web-audio/sfx/status-effects/block.ogg","sha":"fa51f2ea7fa9dd62359c08dfca4b8f6476b72aa3","bytes":17364},{"path":"public/sfx/status-effects/heal.mp3","sha":"ef7614f15fba94f198fc40d3dec4a1537741b7ae","bytes":51691,"sha256":"a8fe92e899020f64abfa55b6e809f4d54aefd743da9f9abd9d2f5ba4e5791b9e"},{"path":"public/web-audio/sfx/status-effects/heal.ogg","sha":"c114cc494b3528d19af8d1a1886ae504c8ef0bea","bytes":22237},{"path":"public/sfx/status-effects/buff.mp3","sha":"b7a615722357ef82fc3e35f1409b5a20eeb1de29","bytes":51675,"sha256":"bfe68ea608424e9660ee03136fdc6aea743bd86c395ca18caa00709896fea1e3"},{"path":"public/web-audio/sfx/status-effects/buff.ogg","sha":"69731dc8e44bae1850195f3134e299f25766fa49","bytes":16400},{"path":"public/sfx/status-effects/strength.mp3","sha":"86284e43c4527af8c6542c8beb128ab492b1d7c0","bytes":327526,"sha256":"a09c77b801b42117163aa96dbcb87c32688c5c88d08a124272380794595d02ad"},{"path":"public/web-audio/sfx/status-effects/strength.ogg","sha":"727523478e03041bab23aace1953a4011efb04d7","bytes":98312},{"path":"public/sfx/status-effects/debuff.mp3","sha":"fba8c24483c8544ebef3991df418bf7afddd906b","bytes":72366,"sha256":"eda6a61eefb33d7235a882de443d71786d39c07de2d9611878eaea0b298b01ad"},{"path":"public/web-audio/sfx/status-effects/debuff.ogg","sha":"07c66ed99c13ed4909c22bb95e56eaab48740360","bytes":21170},{"path":"public/sfx/status-effects/weak.mp3","sha":"ac08bd8404294f1ed144c3441fe0e49cda2c5d6b","bytes":56055,"sha256":"9ef97473296ff7e9c621e35a3bd324cb540050ef071130cc97ad908254d5eaff"},{"path":"public/web-audio/sfx/status-effects/weak.ogg","sha":"4872c3076fc79f6786d6e3019eab99507537a216","bytes":18459},{"path":"public/sfx/status-effects/vulnerable.mp3","sha":"19286b89ccded7943070ae23bb001141e96bb62b","bytes":71731,"sha256":"4349750ea00847a061675d26828462877a6c797d905ae75cf59690b1a960ccf9"},{"path":"public/web-audio/sfx/status-effects/vulnerable.ogg","sha":"6cbaae092131126fa001799783dffc06d32ef637","bytes":22941},{"path":"public/sfx/status-effects/poison.mp3","sha":"fba8c24483c8544ebef3991df418bf7afddd906b","bytes":72366,"sha256":"eda6a61eefb33d7235a882de443d71786d39c07de2d9611878eaea0b298b01ad"},{"path":"public/web-audio/sfx/status-effects/poison.ogg","sha":"956cbc7054f3d0dfd3599e875a410a8fa74ec168","bytes":21170},{"path":"public/sfx/attack-effects/projectile.mp3","sha":"34cc37d0455257df787e04fcd9af7162ffb2ac85","bytes":51667,"sha256":"2168a9d004da1e9a63979bbde135ec46d874536dbb97001372d635de0ef72f51"},{"path":"public/web-audio/sfx/attack-effects/projectile.ogg","sha":"7c965f386b6fe32dadc69164e8817fa417d7a2c2","bytes":15687},{"path":"public/sfx/attack-effects/soundwave.mp3","sha":"873c5a932423530d950420387c6a2e903fb9aaa6","bytes":21574,"sha256":"b797469d380dbfca75a30b962fed28873ffc679c2fba1371a767dbc2a2556cfc"},{"path":"public/web-audio/sfx/attack-effects/soundwave.ogg","sha":"bda0a2e9f7429fdca2b241912eadcd1a1f98a21e","bytes":6856},{"path":"public/sfx/attack-effects/poison.mp3","sha":"fba8c24483c8544ebef3991df418bf7afddd906b","bytes":72366,"sha256":"eda6a61eefb33d7235a882de443d71786d39c07de2d9611878eaea0b298b01ad"},{"path":"public/web-audio/sfx/attack-effects/poison.ogg","sha":"5c018266157c343dfcfd02c80e6a773e100c7560","bytes":21170},{"path":"public/sfx/attack-effects/plant.mp3","sha":"909a637ad5ac8235d91e2bc0508d39e29bd40ff3","bytes":39755,"sha256":"3751d478f49f89cbaac77473793d04e64785a9d37ffd7bb6a693b56600b5d567"},{"path":"public/web-audio/sfx/attack-effects/plant.ogg","sha":"0f88fbed8b295c64c76c3e09496caed1fe585cd8","bytes":13922},{"path":"public/sfx/attack-effects/graduation.mp3","sha":"ddf2ba1722e623646d979d5aef8e17f541d526a8","bytes":42901,"sha256":"d8aba00e0cad49e99f938daff2b3307dadf2384d2b4d3693eb2877c206c34bdf"},{"path":"public/web-audio/sfx/attack-effects/graduation.ogg","sha":"223f5605dc29346b4dbcb26edcc56a1fcc431d29","bytes":18124}];
assert.equal(pinned.length,m.TRAVELER_BATTLE_SFX_ASSETS.length*2);
for(const x of pinned){
 const bytes=await fs.readFile(x.path),sha256=createHash('sha256').update(bytes).digest('hex'),git=createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
 assert.equal(git,x.sha);assert.equal(bytes.length,x.bytes);
 const path=x.path.slice(7);assert.equal(webRows.find(y=>y.path===path)?.revision,sha256);assert.equal(webRows.find(y=>y.path===path)?.size,bytes.length);
 if(x.path.endsWith('.mp3')){assert.equal(sha256,x.sha256);assert.deepEqual(androidRows.find(y=>y.path===path),{path,size:bytes.length,sha256,pack:'audio-common'});}
 const probe=JSON.parse(execFileSync('ffprobe',['-v','error','-show_streams','-of','json',x.path],{encoding:'utf8'}));assert.equal(probe.streams.length,1);assert(x.path.endsWith('.mp3')?probe.streams[0].codec_name==='mp3':['opus','vorbis'].includes(probe.streams[0].codec_name));
 execFileSync('ffmpeg',['-nostdin','-v','error','-xerror','-i',x.path,'-f','null','-'],{stdio:'ignore'});
}
console.log('PASS '+tested+' real command plans / '+m.HERO_LIST.length+' protagonists / '+m.JOB_LIST.length+' jobs, actual weakness/critical, phase, summon, status, combo, defeat, multi-hit de-duplication, instant; 50 pinned existing recordings fully decoded and both Web/Android manifests.');
