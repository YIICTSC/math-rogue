import assert from 'node:assert/strict';
import {readdir,readFile,writeFile} from 'node:fs/promises';
import {basename,join} from 'node:path';
import {createHash} from 'node:crypto';
const release=process.env.QA_PUBLIC_PRODUCT_SHA,dist=process.env.QA_OFFICIAL_DIR;
assert.equal(release,'8abb28ba93ce7643153c243102208865d685f025');
const html=await readFile(join(dist,'index.html'),'utf8');
const tag=html.match(/<script\b[^>]*\bid=["']startup-config["'][^>]*>([\s\S]*?)<\/script>/i);assert(tag);
const entry=basename(JSON.parse(tag[1]).entry);
const lazy=(await readdir(join(dist,'assets'))).filter(f=>/^AfterSchoolRush-[\w-]+\.(js|css)$/.test(f)).sort();assert.equal(lazy.length,2);
const requests=[];
for(const name of [entry,...lazy]){
 const file='assets/'+name,body=await readFile(join(dist,file));
 requests.push({file,bytes:body.length,sha256:createHash('sha256').update(body).digest('hex')});
}
const css=await readFile(join(dist,'assets',lazy.find(x=>x.endsWith('.css'))),'utf8');
assert(css.includes('.kanji-question-6-plus')&&css.includes('.asr-quiz')&&css.includes('3.5vw'),'actual compiled distribution has the targeted layout and readability amendment');
console.log('Approved official immutable Rush quiz assets',entry,lazy.join(' '));
await writeFile(process.env.QA_OFFICIAL_MANIFEST,JSON.stringify({release,entry,lazy,requests},null,2)+'\n');
