import assert from 'node:assert/strict';
import {build} from 'esbuild';

const {outputFiles:[output]}=await build({
  entryPoints:['src/rpg/worldSyncRecovery.ts'],bundle:true,write:false,format:'esm',
});
const {RpgWorldSyncProbe,needsRpgWorldResync,RPG_WORLD_SYNC_IDLE_MS}=await import(
  'data:text/javascript;base64,'+Buffer.from(output.contents).toString('base64')
);
const probe=new RpgWorldSyncProbe();
const wire=[];
const send=p=>{wire.push(p);return true;};
let guest=8,host=8;
probe.reset(2000);
// Transition 8→9 was not delivered. No later increment is needed to catch up.
host=9;
assert(!probe.request(2000+RPG_WORLD_SYNC_IDLE_MS-1,guest,'idle',send));
assert(probe.request(2000+RPG_WORLD_SYNC_IDLE_MS,guest,'idle',send));
assert.deepEqual(wire.pop(),{type:'state-resync',revision:8});
assert(needsRpgWorldResync({revision:guest},host));
guest=host;probe.observe(10001);
assert(!needsRpgWorldResync({revision:guest},host));
assert(probe.request(13000,guest,'wake',send));
assert(!probe.request(13001,guest,'wake',send));
assert.deepEqual(wire.pop(),{type:'state-resync',revision:9});
// Bad delta still requests the full path where peer terrain caches are reset.
assert(probe.request(13001,guest,'delta',send));
assert(!probe.request(13002,guest,'delta',send));
assert.deepEqual(wire.pop(),{type:'state-resync'});
assert(needsRpgWorldResync({},host));
assert(!needsRpgWorldResync({revision:'9'},host));
assert(!needsRpgWorldResync({revision:9.5},host));
assert(!probe.request(15000,guest,'wake',()=>false));
assert(probe.request(15001,guest,'wake',send));
// A fresh (re)join must not inherit an old attempt's throttle.
probe.reset(15002);
assert(probe.request(15002,guest,'wake',send));
console.log('PASS RPG/Creative/Earth final transition recovery, no full resend when current, foreground/delta throttling and reconnect reset');
