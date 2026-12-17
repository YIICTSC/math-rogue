import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { getHumanoidEnemyVoiceDurationMs as cap } from '../src/data/humanoidEnemyVoiceDuration.ts';
const fixture=[["hs_00/skill",2730],["hs_01/defeat",3210],["hs_03/attack",2730],["hs_07/defense",2890],["hs_08/attack",2730],["hs_14/attack",2730],["hs_17/defense",2730],["hs_24/attack",2730],["hs_36/damage",2890],["hs_36/skill",2730],["hs_37/defense",3050],["hs_52/defense",2890],["mg_03/attack",2730],["mg_13/damage",2720],["mg_13/defeat",3260],["mg_13/skill",2650],["mg_19/damage",2970],["mg_19/defeat",2950]];
const known=new Map(fixture.map(([id,length])=>[id,length+140]));
const actions=['spawn','attack','defense','skill','damage','defeat'];
let changed=0; let unchanged=0;
for(const [prefix,theme,total] of [['hs','high-school',53],['mg','magic',22]]) {
 for(let i=0;i<total;i++) for(const action of actions) {
  const id=prefix+'_'+String(i).padStart(2,'0');
  const actual=cap({theme,id},action,2600);
  const floor=known.get(id+'/'+action);
  assert.equal(actual,floor??2600);
  assert.equal(cap({theme,id},action,1200),floor??1200);
  assert.equal(cap({theme,id,voiceSet:'standard'},action,9999),9999);
  assert.equal(cap({theme,id,voiceSet:'vacation'},action,2600),7500);
  assert.equal(cap({theme,id,voiceSet:'vacation'},action,9000),9000);
  if(floor){console.log(id,action,'duration',floor-140,'cap',actual);changed++;} else unchanged++;
 }
}
assert.equal(changed,18);assert.equal(unchanged,432);
const s=readFileSync(new URL('../src/services/audioService.ts',import.meta.url),'utf8');
const method=s.slice(s.indexOf('  public playHumanoidEnemyVoice('),s.indexOf('  public async playMagicEventVoice('));
assert.match(method,/getHumanoidEnemyVoiceDurationMs\(profile, safeAction, maxDurationMs\)/);
assert.match(method,/effectiveMaxDurationMs,\s*false,\s*generation/);
console.log('18 standard caps, 432 standard controls, 450 vacation controls passed');
