import {pairProfile} from '../src/mini-games/school-clash/pairAssist.ts';
import assert from 'node:assert/strict';
import {ROSTER,MOVES,SPECIALS,createMatch,step} from '../src/mini-games/school-clash/engine.ts';
const tick=(s,count,input={})=>{for(let n=0;n<count;n++)step(s,input);};
const setup=(training=true)=>{const s=createMatch([0,1],[2,3],0,training);tick(s,90);s.fighters[0].x=-.45;s.fighters[1].x=.45;return s;};
let count=0;
for(let hero=0;hero<ROSTER.length;hero++)for(const move of ['light','heavy','skill','throw','assist']){
 const s=setup();s.fighters[0].hero=hero;s.fighters[0].ally=(hero+1)%6;s.fighters[0].meter=100;
 if(move==='throw'){s.fighters[0].x=-.31;s.fighters[1].x=.31;}
 step(s,{[move]:true});tick(s,move==='skill'?SPECIALS[hero].duration+90:move==='assist'?pairProfile(hero,(hero+1)%6).duration+90:MOVES[move].wind+MOVES[move].active+2);
 assert.ok(s.fighters[1].hp<100,ROSTER[hero].id+' '+move);
 assert.ok(s.fighters[0].meter>=0&&s.fighters[0].meter<=100);
 count++;
}
const guard=setup(false);guard.fighters[1].hero=0;guard.cpuWait=1000;guard.training=true;guard.fighters[1].move='light';guard.fighters[1].age=5;step(guard,{guard:true});step(guard,{guard:true});assert.equal(guard.event.kind,'parry');assert.equal(guard.fighters[0].hp,100);count++;
const block=setup();block.fighters[1].move='light';block.fighters[1].age=0;tick(block,8,{guard:true});assert.equal(block.event.kind,'block');assert.ok(block.fighters[0].hp<100&&block.fighters[0].hp>90);count++;
const dodge=setup();dodge.fighters[1].move='heavy';dodge.fighters[1].age=12;step(dodge,{dodge:true});tick(dodge,16);assert.equal(dodge.fighters[0].hp,100);count++;
const jump=setup();step(jump,{up:true});tick(jump,9);assert.ok(jump.fighters[0].y>.4);tick(jump,40);assert.equal(jump.fighters[0].y,0);count++;
const chain=setup();step(chain,{light:true});tick(chain,13);while(chain.freeze)step(chain);while(chain.fighters[0].age<11)step(chain);step(chain,{heavy:true});tick(chain,25);assert.ok(chain.fighters[0].combo>=2);count++;
const launcher=setup();launcher.fighters[0].meter=100;step(launcher,{heavy:true});tick(launcher,MOVES.heavy.wind+3);assert.equal(launcher.event.kind,'launch');assert.ok(launcher.fighters[1].vy>.08);while(launcher.freeze)step(launcher);while(launcher.fighters[0].age<MOVES.heavy.wind+MOVES.heavy.active)step(launcher);assert.ok(launcher.fighters[1].y>0);step(launcher,{skill:true});assert.equal(launcher.fighters[0].move,'skill');tick(launcher,100);assert.ok(launcher.fighters[1].hp<100);count++;
const buffer=setup();step(buffer,{light:true});tick(buffer,MOVES.light.wind);while(buffer.freeze)step(buffer);assert.equal(buffer.fighters[0].age,MOVES.light.wind);step(buffer,{heavy:true});assert.equal(buffer.fighters[0].queued,'heavy');tick(buffer,6);assert.equal(buffer.fighters[0].move,'heavy');count++;
const result=setup(false);result.cpuWait=10000;result.fighters[1].hp=1;step(result,{light:true});tick(result,130);assert.equal(result.fighters[0].wins,1);tick(result,90);result.fighters[0].x=-.4;result.fighters[1].x=.4;result.fighters[1].hp=1;step(result,{light:true});tick(result,130);assert.equal(result.phase,'result');assert.equal(result.winner,0);count++;
for(let difficulty=0;difficulty<3;difficulty++){const a=createMatch([0,1],[2,3],difficulty);const b=structuredClone(a);for(let f=0;f<22000&&a.phase!=='result';f++){step(a,{});step(b,{});}assert.deepEqual(a,b);assert.equal(a.phase,'result');assert.equal(a.winner,1);assert.ok(a.event.id>10&&a.ticks<3000);for(const f of a.fighters){assert.ok(f.hp>=0&&f.hp<=100);assert.ok(f.meter>=0&&f.meter<=100);assert.ok(Math.abs(f.x)<=5);}count++;}
console.log('School Clash checks:',count,'PASS');
