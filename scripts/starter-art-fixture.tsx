import React,{useState} from 'react'
import {createRoot} from 'react-dom/client'
import Stage from '../src/mini-games/gakuro-monsters/MonstersStage3D'
const all={homuragale:'ホムラハヤテ',suncrest:'ヒノカンムリ',morikozue:'モリコズエ',midorioh:'ミドリノオウ',shiosuberi:'シオスベリ',uminagi:'ウミナギオウ'} as const
function Test(){
 const [id,setId]=useState<keyof typeof all>('homuragale')
 return <div style={{width:'95vw',height:'92vh',margin:'auto',display:'grid',color:'#fff',gridTemplateRows:'54px 1fr',fontFamily:'system-ui'}}>
  <nav>{Object.keys(all).map(k=><button key={k} data-form={k} onClick={()=>setId(k as keyof typeof all)}>{all[k as keyof typeof all]}</button>)}</nav>
  <div style={{display:'grid',gridTemplateColumns:'2fr 1fr',gap:'14px',minHeight:0}}>
    <div data-proof="stage"><Stage key={id} monsterId={id} name={all[id]} mode="dex"/></div>
    <div data-proof="light"><Stage key={id+'lite'} monsterId={id} name={all[id]} mode="dex" lowPower/></div>
  </div>
 </div>
}
createRoot(document.querySelector('#fixture')!).render(<Test/>)
