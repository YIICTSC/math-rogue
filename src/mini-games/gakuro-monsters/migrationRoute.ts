// Local observation only. Route completion is deliberately separate from the save.
export const legs = [
  {
    task:['谷底から高く舞い上がりたい。どの空気にのる？','The flock needs to climb out of the valley. Which current will lift it?'],
    note:['熱い岩場の上では空気が上がる。翼を広げたまま、高く舞い上がった！','Air rises over the hot rocks. The flock climbed on spread wings!'],
    clues:[
      ['岩場 · 上昇気流','Hot rocks · rising air','空気が真上に上がる。','The air rises straight up.'],
      ['雪渓 · 下降気流','Snow · sinking air','空気と一緒に下がってしまう。','The birds would sink with the air.'],
      ['尾根 · 横風','Ridge · crosswind','横に流されて谷底から出られない。','A sideways drift will not lift them out.']
    ]
  },
  {
    task:['群れは右の山へ。羽ばたきを減らせる風は？','They are heading right. Which wind will save them wingbeats?'],
    note:['進む方向と同じ追い風。翼を休めながら尾根を越えた！','A tailwind carried them over the ridge with fewer wingbeats!'],
    clues:[
      ['峠 · 右へ吹く風','Pass · wind to the right','進む向きと同じ風。','The wind moves with the flock.'],
      ['崖 · 左へ吹く風','Cliff · wind to the left','向かい風。進むにはたくさん羽ばたくよ。','A headwind takes extra wingbeats.'],
      ['林 · 風なし','Woods · still air','風の助けがない。右へ吹く風を探そう。','No help here. Look for wind to the right.']
    ]
  },
  {
    task:['夕暮れ。風が弱く、枝にとまれる場所は？','Dusk. Which sheltered spot has a branch to perch on?'],
    note:['林の枝で仲間と合流。火山を越える群れの渡りを見届けた！','Reunited on a sheltered branch. You traced a migration across the volcano!'],
    clues:[
      ['林 · 風なし','Woods · still air','枝が揺れていない。','The branch is still.'],
      ['岩場 · 上昇気流','Hot rocks · rising air','気流が強く、とまれる枝がない。','Strong lift, and no branch.'],
      ['峠 · 右へ吹く風','Pass · wind to the right','吹き抜ける風を避け、林を探そう。','The pass is exposed. Look for trees.']
    ]
  }
] as const

export type Trip = {leg:number; variant:number; pick:number|null}
export const beginTrip = (variant=0):Trip => ({leg:0,variant,pick:null})
export const stations = ({variant,leg}:Trip) => {
  const order = [[1,0,2],[2,1,0],[0,2,1],[1,2,0],[2,0,1],[0,1,2]]
  return order[(variant+leg*2)%order.length]
}
export function observe(state:Trip, station:number):Trip{
  if(state.pick===0 || !stations(state).includes(station))return state
  return {...state,pick:station}
}
export function follow(state:Trip):Trip{
  if(state.pick!==0)return state
  if(state.leg===legs.length-1)return beginTrip((state.variant+1)%6)
  return {...state,leg:state.leg+1,pick:null}
}
