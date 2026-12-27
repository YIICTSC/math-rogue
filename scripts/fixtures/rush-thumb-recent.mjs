import {icicleTrayThumbRecipe} from './icicle-tray-thumb-recipe.mjs';
import {campusCartId,campusCartEvidence,campusCartShort,campusCartKeys} from './campus-cart-survey-rush-driver.mjs';
import {junctionThumbRecipe} from './constellation-junction-rush-driver.mjs';
import {pulseId,pulseEvidence} from './pulse-rail-observatory-rush-driver.mjs';
import {compassThumbRecipe} from './compass-turn-observatory-rush-driver.mjs';
import {starLanternEscortThumbRecipe} from './star-lantern-escort-thumb-recipe.mjs';
import {thermalThumbRecipe} from './rush-cohort121-thermal.mjs';
import {wingThumbRecipe} from './paperwing-rush-driver.mjs';
import {washiThumbRecipe} from './washi-crease-courier-rush-driver.mjs';
import {heightThumbRecipe} from './cloud-height-rush-driver.mjs';
import {cartsThumbRecipe} from './greenhouse-switch-carts-driver.mjs';
import {wordsThumbRecipe} from './word-specimens-rush-driver.mjs';
import {clinicThumbRecipe} from './komorebi-clinic-rush-driver.mjs';
const sprint138Thumb={
 id:"yard/pocket-skybridge-sort-sprint",mode:'short',shell:'.skybridge-sort-sprint',initialMs:40,
 ready:{attr:'data-sprint-scene',equals:'field'},phase:{attr:'data-sprint-phase',values:['0']},
 witness:{attr:'data-sprint-stamps',values:['1']},evidence:"First parcel scanner truly accepted the right locomotive pace and route; moving bridge and live score are visible.",
 input:[...['ArrowUp','ArrowLeft','z','z','z'].map(key=>({keys:[key],ms:42,after:36})),
 {keys:[],ms:3750,until:{attr:'data-sprint-stamps',equals:'1'},after:0}]
};
const gear141Thumb={
 id:"yard/pocket-gear-rescue",mode:'short',shell:'.gear-rescue',initialMs:20,
 ready:{attr:'data-gear-scene',equals:'field'},phase:{attr:'data-gear-outcome',values:['0']},
 witness:{attr:'data-gear-phase',values:['2']},evidence:"First robot opens its physical repair receiver during an actual stage, before a pulse is counted.",
 input:[{keys:['ArrowRight'],ms:360,after:0},
 {keys:[],ms:4500,until:{attr:'data-gear-phase',equals:'2'},after:65}]
};

import {skateThumbRecipe} from './wall-glow-skating-rush-driver.mjs';
import {shelfThumbRecipe} from './display-shelf-rush-driver.mjs';
import {coursePlan as pulsePlan} from './waterlab-pulse-driver.mjs';
// Physical pilot commands from the exact reference kernel, not a framebuffer render or injected score.
const tunnelRuns=Array.from([5,10,15,10,5,5],(n,i)=>({mask:i%2?0:32,n}));
const tunnel145Thumb={id:"yard/pocket-windtunnel-weather-courier",mode:'short',shell:'.windtunnel-weather-courier',initialMs:30,
 ready:{attr:'data-tunnel-scene',equals:'field'},phase:{attr:'data-tunnel-phase',values:['0']},
 witness:{attr:'data-tunnel-passed',values:['1']},evidence:"A genuine first ring centre crossing at frame 50 (passed 1, mask 1, shields 3); the glider remains in the moving tunnel.",
 input:tunnelRuns.map(x=>({keys:x.mask?['x']:[],ms:x.n*1000/30,after:0}))};
const water145Plan=pulsePlan(8);
const water145Capture=water145Plan.findIndex(x=>x.k===32&&x.w?.head===13);
const water145Thumb={id:"lab/pocket-waterlab-pulse-line",mode:'short',shell:'.waterlab-pulse-line',initialMs:40,
 ready:{attr:'data-pulse-scene',equals:'field'},phase:{attr:'data-pulse-phase',values:['0']},
 witness:{attr:'data-pulse-valved',values:['1']},evidence:"Actual flowing water at head 13 after the filter purge and the directed valve; distance 5, filtered and valved flags set, flask not yet reached.",
 input:water145Plan.slice(0,water145Capture+1).map(x=>({keys:[({1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x'})[x.k]],ms:39,after:46}))};

// Explicit active-catalog capture recipes, curated input only (no state injection).
import {crownThumbRecipe} from './microcheckers-crown-path-rush-driver.mjs';
import {starThumbRecipe} from './single-ennead-starcard-driver.mjs';
import {cyberThumbRecipe} from './cyber-grid-driver.mjs';
const heart149Thumb={id:'yard/pocket-love-rush-heart-courier',mode:'short',shell:'.love-rush-heart-courier',initialMs:30,
 ready:{attr:'data-heart-scene',equals:'field'},phase:{attr:'data-heart-phase',values:['0']},
 witness:{attr:'data-heart-clouds',values:['1']},evidence:"Actual flight at frame 78, one heart recovered, one dark cloud cleared, 15 points without victory.",
 input:[{keys:[],ms:2500,until:{attr:'data-heart-hearts',equals:'1'},after:0},
 ...['ArrowRight','ArrowRight','z'].map(key=>({keys:[key],ms:35,after:35})),
 {keys:[],ms:1200,until:{attr:'data-heart-clouds',equals:'1'},after:0},{keys:[],ms:800,until:{attr:'data-heart-age',equals:'78'},after:0}]};
import {tresThumbRecipe} from './tres-number-tile-driver.mjs';
import {pulseThumbRecipe as obsPulseThumbRecipe,pulseShortPath as obsThumbPath} from './obs-pulse-reversal-rush-driver.mjs';
import {uptimeThumbRecipe} from './keykat-it-uptime-desk-rush-driver.mjs';
// Canonical assets are captured by the isolated real native browser proofs.
const optical153Thumb={...obsPulseThumbRecipe,mode:'short',
 input:[...obsThumbPath.flatMap((age,i)=>[{keys:[],ms:(age-(i?obsThumbPath[i-1]:0))*1000/30,until:{attr:'data-pulse-age',equals:String(age)},after:0},{keys:['z'],ms:34,after:0}]),{keys:[],ms:125,until:{attr:'data-pulse-age',equals:'135'},after:0}]
};
const bridge153Thumb={id:'yard/pocket-bridge-builder-skyway',shell:'.skyway-bridge',mode:'short',initialMs:85,
 ready:{attr:'data-bridge-scene',equals:'field'},phase:{attr:'data-bridge-status',values:['0']},
 witness:{attr:'data-bridge-frame',values:['9']},
 evidence:"Actual frame 9 of a 24-pixel bridge rotation after a real A hold and release; central alignment, crossed 0, score 0, still moving.",
 input:[{keys:['z'],ms:2500,until:{attr:'data-bridge-length',equals:'24'},after:0},{keys:[],ms:600,until:{attr:'data-bridge-frame',equals:'9'},after:0}]
};
// Authenticated LCD records from the four isolated native-browser proofs. The terrace witness is the full fourth board, after legitimate prior unlocks.
const later157Thumbs=[
 {
  "id": "lab/pocket-leword-vocabulary",
  "mode": "short",
  "shell": ".leword-vocabulary",
  "initialMs": 70,
  "ready": {
   "attr": "data-leword-scene",
   "equals": "field"
  },
  "phase": {
   "attr": "data-leword-phase",
   "values": [
    "0"
   ]
  },
  "witness": {
   "attr": "data-leword-len",
   "values": [
    "2"
   ]
  },
  "evidence": "Actual water/sky word guess was scored as two exact, one misplaced and two absent glyphs; the next two letters were entered, no victory yet.",
  "input": [
   {
    "keys": [
     "ArrowDown"
    ],
    "ms": 40,
    "after": 30
   },
   {
    "keys": [
     "ArrowRight"
    ],
    "ms": 40,
    "after": 30
   },
   {
    "keys": [
     "ArrowRight"
    ],
    "ms": 40,
    "after": 30
   },
   {
    "keys": [
     "ArrowRight"
    ],
    "ms": 40,
    "after": 30
   },
   {
    "keys": [
     "ArrowRight"
    ],
    "ms": 40,
    "after": 30
   },
   {
    "keys": [
     "ArrowRight"
    ],
    "ms": 40,
    "after": 30
   },
   {
    "keys": [
     "z"
    ],
    "ms": 40,
    "after": 30
   },
   {
    "keys": [
     "ArrowLeft"
    ],
    "ms": 40,
    "after": 30
   },
   {
    "keys": [
     "ArrowLeft"
    ],
    "ms": 40,
    "after": 30
   },
   {
    "keys": [
     "ArrowLeft"
    ],
    "ms": 40,
    "after": 30
   },
   {
    "keys": [
     "ArrowLeft"
    ],
    "ms": 40,
    "after": 30
   },
   {
    "keys": [
     "ArrowLeft"
    ],
    "ms": 40,
    "after": 30
   },
   {
    "keys": [
     "z"
    ],
    "ms": 40,
    "after": 30
   },
   {
    "keys": [
     "ArrowRight"
    ],
    "ms": 40,
    "after": 30
   },
   {
    "keys": [
     "ArrowRight"
    ],
    "ms": 40,
    "after": 30
   },
   {
    "keys": [
     "ArrowRight"
    ],
    "ms": 40,
    "after": 30
   },
   {
    "keys": [
     "z"
    ],
    "ms": 40,
    "after": 30
   },
   {
    "keys": [
     "ArrowLeft"
    ],
    "ms": 40,
    "after": 30
   },
   {
    "keys": [
     "z"
    ],
    "ms": 40,
    "after": 30
   },
   {
    "keys": [
     "ArrowLeft"
    ],
    "ms": 40,
    "after": 30
   },
   {
    "keys": [
     "ArrowLeft"
    ],
    "ms": 40,
    "after": 30
   },
   {
    "keys": [
     "ArrowLeft"
    ],
    "ms": 40,
    "after": 30
   },
   {
    "keys": [
     "z"
    ],
    "ms": 40,
    "after": 30
   },
   {
    "keys": [
     "z"
    ],
    "ms": 40,
    "after": 30
   },
   {
    "keys": [
     "ArrowDown"
    ],
    "ms": 40,
    "after": 30
   },
   {
    "keys": [
     "z"
    ],
    "ms": 40,
    "after": 30
   },
   {
    "keys": [
     "ArrowLeft"
    ],
    "ms": 40,
    "after": 30
   },
   {
    "keys": [
     "ArrowLeft"
    ],
    "ms": 40,
    "after": 30
   },
   {
    "keys": [
     "ArrowLeft"
    ],
    "ms": 40,
    "after": 30
   },
   {
    "keys": [
     "ArrowLeft"
    ],
    "ms": 40,
    "after": 30
   },
   {
    "keys": [
     "ArrowLeft"
    ],
    "ms": 40,
    "after": 30
   },
   {
    "keys": [
     "z"
    ],
    "ms": 40,
    "after": 30
   }
  ]
 },
 {
  "id": "lab/pocket-tictaccurly-star-lines",
  "mode": "short",
  "shell": ".tictaccurly-star-lines",
  "initialMs": 70,
  "ready": {
   "attr": "data-curly-scene",
   "equals": "field"
  },
  "phase": {
   "attr": "data-curly-status",
   "values": [
    "0"
   ]
  },
  "witness": {
   "attr": "data-curly-board",
   "values": [
    "121020201"
   ]
  },
  "evidence": "Real short variant 0 defensive star at cell 2 and actual rival moon at cell 1, board 121020201; cursor selects the winning fork at 5 without placing it.",
  "input": [
   {
    "keys": [
     "ArrowRight"
    ],
    "ms": 34,
    "after": 34
   },
   {
    "keys": [
     "ArrowUp"
    ],
    "ms": 34,
    "after": 34
   },
   {
    "keys": [
     "z"
    ],
    "ms": 34,
    "after": 34
   },
   {
    "keys": [],
    "ms": 800,
    "until": {
     "attr": "data-curly-moves",
     "equals": "6"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowDown"
    ],
    "ms": 34,
    "after": 34
   }
  ]
 },
 {
  "id": "yard/pocket-bounce-gravity-observatory",
  "mode": "short",
  "shell": ".bounce-gravity-observatory",
  "initialMs": 0,
  "ready": {
   "attr": "data-bounce-scene",
   "equals": "board"
  },
  "phase": {
   "attr": "data-bounce-status",
   "values": [
    "0"
   ]
  },
  "witness": {
   "attr": "data-bounce-gravity",
   "values": [
    "-1"
   ]
  },
  "evidence": "At real physics frame 32 in short variant 0, the first gravity-facing mark was contacted and the ball now rises under reversed gravity, on an unfinished route.",
  "input": [
   {
    "keys": [
     "ArrowRight"
    ],
    "ms": 204,
    "until": {
     "attr": "data-bounce-age",
     "equals": "11"
    },
    "after": 0
   },
   {
    "keys": [],
    "ms": 70,
    "until": {
     "attr": "data-bounce-age",
     "equals": "14"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowLeft"
    ],
    "ms": 104,
    "until": {
     "attr": "data-bounce-age",
     "equals": "19"
    },
    "after": 0
   },
   {
    "keys": [],
    "ms": 37,
    "until": {
     "attr": "data-bounce-age",
     "equals": "20"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowRight"
    ],
    "ms": 120,
    "until": {
     "attr": "data-bounce-age",
     "equals": "26"
    },
    "after": 0
   },
   {
    "keys": [],
    "ms": 70,
    "until": {
     "attr": "data-bounce-age",
     "equals": "29"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowRight"
    ],
    "ms": 37,
    "until": {
     "attr": "data-bounce-age",
     "equals": "30"
    },
    "after": 0
   },
   {
    "keys": [],
    "ms": 54,
    "until": {
     "attr": "data-bounce-age",
     "equals": "32"
    },
    "after": 0
   }
  ]
 },
 {
  "id": "lab/pocket-crate-terrace-workshop",
  "mode": "full",
  "shell": ".crate-terrace-workshop",
  "initialMs": 70,
  "ready": {
   "attr": "data-terrace-stage",
   "equals": "3"
  },
  "phase": {
   "attr": "data-terrace-phase",
   "values": [
    "0"
   ]
  },
  "witness": {
   "attr": "data-terrace-rotation",
   "values": [
    "1"
   ]
  },
  "evidence": "Actual full terrace 4 after the first six legal moves with B-held crate pushes and 90-degree view rotation; two matching crate goals remain in the live board.",
  "input": [
   {
    "keys": [
     "x",
     "ArrowLeft"
    ],
    "ms": 34,
    "after": 34
   },
   {
    "keys": [
     "x",
     "ArrowUp"
    ],
    "ms": 34,
    "after": 34
   },
   {
    "keys": [
     "x",
     "z"
    ],
    "ms": 34,
    "after": 34
   },
   {
    "keys": [
     "x",
     "ArrowRight"
    ],
    "ms": 34,
    "after": 34
   },
   {
    "keys": [
     "x",
     "ArrowRight"
    ],
    "ms": 34,
    "after": 34
   },
   {
    "keys": [
     "x",
     "ArrowRight"
    ],
    "ms": 34,
    "after": 34
   },
   {
    "keys": [
     "x",
     "ArrowDown"
    ],
    "ms": 34,
    "after": 34
   }
  ]
 }
];
const later161Thumbs=[
 {
  "id": "lab/pocket-pipes-starlight-conduit",
  "shell": ".pipes-starlight-conduit",
  "mode": "short",
  "seed": 0,
  "language": "HIRAGANA",
  "initialMs": 80,
  "ready": {
   "attr": "data-pipe-scene",
   "equals": "field"
  },
  "phase": {
   "attr": "data-pipe-status",
   "values": [
    "0"
   ]
  },
  "witness": {
   "attr": "data-pipe-laid",
   "values": [
    "9"
   ]
  },
  "evidence": "Actual valid first pair connected, second shape-coded path partially drawn through cell 23, connected 1 / active 2 / laid 9, before victory.",
  "input": [
   {
    "keys": [
     "z"
    ],
    "ms": 34,
    "after": 34
   },
   {
    "keys": [
     "ArrowRight"
    ],
    "ms": 34,
    "after": 34
   },
   {
    "keys": [
     "ArrowRight"
    ],
    "ms": 34,
    "after": 34
   },
   {
    "keys": [
     "ArrowDown"
    ],
    "ms": 34,
    "after": 34
   },
   {
    "keys": [
     "ArrowDown"
    ],
    "ms": 34,
    "after": 34
   },
   {
    "keys": [
     "ArrowRight"
    ],
    "ms": 34,
    "after": 34
   },
   {
    "keys": [
     "ArrowRight"
    ],
    "ms": 34,
    "after": 34
   },
   {
    "keys": [
     "ArrowUp"
    ],
    "ms": 34,
    "after": 34
   },
   {
    "keys": [
     "ArrowUp"
    ],
    "ms": 34,
    "after": 34
   },
   {
    "keys": [
     "z"
    ],
    "ms": 34,
    "after": 34
   },
   {
    "keys": [
     "ArrowDown"
    ],
    "ms": 34,
    "after": 34
   },
   {
    "keys": [
     "ArrowDown"
    ],
    "ms": 34,
    "after": 34
   },
   {
    "keys": [
     "ArrowDown"
    ],
    "ms": 34,
    "after": 34
   },
   {
    "keys": [
     "ArrowDown"
    ],
    "ms": 34,
    "after": 34
   },
   {
    "keys": [
     "ArrowLeft"
    ],
    "ms": 34,
    "after": 34
   }
  ]
 },
 {
  "id": "gym/pocket-lift-pulse-relay",
  "shell": ".lift-pulse-relay",
  "mode": "short",
  "seed": 1,
  "language": "HIRAGANA",
  "initialMs": 50,
  "ready": {
   "attr": "data-relay-scene",
   "equals": "field"
  },
  "phase": {
   "attr": "data-relay-status",
   "values": [
    "0"
   ]
  },
  "witness": {
   "attr": "data-relay-age",
   "values": [
    "42"
   ]
  },
  "evidence": "Actual left receiver contact already counted once (120 points), sphere travels right; 13 active ticks after return, age 42. Single-button lift.",
  "input": [
   {
    "keys": [
     "z"
    ],
    "ms": 100,
    "until": {
     "attr": "data-relay-started",
     "equals": "1"
    },
    "after": 0
   },
   {
    "keys": [],
    "ms": 1000,
    "until": {
     "attr": "data-relay-age",
     "equals": "15"
    },
    "after": 0
   },
   {
    "keys": [
     "z"
    ],
    "ms": 100,
    "until": {
     "attr": "data-relay-age",
     "equals": "16"
    },
    "after": 0
   },
   {
    "keys": [],
    "ms": 1000,
    "until": {
     "attr": "data-relay-age",
     "equals": "42"
    },
    "after": 0
   }
  ]
 },
 {
  "id": "lab/pocket-nightlight-inspection",
  "shell": ".nightlight-inspection",
  "mode": "full",
  "language": "HIRAGANA",
  "initialMs": 80,
  "ready": {
   "attr": "data-nightlight-scene",
   "equals": "title"
  },
  "phase": {
   "attr": "data-nightlight-phase",
   "values": [
    "0"
   ]
  },
  "witness": {
   "attr": "data-nightlight-preview",
   "values": [
    "1"
   ]
  },
  "evidence": "Actual fourth full level after three earlier solved boards. Seed 4, moves 2, cursor 8, remaining cross preview visible, still playing.",
  "input": [
   {
    "keys": [
     "z"
    ],
    "ms": 34,
    "after": 34
   },
   {
    "keys": [
     "z"
    ],
    "ms": 34,
    "after": 34
   },
   {
    "keys": [
     "ArrowRight"
    ],
    "ms": 34,
    "after": 34
   },
   {
    "keys": [
     "ArrowUp"
    ],
    "ms": 34,
    "after": 34
   },
   {
    "keys": [
     "ArrowUp"
    ],
    "ms": 34,
    "after": 34
   },
   {
    "keys": [
     "z"
    ],
    "ms": 34,
    "after": 34
   },
   {
    "keys": [
     "ArrowLeft"
    ],
    "ms": 34,
    "after": 34
   },
   {
    "keys": [
     "ArrowLeft"
    ],
    "ms": 34,
    "after": 34
   },
   {
    "keys": [
     "ArrowDown"
    ],
    "ms": 34,
    "after": 34
   },
   {
    "keys": [
     "z"
    ],
    "ms": 34,
    "after": 34
   },
   {
    "keys": [
     "ArrowDown"
    ],
    "ms": 34,
    "after": 34
   },
   {
    "keys": [
     "ArrowDown"
    ],
    "ms": 34,
    "after": 34
   },
   {
    "keys": [
     "ArrowDown"
    ],
    "ms": 34,
    "after": 34
   },
   {
    "keys": [
     "z"
    ],
    "ms": 34,
    "after": 34
   },
   {
    "keys": [
     "z"
    ],
    "ms": 34,
    "after": 34
   },
   {
    "keys": [
     "ArrowLeft"
    ],
    "ms": 34,
    "after": 34
   },
   {
    "keys": [
     "ArrowLeft"
    ],
    "ms": 34,
    "after": 34
   },
   {
    "keys": [
     "ArrowUp"
    ],
    "ms": 34,
    "after": 34
   },
   {
    "keys": [
     "ArrowUp"
    ],
    "ms": 34,
    "after": 34
   },
   {
    "keys": [
     "z"
    ],
    "ms": 34,
    "after": 34
   },
   {
    "keys": [
     "ArrowRight"
    ],
    "ms": 34,
    "after": 34
   },
   {
    "keys": [
     "ArrowRight"
    ],
    "ms": 34,
    "after": 34
   },
   {
    "keys": [
     "ArrowDown"
    ],
    "ms": 34,
    "after": 34
   },
   {
    "keys": [
     "ArrowDown"
    ],
    "ms": 34,
    "after": 34
   },
   {
    "keys": [
     "z"
    ],
    "ms": 34,
    "after": 34
   },
   {
    "keys": [
     "ArrowDown"
    ],
    "ms": 34,
    "after": 34
   },
   {
    "keys": [
     "z"
    ],
    "ms": 34,
    "after": 34
   },
   {
    "keys": [
     "ArrowLeft"
    ],
    "ms": 34,
    "after": 34
   },
   {
    "keys": [
     "ArrowLeft"
    ],
    "ms": 34,
    "after": 34
   },
   {
    "keys": [
     "ArrowDown"
    ],
    "ms": 34,
    "after": 34
   },
   {
    "keys": [
     "z"
    ],
    "ms": 34,
    "after": 34
   },
   {
    "keys": [
     "z"
    ],
    "ms": 34,
    "after": 34
   },
   {
    "keys": [
     "ArrowRight"
    ],
    "ms": 34,
    "after": 34
   },
   {
    "keys": [
     "ArrowRight"
    ],
    "ms": 34,
    "after": 34
   },
   {
    "keys": [
     "ArrowUp"
    ],
    "ms": 34,
    "after": 34
   },
   {
    "keys": [
     "z"
    ],
    "ms": 34,
    "after": 34
   },
   {
    "keys": [
     "ArrowLeft"
    ],
    "ms": 34,
    "after": 34
   },
   {
    "keys": [
     "ArrowLeft"
    ],
    "ms": 34,
    "after": 34
   },
   {
    "keys": [
     "ArrowLeft"
    ],
    "ms": 34,
    "after": 34
   },
   {
    "keys": [
     "ArrowDown"
    ],
    "ms": 34,
    "after": 34
   },
   {
    "keys": [
     "z"
    ],
    "ms": 34,
    "after": 34
   },
   {
    "keys": [
     "ArrowRight"
    ],
    "ms": 34,
    "after": 34
   },
   {
    "keys": [
     "ArrowRight"
    ],
    "ms": 34,
    "after": 34
   },
   {
    "keys": [
     "z"
    ],
    "ms": 34,
    "after": 34
   },
   {
    "keys": [
     "ArrowDown"
    ],
    "ms": 34,
    "after": 34
   },
   {
    "keys": [
     "z"
    ],
    "ms": 34,
    "after": 34
   },
   {
    "keys": [
     "ArrowLeft"
    ],
    "ms": 34,
    "after": 34
   },
   {
    "keys": [
     "ArrowLeft"
    ],
    "ms": 34,
    "after": 34
   },
   {
    "keys": [
     "ArrowDown"
    ],
    "ms": 34,
    "after": 34
   },
   {
    "keys": [
     "z"
    ],
    "ms": 34,
    "after": 34
   },
   {
    "keys": [
     "z"
    ],
    "ms": 34,
    "after": 34
   },
   {
    "keys": [
     "ArrowRight"
    ],
    "ms": 34,
    "after": 34
   },
   {
    "keys": [
     "ArrowRight"
    ],
    "ms": 34,
    "after": 34
   },
   {
    "keys": [
     "ArrowUp"
    ],
    "ms": 34,
    "after": 34
   },
   {
    "keys": [
     "ArrowUp"
    ],
    "ms": 34,
    "after": 34
   },
   {
    "keys": [
     "z"
    ],
    "ms": 34,
    "after": 34
   },
   {
    "keys": [
     "ArrowLeft"
    ],
    "ms": 34,
    "after": 34
   },
   {
    "keys": [
     "ArrowDown"
    ],
    "ms": 34,
    "after": 34
   },
   {
    "keys": [
     "z"
    ],
    "ms": 34,
    "after": 34
   },
   {
    "keys": [
     "x"
    ],
    "ms": 34,
    "after": 34
   }
  ]
 },
 {
  "id": "lab/pocket-crystal-drift",
  "shell": ".crystal-drift",
  "mode": "short",
  "language": "HIRAGANA",
  "initialMs": 0,
  "ready": {
   "attr": "data-drift-scene",
   "equals": "field"
  },
  "phase": {
   "attr": "data-drift-phase",
   "values": [
    "0"
   ]
  },
  "witness": {
   "attr": "data-drift-collected",
   "values": [
    "3"
   ]
  },
  "evidence": "Actual short cave 11 native ticks into directional excavation; three of four crystals collected while stones and a roaming cave creature remain active.",
  "input": [
   {
    "keys": [
     "ArrowRight"
    ],
    "ms": 300,
    "until": {
     "attr": "data-drift-ticks",
     "equals": "1"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowRight"
    ],
    "ms": 300,
    "until": {
     "attr": "data-drift-ticks",
     "equals": "2"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowRight"
    ],
    "ms": 300,
    "until": {
     "attr": "data-drift-ticks",
     "equals": "3"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowDown"
    ],
    "ms": 300,
    "until": {
     "attr": "data-drift-ticks",
     "equals": "4"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowDown"
    ],
    "ms": 300,
    "until": {
     "attr": "data-drift-ticks",
     "equals": "5"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowDown"
    ],
    "ms": 300,
    "until": {
     "attr": "data-drift-ticks",
     "equals": "6"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowDown"
    ],
    "ms": 300,
    "until": {
     "attr": "data-drift-ticks",
     "equals": "7"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowRight"
    ],
    "ms": 300,
    "until": {
     "attr": "data-drift-ticks",
     "equals": "8"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowRight"
    ],
    "ms": 300,
    "until": {
     "attr": "data-drift-ticks",
     "equals": "9"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowRight"
    ],
    "ms": 300,
    "until": {
     "attr": "data-drift-ticks",
     "equals": "10"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowRight"
    ],
    "ms": 300,
    "until": {
     "attr": "data-drift-ticks",
     "equals": "11"
    },
    "after": 0
   }
  ]
 }
];
const later165Thumbs=[
 {
  "id": "lab/pocket-prism-ball-lab",
  "shell": ".prism-ball-lab",
  "mode": "full",
  "language": "HIRAGANA",
  "initialMs": 40,
  "ready": {
   "attr": "data-prism-scene",
   "equals": "title"
  },
  "phase": {
   "attr": "data-prism-phase",
   "values": [
    "0"
   ]
  },
  "witness": {
   "attr": "data-prism-modes",
   "values": [
    "4"
   ]
  },
  "evidence": "Actual full sixth board after five genuinely cleared rooms, age 6, four patterns, five remaining differently patterned crystals, real lock and switch layout.",
  "input": [
   {
    "keys": [
     "z"
    ],
    "ms": 150,
    "until": {
     "attr": "data-prism-scene",
     "equals": "levels"
    },
    "after": 0
   },
   {
    "keys": [
     "z"
    ],
    "ms": 150,
    "until": {
     "attr": "data-prism-scene",
     "equals": "field"
    },
    "after": 0
   },
   {
    "keys": [],
    "ms": 540,
    "until": {
     "attr": "data-prism-age",
     "equals": "11"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowRight"
    ],
    "ms": 860,
    "until": {
     "attr": "data-prism-age",
     "equals": "30"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowLeft"
    ],
    "ms": 420,
    "until": {
     "attr": "data-prism-age",
     "equals": "38"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowRight"
    ],
    "ms": 260,
    "until": {
     "attr": "data-prism-age",
     "equals": "42"
    },
    "after": 0
   },
   {
    "keys": [],
    "ms": 620,
    "until": {
     "attr": "data-prism-age",
     "equals": "55"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowLeft"
    ],
    "ms": 1220,
    "until": {
     "attr": "data-prism-age",
     "equals": "83"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowRight"
    ],
    "ms": 380,
    "until": {
     "attr": "data-prism-age",
     "equals": "90"
    },
    "after": 0
   },
   {
    "keys": [],
    "ms": 1660,
    "until": {
     "attr": "data-prism-age",
     "equals": "129"
    },
    "after": 0
   },
   {
    "keys": [
     "z"
    ],
    "ms": 150,
    "until": {
     "attr": "data-prism-stage",
     "equals": "1"
    },
    "after": 0
   },
   {
    "keys": [],
    "ms": 540,
    "until": {
     "attr": "data-prism-age",
     "equals": "11"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowRight"
    ],
    "ms": 860,
    "until": {
     "attr": "data-prism-age",
     "equals": "30"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowLeft"
    ],
    "ms": 420,
    "until": {
     "attr": "data-prism-age",
     "equals": "38"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowRight"
    ],
    "ms": 260,
    "until": {
     "attr": "data-prism-age",
     "equals": "42"
    },
    "after": 0
   },
   {
    "keys": [],
    "ms": 620,
    "until": {
     "attr": "data-prism-age",
     "equals": "55"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowLeft"
    ],
    "ms": 500,
    "until": {
     "attr": "data-prism-age",
     "equals": "65"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowRight"
    ],
    "ms": 420,
    "until": {
     "attr": "data-prism-age",
     "equals": "73"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowLeft"
    ],
    "ms": 260,
    "until": {
     "attr": "data-prism-age",
     "equals": "77"
    },
    "after": 0
   },
   {
    "keys": [],
    "ms": 980,
    "until": {
     "attr": "data-prism-age",
     "equals": "99"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowRight"
    ],
    "ms": 860,
    "until": {
     "attr": "data-prism-age",
     "equals": "118"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowLeft"
    ],
    "ms": 220,
    "until": {
     "attr": "data-prism-age",
     "equals": "121"
    },
    "after": 0
   },
   {
    "keys": [
     "z"
    ],
    "ms": 150,
    "until": {
     "attr": "data-prism-stage",
     "equals": "2"
    },
    "after": 0
   },
   {
    "keys": [],
    "ms": 540,
    "until": {
     "attr": "data-prism-age",
     "equals": "11"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowLeft"
    ],
    "ms": 1500,
    "until": {
     "attr": "data-prism-age",
     "equals": "46"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowRight"
    ],
    "ms": 420,
    "until": {
     "attr": "data-prism-age",
     "equals": "54"
    },
    "after": 0
   },
   {
    "keys": [],
    "ms": 460,
    "until": {
     "attr": "data-prism-age",
     "equals": "63"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowRight"
    ],
    "ms": 660,
    "until": {
     "attr": "data-prism-age",
     "equals": "77"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowLeft"
    ],
    "ms": 380,
    "until": {
     "attr": "data-prism-age",
     "equals": "84"
    },
    "after": 0
   },
   {
    "keys": [],
    "ms": 1020,
    "until": {
     "attr": "data-prism-age",
     "equals": "107"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowLeft"
    ],
    "ms": 860,
    "until": {
     "attr": "data-prism-age",
     "equals": "126"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowRight"
    ],
    "ms": 220,
    "until": {
     "attr": "data-prism-age",
     "equals": "129"
    },
    "after": 0
   },
   {
    "keys": [
     "z"
    ],
    "ms": 150,
    "until": {
     "attr": "data-prism-stage",
     "equals": "3"
    },
    "after": 0
   },
   {
    "keys": [],
    "ms": 540,
    "until": {
     "attr": "data-prism-age",
     "equals": "11"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowLeft"
    ],
    "ms": 1300,
    "until": {
     "attr": "data-prism-age",
     "equals": "41"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowRight"
    ],
    "ms": 380,
    "until": {
     "attr": "data-prism-age",
     "equals": "48"
    },
    "after": 0
   },
   {
    "keys": [],
    "ms": 1340,
    "until": {
     "attr": "data-prism-age",
     "equals": "79"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowRight"
    ],
    "ms": 2300,
    "until": {
     "attr": "data-prism-age",
     "equals": "134"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowLeft"
    ],
    "ms": 380,
    "until": {
     "attr": "data-prism-age",
     "equals": "141"
    },
    "after": 0
   },
   {
    "keys": [],
    "ms": 340,
    "until": {
     "attr": "data-prism-age",
     "equals": "147"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowLeft"
    ],
    "ms": 1020,
    "until": {
     "attr": "data-prism-age",
     "equals": "170"
    },
    "after": 0
   },
   {
    "keys": [
     "z"
    ],
    "ms": 150,
    "until": {
     "attr": "data-prism-stage",
     "equals": "4"
    },
    "after": 0
   },
   {
    "keys": [],
    "ms": 540,
    "until": {
     "attr": "data-prism-age",
     "equals": "11"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowRight"
    ],
    "ms": 1500,
    "until": {
     "attr": "data-prism-age",
     "equals": "46"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowLeft"
    ],
    "ms": 420,
    "until": {
     "attr": "data-prism-age",
     "equals": "54"
    },
    "after": 0
   },
   {
    "keys": [],
    "ms": 460,
    "until": {
     "attr": "data-prism-age",
     "equals": "63"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowLeft"
    ],
    "ms": 660,
    "until": {
     "attr": "data-prism-age",
     "equals": "77"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowRight"
    ],
    "ms": 380,
    "until": {
     "attr": "data-prism-age",
     "equals": "84"
    },
    "after": 0
   },
   {
    "keys": [],
    "ms": 1020,
    "until": {
     "attr": "data-prism-age",
     "equals": "107"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowRight"
    ],
    "ms": 860,
    "until": {
     "attr": "data-prism-age",
     "equals": "126"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowLeft"
    ],
    "ms": 420,
    "until": {
     "attr": "data-prism-age",
     "equals": "134"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowRight"
    ],
    "ms": 260,
    "until": {
     "attr": "data-prism-age",
     "equals": "138"
    },
    "after": 0
   },
   {
    "keys": [],
    "ms": 620,
    "until": {
     "attr": "data-prism-age",
     "equals": "151"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowLeft"
    ],
    "ms": 660,
    "until": {
     "attr": "data-prism-age",
     "equals": "165"
    },
    "after": 0
   },
   {
    "keys": [],
    "ms": 420,
    "until": {
     "attr": "data-prism-age",
     "equals": "173"
    },
    "after": 0
   },
   {
    "keys": [
     "z"
    ],
    "ms": 150,
    "until": {
     "attr": "data-prism-stage",
     "equals": "5"
    },
    "after": 0
   },
   {
    "keys": [],
    "ms": 340,
    "until": {
     "attr": "data-prism-age",
     "equals": "6"
    },
    "after": 0
   }
  ]
 },
 {
  "id": "lab/pocket-newblocks-atelier-rows",
  "shell": ".newblocks-atelier-rows",
  "mode": "short",
  "seed": 0,
  "language": "HIRAGANA",
  "initialMs": 50,
  "ready": {
   "attr": "data-blocks-scene",
   "equals": "field"
  },
  "phase": {
   "attr": "data-blocks-status",
   "values": [
    "0"
   ]
  },
  "witness": {
   "attr": "data-blocks-placed",
   "values": [
    "1"
   ]
  },
  "evidence": "Actual safe single-block drop, 1 placed and 1 point, next piece over remaining gap column 2, y=0 and real ghost landing y=9.",
  "input": [
   {
    "keys": [
     "ArrowLeft"
    ],
    "ms": 34,
    "after": 34
   },
   {
    "keys": [
     "ArrowLeft"
    ],
    "ms": 34,
    "after": 34
   },
   {
    "keys": [
     "ArrowDown"
    ],
    "ms": 34,
    "after": 34
   },
   {
    "keys": [
     "ArrowLeft"
    ],
    "ms": 34,
    "after": 34
   },
   {
    "keys": [
     "ArrowLeft"
    ],
    "ms": 34,
    "after": 34
   }
  ]
 },
 {
  "id": "yard/pocket-seed-train-observatory",
  "shell": ".seed-train-observatory",
  "mode": "short",
  "seed": 0,
  "language": "HIRAGANA",
  "initialMs": 50,
  "ready": {
   "attr": "data-seed-scene",
   "equals": "field"
  },
  "phase": {
   "attr": "data-seed-status",
   "values": [
    "0"
   ]
  },
  "witness": {
   "attr": "data-seed-splits",
   "values": [
    "1"
   ]
  },
  "evidence": "Actual middle seed harvested into a pot and remaining train physically split into two heads, collected 1, remaining 3, age 12, 120 points.",
  "input": [
   {
    "keys": [
     "z"
    ],
    "ms": 200,
    "until": {
     "attr": "data-seed-age",
     "equals": "1"
    },
    "after": 0
   },
   {
    "keys": [],
    "ms": 500,
    "until": {
     "attr": "data-seed-age",
     "equals": "12"
    },
    "after": 0
   }
  ]
 },
 {
  "id": "lab/pocket-keyway-archive",
  "shell": ".keyway-archive",
  "mode": "full",
  "language": "HIRAGANA",
  "initialMs": 40,
  "ready": {
   "attr": "data-keyway-scene",
   "equals": "title"
  },
  "phase": {
   "attr": "data-keyway-phase",
   "values": [
    "0"
   ]
  },
  "witness": {
   "attr": "data-keyway-x",
   "values": [
    "110"
   ]
  },
  "evidence": "Actual fourth archive after three legitimately completed routes, room 2, x110 y832, visited7, picked3, opened3, inventory0, uncollected key and locked door visible.",
  "input": [
   {
    "keys": [
     "z"
    ],
    "ms": 150,
    "until": {
     "attr": "data-keyway-scene",
     "equals": "levels"
    },
    "after": 0
   },
   {
    "keys": [
     "z"
    ],
    "ms": 150,
    "until": {
     "attr": "data-keyway-scene",
     "equals": "field"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowRight"
    ],
    "ms": 233.33333333333334,
    "until": {
     "attr": "data-keyway-age",
     "equals": "4"
    },
    "after": 0
   },
   {
    "keys": [],
    "ms": 133.33333333333334,
    "until": {
     "attr": "data-keyway-age",
     "equals": "5"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowRight"
    ],
    "ms": 1100,
    "until": {
     "attr": "data-keyway-age",
     "equals": "35"
    },
    "after": 0
   },
   {
    "keys": [],
    "ms": 133.33333333333334,
    "until": {
     "attr": "data-keyway-age",
     "equals": "36"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowRight"
    ],
    "ms": 933.3333333333334,
    "until": {
     "attr": "data-keyway-age",
     "equals": "61"
    },
    "after": 0
   },
   {
    "keys": [],
    "ms": 133.33333333333334,
    "until": {
     "attr": "data-keyway-age",
     "equals": "62"
    },
    "after": 0
   },
   {
    "keys": [
     "z"
    ],
    "ms": 133.33333333333334,
    "until": {
     "attr": "data-keyway-age",
     "equals": "63"
    },
    "after": 0
   },
   {
    "keys": [],
    "ms": 600,
    "until": {
     "attr": "data-keyway-age",
     "equals": "78"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowDown"
    ],
    "ms": 133.33333333333334,
    "until": {
     "attr": "data-keyway-age",
     "equals": "79"
    },
    "after": 0
   },
   {
    "keys": [],
    "ms": 366.6666666666667,
    "until": {
     "attr": "data-keyway-age",
     "equals": "87"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowLeft"
    ],
    "ms": 1100,
    "until": {
     "attr": "data-keyway-age",
     "equals": "117"
    },
    "after": 0
   },
   {
    "keys": [],
    "ms": 133.33333333333334,
    "until": {
     "attr": "data-keyway-age",
     "equals": "118"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowLeft"
    ],
    "ms": 1933.3333333333335,
    "until": {
     "attr": "data-keyway-age",
     "equals": "173"
    },
    "after": 0
   },
   {
    "keys": [],
    "ms": 133.33333333333334,
    "until": {
     "attr": "data-keyway-age",
     "equals": "174"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowLeft"
    ],
    "ms": 700,
    "until": {
     "attr": "data-keyway-age",
     "equals": "192"
    },
    "after": 0
   },
   {
    "keys": [],
    "ms": 133.33333333333334,
    "until": {
     "attr": "data-keyway-age",
     "equals": "193"
    },
    "after": 0
   },
   {
    "keys": [
     "z"
    ],
    "ms": 133.33333333333334,
    "until": {
     "attr": "data-keyway-age",
     "equals": "194"
    },
    "after": 0
   },
   {
    "keys": [],
    "ms": 600,
    "until": {
     "attr": "data-keyway-age",
     "equals": "209"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowDown"
    ],
    "ms": 133.33333333333334,
    "until": {
     "attr": "data-keyway-age",
     "equals": "210"
    },
    "after": 0
   },
   {
    "keys": [],
    "ms": 166.66666666666669,
    "until": {
     "attr": "data-keyway-age",
     "equals": "212"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowDown"
    ],
    "ms": 133.33333333333334,
    "until": {
     "attr": "data-keyway-age",
     "equals": "213"
    },
    "after": 0
   },
   {
    "keys": [],
    "ms": 366.6666666666667,
    "until": {
     "attr": "data-keyway-age",
     "equals": "221"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowRight"
    ],
    "ms": 266.6666666666667,
    "until": {
     "attr": "data-keyway-age",
     "equals": "226"
    },
    "after": 0
   },
   {
    "keys": [
     "z"
    ],
    "ms": 150,
    "until": {
     "attr": "data-keyway-stage",
     "equals": "1"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowLeft"
    ],
    "ms": 566.6666666666667,
    "until": {
     "attr": "data-keyway-age",
     "equals": "14"
    },
    "after": 0
   },
   {
    "keys": [],
    "ms": 133.33333333333334,
    "until": {
     "attr": "data-keyway-age",
     "equals": "15"
    },
    "after": 0
   },
   {
    "keys": [
     "z"
    ],
    "ms": 133.33333333333334,
    "until": {
     "attr": "data-keyway-age",
     "equals": "16"
    },
    "after": 0
   },
   {
    "keys": [],
    "ms": 733.3333333333334,
    "until": {
     "attr": "data-keyway-age",
     "equals": "35"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowDown"
    ],
    "ms": 133.33333333333334,
    "until": {
     "attr": "data-keyway-age",
     "equals": "36"
    },
    "after": 0
   },
   {
    "keys": [],
    "ms": 266.6666666666667,
    "until": {
     "attr": "data-keyway-age",
     "equals": "41"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowRight"
    ],
    "ms": 933.3333333333334,
    "until": {
     "attr": "data-keyway-age",
     "equals": "66"
    },
    "after": 0
   },
   {
    "keys": [],
    "ms": 133.33333333333334,
    "until": {
     "attr": "data-keyway-age",
     "equals": "67"
    },
    "after": 0
   },
   {
    "keys": [
     "z"
    ],
    "ms": 133.33333333333334,
    "until": {
     "attr": "data-keyway-age",
     "equals": "68"
    },
    "after": 0
   },
   {
    "keys": [],
    "ms": 600,
    "until": {
     "attr": "data-keyway-age",
     "equals": "83"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowDown"
    ],
    "ms": 133.33333333333334,
    "until": {
     "attr": "data-keyway-age",
     "equals": "84"
    },
    "after": 0
   },
   {
    "keys": [],
    "ms": 166.66666666666669,
    "until": {
     "attr": "data-keyway-age",
     "equals": "86"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowDown"
    ],
    "ms": 166.66666666666669,
    "until": {
     "attr": "data-keyway-age",
     "equals": "88"
    },
    "after": 0
   },
   {
    "keys": [],
    "ms": 333.33333333333337,
    "until": {
     "attr": "data-keyway-age",
     "equals": "95"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowRight"
    ],
    "ms": 333.33333333333337,
    "until": {
     "attr": "data-keyway-age",
     "equals": "102"
    },
    "after": 0
   },
   {
    "keys": [],
    "ms": 133.33333333333334,
    "until": {
     "attr": "data-keyway-age",
     "equals": "103"
    },
    "after": 0
   },
   {
    "keys": [
     "z"
    ],
    "ms": 133.33333333333334,
    "until": {
     "attr": "data-keyway-age",
     "equals": "104"
    },
    "after": 0
   },
   {
    "keys": [],
    "ms": 600,
    "until": {
     "attr": "data-keyway-age",
     "equals": "119"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowDown"
    ],
    "ms": 133.33333333333334,
    "until": {
     "attr": "data-keyway-age",
     "equals": "120"
    },
    "after": 0
   },
   {
    "keys": [],
    "ms": 366.6666666666667,
    "until": {
     "attr": "data-keyway-age",
     "equals": "128"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowRight"
    ],
    "ms": 1100,
    "until": {
     "attr": "data-keyway-age",
     "equals": "158"
    },
    "after": 0
   },
   {
    "keys": [],
    "ms": 133.33333333333334,
    "until": {
     "attr": "data-keyway-age",
     "equals": "159"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowRight"
    ],
    "ms": 933.3333333333334,
    "until": {
     "attr": "data-keyway-age",
     "equals": "184"
    },
    "after": 0
   },
   {
    "keys": [],
    "ms": 133.33333333333334,
    "until": {
     "attr": "data-keyway-age",
     "equals": "185"
    },
    "after": 0
   },
   {
    "keys": [
     "z"
    ],
    "ms": 133.33333333333334,
    "until": {
     "attr": "data-keyway-age",
     "equals": "186"
    },
    "after": 0
   },
   {
    "keys": [],
    "ms": 600,
    "until": {
     "attr": "data-keyway-age",
     "equals": "201"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowDown"
    ],
    "ms": 133.33333333333334,
    "until": {
     "attr": "data-keyway-age",
     "equals": "202"
    },
    "after": 0
   },
   {
    "keys": [],
    "ms": 366.6666666666667,
    "until": {
     "attr": "data-keyway-age",
     "equals": "210"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowLeft"
    ],
    "ms": 1100,
    "until": {
     "attr": "data-keyway-age",
     "equals": "240"
    },
    "after": 0
   },
   {
    "keys": [],
    "ms": 133.33333333333334,
    "until": {
     "attr": "data-keyway-age",
     "equals": "241"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowLeft"
    ],
    "ms": 1166.6666666666667,
    "until": {
     "attr": "data-keyway-age",
     "equals": "273"
    },
    "after": 0
   },
   {
    "keys": [],
    "ms": 133.33333333333334,
    "until": {
     "attr": "data-keyway-age",
     "equals": "274"
    },
    "after": 0
   },
   {
    "keys": [
     "z"
    ],
    "ms": 133.33333333333334,
    "until": {
     "attr": "data-keyway-age",
     "equals": "275"
    },
    "after": 0
   },
   {
    "keys": [],
    "ms": 600,
    "until": {
     "attr": "data-keyway-age",
     "equals": "290"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowUp"
    ],
    "ms": 133.33333333333334,
    "until": {
     "attr": "data-keyway-age",
     "equals": "291"
    },
    "after": 0
   },
   {
    "keys": [],
    "ms": 166.66666666666669,
    "until": {
     "attr": "data-keyway-age",
     "equals": "293"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowLeft"
    ],
    "ms": 333.33333333333337,
    "until": {
     "attr": "data-keyway-age",
     "equals": "300"
    },
    "after": 0
   },
   {
    "keys": [],
    "ms": 133.33333333333334,
    "until": {
     "attr": "data-keyway-age",
     "equals": "301"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowDown"
    ],
    "ms": 133.33333333333334,
    "until": {
     "attr": "data-keyway-age",
     "equals": "302"
    },
    "after": 0
   },
   {
    "keys": [],
    "ms": 366.6666666666667,
    "until": {
     "attr": "data-keyway-age",
     "equals": "310"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowRight"
    ],
    "ms": 1100,
    "until": {
     "attr": "data-keyway-age",
     "equals": "340"
    },
    "after": 0
   },
   {
    "keys": [],
    "ms": 133.33333333333334,
    "until": {
     "attr": "data-keyway-age",
     "equals": "341"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowRight"
    ],
    "ms": 700,
    "until": {
     "attr": "data-keyway-age",
     "equals": "359"
    },
    "after": 0
   },
   {
    "keys": [],
    "ms": 133.33333333333334,
    "until": {
     "attr": "data-keyway-age",
     "equals": "360"
    },
    "after": 0
   },
   {
    "keys": [
     "z"
    ],
    "ms": 133.33333333333334,
    "until": {
     "attr": "data-keyway-age",
     "equals": "361"
    },
    "after": 0
   },
   {
    "keys": [],
    "ms": 600,
    "until": {
     "attr": "data-keyway-age",
     "equals": "376"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowUp"
    ],
    "ms": 133.33333333333334,
    "until": {
     "attr": "data-keyway-age",
     "equals": "377"
    },
    "after": 0
   },
   {
    "keys": [],
    "ms": 166.66666666666669,
    "until": {
     "attr": "data-keyway-age",
     "equals": "379"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowLeft"
    ],
    "ms": 266.6666666666667,
    "until": {
     "attr": "data-keyway-age",
     "equals": "384"
    },
    "after": 0
   },
   {
    "keys": [
     "z"
    ],
    "ms": 150,
    "until": {
     "attr": "data-keyway-stage",
     "equals": "2"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowRight"
    ],
    "ms": 233.33333333333334,
    "until": {
     "attr": "data-keyway-age",
     "equals": "4"
    },
    "after": 0
   },
   {
    "keys": [],
    "ms": 133.33333333333334,
    "until": {
     "attr": "data-keyway-age",
     "equals": "5"
    },
    "after": 0
   },
   {
    "keys": [
     "z"
    ],
    "ms": 133.33333333333334,
    "until": {
     "attr": "data-keyway-age",
     "equals": "6"
    },
    "after": 0
   },
   {
    "keys": [],
    "ms": 600,
    "until": {
     "attr": "data-keyway-age",
     "equals": "21"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowDown"
    ],
    "ms": 133.33333333333334,
    "until": {
     "attr": "data-keyway-age",
     "equals": "22"
    },
    "after": 0
   },
   {
    "keys": [],
    "ms": 366.6666666666667,
    "until": {
     "attr": "data-keyway-age",
     "equals": "30"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowLeft"
    ],
    "ms": 1100,
    "until": {
     "attr": "data-keyway-age",
     "equals": "60"
    },
    "after": 0
   },
   {
    "keys": [],
    "ms": 133.33333333333334,
    "until": {
     "attr": "data-keyway-age",
     "equals": "61"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowLeft"
    ],
    "ms": 333.33333333333337,
    "until": {
     "attr": "data-keyway-age",
     "equals": "68"
    },
    "after": 0
   },
   {
    "keys": [],
    "ms": 133.33333333333334,
    "until": {
     "attr": "data-keyway-age",
     "equals": "69"
    },
    "after": 0
   },
   {
    "keys": [
     "z"
    ],
    "ms": 133.33333333333334,
    "until": {
     "attr": "data-keyway-age",
     "equals": "70"
    },
    "after": 0
   },
   {
    "keys": [],
    "ms": 733.3333333333334,
    "until": {
     "attr": "data-keyway-age",
     "equals": "89"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowDown"
    ],
    "ms": 133.33333333333334,
    "until": {
     "attr": "data-keyway-age",
     "equals": "90"
    },
    "after": 0
   },
   {
    "keys": [],
    "ms": 266.6666666666667,
    "until": {
     "attr": "data-keyway-age",
     "equals": "95"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowLeft"
    ],
    "ms": 933.3333333333334,
    "until": {
     "attr": "data-keyway-age",
     "equals": "120"
    },
    "after": 0
   },
   {
    "keys": [],
    "ms": 133.33333333333334,
    "until": {
     "attr": "data-keyway-age",
     "equals": "121"
    },
    "after": 0
   },
   {
    "keys": [
     "z"
    ],
    "ms": 133.33333333333334,
    "until": {
     "attr": "data-keyway-age",
     "equals": "122"
    },
    "after": 0
   },
   {
    "keys": [],
    "ms": 600,
    "until": {
     "attr": "data-keyway-age",
     "equals": "137"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowUp"
    ],
    "ms": 133.33333333333334,
    "until": {
     "attr": "data-keyway-age",
     "equals": "138"
    },
    "after": 0
   },
   {
    "keys": [],
    "ms": 166.66666666666669,
    "until": {
     "attr": "data-keyway-age",
     "equals": "140"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowLeft"
    ],
    "ms": 333.33333333333337,
    "until": {
     "attr": "data-keyway-age",
     "equals": "147"
    },
    "after": 0
   },
   {
    "keys": [],
    "ms": 133.33333333333334,
    "until": {
     "attr": "data-keyway-age",
     "equals": "148"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowDown"
    ],
    "ms": 133.33333333333334,
    "until": {
     "attr": "data-keyway-age",
     "equals": "149"
    },
    "after": 0
   },
   {
    "keys": [],
    "ms": 366.6666666666667,
    "until": {
     "attr": "data-keyway-age",
     "equals": "157"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowRight"
    ],
    "ms": 1100,
    "until": {
     "attr": "data-keyway-age",
     "equals": "187"
    },
    "after": 0
   },
   {
    "keys": [],
    "ms": 133.33333333333334,
    "until": {
     "attr": "data-keyway-age",
     "equals": "188"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowRight"
    ],
    "ms": 1933.3333333333335,
    "until": {
     "attr": "data-keyway-age",
     "equals": "243"
    },
    "after": 0
   },
   {
    "keys": [],
    "ms": 133.33333333333334,
    "until": {
     "attr": "data-keyway-age",
     "equals": "244"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowRight"
    ],
    "ms": 866.6666666666667,
    "until": {
     "attr": "data-keyway-age",
     "equals": "267"
    },
    "after": 0
   },
   {
    "keys": [
     "z"
    ],
    "ms": 150,
    "until": {
     "attr": "data-keyway-stage",
     "equals": "3"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowRight"
    ],
    "ms": 833.3333333333334,
    "until": {
     "attr": "data-keyway-age",
     "equals": "22"
    },
    "after": 0
   },
   {
    "keys": [],
    "ms": 133.33333333333334,
    "until": {
     "attr": "data-keyway-age",
     "equals": "23"
    },
    "after": 0
   },
   {
    "keys": [
     "z"
    ],
    "ms": 133.33333333333334,
    "until": {
     "attr": "data-keyway-age",
     "equals": "24"
    },
    "after": 0
   },
   {
    "keys": [],
    "ms": 733.3333333333334,
    "until": {
     "attr": "data-keyway-age",
     "equals": "43"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowDown"
    ],
    "ms": 133.33333333333334,
    "until": {
     "attr": "data-keyway-age",
     "equals": "44"
    },
    "after": 0
   },
   {
    "keys": [],
    "ms": 266.6666666666667,
    "until": {
     "attr": "data-keyway-age",
     "equals": "49"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowLeft"
    ],
    "ms": 933.3333333333334,
    "until": {
     "attr": "data-keyway-age",
     "equals": "74"
    },
    "after": 0
   },
   {
    "keys": [],
    "ms": 133.33333333333334,
    "until": {
     "attr": "data-keyway-age",
     "equals": "75"
    },
    "after": 0
   },
   {
    "keys": [
     "z"
    ],
    "ms": 133.33333333333334,
    "until": {
     "attr": "data-keyway-age",
     "equals": "76"
    },
    "after": 0
   },
   {
    "keys": [],
    "ms": 600,
    "until": {
     "attr": "data-keyway-age",
     "equals": "91"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowUp"
    ],
    "ms": 133.33333333333334,
    "until": {
     "attr": "data-keyway-age",
     "equals": "92"
    },
    "after": 0
   },
   {
    "keys": [],
    "ms": 166.66666666666669,
    "until": {
     "attr": "data-keyway-age",
     "equals": "94"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowLeft"
    ],
    "ms": 333.33333333333337,
    "until": {
     "attr": "data-keyway-age",
     "equals": "101"
    },
    "after": 0
   },
   {
    "keys": [],
    "ms": 133.33333333333334,
    "until": {
     "attr": "data-keyway-age",
     "equals": "102"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowDown"
    ],
    "ms": 133.33333333333334,
    "until": {
     "attr": "data-keyway-age",
     "equals": "103"
    },
    "after": 0
   },
   {
    "keys": [],
    "ms": 366.6666666666667,
    "until": {
     "attr": "data-keyway-age",
     "equals": "111"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowLeft"
    ],
    "ms": 1100,
    "until": {
     "attr": "data-keyway-age",
     "equals": "141"
    },
    "after": 0
   },
   {
    "keys": [],
    "ms": 133.33333333333334,
    "until": {
     "attr": "data-keyway-age",
     "equals": "142"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowLeft"
    ],
    "ms": 166.66666666666669,
    "until": {
     "attr": "data-keyway-age",
     "equals": "144"
    },
    "after": 0
   },
   {
    "keys": [],
    "ms": 133.33333333333334,
    "until": {
     "attr": "data-keyway-age",
     "equals": "145"
    },
    "after": 0
   }
  ]
 }
];
export const recentThumbRecipes=[
 {
 "id": "lab/pocket-three-line-marker-court",
 "shell": ".three-line-marker-court",
 "mode": "short",
 "seed": 0,
 "language": "JAPANESE",
 "palette": "original",
 "initialMs": 0,
 "ready": {
  "attr": "data-court-scene",
  "equals": "field"
 },
 "phase": {
  "attr": "data-court-phase",
  "values": [
   "0"
  ]
 },
 "evidence": "Actual final reserve placement on point 5 makes a new marked triple; separate mandatory legal retirement pending, no removal yet.",
 "witness": {
  "attr": "data-court-pending",
  "values": [
   "1"
  ]
 },
 "input": [
  {
   "keys": [
    "z"
   ],
   "ms": 34,
   "after": 0
  }
 ],
 "batch217Replay": "markercourt"
},
 {
 "id": "lab/pocket-falling-twin-cluster-lab",
 "shell": ".falling-twin-cluster-lab",
 "mode": "short",
 "seed": 0,
 "language": "JAPANESE",
 "palette": "pocket",
 "initialMs": 0,
 "ready": {
  "attr": "data-twin-scene",
  "equals": "field"
 },
 "phase": {
  "attr": "data-twin-phase",
  "values": [
   "0"
  ]
 },
 "evidence": "Actual second airborne pair over the next unequal tray after one real two-step cascade, independent individual settling and eight uniquely cleared IDs.",
 "witness": {
  "attr": "data-twin-markcount",
  "values": [
   "1"
  ]
 },
 "input": [
  {
   "keys": [
    "z"
   ],
   "ms": 34,
   "after": 0
  }
 ],
 "batch217Replay": "fallingtwin"
},
 {
 "id": "lab/pocket-linked-notch-record-race",
 "shell": ".linked-notch-record-race",
 "mode": "short",
 "seed": 0,
 "language": "ENGLISH",
 "palette": "original",
 "initialMs": 0,
 "ready": {
  "attr": "data-notch-scene",
  "equals": "field"
 },
 "phase": {
  "attr": "data-notch-phase",
  "values": [
   "0"
  ]
 },
 "evidence": "Actual gauge-refilled cards used at three stations, oldest occupied display stand removed by FIFO, player walks through reopened G path while independent CPU moves.",
 "witness": {
  "attr": "data-notch-hprepared",
  "values": [
   "7"
  ]
 },
 "input": [
  {
   "keys": [
    "z"
   ],
   "ms": 34,
   "after": 0
  }
 ],
 "batch217Replay": "linkednotch"
},
 {
 "id": "lab/pocket-hidden-shape-match",
 "shell": ".hidden-shape-match",
 "mode": "short",
 "seed": 0,
 "language": "HIRAGANA",
 "palette": "pocket",
 "initialMs": 0,
 "ready": {
  "attr": "data-shape-scene",
  "equals": "field"
 },
 "phase": {
  "attr": "data-shape-phase",
  "values": [
   "0"
  ]
 },
 "evidence": "Actual human and independent CPU checked four cells; one whole shape each confirmed, one additional partial occupied cell; private geometry not shown.",
 "witness": {
  "attr": "data-shape-mine",
  "values": [
   "1"
  ]
 },
 "input": [
  {
   "keys": [
    "z"
   ],
   "ms": 34,
   "after": 0
  }
 ],
 "batch217Replay": "hiddenshape"
},
 {
 "id": "lab/pocket-instruction-sorting-desk",
 "shell": ".instruction-sorting-desk",
 "mode": "short",
 "seed": 0,
 "language": "JAPANESE",
 "palette": "original",
 "initialMs": 0,
 "ready": {
  "attr": "data-desk-scene",
  "equals": "field"
 },
 "phase": {
  "attr": "data-desk-phase",
  "values": [
   "0"
  ]
 },
 "evidence": "Actual FIFO scheduler after two physical loads, next command 5/7 SWAP and real accepted sorted output page.",
 "witness": {
  "attr": "data-desk-loads",
  "values": [
   "2"
  ]
 },
 "input": [
  {
   "keys": [
    "z"
   ],
   "ms": 34,
   "after": 0
  }
 ],
 "batch213Replay": "instructiondesk"
},
 {
 "id": "yard/pocket-drifting-footbridge-relay",
 "shell": ".drifting-footbridge-relay",
 "mode": "short",
 "seed": 0,
 "language": "JAPANESE",
 "palette": "pocket",
 "initialMs": 0,
 "ready": {
  "attr": "data-drift-scene",
  "equals": "field"
 },
 "phase": {
  "attr": "data-drift-phase",
  "values": [
   "0"
  ]
 },
 "evidence": "Actual attached rider carried with conserved offset, opposite-flow transfer, first distinct mark and occupied folding support.",
 "witness": {
  "attr": "data-drift-marks",
  "values": [
   "1"
  ]
 },
 "input": [
  {
   "keys": [
    "z"
   ],
   "ms": 34,
   "after": 0
  }
 ],
 "batch213Replay": "driftingbridge"
},
 {
 "id": "lab/pocket-reopening-corridor-survey",
 "shell": ".reopening-corridor-survey",
 "mode": "short",
 "seed": 0,
 "language": "ENGLISH",
 "palette": "original",
 "initialMs": 0,
 "ready": {
  "attr": "data-fold-scene",
  "equals": "field"
 },
 "phase": {
  "attr": "data-fold-phase",
  "values": [
   "0"
  ]
 },
 "evidence": "Actual traversable folding panel opened by consumed switch, first sampled mark and remaining live timer.",
 "witness": {
  "attr": "data-fold-found",
  "values": [
   "1"
  ]
 },
 "input": [
  {
   "keys": [
    "z"
   ],
   "ms": 34,
   "after": 0
  }
 ],
 "batch213Replay": "reopeningfold"
},
 {
 "id": "yard/pocket-misfiled-specimen-recovery",
 "shell": ".misfiled-specimen-recovery",
 "mode": "short",
 "seed": 0,
 "language": "HIRAGANA",
 "palette": "pocket",
 "initialMs": 0,
 "ready": {
  "attr": "data-specimen-scene",
  "equals": "field"
 },
 "phase": {
  "attr": "data-specimen-phase",
  "values": [
   "0"
  ]
 },
 "evidence": "Actual moving cart has carried ID1 away from player, one real fault, awaiting different-shelf refile and recovery.",
 "witness": {
  "attr": "data-specimen-cartheld",
  "values": [
   "1"
  ]
 },
 "input": [
  {
   "keys": [
    "z"
   ],
   "ms": 34,
   "after": 0
  }
 ],
 "batch213Replay": "misfiledspecimen"
},
 {
 "id": "gym/pocket-air-tag-relay",
 "shell": ".air-tag-relay",
 "mode": "short",
 "seed": 0,
 "language": "JAPANESE",
 "palette": "original",
 "initialMs": 0,
 "ready": {
  "attr": "data-air-tag-scene",
  "equals": "field"
 },
 "phase": {
  "attr": "data-air-tag-phase",
  "values": [
   "0"
  ]
 },
 "evidence": "Actual high contact against a moving rival with gap23, real falling tagged rival, before the separate ground ribbon pickup.",
 "witness": {
  "attr": "data-air-tag-tags",
  "values": [
   "1"
  ]
 },
 "input": [
  {
   "keys": [
    "z"
   ],
   "ms": 34,
   "after": 0
  }
 ],
 "batch209Replay": "airtag"
},
 {
 "id": "yard/pocket-wall-latch-survey",
 "shell": ".wall-latch-survey",
 "mode": "short",
 "seed": 0,
 "language": "JAPANESE",
 "palette": "pocket",
 "initialMs": 0,
 "ready": {
  "attr": "data-wall-scene",
  "equals": "field"
 },
 "phase": {
  "attr": "data-wall-phase",
  "values": [
   "0"
  ]
 },
 "evidence": "Actual static latch to the left wall with first reading and duplicate prevention demonstrated; x120 y271, one distinct mark.",
 "witness": {
  "attr": "data-wall-mode",
  "values": [
   "3"
  ]
 },
 "input": [
  {
   "keys": [
    "z"
   ],
   "ms": 34,
   "after": 0
  }
 ],
 "batch209Replay": "walllatch"
},
 {
 "id": "lab/pocket-two-stage-lab-contest",
 "shell": ".two-stage-lab-contest",
 "mode": "short",
 "seed": 0,
 "language": "ENGLISH",
 "palette": "original",
 "initialMs": 0,
 "ready": {
  "attr": "data-lab-scene",
  "equals": "field"
 },
 "phase": {
  "attr": "data-lab-phase",
  "values": [
   "0"
  ]
 },
 "evidence": "Actual second measurement report: opponent protection blocks a real higher reading; first seal and retained energy shown.",
 "witness": {
  "attr": "data-lab-result",
  "values": [
   "5"
  ]
 },
 "input": [
  {
   "keys": [
    "z"
   ],
   "ms": 34,
   "after": 0
  }
 ],
 "batch209Replay": "twostagelab"
},
 {
 "id": "lab/pocket-perimeter-envelope-archive",
 "shell": ".perimeter-envelope-archive",
 "mode": "short",
 "seed": 0,
 "language": "HIRAGANA",
 "palette": "pocket",
 "initialMs": 0,
 "ready": {
  "attr": "data-envelope-scene",
  "equals": "field"
 },
 "phase": {
  "attr": "data-envelope-phase",
  "values": [
   "0"
  ]
 },
 "evidence": "Actual first filed hidden card after completing four unique edges, shared edge and partly revealed second folder, mobile cart visible.",
 "witness": {
  "attr": "data-envelope-filed",
  "values": [
   "1"
  ]
 },
 "input": [
  {
   "keys": [
    "z"
   ],
   "ms": 34,
   "after": 0
  }
 ],
 "batch209Replay": "perimeterenvelope"
},
 {
 "id": "yard/pocket-stack-leap-relay",
 "shell": ".stack-leap-relay",
 "mode": "short",
 "seed": 0,
 "language": "JAPANESE",
 "palette": "original",
 "initialMs": 0,
 "ready": {
  "attr": "data-stack-scene",
  "equals": "field"
 },
 "phase": {
  "attr": "data-stack-phase",
  "values": [
   "0"
  ]
 },
 "evidence": "Actual two overlapping supported robots followed by the higher supported leap beyond isolated altitude, wind gate and remaining robots during play.",
 "witness": {
  "attr": "data-stack-supported-jumps",
  "min": 1
 },
 "input": [
  {
   "keys": [
    "z"
   ],
   "ms": 34,
   "after": 0
  }
 ],
 "batch205Replay": "stackleap"
},
 {
 "id": "lab/pocket-hidden-glimmer-survey",
 "shell": ".hidden-glimmer-survey",
 "mode": "short",
 "seed": 0,
 "language": "JAPANESE",
 "palette": "pocket",
 "initialMs": 0,
 "ready": {
  "attr": "data-glimmer-scene",
  "equals": "field"
 },
 "phase": {
  "attr": "data-glimmer-phase",
  "values": [
   "0"
  ]
 },
 "evidence": "Actual one registered hidden token and a different currently flashing mark, row clue hidden, one pending observation slot.",
 "witness": {
  "attr": "data-glimmer-records",
  "values": [
   "1"
  ]
 },
 "input": [
  {
   "keys": [
    "z"
   ],
   "ms": 34,
   "after": 0
  }
 ],
 "batch205Replay": "hiddenglimmer"
},
 {
 "id": "lab/pocket-quick-buzz-quiz-meet",
 "shell": ".quick-buzz-quiz-meet",
 "mode": "short",
 "seed": 0,
 "language": "ENGLISH",
 "palette": "original",
 "initialMs": 0,
 "ready": {
  "attr": "data-buzz-scene",
  "equals": "field"
 },
 "phase": {
  "attr": "data-buzz-phase",
  "values": [
   "0"
  ]
 },
 "evidence": "Actual short question 3/5, human owns the answer window, both independent scores two, answer selected after real buzz.",
 "witness": {
  "attr": "data-buzz-owner",
  "values": [
   "1"
  ]
 },
 "input": [
  {
   "keys": [
    "z"
   ],
   "ms": 34,
   "after": 0
  }
 ],
 "batch205Replay": "quickbuzz"
},
 {
 "id": "lab/pocket-forked-field-notebook",
 "shell": ".forked-field-notebook",
 "mode": "short",
 "seed": 0,
 "language": "HIRAGANA",
 "palette": "pocket",
 "initialMs": 0,
 "ready": {
  "attr": "data-notebook-scene",
  "equals": "field"
 },
 "phase": {
  "attr": "data-notebook-phase",
  "values": [
   "2"
  ]
 },
 "evidence": "Actual second region rank3, three rolled marks, seven unbanked data and bright risk extension available, real fork/supply history.",
 "witness": {
  "attr": "data-notebook-provisional",
  "values": [
   "7"
  ]
 },
 "input": [
  {
   "keys": [
    "z"
   ],
   "ms": 34,
   "after": 0
  }
 ],
 "batch205Replay": "forkednotebook"
},
 {
  "id": "lab/pocket-soil-link-survey",
  "shell": ".soil-link-survey",
  "mode": "short",
  "seed": 0,
  "language": "ENGLISH",
  "palette": "original",
  "initialMs": 0,
  "ready": {
   "attr": "data-soil-scene",
   "equals": "field"
  },
  "phase": {
   "attr": "data-soil-phase",
   "values": [
    "0"
   ]
  },
  "evidence": "Actual mid-settling short LCD after an actual cut: falling unsupported group, remaining anchored soil and two reading sites; native tick14, fallRounds1, fallCells7.",
  "witness": {
   "attr": "data-soil-fallrounds",
   "values": [
    "1"
   ]
  },
  "input": [
   {
    "keys": [
     "z"
    ],
    "ms": 34,
    "after": 0
   }
  ],
  "batch201Replay": "soillink"
 },
 {
  "id": "yard/pocket-restoring-floor-courier",
  "shell": ".restoring-floor-courier",
  "mode": "short",
  "seed": 0,
  "language": "JAPANESE",
  "palette": "pocket",
  "initialMs": 0,
  "ready": {
   "attr": "data-floor-scene",
   "equals": "field"
  },
  "phase": {
   "attr": "data-floor-phase",
   "values": [
    "0"
   ]
  },
  "evidence": "Actual short0 native age54, independently open timers97/102 and the bot's conserved cargo physically released into right aperture, botfall1; no duplicated cargo.",
  "witness": {
   "attr": "data-floor-released",
   "values": [
    "1"
   ]
  },
  "input": [
   {
    "keys": [
     "z"
    ],
    "ms": 34,
    "after": 0
   }
  ],
  "batch201Replay": "restoringfloor"
 },
 {
  "id": "yard/pocket-foliage-observation-album",
  "shell": ".foliage-observation-album",
  "mode": "short",
  "seed": 0,
  "language": "JAPANESE",
  "palette": "original",
  "initialMs": 0,
  "ready": {
   "attr": "data-album-scene",
   "equals": "field"
  },
  "phase": {
   "attr": "data-album-phase",
   "values": [
    "0"
   ]
  },
  "evidence": "Actual short habitat LCD with camera frame, foliage, photographed subject and remaining film, original independent visible-pixel and subject behavior system.",
  "witness": {
   "attr": "data-album-marks",
   "values": [
    "1"
   ]
  },
  "input": [
   {
    "keys": [
     "z"
    ],
    "ms": 34,
    "after": 0
   }
  ],
  "batch201Replay": "foliagealbum"
 },
 {
  "id": "yard/pocket-trolley-brake-trial",
  "shell": ".trolley-brake-trial",
  "mode": "short",
  "seed": 0,
  "language": "HIRAGANA",
  "palette": "pocket",
  "initialMs": 0,
  "ready": {
   "attr": "data-trolley-scene",
   "equals": "field"
  },
  "phase": {
   "attr": "data-trolley-phase",
   "values": [
    "1"
   ]
  },
  "evidence": "Actual short0 age22, cart x787 y111 v44; genuine A launch1–5 accepted edges and B held jump with apex150, one tag, two rails visible.",
  "witness": {
   "attr": "data-trolley-jumps",
   "values": [
    "1"
   ]
  },
  "input": [
   {
    "keys": [
     "z"
    ],
    "ms": 34,
    "after": 0
   }
  ],
  "batch201Replay": "trolleybrake"
 },
 {
 "id": "yard/pocket-bit-signal-survey",
 "shell": ".bit-signal-survey",
 "mode": "short",
 "seed": 0,
 "language": "ENGLISH",
 "palette": "pocket",
 "initialMs": 0,
 "ready": {
  "attr": "data-bit-scene",
  "equals": "field"
 },
 "phase": {
  "attr": "data-bit-phase",
  "values": [
   "0"
  ]
 },
 "evidence": "Actual English pocket short seed0 after one accepted digit, second real moving packet read-ready at age (cycle+1)*period+ceil(72*period/112); actual native LCD.",
 "witness": {
  "attr": "data-bit-reads",
  "values": [
   "1"
  ]
 },
 "input": [
  {
   "keys": [
    "z"
   ],
   "ms": 34,
   "after": 0
  }
 ],
 "batch197Replay": "bitsignal"
},
 {
 "id": "lab/pocket-dice-stack-archive",
 "shell": ".dice-stack-archive",
 "mode": "short",
 "seed": 0,
 "language": "HIRAGANA",
 "palette": "original",
 "initialMs": 0,
 "ready": {
  "attr": "data-dice-scene",
  "equals": "field"
 },
 "phase": {
  "attr": "data-dice-phase",
  "values": [
   "0"
  ]
 },
 "evidence": "Actual short kana original LCD, two transfers, one sealed archive, three carried values [4,3,2] while selected row0 col2; real held suffix and shelf marks.",
 "witness": {
  "attr": "data-dice-load",
  "values": [
   "3"
  ]
 },
 "input": [
  {
   "keys": [
    "z"
   ],
   "ms": 120,
   "after": 0
  }
 ],
 "batch197Replay": "dicearchive"
},
 {
 "id": "yard/pocket-specimen-hoist-workshop",
 "shell": ".specimen-hoist-workshop",
 "mode": "short",
 "seed": 0,
 "language": "JAPANESE",
 "palette": "pocket",
 "initialMs": 0,
 "ready": {
  "attr": "data-hoist-scene",
  "equals": "field"
 },
 "phase": {
  "attr": "data-hoist-phase",
  "values": [
   "0"
  ]
 },
 "evidence": "Actual short variant0 JP pocket LCD, age143 credit3 returned1 heavy0, load1 attached to cable reach34 after first light return and second real cast.",
 "witness": {
  "attr": "data-hoist-load",
  "values": [
   "1"
  ]
 },
 "input": [
  {
   "keys": [
    "z"
   ],
   "ms": 34,
   "after": 0
  }
 ],
 "batch197Replay": "specimenhoist",
 "exactStart": true,
 "tickAttr": "data-hoist-age"
},
 {
 "id": "yard/pocket-star-assembly-survey",
 "shell": ".star-assembly-survey",
 "mode": "short",
 "seed": 0,
 "language": "JAPANESE",
 "palette": "pocket",
 "initialMs": 0,
 "ready": {
  "attr": "data-survey-scene",
  "equals": "field"
 },
 "phase": {
  "attr": "data-survey-phase",
  "values": [
   "0"
  ]
 },
 "evidence": "Actual short mid-assembly JP LCD, genuine courier tag and one delivery, 0<assembly<assemblyGoal, a courier carrying a real token, player outside detector.",
 "witness": {
  "attr": "data-survey-own",
  "min": 1
 },
 "input": [
  {
   "keys": [
    "ArrowRight"
   ],
   "ms": 34,
   "after": 0
  }
 ],
 "batch197Replay": "starassembly"
},
 {
 "id": "lab/pocket-dividing-pond-lab",
 "shell": ".dividing-pond-lab",
 "mode": "short",
 "seed": 0,
 "language": "JAPANESE",
 "palette": "pocket",
 "initialMs": 0,
 "ready": {
  "attr": "data-pond-scene",
  "equals": "field"
 },
 "phase": {
  "attr": "data-pond-phase",
  "values": [
   "0"
  ]
 },
 "evidence": "Actual short variant0, age120, closed1, filled99, trail3; expanding second fence and both moving beads; pocket/JP LCD.",
 "witness": {
  "attr": "data-pond-trail",
  "values": [
   "3"
  ]
 },
 "input": [
  {
   "keys": [
    "ArrowRight"
   ],
   "ms": 528,
   "until": {
    "attr": "data-pond-age",
    "equals": "1"
   },
   "after": 0
  },
  {
   "keys": [],
   "ms": 528,
   "until": {
    "attr": "data-pond-age",
    "equals": "2"
   },
   "after": 0
  },
  {
   "keys": [
    "ArrowDown"
   ],
   "ms": 528,
   "until": {
    "attr": "data-pond-age",
    "equals": "3"
   },
   "after": 0
  },
  {
   "keys": [],
   "ms": 528,
   "until": {
    "attr": "data-pond-age",
    "equals": "4"
   },
   "after": 0
  },
  {
   "keys": [
    "ArrowDown"
   ],
   "ms": 528,
   "until": {
    "attr": "data-pond-age",
    "equals": "5"
   },
   "after": 0
  },
  {
   "keys": [],
   "ms": 528,
   "until": {
    "attr": "data-pond-age",
    "equals": "6"
   },
   "after": 0
  },
  {
   "keys": [
    "ArrowDown"
   ],
   "ms": 528,
   "until": {
    "attr": "data-pond-age",
    "equals": "7"
   },
   "after": 0
  },
  {
   "keys": [],
   "ms": 528,
   "until": {
    "attr": "data-pond-age",
    "equals": "8"
   },
   "after": 0
  },
  {
   "keys": [
    "ArrowDown"
   ],
   "ms": 528,
   "until": {
    "attr": "data-pond-age",
    "equals": "9"
   },
   "after": 0
  },
  {
   "keys": [],
   "ms": 528,
   "until": {
    "attr": "data-pond-age",
    "equals": "10"
   },
   "after": 0
  },
  {
   "keys": [
    "ArrowDown"
   ],
   "ms": 528,
   "until": {
    "attr": "data-pond-age",
    "equals": "11"
   },
   "after": 0
  },
  {
   "keys": [],
   "ms": 528,
   "until": {
    "attr": "data-pond-age",
    "equals": "12"
   },
   "after": 0
  },
  {
   "keys": [
    "z"
   ],
   "ms": 528,
   "until": {
    "attr": "data-pond-age",
    "equals": "13"
   },
   "after": 0
  },
  {
   "keys": [],
   "ms": 2320,
   "until": {
    "attr": "data-pond-age",
    "equals": "78"
   },
   "after": 0
  },
  {
   "keys": [
    "ArrowLeft"
   ],
   "ms": 528,
   "until": {
    "attr": "data-pond-age",
    "equals": "79"
   },
   "after": 0
  },
  {
   "keys": [],
   "ms": 528,
   "until": {
    "attr": "data-pond-age",
    "equals": "80"
   },
   "after": 0
  },
  {
   "keys": [
    "ArrowLeft"
   ],
   "ms": 528,
   "until": {
    "attr": "data-pond-age",
    "equals": "81"
   },
   "after": 0
  },
  {
   "keys": [],
   "ms": 528,
   "until": {
    "attr": "data-pond-age",
    "equals": "82"
   },
   "after": 0
  },
  {
   "keys": [
    "ArrowLeft"
   ],
   "ms": 528,
   "until": {
    "attr": "data-pond-age",
    "equals": "83"
   },
   "after": 0
  },
  {
   "keys": [],
   "ms": 528,
   "until": {
    "attr": "data-pond-age",
    "equals": "84"
   },
   "after": 0
  },
  {
   "keys": [
    "ArrowLeft"
   ],
   "ms": 528,
   "until": {
    "attr": "data-pond-age",
    "equals": "85"
   },
   "after": 0
  },
  {
   "keys": [],
   "ms": 528,
   "until": {
    "attr": "data-pond-age",
    "equals": "86"
   },
   "after": 0
  },
  {
   "keys": [
    "ArrowLeft"
   ],
   "ms": 528,
   "until": {
    "attr": "data-pond-age",
    "equals": "87"
   },
   "after": 0
  },
  {
   "keys": [],
   "ms": 528,
   "until": {
    "attr": "data-pond-age",
    "equals": "88"
   },
   "after": 0
  },
  {
   "keys": [
    "ArrowUp"
   ],
   "ms": 528,
   "until": {
    "attr": "data-pond-age",
    "equals": "89"
   },
   "after": 0
  },
  {
   "keys": [],
   "ms": 528,
   "until": {
    "attr": "data-pond-age",
    "equals": "90"
   },
   "after": 0
  },
  {
   "keys": [
    "ArrowUp"
   ],
   "ms": 528,
   "until": {
    "attr": "data-pond-age",
    "equals": "91"
   },
   "after": 0
  },
  {
   "keys": [],
   "ms": 528,
   "until": {
    "attr": "data-pond-age",
    "equals": "92"
   },
   "after": 0
  },
  {
   "keys": [
    "ArrowUp"
   ],
   "ms": 528,
   "until": {
    "attr": "data-pond-age",
    "equals": "93"
   },
   "after": 0
  },
  {
   "keys": [],
   "ms": 528,
   "until": {
    "attr": "data-pond-age",
    "equals": "94"
   },
   "after": 0
  },
  {
   "keys": [
    "ArrowUp"
   ],
   "ms": 528,
   "until": {
    "attr": "data-pond-age",
    "equals": "95"
   },
   "after": 0
  },
  {
   "keys": [],
   "ms": 528,
   "until": {
    "attr": "data-pond-age",
    "equals": "96"
   },
   "after": 0
  },
  {
   "keys": [
    "ArrowUp"
   ],
   "ms": 528,
   "until": {
    "attr": "data-pond-age",
    "equals": "97"
   },
   "after": 0
  },
  {
   "keys": [],
   "ms": 528,
   "until": {
    "attr": "data-pond-age",
    "equals": "98"
   },
   "after": 0
  },
  {
   "keys": [
    "ArrowUp"
   ],
   "ms": 528,
   "until": {
    "attr": "data-pond-age",
    "equals": "99"
   },
   "after": 0
  },
  {
   "keys": [],
   "ms": 528,
   "until": {
    "attr": "data-pond-age",
    "equals": "100"
   },
   "after": 0
  },
  {
   "keys": [
    "ArrowUp"
   ],
   "ms": 528,
   "until": {
    "attr": "data-pond-age",
    "equals": "101"
   },
   "after": 0
  },
  {
   "keys": [],
   "ms": 528,
   "until": {
    "attr": "data-pond-age",
    "equals": "102"
   },
   "after": 0
  },
  {
   "keys": [
    "ArrowUp"
   ],
   "ms": 528,
   "until": {
    "attr": "data-pond-age",
    "equals": "103"
   },
   "after": 0
  },
  {
   "keys": [],
   "ms": 528,
   "until": {
    "attr": "data-pond-age",
    "equals": "104"
   },
   "after": 0
  },
  {
   "keys": [
    "ArrowUp"
   ],
   "ms": 528,
   "until": {
    "attr": "data-pond-age",
    "equals": "105"
   },
   "after": 0
  },
  {
   "keys": [],
   "ms": 528,
   "until": {
    "attr": "data-pond-age",
    "equals": "106"
   },
   "after": 0
  },
  {
   "keys": [
    "ArrowUp"
   ],
   "ms": 528,
   "until": {
    "attr": "data-pond-age",
    "equals": "107"
   },
   "after": 0
  },
  {
   "keys": [],
   "ms": 528,
   "until": {
    "attr": "data-pond-age",
    "equals": "108"
   },
   "after": 0
  },
  {
   "keys": [
    "z"
   ],
   "ms": 528,
   "until": {
    "attr": "data-pond-age",
    "equals": "109"
   },
   "after": 0
  },
  {
   "keys": [],
   "ms": 808,
   "until": {
    "attr": "data-pond-age",
    "equals": "120"
   },
   "after": 0
  }
 ],
 "exactStart": true,
 "tickAttr": "data-pond-age"
},
 {
 "id": "yard/pocket-five-path-blockade",
 "shell": ".five-path-blockade",
 "mode": "short",
 "seed": 0,
 "language": "HIRAGANA",
 "palette": "pocket",
 "initialMs": 0,
 "ready": {
  "attr": "data-five-scene",
  "equals": "field"
 },
 "phase": {
  "attr": "data-five-phase",
  "values": [
   "0"
  ]
 },
 "evidence": "Actual short seed0 kana pocket, selected upper-left diamond at node0, board12102, phase0, empty-node legal links visible.",
 "witness": {
  "attr": "data-five-selected",
  "values": [
   "0"
  ]
 },
 "input": [
  {
   "keys": [
    "ArrowUp"
   ],
   "ms": 55,
   "after": 55
  },
  {
   "keys": [
    "ArrowLeft"
   ],
   "ms": 55,
   "after": 55
  },
  {
   "keys": [
    "z"
   ],
   "ms": 55,
   "after": 55
  }
 ]
},
 {
 "id": "lab/pocket-stair-carry-workshop",
 "shell": ".stair-carry-workshop",
 "mode": "short",
 "seed": 0,
 "language": "HIRAGANA",
 "palette": "original",
 "initialMs": 0,
 "ready": {
  "attr": "data-carry-scene",
  "equals": "field"
 },
 "phase": {
  "attr": "data-carry-phase",
  "values": [
   "0"
  ]
 },
 "evidence": "Actual short kana original LCD, first crate carried and placed, six legal moves, x5 height2, phase0, actual climb.",
 "witness": {
  "attr": "data-carry-moves",
  "values": [
   "6"
  ]
 },
 "input": [
  {
   "keys": [],
   "ms": 1600,
   "until": {
    "attr": "data-carry-ticks",
    "equals": "8"
   },
   "after": 0
  },
  {
   "keys": [
    "z"
   ],
   "ms": 280,
   "until": {
    "attr": "data-carry-ticks",
    "equals": "9"
   },
   "after": 0
  },
  {
   "keys": [
    "ArrowRight"
   ],
   "ms": 280,
   "until": {
    "attr": "data-carry-ticks",
    "equals": "10"
   },
   "after": 0
  },
  {
   "keys": [
    "ArrowRight"
   ],
   "ms": 280,
   "until": {
    "attr": "data-carry-ticks",
    "equals": "11"
   },
   "after": 0
  },
  {
   "keys": [
    "ArrowRight"
   ],
   "ms": 280,
   "until": {
    "attr": "data-carry-ticks",
    "equals": "12"
   },
   "after": 0
  },
  {
   "keys": [
    "x"
   ],
   "ms": 280,
   "until": {
    "attr": "data-carry-ticks",
    "equals": "13"
   },
   "after": 0
  },
  {
   "keys": [
    "ArrowUp"
   ],
   "ms": 280,
   "until": {
    "attr": "data-carry-ticks",
    "equals": "14"
   },
   "after": 0
  }
 ],
 "exactStart": true,
 "tickAttr": "data-carry-ticks"
},
 {
 "id": "yard/pocket-wind-sway-tower-lab",
 "shell": ".wind-sway-tower-lab",
 "mode": "short",
 "seed": 0,
 "language": "JAPANESE",
 "palette": "original",
 "initialMs": 0,
 "ready": {
  "attr": "data-wind-scene",
  "equals": "field"
 },
 "phase": {
  "attr": "data-wind-phase",
  "values": [
   "0"
  ]
 },
 "evidence": "Actual 390×844 short original JP LCD: finite brake used, two real blocks landed, live wind sway, third block falling before contact. Official nearest2x.",
 "witness": {
  "attr": "data-wind-fall",
  "values": [
   "1"
  ]
 },
 "input": [
  {
   "keys": [
    "x"
   ],
   "ms": 136,
   "after": 0
  },
  {
   "keys": [
    "z"
   ],
   "ms": 17,
   "after": 0
  }
 ],
 "windReplay": true,
 "exactStart": true,
 "tickAttr": "data-wind-age",
 "windWarmup": 10
},
 {
 "id": "yard/pocket-klein-corridor-trail",
 "shell": ".klein-corridor-trail",
 "mode": "short",
 "seed": 0,
 "language": "JAPANESE",
 "palette": "pocket",
 "initialMs": 0,
 "ready": {
  "attr": "data-klein-scene",
  "equals": "field"
 },
 "phase": {
  "attr": "data-klein-phase",
  "values": [
   "0"
  ]
 },
 "evidence": "Actual short after A starts the continuous trail, three rightward steps cross from (11,2) to (0,5), mirror1/orient1, collected1, length4, guide1; JP pocket LCD. Canonical official pixels.",
 "witness": {
  "attr": "data-klein-mirror",
  "values": [
   "1"
  ]
 },
 "input": [
  {
   "keys": [
    "x"
   ],
   "ms": 150,
   "until": {
    "attr": "data-klein-guide",
    "equals": "0"
   },
   "after": 0
  },
  {
   "keys": [
    "x"
   ],
   "ms": 150,
   "until": {
    "attr": "data-klein-guide",
    "equals": "1"
   },
   "after": 0
  },
  {
   "keys": [
    "z"
   ],
   "ms": 150,
   "until": {
    "attr": "data-klein-mode",
    "equals": "1"
   },
   "after": 0
  },
  {
   "keys": [
    "ArrowRight"
   ],
   "ms": 2000,
   "until": {
    "attr": "data-klein-steps",
    "equals": "3"
   },
   "after": 0
  }
 ]
},
 {
 "id": "lab/pocket-timed-signal-junction",
 "shell": ".timed-signal-junction",
 "mode": "short",
 "seed": 0,
 "language": "HIRAGANA",
 "palette": "original",
 "initialMs": 0,
 "ready": {
  "attr": "data-signal-scene",
  "equals": "field"
 },
 "phase": {
  "attr": "data-signal-phase",
  "values": [
   "0"
  ]
 },
 "evidence": "Actual short kana original LCD clock4, 3 moving packets tags1,3,2 at (3,2),(7,4),(2,3); split1 detected1 and gate not yet open. Canonical official raw nearest2x.",
 "witness": {
  "attr": "data-signal-clock",
  "values": [
   "4"
  ]
 },
 "input": [
  {
   "keys": [
    "ArrowRight"
   ],
   "ms": 300,
   "until": {
    "attr": "data-signal-cursor",
    "equals": "30"
   },
   "after": 0
  },
  {
   "keys": [
    "ArrowRight"
   ],
   "ms": 300,
   "until": {
    "attr": "data-signal-cursor",
    "equals": "31"
   },
   "after": 0
  },
  {
   "keys": [
    "ArrowRight"
   ],
   "ms": 300,
   "until": {
    "attr": "data-signal-cursor",
    "equals": "32"
   },
   "after": 0
  },
  {
   "keys": [
    "ArrowRight"
   ],
   "ms": 300,
   "until": {
    "attr": "data-signal-cursor",
    "equals": "33"
   },
   "after": 0
  },
  {
   "keys": [
    "ArrowUp"
   ],
   "ms": 300,
   "until": {
    "attr": "data-signal-cursor",
    "equals": "24"
   },
   "after": 0
  },
  {
   "keys": [
    "z"
   ],
   "ms": 300,
   "until": {
    "attr": "data-signal-edits",
    "equals": "1"
   },
   "after": 0
  },
  {
   "keys": [
    "ArrowDown"
   ],
   "ms": 300,
   "until": {
    "attr": "data-signal-cursor",
    "equals": "33"
   },
   "after": 0
  },
  {
   "keys": [
    "z"
   ],
   "ms": 300,
   "until": {
    "attr": "data-signal-edits",
    "equals": "2"
   },
   "after": 0
  },
  {
   "keys": [
    "ArrowDown"
   ],
   "ms": 300,
   "until": {
    "attr": "data-signal-cursor",
    "equals": "42"
   },
   "after": 0
  },
  {
   "keys": [
    "z"
   ],
   "ms": 300,
   "until": {
    "attr": "data-signal-edits",
    "equals": "3"
   },
   "after": 0
  },
  {
   "keys": [
    "z"
   ],
   "ms": 300,
   "until": {
    "attr": "data-signal-edits",
    "equals": "4"
   },
   "after": 0
  },
  {
   "keys": [
    "ArrowRight"
   ],
   "ms": 300,
   "until": {
    "attr": "data-signal-cursor",
    "equals": "43"
   },
   "after": 0
  },
  {
   "keys": [
    "z"
   ],
   "ms": 300,
   "until": {
    "attr": "data-signal-edits",
    "equals": "5"
   },
   "after": 0
  },
  {
   "keys": [
    "z"
   ],
   "ms": 300,
   "until": {
    "attr": "data-signal-edits",
    "equals": "6"
   },
   "after": 0
  },
  {
   "keys": [
    "z"
   ],
   "ms": 300,
   "until": {
    "attr": "data-signal-edits",
    "equals": "7"
   },
   "after": 0
  },
  {
   "keys": [
    "x"
   ],
   "ms": 300,
   "until": {
    "attr": "data-signal-running",
    "equals": "1"
   },
   "after": 0
  },
  {
   "keys": [],
   "ms": 1200,
   "until": {
    "attr": "data-signal-clock",
    "equals": "4"
   },
   "after": 0
  }
 ]
},
 {
 "id": "lab/pocket-knight-caravan-crossing",
 "shell": ".knight-caravan-crossing",
 "mode": "short",
 "seed": 0,
 "language": "HIRAGANA",
 "palette": "pocket",
 "initialMs": 0,
 "ready": {
  "attr": "data-caravan-scene",
  "equals": "field"
 },
 "phase": {
  "attr": "data-caravan-phase",
  "values": [
   "0"
  ]
 },
 "evidence": "Actual short stage8, three genuine spatial moves: one courier at far gate and one neutral obstacle relocated; selected12, arrived1, blockmoves1, moves3, phase0; kana pocket LCD.",
 "witness": {
  "attr": "data-caravan-selected",
  "values": [
   "12"
  ]
 },
 "input": [
  {
   "keys": [
    "x"
   ],
   "ms": 35,
   "after": 35
  },
  {
   "keys": [
    "ArrowDown"
   ],
   "ms": 35,
   "after": 35
  },
  {
   "keys": [
    "ArrowDown"
   ],
   "ms": 35,
   "after": 35
  },
  {
   "keys": [
    "ArrowDown"
   ],
   "ms": 35,
   "after": 35
  },
  {
   "keys": [
    "z"
   ],
   "ms": 35,
   "after": 35
  },
  {
   "keys": [
    "ArrowRight"
   ],
   "ms": 35,
   "after": 35
  },
  {
   "keys": [
    "ArrowRight"
   ],
   "ms": 35,
   "after": 35
  },
  {
   "keys": [
    "ArrowRight"
   ],
   "ms": 35,
   "after": 35
  },
  {
   "keys": [
    "z"
   ],
   "ms": 35,
   "after": 35
  },
  {
   "keys": [
    "x"
   ],
   "ms": 35,
   "after": 35
  },
  {
   "keys": [
    "z"
   ],
   "ms": 35,
   "after": 35
  },
  {
   "keys": [
    "ArrowLeft"
   ],
   "ms": 35,
   "after": 35
  },
  {
   "keys": [
    "ArrowLeft"
   ],
   "ms": 35,
   "after": 35
  },
  {
   "keys": [
    "ArrowUp"
   ],
   "ms": 35,
   "after": 35
  },
  {
   "keys": [
    "z"
   ],
   "ms": 35,
   "after": 35
  },
  {
   "keys": [
    "z"
   ],
   "ms": 35,
   "after": 35
  },
  {
   "keys": [
    "ArrowRight"
   ],
   "ms": 35,
   "after": 35
  },
  {
   "keys": [
    "ArrowUp"
   ],
   "ms": 35,
   "after": 35
  },
  {
   "keys": [
    "ArrowUp"
   ],
   "ms": 35,
   "after": 35
  },
  {
   "keys": [
    "z"
   ],
   "ms": 35,
   "after": 35
  },
  {
   "keys": [
    "ArrowLeft"
   ],
   "ms": 35,
   "after": 35
  },
  {
   "keys": [
    "ArrowDown"
   ],
   "ms": 35,
   "after": 35
  },
  {
   "keys": [
    "z"
   ],
   "ms": 35,
   "after": 35
  },
  {
   "keys": [
    "ArrowRight"
   ],
   "ms": 35,
   "after": 35
  },
  {
   "keys": [
    "z"
   ],
   "ms": 35,
   "after": 35
  },
  {
   "keys": [
    "ArrowLeft"
   ],
   "ms": 35,
   "after": 35
  },
  {
   "keys": [
    "ArrowLeft"
   ],
   "ms": 35,
   "after": 35
  },
  {
   "keys": [
    "ArrowDown"
   ],
   "ms": 35,
   "after": 35
  },
  {
   "keys": [
    "ArrowDown"
   ],
   "ms": 35,
   "after": 35
  },
  {
   "keys": [
    "z"
   ],
   "ms": 35,
   "after": 35
  }
 ]
},
 {
 "id": "lab/pocket-symmetry-ring-workshop",
 "shell": ".symmetry-ring-workshop",
 "mode": "short",
 "seed": 0,
 "language": "HIRAGANA",
 "palette": "pocket",
 "initialMs": 0,
 "ready": {
  "attr": "data-ring-scene",
  "equals": "field"
 },
 "phase": {
  "attr": "data-ring-phase",
  "values": [
   "0"
  ]
 },
 "evidence": "Actual short R×3, B, A; parked rank5, ring 3,2,1,1,2,3,6, cursor3, moves2, preview3, phase0; kana pocket canvas. Three-fold opportunity is still playable.",
 "witness": {
  "attr": "data-ring-preview",
  "values": [
   "3"
  ]
 },
 "input": [
  {
   "keys": [
    "ArrowRight"
   ],
   "ms": 35,
   "after": 35
  },
  {
   "keys": [
    "ArrowRight"
   ],
   "ms": 35,
   "after": 35
  },
  {
   "keys": [
    "ArrowRight"
   ],
   "ms": 35,
   "after": 35
  },
  {
   "keys": [
    "x"
   ],
   "ms": 35,
   "after": 35
  },
  {
   "keys": [
    "z"
   ],
   "ms": 35,
   "after": 35
  }
 ]
},
 {
 "id": "yard/pocket-elastic-wheel-lab",
 "shell": ".elastic-wheel-lab",
 "mode": "short",
 "seed": 0,
 "language": "JAPANESE",
 "palette": "pocket",
 "initialMs": 0,
 "ready": {
  "attr": "data-wheel-scene",
  "equals": "field"
 },
 "phase": {
  "attr": "data-wheel-phase",
  "values": [
   "0"
  ]
 },
 "evidence": "Actual short with material 1, air 1, slope 1, charge 20; passive flight first crosses x>=60 px, first marker hit, active roll mode2. Native LCD canonical official pixels.",
 "witness": {
  "attr": "data-wheel-hits",
  "values": [
   "1"
  ]
 },
 "input": [
  {
   "keys": [
    "ArrowDown"
   ],
   "ms": 34,
   "after": 34
  },
  {
   "keys": [
    "ArrowDown"
   ],
   "ms": 34,
   "after": 34
  },
  {
   "keys": [
    "ArrowRight"
   ],
   "ms": 34,
   "after": 34
  },
  {
   "keys": [
    "z"
   ],
   "ms": 1600,
   "until": {
    "attr": "data-wheel-charge",
    "equals": "20"
   },
   "after": 0
  },
  {
   "keys": [],
   "ms": 1400,
   "until": {
    "attr": "data-wheel-run-ticks",
    "equals": "14"
   },
   "after": 0
  }
 ]
},
 {
 "id": "roof/pocket-pin-climb-rotary-anchor",
 "shell": ".pin-climb-rotary-anchor",
 "mode": "short",
 "seed": 0,
 "language": "HIRAGANA",
 "palette": "original",
 "initialMs": 0,
 "ready": {
  "attr": "data-rotary-scene",
  "equals": "field"
 },
 "phase": {
  "attr": "data-rotary-phase",
  "values": [
   "0"
  ]
 },
 "evidence": "Actual short tick65, anchor1, second reach length23 angle1, tip(30,54), height31 camera17; still active, kana original monochrome.",
 "witness": {
  "attr": "data-rotary-length",
  "values": [
   "23"
  ]
 },
 "input": [
  {
   "keys": [],
   "ms": 4500,
   "until": {
    "attr": "data-rotary-ticks",
    "equals": "43"
   },
   "after": 0
  },
  {
   "keys": [
    "z"
   ],
   "ms": 1600,
   "until": {
    "attr": "data-rotary-anchor",
    "equals": "1"
   },
   "after": 0
  },
  {
   "keys": [],
   "ms": 300,
   "until": {
    "attr": "data-rotary-ticks",
    "equals": "57"
   },
   "after": 0
  },
  {
   "keys": [
    "z"
   ],
   "ms": 900,
   "until": {
    "attr": "data-rotary-ticks",
    "equals": "65"
   },
   "after": 0
  }
 ]
},
 {
 "id": "lab/pocket-dot-count-mosaic",
 "shell": ".dot-count-mosaic",
 "mode": "short",
 "seed": 0,
 "language": "HIRAGANA",
 "palette": "pocket",
 "initialMs": 0,
 "ready": {
  "attr": "data-mosaic-scene",
  "equals": "field"
 },
 "phase": {
  "attr": "data-mosaic-phase",
  "values": [
   "0"
  ]
 },
 "evidence": "Actual short kana pocket board25 after three genuine dot toggles, phase0, 4/6 local counts matched. Exact 128x64 nearest 2x official canvas.",
 "witness": {
  "attr": "data-mosaic-board",
  "values": [
   "25"
  ]
 },
 "input": [
  {
   "keys": [
    "z"
   ],
   "ms": 35,
   "after": 35
  },
  {
   "keys": [
    "ArrowRight"
   ],
   "ms": 35,
   "after": 35
  },
  {
   "keys": [
    "ArrowRight"
   ],
   "ms": 35,
   "after": 35
  },
  {
   "keys": [
    "ArrowRight"
   ],
   "ms": 35,
   "after": 35
  },
  {
   "keys": [
    "z"
   ],
   "ms": 35,
   "after": 35
  },
  {
   "keys": [
    "ArrowLeft"
   ],
   "ms": 35,
   "after": 35
  },
  {
   "keys": [
    "ArrowLeft"
   ],
   "ms": 35,
   "after": 35
  },
  {
   "keys": [
    "ArrowLeft"
   ],
   "ms": 35,
   "after": 35
  },
  {
   "keys": [
    "ArrowDown"
   ],
   "ms": 35,
   "after": 35
  },
  {
   "keys": [
    "z"
   ],
   "ms": 35,
   "after": 35
  }
 ]
},
 {
 "id": "roof/pocket-swing-cloud-relay",
 "shell": ".swing-cloud-relay",
 "mode": "short",
 "seed": 0,
 "language": "HIRAGANA",
 "palette": "pocket",
 "initialMs": 0,
 "ready": {
  "attr": "data-swing-scene",
  "equals": "field"
 },
 "phase": {
  "attr": "data-swing-phase",
  "values": [
   "1"
  ]
 },
 "evidence": "Actual short seed0, tick58 phase1 flight5, releases1 transfers0, guide1, x8482/y7955/vx703/vy-61, kana pocket, real official canvas.",
 "witness": {
  "attr": "data-swing-flight",
  "values": [
   "5"
  ]
 },
 "input": [
  {
   "keys": [],
   "ms": 4200,
   "until": {
    "attr": "data-swing-ticks",
    "equals": "53"
   },
   "after": 0
  },
  {
   "keys": [
    "z"
   ],
   "ms": 160,
   "until": {
    "attr": "data-swing-releases",
    "equals": "1"
   },
   "after": 0
  },
  {
   "keys": [],
   "ms": 800,
   "until": {
    "attr": "data-swing-ticks",
    "equals": "58"
   },
   "after": 0
  }
 ]
},
 {
 "id": "lab/pocket-star-sigil-atelier",
 "shell": ".star-sigil-atelier",
 "mode": "short",
 "seed": 0,
 "language": "JAPANESE",
 "palette": "pocket",
 "initialMs": 40,
 "ready": {
  "attr": "data-sigil-scene",
  "equals": "field"
 },
 "phase": {
  "attr": "data-sigil-phase",
  "values": [
   "0"
  ]
 },
 "evidence": "Actual short field after first square-outline layer at (5,6), stamped=1; second size-3 rotated shape preview at (9,6), not yet stamped. Exact official canvas pixels.",
 "witness": {
  "attr": "data-sigil-stamped",
  "values": [
   "1"
  ]
 },
 "input": [
  {
   "keys": [
    "ArrowLeft"
   ],
   "ms": 35,
   "after": 35
  },
  {
   "keys": [
    "z"
   ],
   "ms": 35,
   "after": 35
  },
  {
   "keys": [
    "ArrowRight"
   ],
   "ms": 35,
   "after": 35
  },
  {
   "keys": [
    "ArrowRight"
   ],
   "ms": 35,
   "after": 35
  },
  {
   "keys": [
    "ArrowRight"
   ],
   "ms": 35,
   "after": 35
  },
  {
   "keys": [
    "x"
   ],
   "ms": 35,
   "after": 35
  },
  {
   "keys": [
    "ArrowRight"
   ],
   "ms": 35,
   "after": 35
  },
  {
   "keys": [
    "x"
   ],
   "ms": 35,
   "after": 35
  },
  {
   "keys": [
    "ArrowUp"
   ],
   "ms": 35,
   "after": 35
  },
  {
   "keys": [
    "x"
   ],
   "ms": 35,
   "after": 35
  },
  {
   "keys": [
    "ArrowRight"
   ],
   "ms": 35,
   "after": 35
  }
 ]
},
 {
 "id": "lab/pocket-size-matters-area-studio",
 "shell": ".size-matters-area-studio",
 "mode": "short",
 "seed": 0,
 "language": "HIRAGANA",
 "palette": "original",
 "initialMs": 0,
 "ready": {
  "attr": "data-area-scene",
  "equals": "field"
 },
 "phase": {
  "attr": "data-area-phase",
  "values": [
   "0"
  ]
 },
 "evidence": "Actual short native tick 1, cursor 1 over area 9 against 8; no answer submitted, filled-cell shapes remain visible. Exact official canvas.",
 "witness": {
  "attr": "data-area-cursor",
  "values": [
   "1"
  ]
 },
 "input": [
  {
   "keys": [
    "ArrowRight"
   ],
   "ms": 180,
   "until": {
    "attr": "data-area-ticks",
    "equals": "1"
   },
   "after": 0
  }
 ]
},
 {
 "id": "roof/pocket-observatory-balloon",
 "shell": ".observatory-balloon",
 "mode": "short",
 "seed": 0,
 "language": "HIRAGANA",
 "palette": "pocket",
 "initialMs": 0,
 "ready": {
  "attr": "data-balloon-scene",
  "equals": "field"
 },
 "phase": {
  "attr": "data-balloon-phase",
  "values": [
   "2"
  ]
 },
 "evidence": "Actual short variant 0, frame 54, phase 2 (compression), stroke 2, plate 432, air 3240, streak 2. Official 128×64 canvas captured losslessly at 2x.",
 "witness": {
  "attr": "data-balloon-plate",
  "values": [
   "432"
  ]
 },
 "input": [
  {
   "keys": [
    "x"
   ],
   "ms": 60,
   "until": {
    "attr": "data-balloon-strokes",
    "equals": "1"
   },
   "after": 0
  },
  {
   "keys": [],
   "ms": 1500,
   "until": {
    "attr": "data-balloon-phase",
    "equals": "0"
   },
   "after": 0
  },
  {
   "keys": [
    "x"
   ],
   "ms": 60,
   "until": {
    "attr": "data-balloon-strokes",
    "equals": "2"
   },
   "after": 0
  },
  {
   "keys": [],
   "ms": 1500,
   "until": {
    "attr": "data-balloon-plate",
    "equals": "432"
   },
   "after": 0
  }
 ]
},
 {
 "id": "lab/pocket-panfish-observation-tank",
 "shell": ".panfish-observation-tank",
 "mode": "short",
 "seed": 0,
 "language": "HIRAGANA",
 "palette": "original",
 "initialMs": 0,
 "ready": {
  "attr": "data-panfish-scene",
  "equals": "field"
 },
 "phase": {
  "attr": "data-panfish-phase",
  "values": [
   "0"
  ]
 },
 "evidence": "Actual short at native tick 4, x5 depth2, found=1 observed=1 and lastEvent=1, one further distinct species remaining, original monochrome palette. Official exact LCD.",
 "witness": {
  "attr": "data-panfish-found",
  "values": [
   "1"
  ]
 },
 "input": [
  {
   "keys": [
    "ArrowLeft"
   ],
   "ms": 180,
   "until": {
    "attr": "data-panfish-ticks",
    "equals": "1"
   },
   "after": 0
  },
  {
   "keys": [
    "ArrowDown"
   ],
   "ms": 180,
   "until": {
    "attr": "data-panfish-ticks",
    "equals": "2"
   },
   "after": 0
  },
  {
   "keys": [
    "ArrowDown"
   ],
   "ms": 180,
   "until": {
    "attr": "data-panfish-ticks",
    "equals": "3"
   },
   "after": 0
  },
  {
   "keys": [
    "ArrowLeft"
   ],
   "ms": 180,
   "until": {
    "attr": "data-panfish-ticks",
    "equals": "4"
   },
   "after": 0
  }
 ]
},
 {
 "id": "yard/pocket-banana-reaper-orchard-bell",
 "shell": ".banana-reaper-orchard-bell",
 "mode": "short",
 "seed": 0,
 "language": "ENGLISH",
 "palette": "pocket",
 "initialMs": 0,
 "ready": {
  "attr": "data-reaper-scene",
  "equals": "field"
 },
 "phase": {
  "attr": "data-reaper-status",
  "values": [
   "0"
  ]
 },
 "evidence": "Actual short variant 0 frame 110, two ripe bunches harvested for 6 points, cursor on a ripe plot, another still growing. Official Canvas captured through physical controls.",
 "witness": {
  "attr": "data-reaper-score",
  "values": [
   "6"
  ]
 },
 "input": [
  {
   "keys": [
    "z"
   ],
   "ms": 180,
   "until": {
    "attr": "data-reaper-age",
    "equals": "1"
   },
   "after": 0
  },
  {
   "keys": [],
   "ms": 180,
   "until": {
    "attr": "data-reaper-age",
    "equals": "2"
   },
   "after": 0
  },
  {
   "keys": [
    "ArrowDown"
   ],
   "ms": 180,
   "until": {
    "attr": "data-reaper-age",
    "equals": "3"
   },
   "after": 0
  },
  {
   "keys": [],
   "ms": 180,
   "until": {
    "attr": "data-reaper-age",
    "equals": "4"
   },
   "after": 0
  },
  {
   "keys": [
    "z"
   ],
   "ms": 180,
   "until": {
    "attr": "data-reaper-age",
    "equals": "5"
   },
   "after": 0
  },
  {
   "keys": [],
   "ms": 2000,
   "until": {
    "attr": "data-reaper-age",
    "equals": "106"
   },
   "after": 0
  },
  {
   "keys": [
    "ArrowUp"
   ],
   "ms": 2000,
   "until": {
    "attr": "data-reaper-age",
    "equals": "107"
   },
   "after": 0
  },
  {
   "keys": [],
   "ms": 2000,
   "until": {
    "attr": "data-reaper-age",
    "equals": "108"
   },
   "after": 0
  },
  {
   "keys": [
    "ArrowRight"
   ],
   "ms": 2000,
   "until": {
    "attr": "data-reaper-age",
    "equals": "109"
   },
   "after": 0
  },
  {
   "keys": [],
   "ms": 2000,
   "until": {
    "attr": "data-reaper-age",
    "equals": "110"
   },
   "after": 0
  }
 ]
},
 {
 "id": "yard/pocket-radical-gear-workshop",
 "shell": ".radical-gear-workshop",
 "mode": "short",
 "seed": 0,
 "language": "JAPANESE",
 "palette": "pocket",
 "initialMs": 40,
 "ready": {
  "attr": "data-radical-scene",
  "equals": "field"
 },
 "phase": {
  "attr": "data-radical-phase",
  "values": [
   "0"
  ]
 },
 "evidence": "Actual short play with gear 2 after a successful clutch-held shift, B powers the cart and the live speed, heat and track are visible. Official Chromium captured from real input.",
 "witness": {
  "attr": "data-radical-shifts",
  "values": [
   "1"
  ]
 },
 "input": [
  {
   "keys": [
    "z",
    "ArrowUp"
   ],
   "ms": 600,
   "until": {
    "attr": "data-radical-shifts",
    "equals": "1"
   },
   "after": 70
  },
  {
   "keys": [
    "x"
   ],
   "ms": 420,
   "after": 0
  }
 ]
},
 {
 "id": "lab/pocket-alignment-twinstone",
 "shell": ".alignment-twinstone",
 "mode": "short",
 "seed": 0,
 "language": "HIRAGANA",
 "palette": "original",
 "initialMs": 0,
 "ready": {
  "attr": "data-alignment-scene",
  "equals": "field"
 },
 "phase": {
  "attr": "data-alignment-phase",
  "values": [
   "0"
  ]
 },
 "evidence": "Actual short native tick 2, adjacent racks fully swapped, wave 0, incoming twin stones in lanes 1 and 2 before descent. Real Canvas captured with physical controls.",
 "witness": {
  "attr": "data-alignment-swaps",
  "values": [
   "1"
  ]
 },
 "input": [
  {
   "keys": [
    "ArrowRight"
   ],
   "ms": 180,
   "until": {
    "attr": "data-alignment-ticks",
    "equals": "1"
   },
   "after": 0
  },
  {
   "keys": [
    "z"
   ],
   "ms": 180,
   "until": {
    "attr": "data-alignment-ticks",
    "equals": "2"
   },
   "after": 0
  }
 ]
},
 {
 "id": "lab/pocket-shape-rotation-atelier",
 "shell": ".shape-rotation-atelier",
 "mode": "short",
 "seed": 0,
 "language": "HIRAGANA",
 "palette": "pocket",
 "initialMs": 40,
 "ready": {
  "attr": "data-shape-scene",
  "equals": "field"
 },
 "phase": {
  "attr": "data-shape-phase",
  "values": [
   "0"
  ]
 },
 "evidence": "Actual short variant 0 after two rotations, moves 2, remaining 4, matched 2/4, cursor 2, target and active orientations still visibly different. Official Chromium/WebKit capture.",
 "witness": {
  "attr": "data-shape-matched",
  "values": [
   "2"
  ]
 },
 "input": [
  {
   "keys": [
    "ArrowRight"
   ],
   "ms": 40,
   "after": 34
  },
  {
   "keys": [
    "x"
   ],
   "ms": 40,
   "after": 34
  },
  {
   "keys": [
    "ArrowDown"
   ],
   "ms": 40,
   "after": 34
  },
  {
   "keys": [
    "ArrowLeft"
   ],
   "ms": 40,
   "after": 34
  },
  {
   "keys": [
    "x"
   ],
   "ms": 40,
   "after": 34
  }
 ]
},
 ...later165Thumbs,
 ...later161Thumbs,
 ...later157Thumbs,
 tresThumbRecipe,optical153Thumb,bridge153Thumb,uptimeThumbRecipe,
 crownThumbRecipe,starThumbRecipe,heart149Thumb,cyberThumbRecipe,
 tunnel145Thumb,skateThumbRecipe,shelfThumbRecipe,water145Thumb,
 sprint138Thumb,wordsThumbRecipe,clinicThumbRecipe,gear141Thumb,
 washiThumbRecipe,
 {
  "id": "yard/pocket-dewdrop-colony",
  "shell": ".dewdrop-colony",
  "mode": "full",
  "language": "HIRAGANA",
  "initialMs": 40,
  "ready": {
   "attr": "data-dew-scene",
   "equals": "title"
  },
  "phase": {
   "attr": "data-dew-phase",
   "values": [
    "0"
   ]
  },
  "witness": {
   "attr": "data-dew-pulselife",
   "values": [
    "22"
   ]
  },
  "evidence": "Actual fifth colony opened by clearing four earlier colonies. Age 5, division mode, five moving droplets and a visible active light pulse (22 ticks left). Mass conserved.",
  "input": [
   {
    "keys": [
     "z"
    ],
    "ms": 150,
    "until": {
     "attr": "data-dew-scene",
     "equals": "levels"
    },
    "after": 0
   },
   {
    "keys": [
     "z"
    ],
    "ms": 150,
    "until": {
     "attr": "data-dew-scene",
     "equals": "field"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowRight",
     "ArrowUp"
    ],
    "ms": 340,
    "until": {
     "attr": "data-dew-age",
     "equals": "6"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowUp"
    ],
    "ms": 140,
    "until": {
     "attr": "data-dew-age",
     "equals": "7"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowDown"
    ],
    "ms": 140,
    "until": {
     "attr": "data-dew-age",
     "equals": "8"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowRight",
     "ArrowDown"
    ],
    "ms": 260,
    "until": {
     "attr": "data-dew-age",
     "equals": "12"
    },
    "after": 0
   },
   {
    "keys": [
     "x"
    ],
    "ms": 140,
    "until": {
     "attr": "data-dew-age",
     "equals": "13"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowRight"
    ],
    "ms": 300,
    "until": {
     "attr": "data-dew-age",
     "equals": "18"
    },
    "after": 0
   },
   {
    "keys": [
     "x"
    ],
    "ms": 140,
    "until": {
     "attr": "data-dew-age",
     "equals": "19"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowRight"
    ],
    "ms": 300,
    "until": {
     "attr": "data-dew-age",
     "equals": "24"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowRight",
     "ArrowUp"
    ],
    "ms": 340,
    "until": {
     "attr": "data-dew-age",
     "equals": "30"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowDown"
    ],
    "ms": 180,
    "until": {
     "attr": "data-dew-age",
     "equals": "32"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowRight",
     "ArrowDown"
    ],
    "ms": 140,
    "until": {
     "attr": "data-dew-age",
     "equals": "33"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowDown"
    ],
    "ms": 180,
    "until": {
     "attr": "data-dew-age",
     "equals": "35"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowRight",
     "ArrowDown"
    ],
    "ms": 140,
    "until": {
     "attr": "data-dew-age",
     "equals": "36"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowDown"
    ],
    "ms": 180,
    "until": {
     "attr": "data-dew-age",
     "equals": "38"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowRight",
     "ArrowDown"
    ],
    "ms": 140,
    "until": {
     "attr": "data-dew-age",
     "equals": "39"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowDown"
    ],
    "ms": 180,
    "until": {
     "attr": "data-dew-age",
     "equals": "41"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowRight",
     "ArrowDown"
    ],
    "ms": 140,
    "until": {
     "attr": "data-dew-age",
     "equals": "42"
    },
    "after": 0
   },
   {
    "keys": [
     "z"
    ],
    "ms": 150,
    "until": {
     "attr": "data-dew-stage",
     "equals": "1"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowRight"
    ],
    "ms": 500,
    "until": {
     "attr": "data-dew-age",
     "equals": "10"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowDown"
    ],
    "ms": 140,
    "until": {
     "attr": "data-dew-age",
     "equals": "11"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowLeft",
     "ArrowDown"
    ],
    "ms": 340,
    "until": {
     "attr": "data-dew-age",
     "equals": "17"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowRight",
     "ArrowDown"
    ],
    "ms": 620,
    "until": {
     "attr": "data-dew-age",
     "equals": "30"
    },
    "after": 0
   },
   {
    "keys": [
     "x"
    ],
    "ms": 140,
    "until": {
     "attr": "data-dew-age",
     "equals": "31"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowRight",
     "ArrowUp"
    ],
    "ms": 220,
    "until": {
     "attr": "data-dew-age",
     "equals": "34"
    },
    "after": 0
   },
   {
    "keys": [
     "x"
    ],
    "ms": 140,
    "until": {
     "attr": "data-dew-age",
     "equals": "35"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowRight",
     "ArrowUp"
    ],
    "ms": 140,
    "until": {
     "attr": "data-dew-age",
     "equals": "36"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowUp"
    ],
    "ms": 220,
    "until": {
     "attr": "data-dew-age",
     "equals": "39"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowRight"
    ],
    "ms": 260,
    "until": {
     "attr": "data-dew-age",
     "equals": "43"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowRight",
     "ArrowDown"
    ],
    "ms": 140,
    "until": {
     "attr": "data-dew-age",
     "equals": "44"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowRight"
    ],
    "ms": 140,
    "until": {
     "attr": "data-dew-age",
     "equals": "45"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowRight",
     "ArrowDown"
    ],
    "ms": 140,
    "until": {
     "attr": "data-dew-age",
     "equals": "46"
    },
    "after": 0
   },
   {
    "keys": [
     "z"
    ],
    "ms": 150,
    "until": {
     "attr": "data-dew-stage",
     "equals": "2"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowRight"
    ],
    "ms": 260,
    "until": {
     "attr": "data-dew-age",
     "equals": "4"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowRight",
     "ArrowUp"
    ],
    "ms": 140,
    "until": {
     "attr": "data-dew-age",
     "equals": "5"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowRight"
    ],
    "ms": 140,
    "until": {
     "attr": "data-dew-age",
     "equals": "6"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowRight",
     "ArrowUp"
    ],
    "ms": 180,
    "until": {
     "attr": "data-dew-age",
     "equals": "8"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowUp"
    ],
    "ms": 220,
    "until": {
     "attr": "data-dew-age",
     "equals": "11"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowRight"
    ],
    "ms": 140,
    "until": {
     "attr": "data-dew-age",
     "equals": "12"
    },
    "after": 0
   },
   {
    "keys": [
     "x"
    ],
    "ms": 140,
    "until": {
     "attr": "data-dew-age",
     "equals": "13"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowRight"
    ],
    "ms": 1100,
    "until": {
     "attr": "data-dew-age",
     "equals": "38"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowRight",
     "ArrowDown"
    ],
    "ms": 180,
    "until": {
     "attr": "data-dew-age",
     "equals": "40"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowRight"
    ],
    "ms": 740,
    "until": {
     "attr": "data-dew-age",
     "equals": "56"
    },
    "after": 0
   },
   {
    "keys": [
     "x"
    ],
    "ms": 140,
    "until": {
     "attr": "data-dew-age",
     "equals": "57"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowRight"
    ],
    "ms": 460,
    "until": {
     "attr": "data-dew-age",
     "equals": "66"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowRight",
     "ArrowUp"
    ],
    "ms": 180,
    "until": {
     "attr": "data-dew-age",
     "equals": "68"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowRight",
     "ArrowDown"
    ],
    "ms": 340,
    "until": {
     "attr": "data-dew-age",
     "equals": "74"
    },
    "after": 0
   },
   {
    "keys": [
     "x"
    ],
    "ms": 140,
    "until": {
     "attr": "data-dew-age",
     "equals": "75"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowRight",
     "ArrowUp"
    ],
    "ms": 380,
    "until": {
     "attr": "data-dew-age",
     "equals": "82"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowUp"
    ],
    "ms": 660,
    "until": {
     "attr": "data-dew-age",
     "equals": "96"
    },
    "after": 0
   },
   {
    "keys": [
     "x"
    ],
    "ms": 140,
    "until": {
     "attr": "data-dew-age",
     "equals": "97"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowUp"
    ],
    "ms": 260,
    "until": {
     "attr": "data-dew-age",
     "equals": "101"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowLeft",
     "ArrowUp"
    ],
    "ms": 140,
    "until": {
     "attr": "data-dew-age",
     "equals": "102"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowLeft"
    ],
    "ms": 220,
    "until": {
     "attr": "data-dew-age",
     "equals": "105"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowLeft",
     "ArrowUp"
    ],
    "ms": 140,
    "until": {
     "attr": "data-dew-age",
     "equals": "106"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowLeft"
    ],
    "ms": 180,
    "until": {
     "attr": "data-dew-age",
     "equals": "108"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowRight"
    ],
    "ms": 260,
    "until": {
     "attr": "data-dew-age",
     "equals": "112"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowRight",
     "ArrowDown"
    ],
    "ms": 140,
    "until": {
     "attr": "data-dew-age",
     "equals": "113"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowRight"
    ],
    "ms": 140,
    "until": {
     "attr": "data-dew-age",
     "equals": "114"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowRight",
     "ArrowDown"
    ],
    "ms": 140,
    "until": {
     "attr": "data-dew-age",
     "equals": "115"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowRight"
    ],
    "ms": 180,
    "until": {
     "attr": "data-dew-age",
     "equals": "117"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowRight",
     "ArrowDown"
    ],
    "ms": 140,
    "until": {
     "attr": "data-dew-age",
     "equals": "118"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowRight"
    ],
    "ms": 140,
    "until": {
     "attr": "data-dew-age",
     "equals": "119"
    },
    "after": 0
   },
   {
    "keys": [
     "z"
    ],
    "ms": 150,
    "until": {
     "attr": "data-dew-stage",
     "equals": "3"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowLeft",
     "ArrowDown"
    ],
    "ms": 140,
    "until": {
     "attr": "data-dew-age",
     "equals": "1"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowLeft"
    ],
    "ms": 140,
    "until": {
     "attr": "data-dew-age",
     "equals": "2"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowLeft",
     "ArrowDown"
    ],
    "ms": 140,
    "until": {
     "attr": "data-dew-age",
     "equals": "3"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowLeft"
    ],
    "ms": 140,
    "until": {
     "attr": "data-dew-age",
     "equals": "4"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowLeft",
     "ArrowDown"
    ],
    "ms": 140,
    "until": {
     "attr": "data-dew-age",
     "equals": "5"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowLeft"
    ],
    "ms": 180,
    "until": {
     "attr": "data-dew-age",
     "equals": "7"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowLeft",
     "ArrowDown"
    ],
    "ms": 140,
    "until": {
     "attr": "data-dew-age",
     "equals": "8"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowLeft"
    ],
    "ms": 140,
    "until": {
     "attr": "data-dew-age",
     "equals": "9"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowUp"
    ],
    "ms": 420,
    "until": {
     "attr": "data-dew-age",
     "equals": "17"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowRight"
    ],
    "ms": 300,
    "until": {
     "attr": "data-dew-age",
     "equals": "22"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowRight",
     "ArrowUp"
    ],
    "ms": 140,
    "until": {
     "attr": "data-dew-age",
     "equals": "23"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowRight"
    ],
    "ms": 140,
    "until": {
     "attr": "data-dew-age",
     "equals": "24"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowRight",
     "ArrowUp"
    ],
    "ms": 140,
    "until": {
     "attr": "data-dew-age",
     "equals": "25"
    },
    "after": 0
   },
   {
    "keys": [
     "x"
    ],
    "ms": 140,
    "until": {
     "attr": "data-dew-age",
     "equals": "26"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowRight",
     "ArrowDown"
    ],
    "ms": 340,
    "until": {
     "attr": "data-dew-age",
     "equals": "32"
    },
    "after": 0
   },
   {
    "keys": [
     "x"
    ],
    "ms": 140,
    "until": {
     "attr": "data-dew-age",
     "equals": "33"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowRight",
     "ArrowDown"
    ],
    "ms": 260,
    "until": {
     "attr": "data-dew-age",
     "equals": "37"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowRight"
    ],
    "ms": 340,
    "until": {
     "attr": "data-dew-age",
     "equals": "43"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowDown"
    ],
    "ms": 180,
    "until": {
     "attr": "data-dew-age",
     "equals": "45"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowLeft",
     "ArrowDown"
    ],
    "ms": 260,
    "until": {
     "attr": "data-dew-age",
     "equals": "49"
    },
    "after": 0
   },
   {
    "keys": [
     "z"
    ],
    "ms": 150,
    "until": {
     "attr": "data-dew-stage",
     "equals": "4"
    },
    "after": 0
   },
   {
    "keys": [
     "x"
    ],
    "ms": 140,
    "until": {
     "attr": "data-dew-age",
     "equals": "1"
    },
    "after": 0
   },
   {
    "keys": [
     "z"
    ],
    "ms": 140,
    "until": {
     "attr": "data-dew-age",
     "equals": "2"
    },
    "after": 0
   },
   {
    "keys": [],
    "ms": 300,
    "until": {
     "attr": "data-dew-age",
     "equals": "5"
    },
    "after": 0
   }
  ]
 },
 {
  "id": "lab/pocket-microcity-campus-grid",
  "shell": ".microcity-campus-grid",
  "mode": "short",
  "seed": 0,
  "language": "HIRAGANA",
  "initialMs": 50,
  "ready": {
   "attr": "data-city-scene",
   "equals": "field"
  },
  "phase": {
   "attr": "data-city-status",
   "values": [
    "0"
   ]
  },
  "witness": {
   "attr": "data-city-poweredhomes",
   "values": [
    "2"
   ]
  },
  "evidence": "Actual build actions connect both homes, fire station and school; year 0, population 0, funds 1, the year selector is ready. Real grid and service areas are visible.",
  "input": [
   {
    "keys": [
     "ArrowRight"
    ],
    "ms": 34,
    "after": 34
   },
   {
    "keys": [
     "z"
    ],
    "ms": 34,
    "after": 34
   },
   {
    "keys": [
     "ArrowRight"
    ],
    "ms": 34,
    "after": 34
   },
   {
    "keys": [
     "z"
    ],
    "ms": 34,
    "after": 34
   },
   {
    "keys": [
     "x"
    ],
    "ms": 34,
    "after": 34
   },
   {
    "keys": [
     "ArrowLeft"
    ],
    "ms": 34,
    "after": 34
   },
   {
    "keys": [
     "ArrowUp"
    ],
    "ms": 34,
    "after": 34
   },
   {
    "keys": [
     "z"
    ],
    "ms": 34,
    "after": 34
   },
   {
    "keys": [
     "x"
    ],
    "ms": 34,
    "after": 34
   },
   {
    "keys": [
     "x"
    ],
    "ms": 34,
    "after": 34
   },
   {
    "keys": [
     "x"
    ],
    "ms": 34,
    "after": 34
   }
  ]
 },
 {
  "id": "yard/pocket-lantern-shelter",
  "shell": ".lantern-shelter",
  "mode": "short",
  "seed": 0,
  "language": "HIRAGANA",
  "initialMs": 50,
  "ready": {
   "attr": "data-lantern-scene",
   "equals": "field"
  },
  "phase": {
   "attr": "data-lantern-status",
   "values": [
    "0"
   ]
  },
  "witness": {
   "attr": "data-lantern-purified",
   "values": [
    "1"
   ]
  },
  "evidence": "Actual short wave age 45, all 3 shelters open, one pollen recovered by an expanding lantern glow, two active pollen, one lit glow and two free slots, score 100.",
  "input": [
   {
    "keys": [
     "z"
    ],
    "ms": 200,
    "until": {
     "attr": "data-lantern-started",
     "equals": "1"
    },
    "after": 0
   },
   {
    "keys": [],
    "ms": 116.66666666666667,
    "until": {
     "attr": "data-lantern-age",
     "equals": "1"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowLeft",
     "ArrowUp"
    ],
    "ms": 216.66666666666663,
    "until": {
     "attr": "data-lantern-age",
     "equals": "8"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowLeft"
    ],
    "ms": 116.66666666666667,
    "until": {
     "attr": "data-lantern-age",
     "equals": "9"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowLeft",
     "ArrowDown"
    ],
    "ms": 116.66666666666667,
    "until": {
     "attr": "data-lantern-age",
     "equals": "10"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowLeft"
    ],
    "ms": 150,
    "until": {
     "attr": "data-lantern-age",
     "equals": "13"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowLeft",
     "ArrowDown"
    ],
    "ms": 116.66666666666667,
    "until": {
     "attr": "data-lantern-age",
     "equals": "14"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowLeft"
    ],
    "ms": 150,
    "until": {
     "attr": "data-lantern-age",
     "equals": "17"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowLeft",
     "ArrowDown"
    ],
    "ms": 116.66666666666667,
    "until": {
     "attr": "data-lantern-age",
     "equals": "18"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowLeft"
    ],
    "ms": 150,
    "until": {
     "attr": "data-lantern-age",
     "equals": "21"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowLeft",
     "ArrowDown"
    ],
    "ms": 116.66666666666667,
    "until": {
     "attr": "data-lantern-age",
     "equals": "22"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowLeft"
    ],
    "ms": 133.33333333333334,
    "until": {
     "attr": "data-lantern-age",
     "equals": "24"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowLeft",
     "z"
    ],
    "ms": 116.66666666666667,
    "until": {
     "attr": "data-lantern-age",
     "equals": "25"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowRight",
     "ArrowUp"
    ],
    "ms": 166.66666666666666,
    "until": {
     "attr": "data-lantern-age",
     "equals": "29"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowRight"
    ],
    "ms": 133.33333333333334,
    "until": {
     "attr": "data-lantern-age",
     "equals": "31"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowRight",
     "ArrowDown"
    ],
    "ms": 116.66666666666667,
    "until": {
     "attr": "data-lantern-age",
     "equals": "32"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowRight"
    ],
    "ms": 150,
    "until": {
     "attr": "data-lantern-age",
     "equals": "35"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowRight",
     "ArrowDown"
    ],
    "ms": 116.66666666666667,
    "until": {
     "attr": "data-lantern-age",
     "equals": "36"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowRight"
    ],
    "ms": 150,
    "until": {
     "attr": "data-lantern-age",
     "equals": "39"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowRight",
     "ArrowDown"
    ],
    "ms": 116.66666666666667,
    "until": {
     "attr": "data-lantern-age",
     "equals": "40"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowRight"
    ],
    "ms": 150,
    "until": {
     "attr": "data-lantern-age",
     "equals": "43"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowRight",
     "ArrowDown"
    ],
    "ms": 116.66666666666667,
    "until": {
     "attr": "data-lantern-age",
     "equals": "44"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowRight"
    ],
    "ms": 116.66666666666667,
    "until": {
     "attr": "data-lantern-age",
     "equals": "45"
    },
    "after": 0
   }
  ]
 },
 {
  "id": "lab/pocket-seed-bounce-rescue",
  "shell": ".seed-bounce-rescue",
  "mode": "full",
  "language": "HIRAGANA",
  "initialMs": 40,
  "ready": {
   "attr": "data-seed-scene",
   "equals": "title"
  },
  "phase": {
   "attr": "data-seed-phase",
   "values": [
    "0"
   ]
  },
  "witness": {
   "attr": "data-seed-hits",
   "values": [
    "2"
   ]
  },
  "evidence": "Actual full group 0 age 70, the moving net after two genuine contacts, two independently airborne seeds, quota 3, 0 completed baskets; the three-bounce arc is visible.",
  "input": [
   {
    "keys": [
     "z"
    ],
    "ms": 150,
    "until": {
     "attr": "data-seed-scene",
     "equals": "levels"
    },
    "after": 0
   },
   {
    "keys": [
     "z"
    ],
    "ms": 150,
    "until": {
     "attr": "data-seed-scene",
     "equals": "field"
    },
    "after": 0
   },
   {
    "keys": [],
    "ms": 1100.0000000000002,
    "until": {
     "attr": "data-seed-age",
     "equals": "30"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowRight"
    ],
    "ms": 366.66666666666663,
    "until": {
     "attr": "data-seed-age",
     "equals": "38"
    },
    "after": 0
   },
   {
    "keys": [],
    "ms": 833.3333333333336,
    "until": {
     "attr": "data-seed-age",
     "equals": "60"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowLeft"
    ],
    "ms": 366.66666666666663,
    "until": {
     "attr": "data-seed-age",
     "equals": "68"
    },
    "after": 0
   },
   {
    "keys": [],
    "ms": 166.66666666666669,
    "until": {
     "attr": "data-seed-age",
     "equals": "70"
    },
    "after": 0
   }
  ]
 },
 {
  "id": "roof/pocket-jumping-jack-windgate",
  "shell": ".jumping-jack-windgate",
  "mode": "short",
  "seed": 0,
  "language": "HIRAGANA",
  "initialMs": 40,
  "ready": {
   "attr": "data-tower-scene",
   "equals": "field"
  },
  "phase": {
   "attr": "data-tower-status",
   "values": [
    "0"
   ]
  },
  "evidence": "Actual short variant 0 first ascent through a moving aperture, native frame 40, layer 1, one genuine jump, score 100.",
  "witness": {
   "attr": "data-tower-layer",
   "values": [
    "1"
   ]
  },
  "input": [
   {
    "keys": [],
    "ms": 500,
    "until": {
     "attr": "data-tower-age",
     "equals": "20"
    },
    "after": 0
   },
   {
    "keys": [
     "z"
    ],
    "ms": 150,
    "until": {
     "attr": "data-tower-age",
     "equals": "22"
    },
    "after": 0
   },
   {
    "keys": [],
    "ms": 500,
    "until": {
     "attr": "data-tower-age",
     "equals": "40"
    },
    "after": 0
   }
  ]
 },
 {
  "id": "lab/pocket-prism-cargo-path",
  "shell": ".prism-cargo-path",
  "mode": "short",
  "seed": 0,
  "language": "HIRAGANA",
  "initialMs": 40,
  "ready": {
   "attr": "data-prism-scene",
   "equals": "field"
  },
  "phase": {
   "attr": "data-prism-phase",
   "values": [
    "0"
   ]
  },
  "evidence": "Actual short light pulse reflected at a mirror, cargo pushed into water produces one bridge. Player before crossing, bridge/reflection and light trace visible.",
  "witness": {
   "attr": "data-prism-bridges",
   "values": [
    "1"
   ]
  },
  "input": [
   {
    "keys": [
     "ArrowRight"
    ],
    "ms": 150,
    "until": {
     "attr": "data-prism-actions",
     "equals": "1"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowRight"
    ],
    "ms": 150,
    "until": {
     "attr": "data-prism-actions",
     "equals": "2"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowRight"
    ],
    "ms": 150,
    "until": {
     "attr": "data-prism-actions",
     "equals": "3"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowRight"
    ],
    "ms": 150,
    "until": {
     "attr": "data-prism-actions",
     "equals": "4"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowRight"
    ],
    "ms": 150,
    "until": {
     "attr": "data-prism-actions",
     "equals": "5"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowDown"
    ],
    "ms": 150,
    "until": {
     "attr": "data-prism-actions",
     "equals": "6"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowDown"
    ],
    "ms": 150,
    "until": {
     "attr": "data-prism-actions",
     "equals": "7"
    },
    "after": 0
   },
   {
    "keys": [
     "x"
    ],
    "ms": 150,
    "until": {
     "attr": "data-prism-actions",
     "equals": "8"
    },
    "after": 0
   },
   {
    "keys": [
     "x"
    ],
    "ms": 150,
    "until": {
     "attr": "data-prism-actions",
     "equals": "9"
    },
    "after": 0
   },
   {
    "keys": [
     "z"
    ],
    "ms": 150,
    "until": {
     "attr": "data-prism-actions",
     "equals": "10"
    },
    "after": 0
   }
  ]
 },
 {
  "id": "yard/pocket-sky-harvest",
  "shell": ".sky-harvest",
  "mode": "full",
  "language": "HIRAGANA",
  "initialMs": 40,
  "ready": {
   "attr": "data-harvest-scene",
   "equals": "title"
  },
  "phase": {
   "attr": "data-harvest-phase",
   "values": [
    "0"
   ]
  },
  "evidence": "Actual full group 0 native age 133, extending arm at col 4, two leaves captured for 98 points, two missing floor panels, one falling leaf; real physical state.",
  "witness": {
   "attr": "data-harvest-caught",
   "values": [
    "2"
   ]
  },
  "input": [
   {
    "keys": [
     "z"
    ],
    "ms": 150,
    "until": {
     "attr": "data-harvest-scene",
     "equals": "levels"
    },
    "after": 0
   },
   {
    "keys": [
     "z"
    ],
    "ms": 150,
    "until": {
     "attr": "data-harvest-scene",
     "equals": "field"
    },
    "after": 0
   },
   {
    "keys": [],
    "ms": 1633.3333333333333,
    "until": {
     "attr": "data-harvest-age",
     "equals": "46"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowLeft"
    ],
    "ms": 133.33333333333334,
    "until": {
     "attr": "data-harvest-age",
     "equals": "47"
    },
    "after": 0
   },
   {
    "keys": [],
    "ms": 166.66666666666669,
    "until": {
     "attr": "data-harvest-age",
     "equals": "49"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowLeft"
    ],
    "ms": 133.33333333333334,
    "until": {
     "attr": "data-harvest-age",
     "equals": "50"
    },
    "after": 0
   },
   {
    "keys": [],
    "ms": 166.66666666666669,
    "until": {
     "attr": "data-harvest-age",
     "equals": "52"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowLeft"
    ],
    "ms": 133.33333333333334,
    "until": {
     "attr": "data-harvest-age",
     "equals": "53"
    },
    "after": 0
   },
   {
    "keys": [],
    "ms": 166.66666666666669,
    "until": {
     "attr": "data-harvest-age",
     "equals": "55"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowLeft"
    ],
    "ms": 133.33333333333334,
    "until": {
     "attr": "data-harvest-age",
     "equals": "56"
    },
    "after": 0
   },
   {
    "keys": [
     "z"
    ],
    "ms": 166.66666666666669,
    "until": {
     "attr": "data-harvest-age",
     "equals": "58"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowLeft",
     "z"
    ],
    "ms": 133.33333333333334,
    "until": {
     "attr": "data-harvest-age",
     "equals": "59"
    },
    "after": 0
   },
   {
    "keys": [],
    "ms": 1733.3333333333333,
    "until": {
     "attr": "data-harvest-age",
     "equals": "108"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowRight"
    ],
    "ms": 133.33333333333334,
    "until": {
     "attr": "data-harvest-age",
     "equals": "109"
    },
    "after": 0
   },
   {
    "keys": [],
    "ms": 166.66666666666669,
    "until": {
     "attr": "data-harvest-age",
     "equals": "111"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowRight"
    ],
    "ms": 133.33333333333334,
    "until": {
     "attr": "data-harvest-age",
     "equals": "112"
    },
    "after": 0
   },
   {
    "keys": [],
    "ms": 166.66666666666669,
    "until": {
     "attr": "data-harvest-age",
     "equals": "114"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowRight",
     "x"
    ],
    "ms": 133.33333333333334,
    "until": {
     "attr": "data-harvest-age",
     "equals": "115"
    },
    "after": 0
   },
   {
    "keys": [
     "x"
    ],
    "ms": 166.66666666666669,
    "until": {
     "attr": "data-harvest-age",
     "equals": "117"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowRight",
     "x"
    ],
    "ms": 133.33333333333334,
    "until": {
     "attr": "data-harvest-age",
     "equals": "118"
    },
    "after": 0
   },
   {
    "keys": [],
    "ms": 333.33333333333337,
    "until": {
     "attr": "data-harvest-age",
     "equals": "125"
    },
    "after": 0
   },
   {
    "keys": [
     "z"
    ],
    "ms": 166.66666666666669,
    "until": {
     "attr": "data-harvest-age",
     "equals": "127"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowLeft",
     "z"
    ],
    "ms": 133.33333333333334,
    "until": {
     "attr": "data-harvest-age",
     "equals": "128"
    },
    "after": 0
   },
   {
    "keys": [
     "z"
    ],
    "ms": 166.66666666666669,
    "until": {
     "attr": "data-harvest-age",
     "equals": "130"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowLeft",
     "z"
    ],
    "ms": 133.33333333333334,
    "until": {
     "attr": "data-harvest-age",
     "equals": "131"
    },
    "after": 0
   },
   {
    "keys": [
     "z"
    ],
    "ms": 166.66666666666669,
    "until": {
     "attr": "data-harvest-age",
     "equals": "133"
    },
    "after": 0
   }
  ]
 },
 {
  "id": "yard/pocket-tri-form-relay",
  "shell": ".tri-form-relay",
  "mode": "short",
  "seed": 0,
  "language": "HIRAGANA",
  "initialMs": 40,
  "ready": {
   "attr": "data-triform-scene",
   "equals": "field"
  },
  "phase": {
   "attr": "data-triform-phase",
   "values": [
    "0"
   ]
  },
  "evidence": "Actual short native beat 14, wing form at x15/y1, two parcels collected and two gates passed, glide toward the genuine valley, phase 0.",
  "witness": {
   "attr": "data-triform-collected",
   "values": [
    "2"
   ]
  },
  "input": [
   {
    "keys": [
     "ArrowRight"
    ],
    "ms": 450,
    "until": {
     "attr": "data-triform-ticks",
     "equals": "1"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowRight"
    ],
    "ms": 450,
    "until": {
     "attr": "data-triform-ticks",
     "equals": "2"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowRight"
    ],
    "ms": 450,
    "until": {
     "attr": "data-triform-ticks",
     "equals": "3"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowRight"
    ],
    "ms": 450,
    "until": {
     "attr": "data-triform-ticks",
     "equals": "4"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowRight"
    ],
    "ms": 450,
    "until": {
     "attr": "data-triform-ticks",
     "equals": "5"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowRight"
    ],
    "ms": 450,
    "until": {
     "attr": "data-triform-ticks",
     "equals": "6"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowRight",
     "z",
     "x"
    ],
    "ms": 450,
    "until": {
     "attr": "data-triform-ticks",
     "equals": "7"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowRight",
     "ArrowDown"
    ],
    "ms": 450,
    "until": {
     "attr": "data-triform-ticks",
     "equals": "8"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowRight"
    ],
    "ms": 450,
    "until": {
     "attr": "data-triform-ticks",
     "equals": "9"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowRight"
    ],
    "ms": 450,
    "until": {
     "attr": "data-triform-ticks",
     "equals": "10"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowRight"
    ],
    "ms": 450,
    "until": {
     "attr": "data-triform-ticks",
     "equals": "11"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowRight"
    ],
    "ms": 450,
    "until": {
     "attr": "data-triform-ticks",
     "equals": "12"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowRight"
    ],
    "ms": 450,
    "until": {
     "attr": "data-triform-ticks",
     "equals": "13"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowRight",
     "z",
     "x"
    ],
    "ms": 450,
    "until": {
     "attr": "data-triform-ticks",
     "equals": "14"
    },
    "after": 0
   }
  ]
 },
 {"id":"lab/pocket-fan-door-conservatory","mode":"short","shell":".fan-door-conservatory","evidence":"Actual counterclockwise movement is crossing the checked quarter-turn. The protected swept cell is highlighted and seedlings are live on the board.","initialMs":100,"ready":{"attr":"data-fan-ready","equals":"yes"},"phase":{"attr":"data-fan-phase","values":["0"]},"witness":{"attr":"data-fan-active","values":["0"]},"input":[{"keys":["ArrowRight"],"ms":35,"after":55},{"keys":["x"],"ms":35,"after":32}]},
 heightThumbRecipe,
 {...cartsThumbRecipe,mode:'short',ready:{attr:'data-carts-scene',equals:'field'},phase:{attr:'data-carts-phase',values:['0']},witness:{attr:'data-carts-locks',values:['1']},input:cartsThumbRecipe.input.map(k=>({keys:[({1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x'})[k]],ms:52,after:45}))},
 {"id":"yard/pocket-climate-tray-lab","evidence":"Actual cold-room play: the reassigned sheet absorbed two cold tiles; both specimens are intact and the thermal sheet is depleted.","shell":".climate-tray","initialMs":70,"ready":{"attr":"data-climate-ready","equals":"yes"},"phase":{"attr":"data-climate-phase","values":["0"]},"witness":{"attr":"data-climate-tile","values":["17"]},"input":[{"keys":["ArrowRight"],"ms":49,"after":42},{"keys":["z"],"ms":49,"after":42},{"keys":["ArrowRight"],"ms":49,"after":42},{"keys":["ArrowRight"],"ms":49,"after":42}]},
 {"id":"lab/pocket-art-supply-lot","evidence":"Live WASM order: paper 4/4, twine 6/6, clips 3/4, attention on selected clips pack; seal not attempted.","shell":".art-supply-lot","initialMs":60,"ready":{"attr":"data-lot-scene","equals":"board"},"phase":{"attr":"data-lot-phase","values":["0"]},"witness":{"attr":"data-lot-units","values":["4,6,3"]},"input":[{"keys":["ArrowLeft"],"ms":55,"after":28},{"keys":["z"],"ms":55,"after":28},{"keys":["ArrowRight"],"ms":55,"after":28},{"keys":["z"],"ms":55,"after":28},{"keys":["ArrowDown"],"ms":55,"after":28},{"keys":["ArrowLeft"],"ms":55,"after":28},{"keys":["z"],"ms":55,"after":28},{"keys":["ArrowRight"],"ms":55,"after":28},{"keys":["z"],"ms":55,"after":28},{"keys":["ArrowDown"],"ms":55,"after":28},{"keys":["ArrowRight"],"ms":55,"after":28},{"keys":["z"],"ms":55,"after":28}]},
 {"id":"yard/pocket-white-stair-model-room","evidence":"The crate-only shelf has settled and a real first survey badge has been stamped at the newly reachable height. A second flag remains unrecorded.","shell":".white-stair-model-room","initialMs":70,"ready":{"attr":"data-stair-scene","equals":"field"},"phase":{"attr":"data-stair-phase","values":["0"]},"witness":{"attr":"data-stair-marked","values":["1"]},"input":[{"keys":["z"],"ms":54,"after":42},{"keys":["ArrowRight"],"ms":54,"after":42},{"keys":["x"],"ms":54,"after":42},{"keys":["ArrowRight"],"ms":54,"after":42}]},
 {"id":"gym/pocket-reflection-club-relay","mode":"short","initialMs":110,"shell":".reflection-club-relay","ready":{"attr":"data-relay-ready","equals":"1"},"input":[{"keys":["ArrowLeft","z"],"ms":710,"after":20},{"keys":["ArrowRight","x"],"ms":680,"after":0}],"phase":{"attr":"data-relay-phase","values":["0"]},"witness":{"attr":"data-relay-passed","values":["1"]},"evidence":"Actual first reflection followed by real central aperture crossing on a live course; before receiving plate and no cover art."},
 {"id":"lab/pocket-trait-sorting-desk","evidence":"Two real specimen cards are settled in separate trays with two different selected traits. The live inspection has not run.","shell":".trait-sorting-desk","initialMs":0,"ready":{"attr":"data-trait-scene","equals":"field"},"phase":{"attr":"data-trait-phase","values":["0"]},"witness":{"attr":"data-trait-valid","values":["3"]},"input":[{"keys":["ArrowRight"],"ms":55,"after":44},{"keys":["ArrowRight"],"ms":55,"after":44},{"keys":["z"],"ms":55,"after":44},{"keys":["x"],"ms":55,"after":44},{"keys":["x"],"ms":55,"after":44},{"keys":["ArrowDown"],"ms":55,"after":44},{"keys":["ArrowLeft"],"ms":55,"after":44},{"keys":["z"],"ms":55,"after":44},{"keys":["x"],"ms":55,"after":44},{"keys":["ArrowDown"],"ms":55,"after":44}]},
 {"id":"yard/pocket-beatstamp-workshop","evidence":"The first score was stamped; the next three note cards are already queued and the confirmation beat is visibly illuminated.","shell":".beatstamp-workshop","initialMs":0,"ready":{"attr":"data-stamp-scene","equals":"field"},"phase":{"attr":"data-stamp-phase","values":["0"]},"witness":{"attr":"data-stamp-marked","values":["1"]},"input":[{"keys":["ArrowLeft"],"ms":54,"after":38},{"keys":["ArrowUp"],"ms":54,"after":38},{"keys":[],"ms":1500,"until":{"attr":"data-stamp-glow","equals":"1"},"after":0},{"keys":["z"],"ms":46,"after":33},{"keys":["ArrowRight"],"ms":52,"after":36},{"keys":["ArrowDown"],"ms":52,"after":36},{"keys":["ArrowLeft"],"ms":52,"after":36},{"keys":[],"ms":1600,"until":{"attr":"data-stamp-glow","equals":"1"},"after":0}]},
 {"id":"lab/pocket-shadow-window-survey","evidence":"Actual first sighting recorded, shutter flipped at the lever, then clear ray arrives at the second physical window","shell":".shadow-window-survey","initialMs":0,"ready":{"attr":"data-shadow-scene","equals":"field"},"phase":{"attr":"data-shadow-phase","values":["0"]},"witness":{"attr":"data-shadow-view","values":["1"]},"input":[{"keys":["ArrowRight"],"ms":53,"after":37},{"keys":["ArrowUp"],"ms":53,"after":37},{"keys":["z"],"ms":53,"after":37},{"keys":["ArrowDown"],"ms":53,"after":37},{"keys":["x"],"ms":53,"after":37},{"keys":["ArrowRight"],"ms":53,"after":37},{"keys":["ArrowRight"],"ms":53,"after":37},{"keys":["ArrowRight"],"ms":53,"after":37},{"keys":["ArrowDown"],"ms":53,"after":37}]},
 {"id":"yard/pocket-water-stop-hatches","evidence":"The parked cart pumps both independently filling water tanks at the first stop. The flashing bay and two progress bars identify the actual running gameplay.","shell":".water-stop-hatches","initialMs":0,"ready":{"attr":"data-hatch-scene","equals":"field"},"phase":{"attr":"data-hatch-phase","values":["0"]},"witness":{"attr":"data-hatch-filling","values":["1"]},"input":[{"keys":["ArrowRight"],"ms":42,"after":42},{"keys":["ArrowRight"],"ms":42,"after":42},{"keys":["ArrowRight"],"ms":42,"after":42},{"keys":["ArrowRight"],"ms":42,"after":42},{"keys":["z"],"ms":50,"after":36},{"keys":["x"],"ms":48,"after":0},{"keys":[],"ms":700,"until":{"attr":"data-hatch-flow","equals":"12"},"after":0}]},
 compassThumbRecipe,
 starLanternEscortThumbRecipe,
 thermalThumbRecipe,
 wingThumbRecipe,
 icicleTrayThumbRecipe,
 {id:campusCartId,evidence:campusCartEvidence,shell:'.campus-cart-survey',initialMs:75,ready:{attr:'data-cart-scene',equals:'field'},phase:{attr:'data-cart-phase',values:['0']},witness:{attr:'data-cart-stamped',values:['2']},input:campusCartShort.slice(0,8).map(n=>({keys:[campusCartKeys[n]],ms:55,after:40}))},
 junctionThumbRecipe,
 {id:pulseId,evidence:pulseEvidence,shell:'.pulse-rail-observatory',initialMs:0,ready:{attr:'data-pulse-scene',equals:'field'},phase:{attr:'data-pulse-phase',values:['0']},witness:{attr:'data-pulse-marked',values:['1']},input:[{keys:[],ms:1600,until:{attr:'data-pulse-marked',equals:'1'},after:0}]},
 {
  "id": "lab/pocket-farkle-classroom-dice",
  "evidence": "A real held die and its arithmetic preview are visible on the play board",
  "input": [
   {
    "keys": [
     "z"
    ],
    "ms": 75,
    "after": 55
   },
   {
    "keys": [
     "ArrowRight"
    ],
    "ms": 65,
    "after": 55
   }
  ],
  "shell": ".farkle-classroom-dice",
  "ready": {
   "attr": "data-dice-phase",
   "equals": "1"
  },
  "phase": {
   "attr": "data-dice-scene",
   "values": [
    "board"
   ]
  },
  "initialMs": 160,
  "witness": {
   "attr": "data-dice-held",
   "min": 1
  }
 },
 {
  "id": "lab/pocket-catacomb-archive",
  "evidence": "Excavator travels between actual exhibit tiles",
  "input": [
   {
    "keys": [
     "ArrowRight"
    ],
    "ms": 60,
    "after": 40
   },
   {
    "keys": [
     "ArrowUp"
    ],
    "ms": 60,
    "after": 40
   }
  ],
  "shell": ".catacomb-archive",
  "ready": {
   "attr": "data-archive-scene",
   "equals": "gallery"
  },
  "phase": {
   "attr": "data-archive-scene",
   "values": [
    "gallery"
   ]
  }
 },
 {
  "id": "lab/pocket-hashi-star-waterway",
  "evidence": "A bridge mark appears between island nodes",
  "input": [
   {
    "keys": [
     "z"
    ],
    "ms": 60,
    "after": 40
   }
  ],
  "shell": ".hashi-star-waterway",
  "ready": {
   "attr": "data-hs-phase",
   "equals": "2"
  },
  "phase": {
   "attr": "data-hs-phase",
   "values": [
    "2"
   ]
  }
 },
 {
  "id": "lab/pocket-starlamp-beat-lab",
  "evidence": "A real first rhythm note lands and other cues approach on the active track",
  "input": [
   {
    "keys": [],
    "ms": 2450,
    "until": {
     "attr": "data-beat-tick",
     "equals": "91"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowLeft"
    ],
    "ms": 46,
    "after": 75
   }
  ],
  "shell": ".starlamp-beat-lab",
  "ready": {
   "attr": "data-beat-scene",
   "equals": "stage"
  },
  "phase": {
   "attr": "data-beat-scene",
   "values": [
    "stage"
   ]
  },
  "witness": {
   "attr": "data-beat-hit",
   "min": 1
  }
 },
 {
  "id": "yard/pocket-shadow-breeze-mail",
  "evidence": "Courier jumps while the live hurdle lane scrolls",
  "input": [
   {
    "keys": [
     "ArrowRight"
    ],
    "ms": 190,
    "after": 40
   },
   {
    "keys": [
     "z"
    ],
    "ms": 160,
    "after": 40
   }
  ],
  "shell": ".shadow-breeze-mail",
  "ready": {
   "attr": "data-breeze-scene",
   "equals": "gallery"
  },
  "phase": {
   "attr": "data-breeze-scene",
   "values": [
    "gallery"
   ]
  }
 },
 {
  "id": "lab/pocket-spark-chime-school",
  "evidence": "Actual contestant buzzer ready with a live choice board",
  "input": [
   {
    "keys": [],
    "ms": 520,
    "after": 40
   },
   {
    "keys": [
     "ArrowLeft"
    ],
    "ms": 60,
    "after": 40
   }
  ],
  "shell": ".spark-chime-school",
  "ready": {
   "attr": "data-spark-scene",
   "equals": "play"
  },
  "phase": {
   "attr": "data-spark-scene",
   "values": [
    "play"
   ]
  }
 },
 {
  "id": "lab/pocket-bangi-star-seeds",
  "evidence": "Select next star socket and turn its pattern",
  "input": [
   {
    "keys": [
     "ArrowDown"
    ],
    "ms": 60,
    "after": 40
   },
   {
    "keys": [
     "ArrowRight"
    ],
    "ms": 60,
    "after": 40
   },
   {
    "keys": [
     "x"
    ],
    "ms": 60,
    "after": 40
   }
  ],
  "shell": ".bangi-star-seeds",
  "ready": {
   "attr": "data-bg-phase",
   "equals": "2"
  },
  "phase": {
   "attr": "data-bg-phase",
   "values": [
    "2"
   ]
  }
 },
 {
  "id": "lab/pocket-satellite-relay",
  "evidence": "Relay dish steers and switches form in its corridor",
  "input": [
   {
    "keys": [
     "ArrowRight"
    ],
    "ms": 260,
    "after": 40
   },
   {
    "keys": [
     "x"
    ],
    "ms": 60,
    "after": 40
   }
  ],
  "shell": ".satellite-relay",
  "ready": {
   "attr": "data-relay-scene",
   "equals": "gallery"
  },
  "phase": {
   "attr": "data-relay-scene",
   "values": [
    "gallery"
   ]
  }
 },
 {
  "id": "yard/pocket-rain-garden-relay",
  "evidence": "Collector moves under falling raindrops over the beds",
  "input": [
   {
    "keys": [
     "ArrowLeft"
    ],
    "ms": 240,
    "after": 40
   },
   {
    "keys": [],
    "ms": 350,
    "after": 40
   }
  ],
  "shell": ".rain-garden-relay",
  "ready": {
   "attr": "data-rain-scene",
   "equals": "bed"
  },
  "phase": {
   "attr": "data-rain-scene",
   "values": [
    "bed"
   ]
  }
 },
 {
  "id": "lab/pocket-little-rook-studio",
  "evidence": "The cursor is moved across the actual check puzzle",
  "input": [
   {
    "keys": [
     "ArrowUp"
    ],
    "ms": 60,
    "after": 40
   },
   {
    "keys": [
     "ArrowRight"
    ],
    "ms": 60,
    "after": 40
   }
  ],
  "shell": ".little-rook-studio",
  "ready": {
   "attr": "data-lr-phase",
   "equals": "2"
  },
  "phase": {
   "attr": "data-lr-phase",
   "values": [
    "2"
   ]
  }
 },
 {
  "id": "yard/pocket-letterpress-paths",
  "evidence": "Move through the print room between raised panels",
  "input": [
   {
    "keys": [
     "ArrowRight"
    ],
    "ms": 60,
    "after": 40
   },
   {
    "keys": [
     "ArrowRight"
    ],
    "ms": 60,
    "after": 40
   }
  ],
  "shell": ".letterpress-paths",
  "ready": {
   "attr": "data-post-scene",
   "equals": "gallery"
  },
  "phase": {
   "attr": "data-post-scene",
   "values": [
    "gallery"
   ]
  }
 },
 {
  "id": "yard/pocket-clockwork-arc-lab",
  "evidence": "Holder jumps under the moving pendulum arc",
  "input": [
   {
    "keys": [
     "ArrowRight",
     "z"
    ],
    "ms": 250,
    "after": 40
   }
  ],
  "shell": ".clockwork-arc-lab",
  "ready": {
   "attr": "data-arc-scene",
   "equals": "course"
  },
  "phase": {
   "attr": "data-arc-scene",
   "values": [
    "course"
   ]
  }
 },
 {
  "id": "lab/pocket-klondike-workshop",
  "evidence": "Shift the selection on a dealt Klondike tableau",
  "input": [
   {
    "keys": [
     "ArrowRight"
    ],
    "ms": 60,
    "after": 40
   },
   {
    "keys": [
     "ArrowRight"
    ],
    "ms": 60,
    "after": 40
   }
  ],
  "shell": ".klondike-workshop",
  "ready": {
   "attr": "data-kc-phase",
   "equals": "2"
  },
  "phase": {
   "attr": "data-kc-phase",
   "values": [
    "2"
   ]
  }
 },
 {
  "id": "yard/pocket-snowline-repair-cart",
  "evidence": "Move the repair cart among parts and snow benches",
  "input": [
   {
    "keys": [
     "ArrowRight"
    ],
    "ms": 60,
    "after": 40
   },
   {
    "keys": [
     "ArrowRight"
    ],
    "ms": 60,
    "after": 40
   }
  ],
  "shell": ".snowline-repair-cart",
  "ready": {
   "attr": "data-snow-scene",
   "equals": "yard"
  },
  "phase": {
   "attr": "data-snow-scene",
   "values": [
    "yard"
   ]
  }
 },
 {
  "id": "lab/pocket-library-book-relay",
  "evidence": "Explore aisle and handle a real shelf or book",
  "input": [
   {
    "keys": [
     "ArrowRight"
    ],
    "ms": 60,
    "after": 40
   },
   {
    "keys": [
     "z"
    ],
    "ms": 60,
    "after": 40
   },
   {
    "keys": [
     "ArrowRight"
    ],
    "ms": 60,
    "after": 40
   }
  ],
  "shell": ".library-book-relay",
  "ready": {
   "attr": "data-ll-scene",
   "equals": "aisles"
  },
  "phase": {
   "attr": "data-ll-scene",
   "values": [
    "aisles"
   ]
  }
 },
 {
  "id": "gym/pocket-moonlight-mini-putt",
  "evidence": "Aim a putt and release it across the active green",
  "input": [
   {
    "keys": [
     "ArrowRight"
    ],
    "ms": 60,
    "after": 40
   },
   {
    "keys": [
     "z"
    ],
    "ms": 340,
    "after": 40
   }
  ],
  "shell": ".moonlight-mini-putt",
  "ready": {
   "attr": "data-putt-scene",
   "equals": "green"
  },
  "phase": {
   "attr": "data-putt-scene",
   "values": [
    "green"
   ]
  }
 },
 {
  "id": "yard/pocket-windward-ring-flight",
  "evidence": "Rotate and actually thrust across the wind field",
  "input": [
   {
    "keys": [
     "z"
    ],
    "ms": 60,
    "after": 40
   },
   {
    "keys": [
     "x"
    ],
    "ms": 320,
    "after": 40
   }
  ],
  "shell": ".windward-ring-flight",
  "ready": {
   "attr": "data-wind-scene",
   "equals": "air"
  },
  "phase": {
   "attr": "data-wind-scene",
   "values": [
    "air"
   ]
  }
 },
 {
  "id": "lab/pocket-sunbeam-sums",
  "evidence": "Change the highlighted answer within the arithmetic board",
  "input": [
   {
    "keys": [
     "ArrowRight"
    ],
    "ms": 60,
    "after": 40
   },
   {
    "keys": [
     "ArrowRight"
    ],
    "ms": 60,
    "after": 40
   }
  ],
  "shell": ".sunbeam-sums",
  "ready": {
   "attr": "data-sun-scene",
   "equals": "room"
  },
  "phase": {
   "attr": "data-sun-scene",
   "values": [
    "room"
   ]
  }
 },
 {
  "id": "yard/pocket-phase-rail-workshop",
  "evidence": "Jump from the ledge over the first bridge section",
  "input": [
   {
    "keys": [
     "ArrowRight",
     "z"
    ],
    "ms": 240,
    "after": 40
   }
  ],
  "shell": ".phase-rail-workshop",
  "ready": {
   "attr": "data-ph-scene",
   "equals": "rails"
  },
  "phase": {
   "attr": "data-ph-scene",
   "values": [
    "rails"
   ]
  }
 },
 {
  "id": "lab/pocket-starlight-memory-post",
  "evidence": "See the memory trail during the real route rehearsal",
  "input": [
   {
    "keys": [],
    "ms": 720,
    "after": 40
   },
   {
    "keys": [
     "ArrowRight"
    ],
    "ms": 60,
    "after": 40
   }
  ],
  "shell": ".starlight-memory-post",
  "ready": {
   "attr": "data-smp-scene",
   "equals": "map"
  },
  "phase": {
   "attr": "data-smp-scene",
   "values": [
    "map"
   ]
  }
 },
 {
  "id": "yard/pocket-dawn-gear-courier",
  "evidence": "Shift gear and drive toward a delivery gate",
  "input": [
   {
    "keys": [
     "ArrowUp"
    ],
    "ms": 60,
    "after": 40
   },
   {
    "keys": [
     "z"
    ],
    "ms": 400,
    "after": 40
   }
  ],
  "shell": ".dawn-gear-courier",
  "ready": {
   "attr": "data-dawn-scene",
   "equals": "road"
  },
  "phase": {
   "attr": "data-dawn-scene",
   "values": [
    "road"
   ]
  }
 },
 {
  "id": "lab/pocket-prism-seal-bench",
  "evidence": "Roll the prism across its tile board",
  "input": [
   {
    "keys": [
     "ArrowRight"
    ],
    "ms": 60,
    "after": 40
   },
   {
    "keys": [
     "ArrowRight"
    ],
    "ms": 60,
    "after": 40
   }
  ],
  "shell": ".prism-seal-bench",
  "ready": {
   "attr": "data-prism-scene",
   "equals": "board"
  },
  "phase": {
   "attr": "data-prism-scene",
   "values": [
    "board"
   ]
  }
 },
 {
  "id": "yard/pocket-lantern-circuit-courier",
  "evidence": "Travel toward a light relay and gather from a node",
  "input": [
   {
    "keys": [
     "ArrowRight"
    ],
    "ms": 60,
    "after": 40
   },
   {
    "keys": [
     "z"
    ],
    "ms": 60,
    "after": 40
   }
  ],
  "shell": ".lantern-circuit",
  "ready": {
   "attr": "data-lantern-scene",
   "equals": "map"
  },
  "phase": {
   "attr": "data-lantern-scene",
   "values": [
    "map"
   ]
  }
 },
 {
  "id": "lab/pocket-canal-colorworks",
  "evidence": "Pick a dye and send water across the real network",
  "input": [
   {
    "keys": [
     "ArrowRight"
    ],
    "ms": 60,
    "after": 40
   },
   {
    "keys": [
     "z"
    ],
    "ms": 60,
    "after": 40
   }
  ],
  "shell": ".canal-colorworks",
  "ready": {
   "attr": "data-canal-scene",
   "equals": "board"
  },
  "phase": {
   "attr": "data-canal-scene",
   "values": [
    "board"
   ]
  }
 },
 {
  "id": "roof/pocket-observatory-lens-match",
  "evidence": "Telescope extends toward its active in-LCD mark",
  "input": [
   {
    "keys": [
     "ArrowUp"
    ],
    "ms": 60,
    "after": 40
   },
   {
    "keys": [
     "z"
    ],
    "ms": 300,
    "after": 40
   }
  ],
  "shell": ".observatory-lens",
  "ready": {
   "attr": "data-lens-scene",
   "equals": "bench"
  },
  "phase": {
   "attr": "data-lens-scene",
   "values": [
    "bench"
   ]
  }
 },
 {
  "id": "lab/pocket-tailwind-handoff-lab",
  "evidence": "Select a runner pace and initiate the real handoff",
  "input": [
   {
    "keys": [
     "ArrowRight"
    ],
    "ms": 60,
    "after": 40
   },
   {
    "keys": [
     "z"
    ],
    "ms": 60,
    "after": 40
   }
  ],
  "shell": ".tailwind-handoff-lab",
  "ready": {
   "attr": "data-tailwind-scene",
   "equals": "board"
  },
  "phase": {
   "attr": "data-tailwind-scene",
   "values": [
    "board"
   ]
  }
 },
 {
  "id": "lab/pocket-frostglass-twin-dock",
  "evidence": "Slide the active specimen across the ice lane",
  "input": [
   {
    "keys": [
     "ArrowRight"
    ],
    "ms": 60,
    "after": 40
   }
  ],
  "shell": ".frostglass-twin-dock",
  "ready": {
   "attr": "data-frost-scene",
   "equals": "board"
  },
  "phase": {
   "attr": "data-frost-scene",
   "values": [
    "board"
   ]
  }
 },
 {
  "id": "lab/pocket-orbit-ledger",
  "evidence": "Move a numbered card into a real ledger bay",
  "input": [
   {
    "keys": [
     "ArrowRight"
    ],
    "ms": 60,
    "after": 40
   },
   {
    "keys": [
     "z"
    ],
    "ms": 60,
    "after": 40
   }
  ],
  "shell": ".orbit-ledger",
  "ready": {
   "attr": "data-ledger-scene",
   "equals": "board"
  },
  "phase": {
   "attr": "data-ledger-scene",
   "values": [
    "board"
   ]
  }
 },
 {
  "id": "yard/pocket-acorn-loop-catcher",
  "evidence": "Shift basket underneath falling specimens",
  "input": [
   {
    "keys": [
     "ArrowLeft"
    ],
    "ms": 170,
    "after": 40
   },
   {
    "keys": [
     "z"
    ],
    "ms": 200,
    "after": 40
   }
  ],
  "shell": ".acorn-loop-catcher",
  "ready": {
   "attr": "data-acorn-scene",
   "equals": "field"
  },
  "phase": {
   "attr": "data-acorn-scene",
   "values": [
    "field"
   ]
  }
 },
 {
  "id": "gym/pocket-ribbon-duet",
  "evidence": "An active ribbon approaches the player windup mark",
  "input": [
   {
    "keys": [],
    "ms": 360,
    "after": 40
   },
   {
    "keys": [
     "ArrowRight"
    ],
    "ms": 60,
    "after": 40
   }
  ],
  "shell": ".ribbon-duet",
  "ready": {
   "attr": "data-duet-scene",
   "equals": "board"
  },
  "phase": {
   "attr": "data-duet-scene",
   "values": [
    "board"
   ]
  }
 },
 {
  "id": "lab/pocket-komorebi-shadow-press",
  "evidence": "Press one real stencil into the silhouette grid",
  "input": [
   {
    "keys": [
     "ArrowRight"
    ],
    "ms": 60,
    "after": 40
   },
   {
    "keys": [
     "z"
    ],
    "ms": 60,
    "after": 40
   }
  ],
  "shell": ".komorebi-shadow-press",
  "ready": {
   "attr": "data-shadow-scene",
   "equals": "field"
  },
  "phase": {
   "attr": "data-shadow-scene",
   "values": [
    "field"
   ]
  }
 },
 {
  "id": "yard/pocket-cloud-notebook",
  "evidence": "Explore the field and inspect a cloud event",
  "input": [
   {
    "keys": [
     "ArrowUp"
    ],
    "ms": 60,
    "after": 40
   },
   {
    "keys": [
     "z"
    ],
    "ms": 60,
    "after": 40
   }
  ],
  "shell": ".cloud-notebook",
  "ready": {
   "attr": "data-cloud-scene",
   "equals": "board"
  },
  "phase": {
   "attr": "data-cloud-scene",
   "values": [
    "board"
   ]
  }
 },
 {
  "id": "lab/pocket-word-window-archive",
  "evidence": "Select a kana and reveal an actual clue in play",
  "input": [
   {
    "keys": [
     "ArrowRight"
    ],
    "ms": 60,
    "after": 40
   },
   {
    "keys": [
     "x"
    ],
    "ms": 60,
    "after": 40
   }
  ],
  "shell": ".word-window-archive",
  "ready": {
   "attr": "data-word-scene",
   "equals": "field"
  },
  "phase": {
   "attr": "data-word-scene",
   "values": [
    "field"
   ]
  }
 },
 {
  "id": "lab/pocket-lantern-bracket-lab",
  "evidence": "Shift the placement cursor beside an actual lit panel",
  "input": [
   {
    "keys": [
     "ArrowRight"
    ],
    "ms": 60,
    "after": 40
   },
   {
    "keys": [
     "ArrowDown"
    ],
    "ms": 60,
    "after": 40
   }
  ],
  "shell": ".lantern-bracket-lab",
  "ready": {
   "attr": "data-lantern-scene",
   "equals": "field"
  },
  "phase": {
   "attr": "data-lantern-scene",
   "values": [
    "field"
   ]
  }
 },
 {
  "id": "yard/pocket-starlit-parcel-deck",
  "evidence": "Courier moves along the active parcel-deck crossing",
  "input": [
   {
    "keys": [
     "ArrowRight"
    ],
    "ms": 300,
    "after": 40
   },
   {
    "keys": [
     "z"
    ],
    "ms": 60,
    "after": 40
   }
  ],
  "shell": ".starlit-parcel-deck",
  "ready": {
   "attr": "data-starlit-scene",
   "equals": "field"
  },
  "phase": {
   "attr": "data-starlit-scene",
   "values": [
    "field"
   ]
  }
 },
 {
  "id": "yard/pocket-quiet-moon-landing",
  "evidence": "Use the actual thruster above the landing site",
  "input": [
   {
    "keys": [
     "ArrowUp"
    ],
    "ms": 60,
    "after": 40
   },
   {
    "keys": [
     "z"
    ],
    "ms": 230,
    "after": 40
   }
  ],
  "shell": ".quiet-moon-landing",
  "ready": {
   "attr": "data-moon-scene",
   "equals": "field"
  },
  "phase": {
   "attr": "data-moon-scene",
   "values": [
    "field"
   ]
  },
  "witness": {
   "attr": "data-moon-phase",
   "values": [
    "0"
   ]
  }
 },
 {
  "id": "gym/pocket-kitten-balloon-relay",
  "evidence": "The kitten returns a real low balloon after serving; the ball is already in flight",
  "input": [
   {
    "keys": [
     "x"
    ],
    "ms": 2100,
    "until": {
     "attr": "data-kitten-returns",
     "equals": "1"
    },
    "after": 20
   }
  ],
  "shell": ".kitten-balloon-relay",
  "ready": {
   "attr": "data-kitten-scene",
   "equals": "field"
  },
  "phase": {
   "attr": "data-kitten-scene",
   "values": [
    "field"
   ]
  },
  "witness": {
   "attr": "data-kitten-serve",
   "values": [
    "0"
   ]
  }
 },
 {
  "id": "lab/pocket-star-number-grid",
  "evidence": "Move the number-grid cursor inside its physical puzzle",
  "input": [
   {
    "keys": [
     "ArrowRight"
    ],
    "ms": 60,
    "after": 40
   },
   {
    "keys": [
     "ArrowDown"
    ],
    "ms": 60,
    "after": 40
   }
  ],
  "shell": ".star-number-grid",
  "ready": {
   "attr": "data-star-grid-scene",
   "equals": "field"
  },
  "phase": {
   "attr": "data-star-grid-scene",
   "values": [
    "field"
   ]
  },
  "witness": {
   "attr": "data-star-grid-phase",
   "values": [
    "0"
   ]
  }
 },
 {
  "id": "yard/pocket-forkline-rally",
  "evidence": "Accelerate out of the start and choose a road surface",
  "input": [
   {
    "keys": [
     "z"
    ],
    "ms": 600,
    "after": 40
   },
   {
    "keys": [
     "ArrowDown"
    ],
    "ms": 60,
    "after": 40
   }
  ],
  "shell": ".forkline-rally",
  "ready": {
   "attr": "data-forkline-scene",
   "equals": "field"
  },
  "phase": {
   "attr": "data-forkline-scene",
   "values": [
    "field"
   ]
  },
  "witness": {
   "attr": "data-forkline-phase",
   "values": [
    "0"
   ]
  }
 },
 {
  "id": "yard/pocket-prism-imprint-hall",
  "evidence": "Toggle optical shape while walking the corridor",
  "input": [
   {
    "keys": [
     "x"
    ],
    "ms": 60,
    "after": 40
   },
   {
    "keys": [
     "ArrowRight"
    ],
    "ms": 250,
    "after": 40
   }
  ],
  "shell": ".prism-imprint-hall",
  "ready": {
   "attr": "data-prism-hall-scene",
   "equals": "field"
  },
  "phase": {
   "attr": "data-prism-hall-scene",
   "values": [
    "field"
   ]
  },
  "witness": {
   "attr": "data-prism-hall-phase",
   "values": [
    "0"
   ]
  }
 },
 {
  "id": "yard/pocket-dusk-aviary-guide",
  "evidence": "Aim and send an in-play bird cue into its lane",
  "input": [
   {
    "keys": [
     "ArrowRight"
    ],
    "ms": 60,
    "after": 40
   },
   {
    "keys": [
     "z"
    ],
    "ms": 60,
    "after": 40
   }
  ],
  "shell": ".dusk-aviary-guide",
  "ready": {
   "attr": "data-aviary-scene",
   "equals": "field"
  },
  "phase": {
   "attr": "data-aviary-scene",
   "values": [
    "field"
   ]
  },
  "witness": {
   "attr": "data-aviary-phase",
   "values": [
    "0"
   ]
  }
 },
 {
  "id": "lab/pocket-sunset-tesserae-box",
  "evidence": "Interact with the actual clustered tesserae board",
  "input": [
   {
    "keys": [
     "ArrowRight"
    ],
    "ms": 60,
    "after": 40
   },
   {
    "keys": [
     "z"
    ],
    "ms": 60,
    "after": 40
   }
  ],
  "shell": ".sunset-tesserae-box",
  "ready": {
   "attr": "data-sunset-scene",
   "equals": "field"
  },
  "phase": {
   "attr": "data-sunset-scene",
   "values": [
    "field"
   ]
  },
  "witness": {
   "attr": "data-sunset-phase",
   "values": [
    "0"
   ]
  }
 },
 {
  "id": "yard/pocket-livewire-lantern",
  "evidence": "Launch and steer the moving lantern trail",
  "input": [
   {
    "keys": [
     "z"
    ],
    "ms": 60,
    "after": 40
   },
   {
    "keys": [
     "ArrowRight"
    ],
    "ms": 230,
    "after": 40
   }
  ],
  "shell": ".livewire-lantern",
  "ready": {
   "attr": "data-livewire-scene",
   "equals": "field"
  },
  "phase": {
   "attr": "data-livewire-scene",
   "values": [
    "field"
   ]
  },
  "witness": {
   "attr": "data-livewire-phase",
   "values": [
    "0"
   ]
  }
 },
 {
  "id": "yard/pocket-ebbtide-lock-survey",
  "evidence": "Move the survey probe and sample tidal position",
  "input": [
   {
    "keys": [
     "ArrowRight"
    ],
    "ms": 60,
    "after": 40
   },
   {
    "keys": [
     "ArrowUp"
    ],
    "ms": 60,
    "after": 40
   },
   {
    "keys": [
     "z"
    ],
    "ms": 60,
    "after": 40
   }
  ],
  "shell": ".ebbtide-lock-survey",
  "ready": {
   "attr": "data-ebbtide-scene",
   "equals": "field"
  },
  "phase": {
   "attr": "data-ebbtide-scene",
   "values": [
    "field"
   ]
  },
  "witness": {
   "attr": "data-ebbtide-phase",
   "values": [
    "0"
   ]
  }
 },
 {
  "id": "gym/pocket-split-footwork",
  "evidence": "Shift and hold a genuine footwork stance",
  "input": [
   {
    "keys": [
     "ArrowRight"
    ],
    "ms": 60,
    "after": 40
   },
   {
    "keys": [
     "z"
    ],
    "ms": 220,
    "after": 40
   }
  ],
  "shell": ".split-footwork",
  "ready": {
   "attr": "data-footwork-scene",
   "equals": "field"
  },
  "phase": {
   "attr": "data-footwork-scene",
   "values": [
    "field"
   ]
  },
  "witness": {
   "attr": "data-footwork-phase",
   "values": [
    "0"
   ]
  }
 },
 {
  "id": "lab/pocket-automaton-postcard-slide",
  "evidence": "A genuine tile slides into the blank space and changes the postcard relief",
  "input": [
   {
    "keys": [
     "ArrowDown"
    ],
    "ms": 75,
    "after": 60
   }
  ],
  "shell": ".automaton-postcard-slide",
  "ready": {
   "attr": "data-postcard-scene",
   "equals": "field"
  },
  "phase": {
   "attr": "data-postcard-scene",
   "values": [
    "field"
   ]
  },
  "witness": {
   "attr": "data-postcard-moves",
   "min": 1
  }
 },
 {
  "id": "yard/pocket-mist-canopy-lab",
  "evidence": "Lift canopy against actual evolving mist",
  "input": [
   {
    "keys": [
     "x"
    ],
    "ms": 720,
    "after": 40
   }
  ],
  "shell": ".mist-canopy-lab",
  "ready": {
   "attr": "data-mist-scene",
   "equals": "field"
  },
  "phase": {
   "attr": "data-mist-scene",
   "values": [
    "field"
   ]
  },
  "witness": {
   "attr": "data-mist-phase",
   "values": [
    "0"
   ]
  }
 },
 {
  "id": "yard/pocket-fold-atlas-circuit",
  "evidence": "Cross two physical borders in the actual playfield with the optional chart closed",
  "input": [
   {
    "keys": [
     "ArrowRight"
    ],
    "ms": 54,
    "after": 65
   },
   {
    "keys": [
     "ArrowDown"
    ],
    "ms": 54,
    "after": 75
   }
  ],
  "shell": ".fold-atlas-circuit",
  "ready": {
   "attr": "data-fold-scene",
   "equals": "field"
  },
  "phase": {
   "attr": "data-fold-scene",
   "values": [
    "field"
   ]
  },
  "witness": {
   "attr": "data-fold-cross",
   "min": 2
  }
 },
 {
  "id": "yard/pocket-sunpatch-nap-nook",
  "evidence": "Listen on the real cushion to reveal the creature’s active care request",
  "input": [
   {
    "keys": [
     "x"
    ],
    "ms": 65,
    "after": 45
   }
  ],
  "shell": ".sunpatch-nap-nook",
  "ready": {
   "attr": "data-nook-scene",
   "equals": "field"
  },
  "phase": {
   "attr": "data-nook-scene",
   "values": [
    "field"
   ]
  },
  "witness": {
   "attr": "data-nook-need",
   "values": [
    "1"
   ]
  }
 },
 {
  "id": "lab/pocket-market-trio-conveyor",
  "evidence": "Cycle the moving three-piece batch above sorter lanes",
  "input": [
   {
    "keys": [
     "x"
    ],
    "ms": 60,
    "after": 40
   },
   {
    "keys": [
     "ArrowRight"
    ],
    "ms": 60,
    "after": 40
   }
  ],
  "shell": ".market-trio-conveyor",
  "ready": {
   "attr": "data-trio-scene",
   "equals": "field"
  },
  "phase": {
   "attr": "data-trio-scene",
   "values": [
    "field"
   ]
  },
  "witness": {
   "attr": "data-trio-phase",
   "values": [
    "0"
   ]
  }
 },
 {
  "id": "yard/pocket-warp-shuttle-sprint",
  "evidence": "Move the thread shuttle and change its span during live play",
  "input": [
   {
    "keys": [
     "ArrowRight"
    ],
    "ms": 60,
    "after": 40
   },
   {
    "keys": [
     "x"
    ],
    "ms": 60,
    "after": 40
   }
  ],
  "shell": ".warp-shuttle-sprint",
  "ready": {
   "attr": "data-warp-scene",
   "equals": "field"
  },
  "phase": {
   "attr": "data-warp-scene",
   "values": [
    "field"
   ]
  },
  "witness": {
   "attr": "data-warp-phase",
   "values": [
    "0"
   ]
  }
 },
 {
  "id": "yard/pocket-mosslight-breath-survey",
  "evidence": "Survey a corridor and collect a living sample",
  "input": [
   {
    "keys": [
     "ArrowRight"
    ],
    "ms": 60,
    "after": 40
   },
   {
    "keys": [
     "z"
    ],
    "ms": 60,
    "after": 40
   }
  ],
  "shell": ".mosslight-breath-survey",
  "ready": {
   "attr": "data-moss-scene",
   "equals": "field"
  },
  "phase": {
   "attr": "data-moss-scene",
   "values": [
    "field"
   ]
  },
  "witness": {
   "attr": "data-moss-phase",
   "values": [
    "0"
   ]
  }
 },
 {
  "id": "yard/pocket-sunbeam-crossing-guide",
  "evidence": "Approach crossing while controlling the sunbeam ward",
  "input": [
   {
    "keys": [
     "ArrowRight"
    ],
    "ms": 60,
    "after": 40
   },
   {
    "keys": [
     "x"
    ],
    "ms": 60,
    "after": 40
   }
  ],
  "shell": ".sunbeam-crossing-guide",
  "ready": {
   "attr": "data-guide-scene",
   "equals": "field"
  },
  "phase": {
   "attr": "data-guide-scene",
   "values": [
    "field"
   ]
  },
  "witness": {
   "attr": "data-guide-phase",
   "values": [
    "0"
   ]
  }
 },
 {
  "id": "lab/pocket-kana-trail-tickets",
  "evidence": "Move across the kana ticket path collecting toward its goal",
  "input": [
   {
    "keys": [
     "ArrowRight"
    ],
    "ms": 60,
    "after": 40
   },
   {
    "keys": [
     "z"
    ],
    "ms": 60,
    "after": 40
   }
  ],
  "shell": ".kana-trail-tickets",
  "ready": {
   "attr": "data-trail-scene",
   "equals": "field"
  },
  "phase": {
   "attr": "data-trail-scene",
   "values": [
    "field"
   ]
  },
  "witness": {
   "attr": "data-trail-phase",
   "values": [
    "0"
   ]
  }
 },
 {
  "id": "yard/pocket-windowlight-photo-run",
  "evidence": "Change near/far focus while different planes scroll",
  "input": [
   {
    "keys": [
     "x"
    ],
    "ms": 60,
    "after": 40
   },
   {
    "keys": [
     "ArrowUp"
    ],
    "ms": 330,
    "after": 40
   },
   {
    "keys": [],
    "ms": 170,
    "after": 40
   }
  ],
  "shell": ".windowlight-photo-run",
  "ready": {
   "attr": "data-photo-scene",
   "equals": "field"
  },
  "phase": {
   "attr": "data-photo-scene",
   "values": [
    "field"
   ]
  },
  "witness": {
   "attr": "data-photo-phase",
   "values": [
    "0"
   ]
  }
 },
 {
  "id": "yard/pocket-ridge-rope-partners",
  "evidence": "Move a linked hiker and inspect next rope placement",
  "input": [
   {
    "keys": [
     "ArrowRight"
    ],
    "ms": 60,
    "after": 40
   },
   {
    "keys": [
     "z"
    ],
    "ms": 60,
    "after": 40
   }
  ],
  "shell": ".ridge-rope-partners",
  "ready": {
   "attr": "data-rope-scene",
   "equals": "field"
  },
  "phase": {
   "attr": "data-rope-scene",
   "values": [
    "field"
   ]
  },
  "witness": {
   "attr": "data-rope-phase",
   "values": [
    "0"
   ]
  }
 },
 {
  "id": "gym/pocket-arcane-panel-bowl",
  "evidence": "Angle a disc and hold its curling charge",
  "input": [
   {
    "keys": [
     "ArrowRight"
    ],
    "ms": 60,
    "after": 40
   },
   {
    "keys": [
     "z"
    ],
    "ms": 250,
    "after": 40
   }
  ],
  "shell": ".arcane-panel-bowl",
  "ready": {
   "attr": "data-bowl-scene",
   "equals": "field"
  },
  "phase": {
   "attr": "data-bowl-scene",
   "values": [
    "field"
   ]
  },
  "witness": {
   "attr": "data-bowl-phase",
   "values": [
    "0"
   ]
  }
 },
 {
  "id": "lab/pocket-arrow-lift-courier",
  "evidence": "Step onto a railed platform and actuate the lift",
  "input": [
   {
    "keys": [
     "ArrowRight"
    ],
    "ms": 60,
    "after": 40
   },
   {
    "keys": [
     "x"
    ],
    "ms": 60,
    "after": 40
   }
  ],
  "shell": ".arrow-lift-courier",
  "ready": {
   "attr": "data-lift-scene",
   "equals": "field"
  },
  "phase": {
   "attr": "data-lift-scene",
   "values": [
    "field"
   ]
  },
  "witness": {
   "attr": "data-lift-phase",
   "values": [
    "0"
   ]
  }
 },
 {
  "id": "yard/pocket-polaris-coil-ferry",
  "evidence": "Use localized field to separate the two glider bodies",
  "input": [
   {
    "keys": [
     "z"
    ],
    "ms": 410,
    "after": 40
   }
  ],
  "shell": ".polaris-coil-ferry",
  "ready": {
   "attr": "data-coil-scene",
   "equals": "field"
  },
  "phase": {
   "attr": "data-coil-scene",
   "values": [
    "field"
   ]
  },
  "witness": {
   "attr": "data-coil-phase",
   "values": [
    "0"
   ]
  }
 },
 {
  "id": "yard/pocket-moonshade-clearance-hall",
  "evidence": "Steer through timed moonshade with a real crossing cue",
  "input": [
   {
    "keys": [
     "ArrowRight"
    ],
    "ms": 60,
    "after": 40
   },
   {
    "keys": [
     "z"
    ],
    "ms": 60,
    "after": 40
   }
  ],
  "shell": ".moonshade-clearance-hall",
  "ready": {
   "attr": "data-hall-scene",
   "equals": "field"
  },
  "phase": {
   "attr": "data-hall-scene",
   "values": [
    "field"
   ]
  },
  "witness": {
   "attr": "data-hall-phase",
   "values": [
    "0"
   ]
  }
 },
 {
  "id": "yard/pocket-starhouse-lift-keeper",
  "evidence": "Move into the lift cabin and operate the switch",
  "input": [
   {
    "keys": [
     "ArrowRight"
    ],
    "ms": 60,
    "after": 40
   },
   {
    "keys": [
     "z"
    ],
    "ms": 60,
    "after": 40
   }
  ],
  "shell": ".starhouse-lift-keeper",
  "ready": {
   "attr": "data-lift-scene",
   "equals": "field"
  },
  "phase": {
   "attr": "data-lift-scene",
   "values": [
    "field"
   ]
  },
  "witness": {
   "attr": "data-lift-phase",
   "values": [
    "0"
   ]
  }
 },
 {
  "id": "lab/pocket-glaze-stamp-guild",
  "evidence": "Offset a stamp on the original live glaze board",
  "input": [
   {
    "keys": [
     "ArrowRight"
    ],
    "ms": 60,
    "after": 40
   },
   {
    "keys": [
     "z"
    ],
    "ms": 60,
    "after": 40
   }
  ],
  "shell": ".glaze-stamp-guild",
  "ready": {
   "attr": "data-glaze-scene",
   "equals": "field"
  },
  "phase": {
   "attr": "data-glaze-scene",
   "values": [
    "field"
   ]
  },
  "witness": {
   "attr": "data-glaze-phase",
   "values": [
    "0"
   ]
  }
 },
 {
  "id": "yard/pocket-echo-dial-receiver",
  "evidence": "Fine-tune rate and phase while the waves move",
  "input": [
   {
    "keys": [
     "z",
     "ArrowRight"
    ],
    "ms": 60,
    "after": 40
   },
   {
    "keys": [
     "ArrowDown"
    ],
    "ms": 150,
    "after": 40
   }
  ],
  "shell": ".echo-dial-receiver",
  "ready": {
   "attr": "data-echo-scene",
   "equals": "field"
  },
  "phase": {
   "attr": "data-echo-scene",
   "values": [
    "field"
   ]
  },
  "witness": {
   "attr": "data-echo-phase",
   "values": [
    "0"
   ]
  }
 },
 {
  "id": "yard/pocket-saltwind-barter-ports",
  "evidence": "Arrive at a real barter dock and initiate the offer",
  "input": [
   {
    "keys": [
     "ArrowRight"
    ],
    "ms": 60,
    "after": 40
   },
   {
    "keys": [
     "z"
    ],
    "ms": 60,
    "after": 40
   }
  ],
  "shell": ".saltwind-barter-ports",
  "ready": {
   "attr": "data-salt-scene",
   "equals": "field"
  },
  "phase": {
   "attr": "data-salt-scene",
   "values": [
    "field"
   ]
  },
  "witness": {
   "attr": "data-salt-phase",
   "values": [
    "0"
   ]
  }
 },
 {
  "id": "yard/pocket-specimen-scale-bench",
  "evidence": "Place a load on the physical weighing beam",
  "input": [
   {
    "keys": [
     "ArrowDown"
    ],
    "ms": 60,
    "after": 40
   },
   {
    "keys": [
     "z"
    ],
    "ms": 60,
    "after": 40
   }
  ],
  "shell": ".specimen-scale-bench",
  "ready": {
   "attr": "data-scale-scene",
   "equals": "field"
  },
  "phase": {
   "attr": "data-scale-scene",
   "values": [
    "field"
   ]
  },
  "witness": {
   "attr": "data-scale-phase",
   "values": [
    "0"
   ]
  }
 },
 {
  "id": "lab/pocket-sunbeam-marble-works",
  "evidence": "Release an actual marble into the spring and cup lane",
  "input": [
   {
    "keys": [
     "z"
    ],
    "ms": 60,
    "after": 40
   },
   {
    "keys": [],
    "ms": 185,
    "after": 40
   }
  ],
  "shell": ".sunbeam-marble-works",
  "ready": {
   "attr": "data-marble-scene",
   "equals": "field"
  },
  "phase": {
   "attr": "data-marble-scene",
   "values": [
    "field"
   ]
  },
  "witness": {
   "attr": "data-marble-phase",
   "values": [
    "0"
   ]
  }
 },
 {
  "id": "yard/pocket-chalk-drift-relay",
  "evidence": "A real sideways chalk trail hangs just before the checkpoint",
  "input": [
   {
    "keys": [
     "z"
    ],
    "ms": 860,
    "after": 34
   },
   {
    "keys": [],
    "ms": 2200,
    "until": {
     "attr": "data-chalk-gate-in",
     "equals": "17"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowDown"
    ],
    "ms": 450,
    "until": {
     "attr": "data-chalk-gate-in",
     "equals": "9"
    },
    "after": 0
   },
   {
    "keys": [
     "ArrowUp",
     "x"
    ],
    "ms": 450,
    "until": {
     "attr": "data-chalk-gate-in",
     "equals": "1"
    },
    "after": 0
   }
  ],
  "shell": ".chalk-drift-relay",
  "ready": {
   "attr": "data-chalk-scene",
   "equals": "field"
  },
  "phase": {
   "attr": "data-chalk-scene",
   "values": [
    "field"
   ]
  },
  "witness": {
   "attr": "data-chalk-trail",
   "min": 4
  }
 }
];
