import type {Wild} from './biology'

type Line=readonly [ja:string,en:string]
type Reaction=readonly [quiet:Line,dash:Line]
const cues:Partial<Record<Wild,Reaction>>={
 silk:[['糸の下で体を起こす','Raises its body near the silk.'],['体を縮めて低くなる','Curls up low.']],
 leaf:[['葉を傾けてこちらを見る','Tilts its leaf to look at you.'],['葉を伏せて身を縮める','Lowers its leaf and crouches.']],
 aqua:[['水面に顔を出す','Bobs up to the surface.'],['体を低くして水面へ近づく','Ducks toward the water.']],
 ember:[['足を踏み鳴らす','Stamps its feet.'],['足を広げて身構える','Plants its feet and braces.']],
 glint:[['体を傾けて光を返す','Tilts and catches the light.'],['光を返す向きから伏せる','Ducks away from the light.']],
 spore:[['そっと足踏みする','Shuffles its feet quietly.'],['その場でぴたりと止まる','Freezes on the spot.']],
}

export function fieldBehaviorCopy(id:Wild,dash:boolean,english:boolean):string|undefined{
 return cues[id]?.[dash?1:0][english?1:0]
}
