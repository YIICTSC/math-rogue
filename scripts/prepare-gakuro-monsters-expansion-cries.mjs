/** Extend the project-authored cry profiles without regenerating metadata for legacy species. */
import {readFile,writeFile} from 'node:fs/promises'
import {expansionFamilies} from '../src/mini-games/gakuro-monsters/expansionSpecies.ts'
const input=process.argv[2]??'docs/gakuro-monsters/sfx/cry-profiles.json'
const out=process.argv[3]??input
const legacy=JSON.parse(await readFile(input,'utf8')).filter(voice=>!voice.id.startsWith('ex-'))
const timbres={
 fish:['water',780,155,['rise-wave','double-wave','down-wave']],
 bird:['bird',870,145,['chirp-up','double-chirp','arpeggio-wave']],
 quadruped:['bark',482,220,['bark-up','double-bark','roar-down']],
 plant:['reed',564,190,['flick-up','double-flick','arpeggio-down']],
 insect:['insect',1110,150,['pulse','roll-up','triple-chirp']],
 fungus:['leaf',486,215,['up-wave','double-trill','wave-down']],
 mineral:['mineral',355,254,['grind','roll-down','rumble-down']],
 shell:['shell',549,187,['double-up','roll','down-rumble']],
 machine:['robot',694,193,['sparkle-double','triple-wave','arpeggio-down']],
 spirit:['bell',701,228,['up-wave','arpeggio-sparkle','double-wave']],
 reptile:['reptile',429,225,['grunt-up','double-wave','roar-down']],
 amphibian:['throat',509,211,['bark-up','double-grunt','down-wave']],
 dragon:['reptile',333,290,['grunt-up','double-roar','roar-down']],
}
const expansion=expansionFamilies.flatMap(entry=>{
 const [family,baseHz,baseMs,cadences]=timbres[entry.body]
 const seed=Array.from(entry.family).reduce((a,x)=>Math.imul(a^x.charCodeAt(0),16777619)>>>0,2166136261)
 return entry.forms.map((form,stage)=>({
   id:form.id,family,color:entry.family, hz:Math.round(baseHz*[1,.79,.61][stage]*(.90+(seed%29)/100)),
   ms:baseMs+((seed>>>8)%41)+stage*55,cadence:cadences[stage],
 }))
})
if(new Set([...legacy,...expansion].map(x=>x.id)).size!==legacy.length+expansion.length)throw new Error('Duplicate creature cry IDs')
await writeFile(out,JSON.stringify([...legacy,...expansion],null,2)+'\n')
console.log(legacy.length+' legacy + '+expansion.length+' expansion cry profiles')
