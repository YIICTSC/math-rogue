import assert from 'node:assert/strict';
import {createRogueStory,chooseRogueRoute,chooseRogueReward,advanceStory,stepStory} from '../src/mini-games/school-clash/storyEngine.ts';
import {emptyCareer,readCareer,buyPermanent,settleCareer,routeOptions,offerPerks,rank,maxHp,ROUTES,PERKS} from '../src/mini-games/school-clash/rogueEngine.ts';
const c=emptyCareer(),seenRoutes=new Set(),seenPerks=new Set(),seenLayouts=new Set();
for(let seed=1;seed<=160;seed++){const s=createRogueStory(0,1,1,seed,'seed-'+seed,c);const routes=routeOptions(s.rogue,0,0),offers=offerPerks(s.rogue,0,0);assert.equal(new Set(routes).size,3);assert.equal(new Set(offers).size,3);routes.forEach(x=>seenRoutes.add(x));offers.forEach(x=>seenPerks.add(x));advanceStory(s);assert.equal(s.phase,'route');assert.equal(chooseRogueRoute(s,'invalid'),false);assert.equal(chooseRogueReward(s,offers[0]),false);assert.equal(chooseRogueRoute(s,routes[1]),true);assert.equal(chooseRogueRoute(s,routes[0]),false);
 for(let t=0;t<150&&!s.lock;t++)stepStory(s,{right:true});assert.ok(s.lock);seenLayouts.add(s.foes.map(e=>e.kind+':'+e.hp+':'+e.z.toFixed(3)).join('/'));}
assert.equal(seenRoutes.size,ROUTES.length);assert.equal(seenPerks.size,PERKS.length);assert.ok(seenLayouts.size>120);
function input(s){const p=s.player,foes=s.foes.filter(x=>x.hp>0);if(!foes.length)return{right:true};const e=foes.sort((a,b)=>Math.abs(a.x-p.x)+Math.abs(a.z-p.z)*170-(Math.abs(b.x-p.x)+Math.abs(b.z-p.z)*170))[0];const dx=e.x-p.x,dz=e.z-p.z;
 if(p.move||p.stun>0)return{};const dir=dx<0?{left:true}:{right:true};if(Math.abs(dz)>.105)return {...(Math.abs(dx)>75?dir:{}),[dz>0?'down':'up']:true};if(Math.abs(dx)>73||((dx<0&&p.face>0)||(dx>0&&p.face<0)))return dir;
 if(e.pose==='wind'&&p.hp<35)return{guard:true};if(p.meter>=Math.max(0,40-rank(s.rogue,'special')*6)&&foes.length>1)return{skill:true};return{light:true};
}
const paths=new Set(),builds=new Set();let wins=0,losses=0;
for(let hero=0;hero<6;hero++)for(let j=0;j<4;j++){const seed=12837+hero*73+j*318,career={...c,rank:j%2?{stock:1,vitality:1}:{}},s=createRogueStory(hero,(hero+1)%6,0,seed,'run-'+seed,career);let n=0,lastScore=0,cleared=0;const stageSet=new Set(),bossSet=new Set();advanceStory(s);
 while(n++<40000&&s.phase!=='win'&&s.phase!=='lose'){
 if(s.phase==='clear'||s.phase==='intro'){advanceStory(s);continue;}
 if(s.phase==='route'){const ids=routeOptions(s.rogue,s.stage,s.wave);const choice=(s.player.hp<70&&ids.includes('canteen'))?'canteen':j%2?ids.find(x=>x==='shortcut')||'street':'street';assert.ok(chooseRogueRoute(s,choice));continue;}
 if(s.phase==='reward'){const ids=s.rogue.offers;assert.equal(ids.length,3);const choice=(s.player.hp<70&&ids.includes('snack'))?'snack':ids.find(x=>['drive','special','recovery','heart','armor'].includes(x))||ids[0];assert.ok(chooseRogueReward(s,choice));assert.equal(chooseRogueReward(s,choice),false);continue;}
 const prev=s.wave;stepStory(s,input(s));if(s.wave>prev)cleared++;assert.ok(s.score>=lastScore);lastScore=s.score;assert.ok(s.player.hp>=0&&s.player.hp<=maxHp(s.rogue));assert.ok(s.rogue.coins>=0);stageSet.add(s.stage);if(s.foes.some(x=>x.kind===2))bossSet.add(s.stage);
 }
 assert.ok(['win','lose'].includes(s.phase),'run deadlocked '+JSON.stringify(s));if(s.phase==='win'){wins++;assert.equal(cleared,18);assert.equal(s.rogue.path.length,3);assert.equal(stageSet.size,3);assert.equal(bossSet.size,3);assert.ok(s.score>10000);assert.ok(s.rogue.earned>=15);}else losses++;
 paths.add(s.rogue.path.map(x=>x.route).join(','));builds.add(JSON.stringify(s.rogue.ranks));const result=settleCareer(c,s.rogue,s.phase==='win',s.score);assert.equal(result.attempts,1);assert.equal(settleCareer(result,s.rogue,s.phase==='win',s.score),result);console.log('ROGUE',hero,j,s.phase,s.stage+1,s.wave,s.score,'badges',result.badges,'build',JSON.stringify(s.rogue.ranks));
}
assert.ok(wins>=6,'not enough full wins: '+wins);assert.ok(paths.size>3);assert.ok(builds.size>12);
let career={...c,badges:30};for(let i=0;i<3;i++)career=buyPermanent(career,'power');assert.equal(career.rank.power,3);assert.equal(buyPermanent(career,'power'),null);assert.equal(buyPermanent(c,'vitality'),null);assert.deepEqual(readCareer(JSON.stringify(career)).rank.power,3);assert.equal(readCareer('{"rank":{"power":99},"badges":-10}').rank.power,3);
// Exact just-guard and held guard tests with real enemy telegraph and damage calculation.
for(const perfect of [true,false]){const s=createRogueStory(0,1,1,7,'parry-'+perfect,c);advanceStory(s);chooseRogueRoute(s,'street');for(let i=0;i<100&&!s.lock;i++)stepStory(s,{right:true});const p=s.player,e=s.foes[0];s.foes=[e];e.x=p.x+50;e.z=p.z;e.pose='wind';e.age=(e.kind===1?13:19)-1;e.cooldown=0;s.rogue.guardHeld=!perfect;s.rogue.perfectWindow=0;const before=p.hp,enemy=e.hp;stepStory(s,{guard:true});if(perfect){assert.equal(p.hp,before);assert.ok(e.hp<enemy);assert.equal(s.rogue.parries,1);assert.equal(s.event.kind,'parry');}else{assert.ok(p.hp<before);assert.equal(s.rogue.parries,0);assert.equal(e.hp,enemy);}}
console.log('PASS',160,'seeded route/loot/encounter layouts',seenLayouts.size,'all',seenPerks.size,'perks',wins,'full wins',losses,'real losses',paths.size,'route paths',builds.size,'builds; guard timing, permanent caps and nonduplicate settlement.');
// Perk receipts are gameplay mutations, rather than tooltip-only upgrades.
function fixture(perk){const s=createRogueStory(0,1,1,41,'effect-'+perk,c);advanceStory(s);chooseRogueRoute(s,'street');for(let i=0;i<100&&!s.lock;i++)stepStory(s,{right:true});const p=s.player,e=s.foes[0];s.foes=[e];e.x=p.x+50;e.z=p.z;e.cooldown=200;e.hp=e.maxHp=1000;if(perk)s.rogue.ranks[perk]=1;return s;}
function hit(s,action='light'){let hp=s.foes[0].hp;for(let i=0;i<90&&s.foes[0].hp===hp;i++)stepStory(s,{[action]:true});assert.ok(hp>s.foes[0].hp);return hp-s.foes[0].hp;}
assert.ok(hit(fixture('drive'))>hit(fixture()));
const focus=fixture('focus'),noFocus=fixture();hit(focus);hit(noFocus);assert.ok(focus.player.meter>noFocus.player.meter);
const spec=fixture('special'),baseSpec=fixture();stepStory(spec,{skill:true});stepStory(baseSpec,{skill:true});assert.equal(spec.player.meter-baseSpec.player.meter,6);
const assist=fixture('partner'),baseAssist=fixture();stepStory(assist,{assist:true});stepStory(baseAssist,{assist:true});assert.equal(assist.player.meter-baseAssist.player.meter,5);
const boots=fixture('boots'),baseBoots=fixture(),b=boots.player.x,bb=baseBoots.player.x;stepStory(boots,{right:true});stepStory(baseBoots,{right:true});assert.ok(boots.player.x-b>baseBoots.player.x-bb);
const heal=fixture('recovery');heal.player.hp=70;heal.foes[0].hp=1;stepStory(heal,{light:true});for(let i=0;i<60&&heal.foes[0]?.hp>0;i++)stepStory(heal,{light:true});assert.equal(heal.player.hp,73);
const fortune=fixture('fortune'),before=fortune.rogue.coins;fortune.foes[0].hp=1;for(let i=0;i<60&&fortune.foes[0]?.hp>0;i++)stepStory(fortune,{light:true});assert.ok(fortune.rogue.coins>=before+2);
const durable=fixture();durable.wave=3;durable.phase='reward';durable.rogue.offers=['heart','snack','cash'];const initialHp=durable.player.hp;assert.ok(chooseRogueReward(durable,'heart'));assert.equal(maxHp(durable.rogue),115);assert.equal(durable.player.hp,initialHp+15);assert.equal(durable.phase,'play');console.log('PASS actual player damage, hit gauge, special/assist costs, movement, kill recovery, currency and max health.');
const {readRogueCheckpoint}=await import('../src/mini-games/school-clash/rogueSave.ts');
const checkpoint=createRogueStory(1,2,1,1023,'resume-1',c);advanceStory(checkpoint);assert.deepEqual(readRogueCheckpoint(JSON.stringify(checkpoint),c),checkpoint);
assert.equal(readRogueCheckpoint(JSON.stringify({...checkpoint,phase:'play'}),c),null);assert.equal(readRogueCheckpoint(JSON.stringify({...checkpoint,stage:99}),c),null);assert.equal(readRogueCheckpoint(JSON.stringify({...checkpoint,rogue:{...checkpoint.rogue,ranks:{drive:999}}}),c),null);
assert.equal(readRogueCheckpoint(JSON.stringify(checkpoint),{...c,settled:['resume-1']}),null);const receipt=JSON.stringify(checkpoint);const resumed=readRogueCheckpoint(receipt,c);assert.deepEqual(routeOptions(resumed.rogue,0,0),routeOptions(checkpoint.rogue,0,0));console.log('PASS checkpoint restore, determinism, terminal duplicate and malformed save rejection');
