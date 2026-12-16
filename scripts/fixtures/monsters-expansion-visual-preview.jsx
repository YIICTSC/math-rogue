import React from 'react'
import {createRoot} from 'react-dom/client'
import MonstersStage3D from '../../src/mini-games/gakuro-monsters/MonstersStage3D.tsx'
import {expansionTraits} from '../../src/mini-games/gakuro-monsters/expansionSpecies.ts'
const params=new URLSearchParams(location.search)
const id=params.get('id')??'ex-paperhide-3'
const lowPower=params.has('lite')
const title=params.get('name')??id
const traits=expansionTraits(id)
if (!traits) throw new Error('Unknown expansion monster '+id)
const stage={monsterId:id,name:title,mode:'dex',lowPower}
createRoot(document.getElementById('root')).render(<main><h1>{title}</h1><article><MonstersStage3D {...stage}/></article><p>第{traits.stage}形態 / {lowPower?'軽量 2D':'標準 3D'}</p></main>)
