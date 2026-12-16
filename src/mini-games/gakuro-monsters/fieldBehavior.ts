import type {Wild} from './biology'

export const fieldDashReactionMs=900

type Pose='idle'|'walk'|'guard'
type Body=readonly [pose:Pose,lift:number,lean:number,turn:number,scale:number]
const motion={
 silk:{quiet:['idle',.09,-.03,.16,1],dash:['guard',0,-.16,-.32,.86]},
 leaf:{quiet:['idle',0,.14,.24,1.03],dash:['guard',0,-.32,-.52,.89]},
 aqua:{quiet:['idle',.24,.11,.14,1],dash:['guard',0,-.24,.34,.79]},
 ember:{quiet:['walk',.06,-.08,.18,1],dash:['guard',.02,.18,-.1,1.04]},
 glint:{quiet:['idle',.28,.13,.26,1],dash:['guard',.04,-.21,-.24,.84]},
 spore:{quiet:['walk',.025,.04,.34,1],dash:['idle',0,-.12,0,.94]},
} as const satisfies Partial<Record<Wild,{quiet:Body;dash:Body}>>

export function fieldReaction(id:string,near:boolean,dash:boolean){
 if(!near||!Object.hasOwn(motion,id))return
 const kind=dash?'dash':'quiet'
 const [pose,lift,lean,turn,scale]=motion[id as keyof typeof motion][kind]
 return {kind,pose,lift,lean,turn,scale}
}
