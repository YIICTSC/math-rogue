import assert from 'node:assert/strict';import{build}from'esbuild';
const module=async path=>{const b=await build({entryPoints:[path],bundle:true,write:false,format:'esm',platform:'node'});return import('data:text/javascript;base64,'+Buffer.from(b.outputFiles[0].text).toString('base64'));};
const {createStudentAudio}=await module('src/components/school-dungeon/student/audio.ts'),{chronicleVoicePath}=await module('src/components/school-dungeon/chronicles/voices.ts');
let now=0,allow=true,resolve;const calls=[];const port={playDungeonChronicleVoiceFile:(actor,action)=>{calls.push([actor,action]);return new Promise(r=>resolve=r);},canPlayConversationVoice:()=>allow,playDungeons2VoiceFile:()=>Promise.resolve(true),playDungeonsAbilitySound(){},playAttackEffectSound(){},playStatusEffectSound(){},playBattleSound(){},playHighSchoolVoiceFile(){},playMagicVoiceFile(){}};
const c=createStudentAudio(port,()=>now,()=>0);
for(const action of ['throw','swing','read','use','shoot','pickup','equip','stairs','trap','damage','heal','win','defeat','talk','ultimate','transform']){
 now+=5000;c.play('high-school-warrior',action);assert.equal(calls.at(-1)[1],action);const n=calls.length;now+=5000;c.play('dungeons2-lyria','read');assert.equal(calls.length,n,'pending speech must not overlap');resolve(true);await new Promise(r=>setImmediate(r));
}
allow=false;const count=calls.length;now+=5000;c.play('high-school-warrior','read');assert.equal(calls.length,count);
assert.equal(chronicleVoicePath('npc-story','reveal'),undefined);assert.equal(chronicleVoicePath('../private','read'),undefined);assert.equal(chronicleVoicePath('dungeons2-lyria','../secret'),undefined);assert.equal(chronicleVoicePath('npc-story','attack'),undefined);
// All nine protagonists suppress speech but retain effects, even with an enabled voice port.
const {PROTAGONISTS,isElementaryProtagonist}=await module('src/three/protagonistCatalog.ts');
const kids=PROTAGONISTS.filter(p=>isElementaryProtagonist(p.id));assert.equal(kids.length,9);
allow=true;let effects=0;for(const key of ['playDungeonsAbilitySound','playAttackEffectSound','playStatusEffectSound','playBattleSound'])port[key]=()=>effects++;
const childCalls=calls.length;for(const {id} of kids)for(const action of ['attack','throw','swing','read','use','shoot','pickup','equip','stairs','trap','damage','heal','win','defeat','talk','ultimate','transform','projectile','item','skill']){now+=5000;c.play(id,action);assert.equal(calls.length,childCalls);assert.equal(chronicleVoicePath(id,action),undefined);}
assert.equal(effects,9*20);assert.equal(chronicleVoicePath('high-school-warrior','attack'),'sfx/dungeons-chronicles/high-school-warrior/attack.ogg');
console.log('PASS: 180 elementary action/SE cases; no voice, all effects retained.');
console.log('PASS: 16 action-specific established voices, speech/mute gates, no overlap, silent NPC event policy and strict path validation.');

now+=5000;const beforeWalk=calls.length;c.play('high-school-warrior','walk',true);assert.equal(calls.length,beforeWalk);assert.equal(chronicleVoicePath('high-school-warrior','walk'),undefined);
