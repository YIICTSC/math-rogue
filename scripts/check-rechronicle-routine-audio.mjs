// Run in the full media checkout: node scripts/check-rechronicle-routine-audio.mjs
// Tests the decoded signal (a valid Ogg header and nominal duration can still be digital silence).
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';

export function checkRoutineClip(id, bytes) {
  const p=spawnSync('ffmpeg',['-v','error','-xerror','-threads','1','-i','pipe:0','-vn','-ac','1','-ar','16000','-f','f32le','pipe:1'],{input:bytes,maxBuffer:2_000_000});
  if(p.error)throw p.error;
  assert.equal(p.status,0,`${id}: ${p.stderr.toString()}`);
  let energy=0,peak=0,block=0,activeMs=0;
  const n=p.stdout.length/4;
  assert.ok(Number.isInteger(n) && n>=.18*16000 && n<=1.3*16000,`${id}: expected a short .18–1.30 s interjection`);
  for(let i=0;i<n;i++){
    const v=p.stdout.readFloatLE(i*4);
    assert.ok(Number.isFinite(v),id+': non-finite sample');
    peak=Math.max(peak,Math.abs(v));energy+=v*v;block+=v*v;
    if((i+1)%160===0){if(Math.sqrt(block/160)>.012)activeMs+=10;block=0;}
  }
  const rms=Math.sqrt(energy/n);
  assert.ok(peak>=.06 && rms>=.008 && activeMs>=60,`${id}: too quiet (peak=${peak}, rms=${rms}, activeMs=${activeMs})`);
  return {seconds:n/16000,rms,peak,activeMs};
}
export const routineHeroes=['ronin','akari','ren',...['lyria','celis','flora','noctia','aurene','ignis','leon','orion','leif'].map(h=>'dungeons2-'+h)];
if(process.argv[1] && fileURLToPath(import.meta.url)===resolve(process.argv[1])){
  const edits=readFileSync('docs/re-chronicle/voice-edits.csv','utf8').trim().split(/\r?\n/).slice(1).map(line=>line.split(',')).filter(([,cue])=>cue==='attack'||cue==='jump');
  const keys=edits.map(([hero,cue])=>hero+'/'+cue);
  const expected=routineHeroes.flatMap(h=>[h+'/attack',h+'/jump']);
  assert.deepEqual(keys.sort(),expected.sort(),'every one of 12 actors must have exactly one attack and jump source');
  for(const id of keys)checkRoutineClip(id,readFileSync(`public/sfx/rechronicle/${id}.ogg`));
  console.log('24/24 short routine voice recordings contain audible signal');
}
