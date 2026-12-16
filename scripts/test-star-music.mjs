// node scripts/test-star-music.mjs
import assert from 'node:assert/strict'
import {build} from 'esbuild'

// Exercise only the game's scope here. It must never start an independent player,
// rewrite global preferences, or suspend the shared effects/voice audio context.
const bundle=await build({
  entryPoints:['src/mini-games/star-rescue/useRescueMusic.ts'],
  format:'cjs',platform:'node',bundle:true,write:false,external:['react','../../services/audioService']
})
const mod={exports:{}}
new Function('module','require',bundle.outputFiles[0].text)(mod,()=>({}))

const {createRescueScore}=mod.exports
function rig(){
  let level=1,requests=[],changes=0,leases=0,silencers=0,releases=0
  function select(track,{mode,theme}){
    changes++
    if(mode==='STUDY')return
    assert.equal(mode,'NEW')
    assert.equal(theme,track==='star_tide_sky'?'star-tide':'elementary')
    requests.push(track)
  }
  const score=createRescueScore({
    acquireBgmScene(type,options){
      assert.equal(++leases,1)
      select(type,options)
      return Object.assign(()=>{releases++;leases--},{update:select})
    },
    acquireBgmSilence(){
      assert.equal(++silencers,1)
      return ()=>{silencers--}
    },
    setBgmDuckMultiplier(n){
      assert(n>0&&n<=1)
      level=n
    }
  })
  return {
    update:score.update, requests, volume:()=>silencers?0:level, changes:()=>changes,
    finish(){
      score.dispose();score.dispose()
      assert.deepEqual([level,releases,leases,silencers],[1,1,0,0])
    }
  }
}
for(const enabled of [true,false]){
  const r=rig(),set=(scene,talking=false)=>r.update(scene,enabled,talking)
  set('title')
  const flight=['calm','vein','storm','boss']
  for(const scene of flight){
    set(scene)
    const normal=r.volume()
    for(let i=0;i<3;i++){
      for(let n=0;n<100;n++)set(scene,true)
      if(enabled)assert.equal(r.volume(),normal*.5)
      set('study')
      const quiet=r.volume()
      if(enabled)assert(quiet<=normal*.25)
      set('study',true)
      if(enabled)assert.equal(r.volume(),quiet*.5)
      set('pause');set('pause')
      assert.equal(r.volume(),0)
      set('study');assert.equal(r.volume(),quiet)
      set(scene);assert.equal(r.volume(),normal)
    }
  }
  set('ending');set('ending');set('title')
  assert.deepEqual(r.requests,enabled?['paper_plane_setup','star_tide_sky','paper_plane_battle','victory','paper_plane_setup']:[])
  assert.equal(r.changes(),enabled?5:1)
  set('pause')
  r.finish()
}
const r=rig()
r.update('study',true,false)
r.update('pause',false,false)
r.update('pause',true,false)
r.update('pause',false,true)
r.update('boss',false,false)
assert.deepEqual(r.requests,['star_tide_sky'])
r.update('boss',true,true)
r.update('study',true,false)
assert.deepEqual(r.requests,['star_tide_sky','paper_plane_battle'])
r.finish()
console.log('Star Rescue music: single scope, 4 tracks, calm math, radio duck, mute, pause, retry and cleanup OK')
