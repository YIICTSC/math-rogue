export const starterEvolutionForms={
 homuragale:{previous:'blaze',family:'fire',stage:3,color:'#ffc658'},
 suncrest:{previous:'homuragale',family:'fire',stage:4,color:'#ffdc78'},
 morikozue:{previous:'grove',family:'leaf',stage:3,color:'#bced9a'},
 midorioh:{previous:'morikozue',family:'leaf',stage:4,color:'#f4d67c'},
 shiosuberi:{previous:'tide',family:'water',stage:3,color:'#8cf3ef'},
 uminagi:{previous:'shiosuberi',family:'water',stage:4,color:'#8aefff'},
} as const
export type StarterEvolutionId=keyof typeof starterEvolutionForms
export function isStarterEvolution(id:string):id is StarterEvolutionId{
 return Object.prototype.hasOwnProperty.call(starterEvolutionForms,id)
}
