import {assetUrl} from '../../../utils/assetPaths';
import type {Biome,ResidentRole} from './content';

export type IndividualResidentArt={
 id:string;role:ResidentRole;origin:Biome;file:string;sha256:string;sourceSHA256:string;
 archive:string;original:string;profile:readonly [string,string,string, string];width:number;
 feet:readonly (readonly [number,number])[];
};
/** Exact stable resident IDs only. No circumstantial role, name or appearance inference:
 * unregistered IDs continue to use their existing shared-role sprite. */
export const INDIVIDUAL_RESIDENT_ART:readonly IndividualResidentArt[]=
[
  {
    "id": "[\"bellreach\",0,0]/market-guest/0",
    "role": "broker",
    "origin": "grove",
    "file": "bellreach-market-guest-0-v1",
    "sha256": "037d91f007ce37e0b60132249d61e18553c89c8d9f77461b0c7b6f1c693a750c",
    "sourceSHA256": "756cd60d791ca37e316be747f996d8d112f10ca6f64a335c76afe0cc6f1a8ac7",
    "archive": "Frontier_Bellreach_guests_3.zip",
    "original": "exec-daf3270a-4e45-4272-a9c6-7ac583df84bc.png",
    "profile": [
      "harbor trader",
      "adult",
      "lantern horns",
      "grove"
    ],
    "width": 100,
    "feet": [
      [
        42.5781,
        89.0625
      ],
      [
        56.6406,
        89.0625
      ],
      [
        48.2422,
        89.0625
      ],
      [
        51.7578,
        89.0625
      ]
    ]
  },
  {
    "id": "[\"bellreach\",0,0]/market-guest/1",
    "role": "reader",
    "origin": "coast",
    "file": "bellreach-market-guest-1-v1",
    "sha256": "2be61080da788307d5b8c8df64853adb21a0546095380cb2ec65a746fb1e8614",
    "sourceSHA256": "95d654d570c329220db2f604a2e46befc1ff179865d0136e63a8d0a3bcf0cf6f",
    "archive": "Frontier_Bellreach_guests_3.zip",
    "original": "exec-9bdaf44b-9e05-4b3c-8703-94c972a87747.png",
    "profile": [
      "cartographer",
      "adult",
      "lantern horns",
      "coast"
    ],
    "width": 100,
    "feet": [
      [
        41.4062,
        89.0625
      ],
      [
        58.9844,
        89.0625
      ],
      [
        43.3594,
        89.0625
      ],
      [
        56.6406,
        89.0625
      ]
    ]
  },
  {
    "id": "[\"bellreach\",0,0]/market-guest/2",
    "role": "keeper",
    "origin": "alpine",
    "file": "bellreach-market-guest-2-v1",
    "sha256": "edd99e6a04535124adf32572122dd823985dae5777904f7313d80fc084dbc9a3",
    "sourceSHA256": "ec4f50b8c30416478239bc816f351748c5d4f50b85980adc0b35b4f1553ab01c",
    "archive": "Frontier_Bellreach_guests_3.zip",
    "original": "exec-6591b4e5-7916-41a6-9244-67ebcadbbbae.png",
    "profile": [
      "peddler",
      "elder",
      "star ears",
      "alpine"
    ],
    "width": 100,
    "feet": [
      [
        45.7031,
        89.0625
      ],
      [
        53.9062,
        89.0625
      ],
      [
        46.6797,
        89.0625
      ],
      [
        53.5156,
        89.0625
      ]
    ]
  },
  {
    "id": "[\"bellreach\",-1,0]/market-guest/0",
    "role": "broker",
    "origin": "coast",
    "file": "grove-market-guest-0-v1",
    "sha256": "f2692aaa026eef1bc87a47f7e9526095760a506cd9f9f554e17158c423d00e02",
    "sourceSHA256": "1cf1221ab2ea860dfce521131fcbbc073bad976008d43f1a8ca933428b76f961",
    "archive": "Frontier_Grove_guests_3.zip",
    "original": "exec-d738d497-bcc6-4a5f-bad0-708f4cff7c5b.png",
    "profile": [
      "harbor trader",
      "adult",
      "star ears",
      "coast"
    ],
    "width": 100,
    "feet": [
      [
        44.9219,
        89.0625
      ],
      [
        54.4922,
        89.0625
      ],
      [
        44.3359,
        89.0625
      ],
      [
        56.0547,
        89.0625
      ]
    ]
  },
  {
    "id": "[\"bellreach\",-1,0]/market-guest/1",
    "role": "host",
    "origin": "alpine",
    "file": "grove-market-guest-1-v1",
    "sha256": "19e2c3f4fe2e0d23877af1414eb6a53221f8eb904badb2c36c701ec1586a4482",
    "sourceSHA256": "abd1e3414e81515146009624b12a41cd9e1d9e56a14bc5769047cdf65f9f6145",
    "archive": "Frontier_Grove_guests_3.zip",
    "original": "exec-745fa418-0e37-4524-b07d-fa331e59ac70.png",
    "profile": [
      "spice seller",
      "young",
      "human",
      "alpine"
    ],
    "width": 100,
    "feet": [
      [
        46.2891,
        89.0625
      ],
      [
        54.8828,
        89.0625
      ],
      [
        44.3359,
        89.0625
      ],
      [
        56.25,
        89.0625
      ]
    ]
  },
  {
    "id": "[\"bellreach\",-1,0]/market-guest/2",
    "role": "grower",
    "origin": "ember",
    "file": "grove-market-guest-2-v1",
    "sha256": "febeda238f5f7f745b4d8c71a51ed3d114b0ff37870b311afea23fe1f0494684",
    "sourceSHA256": "7c5f8ad74d361c122a5fbf7dc6878979b836e9cd947a1641fe27be695a371d94",
    "archive": "Frontier_Grove_guests_3.zip",
    "original": "exec-7d71f8e5-1f6a-4b20-94ba-449964c7e9a3.png",
    "profile": [
      "seed merchant",
      "adult",
      "star ears",
      "ember"
    ],
    "width": 100,
    "feet": [
      [
        40.625,
        89.0625
      ],
      [
        58.7891,
        89.0625
      ],
      [
        42.5781,
        89.0625
      ],
      [
        56.0547,
        89.0625
      ]
    ]
  }
];

const byId=new Map(INDIVIDUAL_RESIDENT_ART.map(a=>[a.id,a]));
export function individualResidentArt(id:string|undefined,role:ResidentRole){
 const entry=id===undefined?undefined:byId.get(id);
 return entry?.role===role?entry:undefined;
}
export function individualResidentUrl(file:string){return assetUrl('sprites/frontier-quarter/resident-individual/'+file+'.webp');}
