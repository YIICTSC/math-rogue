import assert from 'node:assert/strict'
import {build} from 'esbuild'
const built=await build({stdin:{contents:"export * from './flight';export * from './endingAlbum'",resolveDir:'src/mini-games/star-rescue'},bundle:true,platform:'node',format:'esm',write:false})
const g=await import('data:text/javascript;base64,'+Buffer.from(built.outputFiles[0].contents).toString('base64'))
const {allPostcards,albumPilots,albumFeats,decode,expedition,nextStage,offer,postcardsFor,replay}=g
assert.equal(albumPilots.length,26)
assert.equal(albumFeats.length,6)
assert.equal(new Set(allPostcards).size,32)
const plan=(route,op='add',mix=['add','sub'])=>({route,op,mix,limit:9})
const path=[plan('calm'),plan('ice','mix',['add','sub','mul','div']),plan('garden'),plan('mist')]
function completed(pilot='high-school-warrior',difficulty='hard',changes={}){
 const seed=4361,r=expedition(seed,'add',9,'calm',pilot)
 const kit=[]
 for(let step=6;step<=18;step+=6)kit.push(offer({...r,step,kit})[0])
 return nextStage({...r,...path[3],step:24,phase:'result',stars:40,difficulty,kit,
  stats:{stars:25,down:0,misses:0,damage:0},
  book:{...r.book,path,secrets:['mist'],finds:path.map(x=>x.route)},...changes})
}
for(const pilot of albumPilots){
 const r=completed(pilot.id)
 assert.equal(r.phase,'clear')
 assert.deepEqual(r.book.album,['pilot:'+pilot.id,'feat:starlight','feat:cartographer','feat:ace','feat:mixed','feat:secret'])
 assert.deepEqual(r.book.album,r.book.albumFresh)
 assert.deepEqual(decode(JSON.stringify(r)),r)
 for(const mode of ['again','surprise','practice']){
  const next=replay(r,mode,6921)
  assert.deepEqual(next.book.album,r.book.album)
  assert.equal(next.book.albumFresh,undefined)
 }
 const second=completed(pilot.id,'hard',{book:{...r.book}})
 assert.deepEqual(second.book.album,r.book.album)
 assert.deepEqual(second.book.albumFresh,[])
}
const old=completed()
delete old.book.album
delete old.book.albumFresh
const migrated=decode(JSON.stringify(old))
assert.deepEqual(migrated.book.pages,old.book.pages)
assert.deepEqual(migrated.book.album,postcardsFor(old))
assert.equal(migrated.book.albumFresh,undefined)
assert.deepEqual(decode(JSON.stringify(migrated)),migrated)
const damaged=completed()
damaged.book.album=['pilot:high-school-warrior','pilot:https://example.test','feat:ace','feat:ace',42,{},'feat:extreme']
damaged.book.albumFresh=['pilot:nope','feat:ace','feat:extreme','feat:ace']
const clean=decode(JSON.stringify(damaged))
assert.deepEqual(clean.book.albumFresh,['feat:ace'])
assert.deepEqual(clean.book.album.slice(0,3),['pilot:high-school-warrior','feat:ace','feat:extreme'])
assert(!clean.book.album.some(x=>x.includes('https')))
assert.equal(postcardsFor(completed(undefined,'extreme')).includes('feat:extreme'),true)
assert.equal(postcardsFor(completed(undefined,'safe')).includes('feat:ace'),false)
assert.equal(postcardsFor(completed(undefined,'safe',{stars:39})).includes('feat:starlight'),false)
assert.equal(postcardsFor(expedition(1,'add',5,'calm')).includes('feat:secret'),false)
assert.equal(decode(JSON.stringify({...completed(),pilot:'not-a-pilot'})),null)
console.log('PASS 26 pilot IDs × 3 replay modes, 6 achievements, legacy migration, idempotence and malformed IDs')
