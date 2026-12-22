export const icicleTrayThumbRecipe={
 id:'yard/pocket-icicle-tray-keeper',
 evidence:'Two real ice chips falling in the same newly unsupported column above the aimed tray',
 shell:'.icicle-tray-keeper',
 ready:{attr:'data-ice-ready',equals:'true'},
 phase:{attr:'data-ice-phase',values:['0']},
 witness:{attr:'data-ice-fall',values:['2']},
 input:[
  {keys:['x','ArrowRight'],ms:54,until:{attr:'data-ice-tray',equals:'1'},after:46},
  {keys:['z'],ms:54,after:0},
  {ms:800,until:{attr:'data-ice-fall',equals:'2'},after:0},
 ],
};
