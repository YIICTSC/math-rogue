import assert from 'node:assert/strict';
import {build} from 'esbuild';
const b=await build({stdin:{contents:`
export * from './src/mini-games/gakuro-fantasia/fantasiaRuinInscription';
export * from './src/mini-games/gakuro-fantasia/fantasiaEngine';
`,resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const m=await import('data:text/javascript;base64,'+Buffer.from(b.outputFiles[0].text).toString('base64'));
const p=m.createFantasiaMotion();
const snap=()=>({position:p,grounded:p.grounded,moving:p.moving,location:m.fantasiaLocation(p.x,p.z)});
assert.equal(m.canReadRuinInscription(snap()),false);
const until=(test,x,z)=>{
 for(let i=0;i<6000&&!test();i++)m.advanceFantasia(p,x,z,false,1/60);
 assert(test(),'traversal blocked at '+JSON.stringify([p.x,p.z]));
};
until(()=>p.z<-1.5,0,1);
until(()=>p.x>20,1,0);
until(()=>p.z<-6.45,0,1);
until(()=>p.x>34.5,1,0);
assert.equal(m.fantasiaLocation(p.x,p.z),'ruin');
assert.equal(m.canReadRuinInscription(snap()),false,'while moving');
m.advanceFantasia(p,0,0,false,1/60);
assert.equal(m.canReadRuinInscription(snap()),true);
for(const q of [{...snap(),grounded:false},{...snap(),location:'field'},null,
 {...snap(),position:{...p,x:m.RUIN_INSCRIPTION.x+m.RUIN_INSCRIPTION.reach+.001,z:m.RUIN_INSCRIPTION.z}}]){
 assert.equal(m.canReadRuinInscription(q),false);
}
assert.equal(m.fantasiaBlocked(m.RUIN_INSCRIPTION.x,m.RUIN_INSCRIPTION.z,m.terrainHeight(m.RUIN_INSCRIPTION.x,m.RUIN_INSCRIPTION.z)),false);
until(()=>p.x<32, -1,0);
m.advanceFantasia(p,0,0,false,1/60);
assert.equal(m.canReadRuinInscription(snap()),false);
for(const copy of Object.values(m.ruinInscriptionCopy))assert(copy.length===3&&copy.every(Boolean));
console.log('PASS ruin traversal from spawn, stationary/grounded proximity, retreat, and three language strings');
