// Inputs for recapturing real Rush's preview. No generated substitute.
const directions={2:'ArrowRight',4:'ArrowUp',8:'ArrowDown'};
export const starLanternEscortThumbRecipe={
 id:'yard/pocket-star-lantern-escort',
 evidence:'Lead two real mascots in distinct following cells before the safe mat',
 shell:'.star-lantern-escort',
 ready:{attr:'data-escort-ready',equals:'true'},
 phase:{attr:'data-escort-phase',values:['0']},
 witness:{attr:'data-escort-cargo',values:['2']},
 input:[2,2,4,8,2,2,2,2,8,4,4,4,2].map(k=>({keys:[directions[k]],ms:53,after:213})),
};
