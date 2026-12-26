import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {execFileSync,spawnSync} from 'node:child_process';
import {appendFileSync,existsSync,lstatSync,mkdirSync,readFileSync,writeFileSync,rmSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

// Diagnostic-only: both jobs use the same exact product and strict 1/6.
// The observer only records synthetic browser outcomes, reads saves, and observes HTTP.
const out=path.resolve('tmp/rush197-cone-equivalence');
const dirs=new Set(['.agents','.github','_generated','build-tools','docs','native-arcade','public','scripts','server','src','tools','vendor']);
const removedRoots=new Set(['android','art','assets','assets-source','build','electron','ios']);
const proofOnly=new Set(['.github/workflows/rush197-cone-equivalence-proof.yml','scripts/test-rush197-cone-equivalence.mjs']);
const product='dc83b2765ee01c22b125156b5dce82a9e51c67cf';
const productTree='7191b005738427b889438495b8a8a41d33b32b97';
const expectedInventory='efaedb2919e8f5828783524f25709291888882d0c6dd3caa21565f9b0698a65c';
const expectedPublic='39813e34f6898eaf805e8b69ffa4709ec2a7b81ac3dbb4914d0fe205013d0522';
const origin='scripts/test-pocket-seventeenth-wave-rush-browser.mjs';
const sourceSha='c750625ab8d8863029ee4f6cef02f73083cac463c726fef6d82edb5f219f091f';
const hash=b=>createHash('sha256').update(b).digest('hex');
const git=(...args)=>execFileSync('git',args,{maxBuffer:32*1024*1024});
const parseRows=raw=>raw.toString('utf8').split('\0').filter(Boolean).map(line=>{
 const k=line.indexOf('\t'),[mode,type,sha]=line.slice(0,k).split(' ');
 return {line,mode,type,sha,p:line.slice(k+1)};
});
const joinRows=rows=>Buffer.from(rows.map(x=>x.line).join('\0')+'\0');
const needed=p=>!p.includes('/')||dirs.has(p.split('/')[0]);
function write(name,value){writeFileSync(path.join(out,name),JSON.stringify(value,null,2)+'\n');}
function inventory(){
 const variant=process.env.RUSH_CONE_PROOF_CHECKOUT;
 assert(['full','cone'].includes(variant));
 assert.equal(process.env.RUSH_CONE_PROOF_PRODUCT,product);
 const head=git('rev-parse','HEAD').toString().trim(),rawCommit=git('cat-file','-p','HEAD').toString('utf8');
 const parents=rawCommit.split('\n').filter(x=>x.startsWith('parent ')).map(x=>x.slice(7));
 assert.deepEqual(parents,[product],'proof child must be based on the exact unreferenced product');
 const all=parseRows(git('ls-tree','-r','-z','HEAD'));
 assert.equal(all.filter(r=>proofOnly.has(r.p)).length,2);
 const rows=all.filter(r=>!proofOnly.has(r.p));
 assert.equal(rows.length,43650);assert.equal(hash(joinRows(rows)),expectedInventory,'all clean product path/mode/blob IDs');
 const publicRows=rows.filter(r=>r.p.startsWith('public/'));
 assert.equal(publicRows.length,33074);assert.equal(hash(joinRows(publicRows)),expectedPublic);
 const retained=rows.filter(r=>needed(r.p)),omitted=rows.filter(r=>!needed(r.p));
 assert.equal(retained.length,42539);assert.equal(omitted.length,1111);
 assert.deepEqual(new Set(omitted.map(r=>r.p.split('/')[0])),removedRoots);
 const flags=new Map(git('ls-files','-v','-z').toString('utf8').split('\0').filter(Boolean).map(s=>[s.slice(2),s[0].toUpperCase()]));
 const shape=[];
 for(const row of all){
  assert(flags.has(row.p),'missing index path '+row.p);
  const want=variant==='full'||needed(row.p);
  assert.equal(flags.get(row.p)==='S',!want,'skip-worktree scope '+row.p);
  if(!want){assert(!existsSync(row.p),'excluded path unexpectedly materialized '+row.p);continue;}
  const st=lstatSync(row.p);
  if(row.mode==='120000')assert(st.isSymbolicLink(),row.p);
  else if(row.mode==='160000')assert(st.isDirectory(),row.p);
  else assert(st.isFile(),row.p);
  if(!proofOnly.has(row.p)&&needed(row.p))shape.push({p:row.p,mode:row.mode,sha:row.sha,bytes:st.size});
 }
 assert.equal(shape.length,42539);
 const pubShape=shape.filter(x=>x.p.startsWith('public/'));
 assert.equal(pubShape.length,33074);
 git('diff','--quiet','--no-ext-diff','HEAD','--');
 const files=Object.fromEntries([
  'public/android-asset-pack-manifest.json','src/generated/androidAssetPackVersions.ts',origin,'scripts/fixtures/pocket-natural-shards.mjs','pnpm-lock.yaml','package.json'
 ].map(p=>[p,{bytes:lstatSync(p).size,sha256:hash(readFileSync(p))}]));
 assert.equal(files[origin].sha256,sourceSha);
 assert.equal(files['public/android-asset-pack-manifest.json'].sha256,'0daf41d74eb76e9073fc4aceecc6b52cc442b8b9516f8a80be3b4b7f07dca102');
 assert.equal(files['src/generated/androidAssetPackVersions.ts'].sha256,'ee61014fe5e5fa2ef667af59bdf89fc93fd209d536b9eac9f6866d64abc6cf87');
 write('inventory.json',{variant,head,product,productTree,productInventory:expectedInventory,publicInventory:expectedPublic,allProductPaths:rows.length,visibleProductPaths:variant==='full'?43650:42539,requiredPaths:shape.length,publicPaths:publicRows.length,retainedShapeSha256:hash(JSON.stringify(shape)),publicShapeSha256:hash(JSON.stringify(pubShape)),files,omittedRootFolders:[...removedRoots].sort(),manifestContentVersion:JSON.parse(readFileSync('public/android-asset-pack-manifest.json','utf8')).contentVersion});
 write('public-paths.json',publicRows.map(r=>'/'+r.p.slice('public/'.length)));
 console.log('Exact clean product required physical paths: '+shape.length+', public '+pubShape.length+', variant '+variant+', metadata '+expectedInventory);
}

export function createNaturalObserver(){
 const dir=process.env.RUSH_CONE_PROOF_OUTPUT;
 assert(dir,'proof output required');
 const pub=new Set(JSON.parse(readFileSync(dir+'/public-paths.json','utf8')));
 const global=new Set(),globalReq=new Set(),f=dir+'/cases.jsonl';
 const emit=x=>appendFileSync(f,JSON.stringify(x)+'\n');
 const normalize=url=>{const u=new URL(url);if(u.hostname!=='127.0.0.1')return null;return u.pathname.replace(/\.pocket-four-new-natural-\d+-\d+\.tsx/g,'__pocket-natural-fixture__.tsx').replace(process.cwd(),'/_repo_');};
 function isAsset(p){let decoded=p;try{decoded=decodeURIComponent(p);}catch{}return pub.has(decoded)||/\.(?:mp3|ogg|wav|m4a|webp|png|jpg|jpeg|svg|wasm|woff2?)$/i.test(decoded);}
 const add=(set,value)=>set.add(JSON.stringify(value));
 const sorted=set=>[...set].sort().map(JSON.parse);
 let ordinal=0;
 return {
  start(plan,info){
   const index=ordinal++*plan.count+(plan.index-1);emit({type:'start',index,...info});
   const req=new Set(),responses=new Set(),failures=new Set();
   return {
    attach(page){
     page.on('request',r=>{const p=normalize(r.url());if(!p)return;globalReq.add(p);if(isAsset(p))req.add(p);});
     page.on('response',r=>{const p=normalize(r.url());if(!p)return;const item=[p,r.status(),(r.headers()['content-type']||'').toLowerCase()];add(global,item);if(isAsset(p))add(responses,item);});
     page.on('requestfailed',r=>{const p=normalize(r.url());if(p)add(failures,[p,r.failure()?.errorText||'']);});
    },
    finish(outcome,saved){
     emit({type:'finish',index,outcome,saved,assetRequests:[...req].sort(),assetResponses:sorted(responses),requestFailures:sorted(failures)});
     writeFileSync(dir+'/http-global.json',JSON.stringify({requestPaths:[...globalReq].sort(),responses:sorted(global)}));
    }
   };
  }
 };
}

export function instrument(){
 const src=readFileSync(origin,'utf8');assert.equal(hash(src),sourceSha);
 const inject=(s,anchor,replacement)=>{
  assert.equal(s.split(anchor).length,2,'exact single observer anchor '+anchor.slice(0,80));return s.replace(anchor,replacement);
 };
 let s="import {createNaturalObserver as __createConeObserver} from './test-rush197-cone-equivalence.mjs';\nconst __coneObserver=__createConeObserver();\n"+src;
 const plan="console.log('Natural Rush browser shard '+plan.index+'/'+plan.count+': '+plan.cases.length+' of '+plan.total+' scenarios');";
 s=inject(s,plan,plan+"\n assert.equal(plan.total,1364);assert.equal(plan.index,1);assert.equal(plan.count,6);assert.equal(plan.cases.length,228);");
 const loop="for(const [width,height,touch,wins,mode,unqualified,activeTimeout,browseOnly,shadowCase,wordCase,bracketCase,parcelCase,batchTest] of plan.cases){";
 s=inject(s,loop,loop+"\n  const __coneCase=__coneObserver.start(plan,{mode:mode.type,id:mode.id,width,height,touch,wins,unqualified:!!unqualified,activeTimeout:!!activeTimeout,browseOnly:!!browseOnly,shadowCase:shadowCase??null,wordCase:wordCase??null,bracketCase:bracketCase??null,parcelCase:parcelCase??null,batchTest:batchTest??null});");
 const listen="p.setDefaultTimeout(12500);const errors=[];p.on('pageerror',e=>errors.push(e.message));";
 s=inject(s,listen,listen+"\n  __coneCase.attach(p);");
 const verdict='await verdict.waitFor();';
 s=inject(s,verdict,verdict+"\n  const __coneOutcome=await verdict.getAttribute('data-outcome');");
 const close='await cdp?.detach();await p.close();';
 assert.equal(s.split(close).length,3,'both original successful close paths');
 s=s.split(close).join('const __coneSaved=await saved();'+close+'\n  __coneCase.finish(__coneOutcome,__coneSaved);');
 return s;
}
function run(){
 const inv=JSON.parse(readFileSync(path.join(out,'inventory.json'),'utf8'));
 assert.equal(inv.product,product);assert.equal(process.env.POCKET_NATURAL_SHARD,'1/6');
 assert(!process.env.POCKET_NATURAL_ONLY,'do not filter genuine shard');
 assert(!process.env.QA_OUTPUT,'do not add capture flags to natural');
 const temp='scripts/.rush197-cone-diagnostic-observer.mjs';
 assert(!existsSync(temp));
 const s=instrument();writeFileSync(temp,s);
 write('observer.json',{sourceSha256:sourceSha,observedSourceSha256:hash(s),identicalFlags:{NODE_OPTIONS:process.env.NODE_OPTIONS,POCKET_NATURAL_SHARD:process.env.POCKET_NATURAL_SHARD},strictSource:true});
 console.log('READ-ONLY observer source SHA '+hash(s));
 let result;
 try{
  result=spawnSync(process.execPath,[temp],{stdio:'inherit',env:{...process.env,RUSH_CONE_PROOF_OUTPUT:out}});
 }finally{rmSync(temp,{force:true});}
 const rows=existsSync(path.join(out,'cases.jsonl'))?readFileSync(path.join(out,'cases.jsonl'),'utf8').trim().split('\n').filter(Boolean).map(JSON.parse):[];
 const starts=rows.filter(x=>x.type==='start'),finishes=rows.filter(x=>x.type==='finish');
 const actual=finishes.map(x=>({index:x.index,outcome:x.outcome,saved:x.saved}));
 write('result.json',{variant:inv.variant,product,exitCode:result?.status??null,signal:result?.signal??null,started:starts.length,finished:finishes.length,caseIdentitySha256:hash(JSON.stringify(starts)),actualOutcomeAndSaveSha256:hash(JSON.stringify(actual)),actual,complete:result?.status===0&&starts.length===228&&finishes.length===228});
 assert.equal(result?.status,0,'original strict natural assertion exit');
 assert.equal(starts.length,228);assert.equal(finishes.length,228);
 for(let i=0;i<228;i++){assert.equal(starts[i].index,6*i);assert.equal(finishes[i].index,6*i);if(starts[i].wins)assert.equal(finishes[i].outcome,'clear');else assert(['mistake','time'].includes(finishes[i].outcome));}
 console.log('Verified 228 exact real natural cases; case identity, actual outcome and save receipts complete.');
}
if(fileURLToPath(import.meta.url)===path.resolve(process.argv[1]??'')){
 mkdirSync(out,{recursive:true});
 if(process.argv[2]==='inventory')inventory();
 else if(process.argv[2]==='run')run();
 else throw Error('expected inventory or run');
}
