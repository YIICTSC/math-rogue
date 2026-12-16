import assert from 'node:assert/strict'
import {mkdir,writeFile} from 'node:fs/promises'
import {dirname} from 'node:path'
import {createServer} from 'vite'
const vite=await createServer({configFile:false,server:{middlewareMode:true,watch:null,hmr:false},appType:'custom',logLevel:'silent',optimizeDeps:{noDiscovery:true}})
try {
 const load=name=>vite.ssrLoadModule('/src/mini-games/gakuro-monsters/'+name+'.ts')
 const [bio,guide,ecology]=await Promise.all([load('biology'),load('guide'),load('expansionSpecies')])
 const labels={school:'若葉',forest:'森',water:'水鏡学園',mine:'岩峰工科学園',city:'雷明',volcano:'紅蓮',snow:'白銀',stars:'星詠み',dragon:'竜星',event:'イベント'}
 const serialized=(m,slot,condition,kind)=>{const {name,cost,damage,block,description,type,...effects}=m;return {slot,name,cost,damage,block,description,type,condition,kind,effects}}
 const shared=bio.catalog(bio.friend('ember'))
 const sharedMoves=[serialized(shared[6],6,'きずな2以上','shared'),serialized(shared[7],7,'Lv.2以上（または旧セーブの学習記録1以上）','shared')]
 const forms=bio.ids.map((id,index)=>{
  const number=index+1,[name,element,description,style,nextId,baseHp]=bio.species[id]
  const route=guide.family(id),{root,zone}=route,meta=ecology.expansionTraits(id)
  const parent=(id!==root&&root==='crab'?'crab':bio.ids.find(prior=>bio.nextForm(prior)===id))??null
  const next=id==='crab'?['pincer','bulwark']:nextId?[nextId]:[]
  const evolution=id==='crab'?{condition:'研究タワー解放・潮だまり調査完了で分岐を選択'}:bio.evolutionRequirements(id)??null
  const moves=bio.formMoves(id).map((card,slot)=>serialized(card,slot,slot<4?'最初から':slot===4?'Lv.2（デッキ）':'この形態で使える切り札（デッキ）','species'))
  const fighter={...bio.friend(id),xp:40,battleWins:3}
  if(bio.knowsTrainingTechnique(fighter))moves.push(serialized(bio.catalog(fighter)[bio.trainingTechnique],bio.trainingTechnique,'Lv.5・バトル3勝','element-training'))
  return {number,id,name,element,description,style,baseHp,parent,next,root,zone,region:labels[zone],habitat:meta?.habitatLabel??null,time:meta?.time??null,stage:meta?.stage??(bio.starters.includes(root)?route.forms.indexOf(id)+1:null),evolution,moves}
 })
 assert.equal(forms.length,216)
 assert.equal(new Set(forms.map(f=>f.id)).size,216)
 assert.deepEqual(forms.slice(4,7).map(f=>f.next[0]),['homuragale','morikozue','shiosuberi'])
 assert.deepEqual(forms.slice(205,211).map(f=>f.id),['homuragale','suncrest','morikozue','midorioh','shiosuberi','uminagi'])
 assert(forms.slice(211).every(f=>f.id.startsWith('legend-')))
 assert(forms.every(f=>f.region&&f.moves.length>=4))
 const source=process.env.CATALOG_SOURCE_SHA
 assert.match(source??'',/^[0-9a-f]{40}$/)
 const output=process.argv[2]??'tmp/gakumon-catalog-216-data.json'
 await mkdir(dirname(output),{recursive:true})
 await writeFile(output,JSON.stringify({source,sharedMoves,forms,count:forms.length})+'\n')
 console.log('Exported '+forms.length+' exact runtime entries to '+output)
}finally{await vite.close()}
