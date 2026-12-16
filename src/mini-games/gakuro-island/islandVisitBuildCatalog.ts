/** Tiny tabletop blueprints only. This rule never reads or writes island terrain, inventory or saves. */
export const VISIT_BUILD_MATERIALS=['wood','stone','glass'] as const;
export type IslandVisitBuildMaterial=typeof VISIT_BUILD_MATERIALS[number];
const plans={
 footbridge:['stone',null,'stone','wood','wood','wood',null,null,null],
 lookout:[null,'glass',null,'wood','wood','wood','stone',null,'stone'],
 pavilion:['wood','glass','wood',null,'stone',null,'wood',null,'wood'],
} as const satisfies Record<string,readonly (IslandVisitBuildMaterial|null)[]>;
export type IslandVisitBuildBlueprint=keyof typeof plans;
export const VISIT_BUILD_BLUEPRINTS=Object.freeze(Object.keys(plans) as IslandVisitBuildBlueprint[]);

export const isIslandVisitBuildBlueprint=(input:unknown):input is IslandVisitBuildBlueprint=>typeof input==='string'&&Object.hasOwn(plans,input);
export const isIslandVisitBuildMaterial=(input:unknown):input is IslandVisitBuildMaterial=>typeof input==='string'&&
 (VISIT_BUILD_MATERIALS as readonly string[]).includes(input);
export function islandVisitBuildBlueprint(id:IslandVisitBuildBlueprint){return plans[id];}
