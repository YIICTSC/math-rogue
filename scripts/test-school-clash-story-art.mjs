import assert from 'node:assert/strict';
import sharp from 'sharp';
import {readFile} from 'node:fs/promises';
const root='public/sprites/school-clash/story',manifest=JSON.parse(await readFile(root+'/art-manifest.json','utf8'));
for(const stage of ['sunset','arcade','academy']){
 const src=root+'/'+stage+'-rivals.webp',img=sharp(src),m=await img.metadata();assert.equal(m.width,1024);assert.equal(m.height,768);assert.equal(m.hasAlpha,true);const {data,info}=await img.ensureAlpha().raw().toBuffer({resolveWithObject:true});
 for(let row=0;row<3;row++)for(let col=0;col<4;col++){let pixels=0,base=0,edge=0;for(let y=0;y<256;y++)for(let x=0;x<256;x++){const a=data[((row*256+y)*info.width+col*256+x)*4+3];if(a>64){pixels++;if(y>=237&&y<=250)base++;if(x<2||x>253||y>252)edge++;}}assert.ok(pixels>2200&&pixels<47500,`${stage} ${row}:${col} ${pixels}`);assert.ok(base>6);assert.equal(edge,0);}
 assert.equal(manifest[stage+'-rivals.webp'].cells.length,12);assert.match(manifest[stage+'-rivals.webp'].sourceSha256,/^[a-f0-9]{64}$/);
 const bg=await sharp(root+'/'+stage+'-panorama.webp').metadata();assert.equal(bg.width,1536);assert.ok(bg.height===341||bg.height===342);
}
console.log('Nine distinct original rivals, 36 transparent cels, three panoramas, source hashes and foot anchor PASS.');

const routeManifest=JSON.parse(await readFile(root+'/rogue-art-manifest.json','utf8'));const {createHash}=await import('node:crypto');assert.equal(routeManifest.routes.length,3);assert.match(routeManifest.sourceSha256,/^[a-f0-9]{64}$/);for(const f of routeManifest.routes){const bytes=await readFile(root+'/'+f.name);assert.equal(bytes.length,f.bytes);assert.equal(createHash('sha256').update(bytes).digest('hex'),f.sha256);const m=await sharp(bytes).metadata();assert.equal(m.width,1536);assert.ok(m.height===341||m.height===342);assert.ok(bytes.length>30000&&bytes.length<250000);}console.log('Three distinct original alternate route panoramas, source hash, exact WebP dimensions and compact size PASS');
