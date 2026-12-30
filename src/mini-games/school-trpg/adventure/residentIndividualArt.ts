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
  },
  {
    "id": "[\"bellreach\",0,-1]/market-guest/0",
    "role": "broker",
    "origin": "ember",
    "file": "alpine-market-guest-0-v1",
    "sha256": "181d8b028f57a2f3b714026f80872c62f599fa2646734e51f3e582e73d428df7",
    "sourceSHA256": "61eae257bea5ccbe6708bca55c80e9f98f0768362655dbee5ca3c2443f1abaaa",
    "archive": "Frontier_Alpine_guests_3.zip",
    "original": "exec-52299123-3e82-456b-9cb7-fdac137bd4ab.png",
    "profile": [
      "harbor trader",
      "elder",
      "star ears",
      "ember"
    ],
    "width": 100,
    "feet": [
      [
        43.1641,
        89.0625
      ],
      [
        56.25,
        89.0625
      ],
      [
        43.3594,
        89.0625
      ],
      [
        57.0313,
        89.0625
      ]
    ]
  },
  {
    "id": "[\"bellreach\",0,-1]/market-guest/1",
    "role": "smith",
    "origin": "sky",
    "file": "alpine-market-guest-1-v1",
    "sha256": "b32da66d492d4b90d72115c2ff08bdd984564bacf499af73fcecac8f76bc9d6b",
    "sourceSHA256": "1bbc7fd29cea1fdf1dc82ea8b765fcbbf5e7ab2918347326eccb3020a414367e",
    "archive": "Frontier_Alpine_guests_3.zip",
    "original": "exec-9014bc77-07ba-4fb9-b0a6-46f2028bbc8a.png",
    "profile": [
      "traveling repairer",
      "elder",
      "human",
      "sky"
    ],
    "width": 100,
    "feet": [
      [
        43.9453,
        89.0625
      ],
      [
        55.6641,
        89.0625
      ],
      [
        42.1875,
        89.0625
      ],
      [
        58.0078,
        89.0625
      ]
    ]
  },
  {
    "id": "[\"bellreach\",0,-1]/market-guest/2",
    "role": "keeper",
    "origin": "academy",
    "file": "alpine-market-guest-2-v1",
    "sha256": "9e08ebe5380f6695779c1fc7654ee3d43ab9ec94b6ca973e275451a5c44d0dfc",
    "sourceSHA256": "e89079a32f95fc71029d13479b652316d4c776116c8ee251b8bb29d6db81222f",
    "archive": "Frontier_Alpine_guests_3.zip",
    "original": "exec-eb4b859d-0b35-4d00-b68f-a1c9eca76970.png",
    "profile": [
      "peddler",
      "elder",
      "star ears",
      "academy"
    ],
    "width": 100,
    "feet": [
      [
        48.0469,
        89.0625
      ],
      [
        52.1484,
        89.0625
      ],
      [
        41.6016,
        89.0625
      ],
      [
        57.4219,
        89.0625
      ]
    ]
  },
  {
    "id": "[\"bellreach\",1,0]/market-guest/0",
    "role": "host",
    "origin": "alpine",
    "file": "coast-market-guest-0-v1",
    "sha256": "6489559a9e44c72c99e415235694afc69ef3c6ee479ada804e0a6258f0107696",
    "sourceSHA256": "14a09cfcb7dffc28544109c526bb5ef23b60ab3828e55ebb9dd16861643d4fdb",
    "archive": "Frontier_Coast_guests_3.zip",
    "original": "exec-3f7cbc07-8a06-4546-b36e-4cee26d8162c.png",
    "profile": [
      "spice seller",
      "adult",
      "star ears",
      "alpine"
    ],
    "width": 100,
    "feet": [
      [
        44.5313,
        89.0625
      ],
      [
        55.2734,
        89.0625
      ],
      [
        42.7734,
        89.0625
      ],
      [
        56.8359,
        89.0625
      ]
    ]
  },
  {
    "id": "[\"bellreach\",1,0]/market-guest/1",
    "role": "broker",
    "origin": "ember",
    "file": "coast-market-guest-1-v1",
    "sha256": "894131f998b3760bd7da58609870fc7c3121736c030f26ff3c00977b7a65693a",
    "sourceSHA256": "606b3b0278d3451929ff1a7d015bcff8e0b0491d2cfdf6abda9eed4bda5653a5",
    "archive": "Frontier_Coast_guests_3.zip",
    "original": "exec-4b1db2e5-19fd-497e-a4bf-c7bd9c5e78ac.png",
    "profile": [
      "harbor trader",
      "adult",
      "lantern horns",
      "ember"
    ],
    "width": 100,
    "feet": [
      [
        43.5547,
        89.0625
      ],
      [
        56.0547,
        89.0625
      ],
      [
        43.1641,
        89.0625
      ],
      [
        56.6406,
        89.0625
      ]
    ]
  },
  {
    "id": "[\"bellreach\",1,0]/market-guest/2",
    "role": "reader",
    "origin": "sky",
    "file": "coast-market-guest-2-v1",
    "sha256": "8feb56551a349ecd4f1d818659efebad8efdfb8983378002434c33618a9faa3a",
    "sourceSHA256": "6db8a57d041f4f4f46fe48b8968718c18a7c77e3f35a5409e91b807af27ff90d",
    "archive": "Frontier_Coast_guests_3.zip",
    "original": "exec-0b68ff60-3471-4539-bb5a-ee1d56fe2f8e.png",
    "profile": [
      "cartographer",
      "adult",
      "human",
      "sky"
    ],
    "width": 100,
    "feet": [
      [
        44.9219,
        89.0625
      ],
      [
        52.1484,
        89.0625
      ],
      [
        45.3125,
        89.0625
      ],
      [
        56.0547,
        89.0625
      ]
    ]
  },
  {
    "id": "[\"bellreach\",0,0]/host",
    "role": "host",
    "origin": "academy",
    "file": "bellreach-resident-host-v1",
    "sha256": "6749ec3e9a9a4a129e8d4d425e2b29d16f573aa3dcf5e18b487a2245998ee97b",
    "sourceSHA256": "240dff2a66f44b639bb8c7ee03e91608b9fb69c43fd4010dc1bf617ae39a768b",
    "archive": "Frontier_Bellreach_residents_6.zip",
    "original": "exec-0033e3dc-8cc3-497f-985f-8076e247de8e.png",
    "profile": [
      "host",
      "elder",
      "lantern horns",
      "academy"
    ],
    "width": 100,
    "feet": [
      [
        44.1406,
        89.0625
      ],
      [
        54.6875,
        89.0625
      ],
      [
        41.9922,
        89.0625
      ],
      [
        57.6172,
        89.0625
      ]
    ]
  },
  {
    "id": "[\"bellreach\",0,0]/broker",
    "role": "broker",
    "origin": "academy",
    "file": "bellreach-resident-broker-v1",
    "sha256": "7fab1b9ffe9ef64a71763797c61e6fe7a20dfb1cd168fe4a0d442c665bcb93c8",
    "sourceSHA256": "f165f86fefe30a5cf0c8211f6c25f43e562bc51eaa2b20676b7c6946ee896579",
    "archive": "Frontier_Bellreach_residents_6.zip",
    "original": "exec-5d296f79-4609-47a0-8f00-d3525afcbd94.png",
    "profile": [
      "broker",
      "elder",
      "star ears",
      "academy"
    ],
    "width": 100,
    "feet": [
      [
        47.8516,
        89.0625
      ],
      [
        51.7578,
        89.0625
      ],
      [
        45.5078,
        89.0625
      ],
      [
        54.4922,
        89.0625
      ]
    ]
  },
  {
    "id": "[\"bellreach\",0,0]/smith",
    "role": "smith",
    "origin": "academy",
    "file": "bellreach-resident-smith-v1",
    "sha256": "72a8d45a29346402ba378fe5354763768c1b4d5f00b9b2b547c718b4e2b16193",
    "sourceSHA256": "d28a6d9f35ce5dd4ff70b722ee432cb9a23b2c999467b40bf6490170d7a27271",
    "archive": "Frontier_Bellreach_residents_6.zip",
    "original": "exec-58048068-b0bc-407b-a7d7-d6653872e306.png",
    "profile": [
      "smith",
      "elder",
      "human",
      "academy"
    ],
    "width": 100,
    "feet": [
      [
        43.5547,
        89.0625
      ],
      [
        56.4453,
        89.0625
      ],
      [
        45.8984,
        89.0625
      ],
      [
        54.1016,
        89.0625
      ]
    ]
  },
  {
    "id": "[\"bellreach\",0,0]/keeper",
    "role": "keeper",
    "origin": "academy",
    "file": "bellreach-resident-keeper-v1",
    "sha256": "25420aa37d1e2aea391c9935805c2519f9bead4a1a6bf5a913d98b2caede74ac",
    "sourceSHA256": "afd46d31aa0bc7850c93a3e6ad2691e218f8074a364a60f03cd76a8dd9b3a975",
    "archive": "Frontier_Bellreach_residents_6.zip",
    "original": "exec-f167b0aa-0bf4-465c-a5c0-fc6f4ebdd32b.png",
    "profile": [
      "keeper",
      "young",
      "lantern horns",
      "academy"
    ],
    "width": 100,
    "feet": [
      [
        43.9453,
        89.0625
      ],
      [
        56.0547,
        89.0625
      ],
      [
        43.9453,
        89.0625
      ],
      [
        55.6641,
        89.0625
      ]
    ]
  },
  {
    "id": "[\"bellreach\",0,0]/reader",
    "role": "reader",
    "origin": "academy",
    "file": "bellreach-resident-reader-v1",
    "sha256": "0f96ea7a0998d8db6fa44891bdaaff77cfc24c577aa89652d084e31fd9695926",
    "sourceSHA256": "1d16b704ffda0a40493cf5f12da1fbd6ed17f076a6baa4eb41d8cd7b885ed2d8",
    "archive": "Frontier_Bellreach_residents_6.zip",
    "original": "exec-d2ac886a-c603-4e79-a25e-2c88038734ec.png",
    "profile": [
      "reader",
      "adult",
      "lantern horns",
      "academy"
    ],
    "width": 100,
    "feet": [
      [
        45.8984,
        89.0625
      ],
      [
        54.4922,
        89.0625
      ],
      [
        42.1875,
        89.0625
      ],
      [
        56.8359,
        89.0625
      ]
    ]
  },
  {
    "id": "[\"bellreach\",0,0]/grower",
    "role": "grower",
    "origin": "academy",
    "file": "bellreach-resident-grower-v1",
    "sha256": "3c1ec44e211c703bc70acf4128b726a659b3eeb670b2e950ef0c812a306d3e99",
    "sourceSHA256": "af557d98440c285591272c8e5e4e0775e0f9911183a98d6514ad736d0f3afc7b",
    "archive": "Frontier_Bellreach_residents_6.zip",
    "original": "exec-e9de246a-aab1-4e70-adf5-45f69c3c6ea0.png",
    "profile": [
      "grower",
      "adult",
      "human",
      "academy"
    ],
    "width": 100,
    "feet": [
      [
        46.6797,
        89.0625
      ],
      [
        53.3203,
        89.0625
      ],
      [
        42.5781,
        89.0625
      ],
      [
        55.6641,
        89.0625
      ]
    ]
  },
  {
    "id": "[\"bellreach\",-1,0]/host",
    "role": "host",
    "origin": "grove",
    "file": "grove-resident-host-v1",
    "sha256": "e9ee706895bf56d534e2fdb4bd8e69c0b606d839b337c2e294d7de06a2048d62",
    "sourceSHA256": "1544832cee75cef7dd37e25caec9d4e8916bfb8dd8e5dd4f3d713add376f47a1",
    "archive": "Frontier_Grove_residents_6.zip",
    "original": "exec-1d58c7ed-c06a-4a74-ad65-d8726000fad6.png",
    "profile": [
      "host",
      "young",
      "human",
      "grove"
    ],
    "width": 100,
    "feet": [
      [
        42.5781,
        89.0625
      ],
      [
        56.8359,
        89.0625
      ],
      [
        44.9219,
        89.0625
      ],
      [
        56.4453,
        89.0625
      ]
    ]
  },
  {
    "id": "[\"bellreach\",-1,0]/broker",
    "role": "broker",
    "origin": "grove",
    "file": "grove-resident-broker-v1",
    "sha256": "9611d5dd851dc19824fa49a9f77d81094ce4480b408374787d459ec4e3d1ce46",
    "sourceSHA256": "23b0828f7936786df59984b458047492be39b07e46db9f6cea6c23d2613ed2d9",
    "archive": "Frontier_Grove_residents_6.zip",
    "original": "exec-befa5850-9ff3-4696-a4b6-4813bace519f.png",
    "profile": [
      "broker",
      "adult",
      "star ears",
      "grove"
    ],
    "width": 100,
    "feet": [
      [
        45.7031,
        89.0625
      ],
      [
        54.1016,
        89.0625
      ],
      [
        43.1641,
        89.0625
      ],
      [
        56.0547,
        89.0625
      ]
    ]
  },
  {
    "id": "[\"bellreach\",-1,0]/smith",
    "role": "smith",
    "origin": "grove",
    "file": "grove-resident-smith-v1",
    "sha256": "a4ebba6fee635748dec82c96f425bb641395eb55ce1cbaffaa216b3e96609c2f",
    "sourceSHA256": "769abbbd21f9508894deaddb0a472c4b020388bb23101ac4d479edb38a702fa7",
    "archive": "Frontier_Grove_residents_6.zip",
    "original": "exec-57405799-ff8c-4743-8ccd-c1f1a12b156d.png",
    "profile": [
      "smith",
      "elder",
      "human",
      "grove"
    ],
    "width": 100,
    "feet": [
      [
        41.9922,
        89.0625
      ],
      [
        56.25,
        89.0625
      ],
      [
        42.7734,
        89.0625
      ],
      [
        56.4453,
        89.0625
      ]
    ]
  },
  {
    "id": "[\"bellreach\",-1,0]/keeper",
    "role": "keeper",
    "origin": "grove",
    "file": "grove-resident-keeper-v1",
    "sha256": "da7d5fde45c733516f55980600a0c86b85ee32186f95c19cb0ece290e86c6ce3",
    "sourceSHA256": "3ede64e7e7cb57ed115a522719508653650f1d62a1401595928390cc6646e26c",
    "archive": "Frontier_Grove_residents_6.zip",
    "original": "exec-54e3a145-a149-4f90-8f5a-1671d74d15b0.png",
    "profile": [
      "keeper",
      "adult",
      "human",
      "grove"
    ],
    "width": 100,
    "feet": [
      [
        47.0703,
        89.0625
      ],
      [
        52.9297,
        89.0625
      ],
      [
        46.6797,
        89.0625
      ],
      [
        51.7578,
        89.0625
      ]
    ]
  },
  {
    "id": "[\"bellreach\",-1,0]/reader",
    "role": "reader",
    "origin": "grove",
    "file": "grove-resident-reader-v1",
    "sha256": "f826fb3060fac27c7ad8e1fc08ca6462966e3273069b35358a9bf6a6bb67a7f5",
    "sourceSHA256": "3137f9803d28e81859b54addc870cacaca08db8779d5c868bcacbe9811dab640",
    "archive": "Frontier_Grove_residents_6.zip",
    "original": "exec-5668f1b5-662b-4ca4-9a27-da431bb5f047.png",
    "profile": [
      "reader",
      "adult",
      "human",
      "grove"
    ],
    "width": 100,
    "feet": [
      [
        47.6563,
        89.0625
      ],
      [
        53.5156,
        89.0625
      ],
      [
        41.2109,
        89.0625
      ],
      [
        58.2031,
        89.0625
      ]
    ]
  },
  {
    "id": "[\"bellreach\",-1,0]/grower",
    "role": "grower",
    "origin": "grove",
    "file": "grove-resident-grower-v1",
    "sha256": "b92fcb09b450a73859462f777c36133a401427b1ea89685b8bba9998b6c62d76",
    "sourceSHA256": "947ebdb0e48296b5ba1ef5695a478f90f85d182a3764791a7c89a6d60d4ddd0a",
    "archive": "Frontier_Grove_residents_6.zip",
    "original": "exec-866af86e-71a1-4488-97b7-6fe668614f42.png",
    "profile": [
      "grower",
      "adult",
      "lantern horns",
      "grove"
    ],
    "width": 100,
    "feet": [
      [
        47.0703,
        89.0625
      ],
      [
        52.3438,
        89.0625
      ],
      [
        45.3125,
        89.0625
      ],
      [
        54.6875,
        89.0625
      ]
    ]
  },
  {
    "id": "[\"bellreach\",1,0]/host",
    "role": "host",
    "origin": "coast",
    "file": "coast-resident-host-v1",
    "sha256": "cf5eeb2137adfec3e06c8ec915c92d28868cbf56882df483203648b497822e56",
    "sourceSHA256": "76deb51925a1a14d006eb939c0bc3edccb25700b2084a9707db33e9060eff719",
    "archive": "Frontier_Coast_residents_6.zip",
    "original": "exec-9adcec61-7cfb-48d4-8f43-570c65fb79a4.png",
    "profile": [
      "host",
      "elder",
      "star ears",
      "coast"
    ],
    "width": 100,
    "feet": [
      [
        44.3359,
        89.0625
      ],
      [
        55.2734,
        89.0625
      ],
      [
        42.7734,
        89.0625
      ],
      [
        56.4453,
        89.0625
      ]
    ]
  },
  {
    "id": "[\"bellreach\",1,0]/broker",
    "role": "broker",
    "origin": "coast",
    "file": "coast-resident-broker-v1",
    "sha256": "710aad8b8acf4adaeff5e340e982edb41cd22db9efeb274c347dbf4774970616",
    "sourceSHA256": "194b6b52aab38d31868055db8fdabe2a3a7f350c74075db6609aaa882b0153f2",
    "archive": "Frontier_Coast_residents_6.zip",
    "original": "exec-e1fe6f33-7c43-47d0-91c7-aa0f7576638b.png",
    "profile": [
      "broker",
      "elder",
      "lantern horns",
      "coast"
    ],
    "width": 100,
    "feet": [
      [
        44.3359,
        89.0625
      ],
      [
        55.8594,
        89.0625
      ],
      [
        43.1641,
        89.0625
      ],
      [
        57.0313,
        89.0625
      ]
    ]
  },
  {
    "id": "[\"bellreach\",1,0]/smith",
    "role": "smith",
    "origin": "coast",
    "file": "coast-resident-smith-v1",
    "sha256": "65f70853e26a2713de0e118d35990acb3a57a88e96b9e192036129c9ef1efff5",
    "sourceSHA256": "a85fc07b4b97c26317acd7c82c73052f0185d6cb11e51f6f91fc7b728d605cae",
    "archive": "Frontier_Coast_residents_6.zip",
    "original": "exec-1ace1a9f-b87b-41c4-92e4-01afc1825098.png",
    "profile": [
      "smith",
      "young",
      "human",
      "coast"
    ],
    "width": 100,
    "feet": [
      [
        45.1172,
        89.0625
      ],
      [
        54.8828,
        89.0625
      ],
      [
        41.2109,
        89.0625
      ],
      [
        58.2031,
        89.0625
      ]
    ]
  },
  {
    "id": "[\"bellreach\",1,0]/keeper",
    "role": "keeper",
    "origin": "coast",
    "file": "coast-resident-keeper-v1",
    "sha256": "f6c1b1dac1d47f1bce87196747d3ab66fc3d79b42021dc13d37b2e4f153b45b5",
    "sourceSHA256": "8c9e70cb7828149ca39a8dfddcde639176bfe381bd4360a42e36e2b250cd356f",
    "archive": "Frontier_Coast_residents_6.zip",
    "original": "exec-a3ccd5dd-cf03-42b0-a64d-d02eaa8013e6.png",
    "profile": [
      "keeper",
      "adult",
      "lantern horns",
      "coast"
    ],
    "width": 100,
    "feet": [
      [
        45.5078,
        89.0625
      ],
      [
        54.6875,
        89.0625
      ],
      [
        41.4063,
        89.0625
      ],
      [
        58.5938,
        89.0625
      ]
    ]
  },
  {
    "id": "[\"bellreach\",1,0]/reader",
    "role": "reader",
    "origin": "coast",
    "file": "coast-resident-reader-v1",
    "sha256": "eacfcf2c31026b5390fdb389ba9c060a7b618d13a45b173431f401ef048add9a",
    "sourceSHA256": "57ed3ea259ff3dfbd36641bbbf30b5ea1123d3b5ff4c5f8d0dcbcfa13a3cc2fd",
    "archive": "Frontier_Coast_residents_6.zip",
    "original": "exec-e03e4a75-d82c-439c-96b2-700efa2bd379.png",
    "profile": [
      "reader",
      "adult",
      "lantern horns",
      "coast"
    ],
    "width": 100,
    "feet": [
      [
        45.8984,
        89.0625
      ],
      [
        54.8828,
        89.0625
      ],
      [
        42.1875,
        89.0625
      ],
      [
        55.8594,
        89.0625
      ]
    ]
  },
  {
    "id": "[\"bellreach\",1,0]/grower",
    "role": "grower",
    "origin": "coast",
    "file": "coast-resident-grower-v1",
    "sha256": "52cd8bbe49798ff48ec391301990f056dca14306c027113d9eef58bfe509ab60",
    "sourceSHA256": "6aaadc009d1e352c01bdbb9474bfb0b4c2ff643f063a319e33fd528816faffe8",
    "archive": "Frontier_Coast_residents_6.zip",
    "original": "exec-de4e950b-99ca-4dfa-a73d-9e894c0ed58c.png",
    "profile": [
      "grower",
      "adult",
      "star ears",
      "coast"
    ],
    "width": 100,
    "feet": [
      [
        46.0938,
        89.0625
      ],
      [
        54.2969,
        89.0625
      ],
      [
        42.3828,
        89.0625
      ],
      [
        56.8359,
        89.0625
      ]
    ]
  },
  {
    "id": "[\"bellreach\",0,-1]/host",
    "role": "host",
    "origin": "alpine",
    "file": "alpine-resident-host-v1",
    "sha256": "c5607b938cf5a6f5a73c5f9bd615ef0c3d68f0801c8010ed1a8ce40e03597905",
    "sourceSHA256": "29de1f0f7daebf43e3c76d5ce9d9eae9fd96e16cc55da79b73c04300f017e8b1",
    "archive": "Frontier_Alpine_residents_6.zip",
    "original": "exec-6ddc536a-bcaf-4748-8355-46c118a4d24a.png",
    "profile": [
      "host",
      "young",
      "human",
      "alpine"
    ],
    "width": 100,
    "feet": [
      [
        44.1406,
        89.0625
      ],
      [
        55.8594,
        89.0625
      ],
      [
        44.1406,
        89.0625
      ],
      [
        55.8594,
        89.0625
      ]
    ]
  },
  {
    "id": "[\"bellreach\",0,-1]/broker",
    "role": "broker",
    "origin": "alpine",
    "file": "alpine-resident-broker-v1",
    "sha256": "d0ec5be450d0d99e5c52d328e13d363c283c90c231bfb1213e39df1d199ea3b4",
    "sourceSHA256": "738af3491750da46dd000f4996eb268e90866c9b3a2301c14b450b388d914c61",
    "archive": "Frontier_Alpine_residents_6.zip",
    "original": "exec-ab425691-5cca-4244-bdec-80d06df1bb71.png",
    "profile": [
      "broker",
      "young",
      "star ears",
      "alpine"
    ],
    "width": 100,
    "feet": [
      [
        44.1406,
        89.0625
      ],
      [
        55.6641,
        89.0625
      ],
      [
        44.7266,
        89.0625
      ],
      [
        55.8594,
        89.0625
      ]
    ]
  },
  {
    "id": "[\"bellreach\",0,-1]/smith",
    "role": "smith",
    "origin": "alpine",
    "file": "alpine-resident-smith-v1",
    "sha256": "51e1f27275295075b4446e5a5dab0c9d7f78baf357f62883fcf063e8bc136625",
    "sourceSHA256": "1be88c2c4cd3e0189ee47da3c15c6c6c2c0a044347b538d07d3ca5f4b035fb09",
    "archive": "Frontier_Alpine_residents_6.zip",
    "original": "exec-ab72e481-f572-47ce-9c9b-08c08eec6766.png",
    "profile": [
      "smith",
      "adult",
      "star ears",
      "alpine"
    ],
    "width": 100,
    "feet": [
      [
        42.3828,
        89.0625
      ],
      [
        57.4219,
        89.0625
      ],
      [
        41.0156,
        89.0625
      ],
      [
        58.3984,
        89.0625
      ]
    ]
  },
  {
    "id": "[\"bellreach\",0,-1]/keeper",
    "role": "keeper",
    "origin": "alpine",
    "file": "alpine-resident-keeper-v1",
    "sha256": "804d84c6288fcfdb55b4fc10c60320e4896ba2a23e6382a0430ea9cabcfdbdbe",
    "sourceSHA256": "6f04fb4677486a0145f5b9af103aace68347f804c04bf69f00ac4316a8b59849",
    "archive": "Frontier_Alpine_residents_6.zip",
    "original": "exec-f582fd45-e24d-46c8-a4c7-b142342cf69b.png",
    "profile": [
      "keeper",
      "adult",
      "lantern horns",
      "alpine"
    ],
    "width": 100,
    "feet": [
      [
        43.3594,
        89.0625
      ],
      [
        57.0313,
        89.0625
      ],
      [
        45.1172,
        89.0625
      ],
      [
        54.1016,
        89.0625
      ]
    ]
  },
  {
    "id": "[\"bellreach\",0,-1]/reader",
    "role": "reader",
    "origin": "alpine",
    "file": "alpine-resident-reader-v1",
    "sha256": "edc89b50130aa95bb1894308a82adf847c22f021ca46bcc0ed8e96ac26fd8b33",
    "sourceSHA256": "d66ee8ea55d3009843663b21c9b1120cdada1acf333b1fa06b4cbb341cbf3d02",
    "archive": "Frontier_Alpine_residents_6.zip",
    "original": "exec-9609173a-dfae-43ef-8014-892f419a2024.png",
    "profile": [
      "reader",
      "young",
      "lantern horns",
      "alpine"
    ],
    "width": 100,
    "feet": [
      [
        46.2891,
        89.0625
      ],
      [
        54.1016,
        89.0625
      ],
      [
        45.3125,
        89.0625
      ],
      [
        54.4922,
        89.0625
      ]
    ]
  },
  {
    "id": "[\"bellreach\",0,-1]/grower",
    "role": "grower",
    "origin": "alpine",
    "file": "alpine-resident-grower-v1",
    "sha256": "789f6f23386316c484f14ed9b9a1bea1910ba3049d1e3e263ace852f81359495",
    "sourceSHA256": "edacd7988628cf6cf0286a25fab4c578741b36ff917141cbac6936b400de108e",
    "archive": "Frontier_Alpine_residents_6.zip",
    "original": "exec-4058d135-3054-41a6-813e-b79831cc1968.png",
    "profile": [
      "grower",
      "young",
      "star ears",
      "alpine"
    ],
    "width": 100,
    "feet": [
      [
        46.0938,
        89.0625
      ],
      [
        53.7109,
        89.0625
      ],
      [
        41.7969,
        89.0625
      ],
      [
        57.4219,
        89.0625
      ]
    ]
  },
  {
    "id": "[\"bellreach\",0,1]/host",
    "role": "host",
    "origin": "ember",
    "file": "ember-resident-host-v1",
    "sha256": "c2d7f27e2957787e897cf00c0de0b52159d4ff7f9c04e7df15581a0dd1a79d48",
    "sourceSHA256": "1dba67405e508ac1133cebba74a7880eab8373daec24e861b40ead10ec34e0d4",
    "archive": "Frontier_Ember_residents_6.zip",
    "original": "exec-2e9ccf29-7d1e-49df-bb9c-1237327b9b9c.png",
    "profile": [
      "host",
      "adult",
      "human",
      "ember"
    ],
    "width": 100,
    "feet": [
      [
        43.3594,
        89.0625
      ],
      [
        56.6406,
        89.0625
      ],
      [
        41.9922,
        89.0625
      ],
      [
        58.0078,
        89.0625
      ]
    ]
  },
  {
    "id": "[\"bellreach\",0,1]/broker",
    "role": "broker",
    "origin": "ember",
    "file": "ember-resident-broker-v1",
    "sha256": "7a7c620ce902fe0c9cde37c2f2b52207ecb9922cb81673d109de256b07fc7f6d",
    "sourceSHA256": "6f696370bce7271a5a3e1dfc73b3e9808c88d85a623aea9a6241c42ae0e21df4",
    "archive": "Frontier_Ember_residents_6.zip",
    "original": "exec-27a931b3-3d1a-43d9-bb2b-08bd273d4af8.png",
    "profile": [
      "broker",
      "adult",
      "human",
      "ember"
    ],
    "width": 100,
    "feet": [
      [
        47.6563,
        89.0625
      ],
      [
        54.8828,
        89.0625
      ],
      [
        42.1875,
        89.0625
      ],
      [
        57.8125,
        89.0625
      ]
    ]
  },
  {
    "id": "[\"bellreach\",0,1]/smith",
    "role": "smith",
    "origin": "ember",
    "file": "ember-resident-smith-v1",
    "sha256": "e7a5026ba05bc2a5b3e655f5ac5983179c9ddf91d1fd05f40711c5d394494281",
    "sourceSHA256": "dc9800be7c0213d63813ea62d06477b1514a5ff3fd20e4bb9f764799a11fbfeb",
    "archive": "Frontier_Ember_residents_6.zip",
    "original": "exec-49d4d1fc-9388-4d4b-bb0f-930aa41e308a.png",
    "profile": [
      "smith",
      "adult",
      "human",
      "ember"
    ],
    "width": 100,
    "feet": [
      [
        41.9922,
        89.0625
      ],
      [
        58.3984,
        89.0625
      ],
      [
        43.5547,
        89.0625
      ],
      [
        56.25,
        89.0625
      ]
    ]
  },
  {
    "id": "[\"bellreach\",0,1]/keeper",
    "role": "keeper",
    "origin": "ember",
    "file": "ember-resident-keeper-v1",
    "sha256": "71c14432a5ece5fc7c619238909075bb157b5a5f8ff8d751834703aba6a23241",
    "sourceSHA256": "56cedc174e82a2d7f2ef2204cd88e3e5ae420961d242195026a9cea89ecc3b2f",
    "archive": "Frontier_Ember_residents_6.zip",
    "original": "exec-09933ed8-0713-448c-9d29-c6a0739653ac.png",
    "profile": [
      "keeper",
      "adult",
      "lantern horns",
      "ember"
    ],
    "width": 100,
    "feet": [
      [
        42.9688,
        89.0625
      ],
      [
        57.2266,
        89.0625
      ],
      [
        44.3359,
        89.0625
      ],
      [
        55.4688,
        89.0625
      ]
    ]
  },
  {
    "id": "[\"bellreach\",0,1]/reader",
    "role": "reader",
    "origin": "ember",
    "file": "ember-resident-reader-v1",
    "sha256": "21dfd136143b0432449996de62719f7f952605e791604e36be6e212b99142f20",
    "sourceSHA256": "5524f6f442a008987ac4977a1ba23ccd9afa112de5042879cf0f6deb3f7bb371",
    "archive": "Frontier_Ember_residents_6.zip",
    "original": "exec-0cc5d03d-d608-4e01-af88-1a704ac02d7b.png",
    "profile": [
      "reader",
      "elder",
      "human",
      "ember"
    ],
    "width": 100,
    "feet": [
      [
        44.7266,
        89.0625
      ],
      [
        55.8594,
        89.0625
      ],
      [
        43.75,
        89.0625
      ],
      [
        53.9063,
        89.0625
      ]
    ]
  },
  {
    "id": "[\"bellreach\",0,1]/grower",
    "role": "grower",
    "origin": "ember",
    "file": "ember-resident-grower-v1",
    "sha256": "88994583936d7772206822b3f508dd9ec0d3eda01e4d8c9e30fe5710108f33aa",
    "sourceSHA256": "375a939358ef4c5057b1036d3facf1fb0519889d0a57bd5cc94725ab42383c22",
    "archive": "Frontier_Ember_residents_6.zip",
    "original": "exec-7281dd39-8842-491d-b5f7-14834fd9935b.png",
    "profile": [
      "grower",
      "young",
      "star ears",
      "ember"
    ],
    "width": 100,
    "feet": [
      [
        44.7266,
        89.0625
      ],
      [
        55.0781,
        89.0625
      ],
      [
        41.9922,
        89.0625
      ],
      [
        57.6172,
        89.0625
      ]
    ]
  },
  {
    "id": "[\"bellreach\",1,-1]/host",
    "role": "host",
    "origin": "sky",
    "file": "sky-resident-host-v1",
    "sha256": "08855b3a300fff03eab2dbed81e304df4979ce121511f114a44f1cecd66a15c0",
    "sourceSHA256": "e39b951bc47e5afebc3964a724065091a5349483d5c6a24478938362897fbe0e",
    "archive": "Frontier_Sky_residents_6.zip",
    "original": "exec-f7d9ac8b-0659-4742-870e-599df0b78112.png",
    "profile": [
      "host",
      "elder",
      "star ears",
      "sky"
    ],
    "width": 100,
    "feet": [
      [
        42.1875,
        89.0625
      ],
      [
        57.6172,
        89.0625
      ],
      [
        44.3359,
        89.0625
      ],
      [
        55.6641,
        89.0625
      ]
    ]
  },
  {
    "id": "[\"bellreach\",1,-1]/broker",
    "role": "broker",
    "origin": "sky",
    "file": "sky-resident-broker-v1",
    "sha256": "8c807b8c2708a1acd0aa88f8c5db279b1979f45a202d5cd397cbcc597e6f58b1",
    "sourceSHA256": "1d4e9f8b4dc9ccefbee568ac733029cb32404c938cab58426bb928b264002fd9",
    "archive": "Frontier_Sky_residents_6.zip",
    "original": "exec-948a9195-34a8-4da9-a7df-b86706a3687d.png",
    "profile": [
      "broker",
      "adult",
      "star ears",
      "sky"
    ],
    "width": 100,
    "feet": [
      [
        46.0938,
        89.0625
      ],
      [
        54.1016,
        89.0625
      ],
      [
        41.2109,
        89.0625
      ],
      [
        58.2031,
        89.0625
      ]
    ]
  },
  {
    "id": "[\"bellreach\",1,-1]/smith",
    "role": "smith",
    "origin": "sky",
    "file": "sky-resident-smith-v1",
    "sha256": "e97acb55224f0b69311ab457f68edef3f08a56019c744b5a76a67bfa23f06bcd",
    "sourceSHA256": "d7bf4cb08295e315bcccf783c00b6382fa805e30ed1d808c0cfcea41852b5914",
    "archive": "Frontier_Sky_residents_6.zip",
    "original": "exec-89a4a1a4-b5fb-4a10-aafa-fa1621889701.png",
    "profile": [
      "smith",
      "adult",
      "lantern horns",
      "sky"
    ],
    "width": 100,
    "feet": [
      [
        41.2109,
        89.0625
      ],
      [
        57.6172,
        89.0625
      ],
      [
        40.8203,
        89.0625
      ],
      [
        57.8125,
        89.0625
      ]
    ]
  },
  {
    "id": "[\"bellreach\",1,-1]/keeper",
    "role": "keeper",
    "origin": "sky",
    "file": "sky-resident-keeper-v1",
    "sha256": "d81611929e7f6441cd5a46b8924fc500cd35093e954a944fb0d58e833af71c27",
    "sourceSHA256": "9bc488bc86d038c27c1bbc467f1a9123bf7a2a982e89bba96e8bb3340834f06e",
    "archive": "Frontier_Sky_residents_6.zip",
    "original": "exec-cb4d39c5-19ae-40e2-9b8b-052c1100add9.png",
    "profile": [
      "keeper",
      "young",
      "star ears",
      "sky"
    ],
    "width": 100,
    "feet": [
      [
        47.6563,
        89.0625
      ],
      [
        51.5625,
        89.0625
      ],
      [
        41.2109,
        89.0625
      ],
      [
        57.8125,
        89.0625
      ]
    ]
  },
  {
    "id": "[\"bellreach\",1,-1]/reader",
    "role": "reader",
    "origin": "sky",
    "file": "sky-resident-reader-v1",
    "sha256": "273c6dcae9416754ceb891efcaa0b1c651ac57e245019a1a580df2e94af2dd07",
    "sourceSHA256": "67369f379a2e9e0c3f05fc0ad30db8a72c3c1e36a711d0aac1797913bfd10291",
    "archive": "Frontier_Sky_residents_6.zip",
    "original": "exec-029b7277-1d99-4667-ad2a-8ac3ade9c6c6.png",
    "profile": [
      "reader",
      "young",
      "lantern horns",
      "sky"
    ],
    "width": 100,
    "feet": [
      [
        46.0938,
        89.0625
      ],
      [
        53.5156,
        89.0625
      ],
      [
        45.7031,
        89.0625
      ],
      [
        54.2969,
        89.0625
      ]
    ]
  },
  {
    "id": "[\"bellreach\",1,-1]/grower",
    "role": "grower",
    "origin": "sky",
    "file": "sky-resident-grower-v1",
    "sha256": "b8209c8b109cff50d26ada073636931b4e9d84c113b15dd1274f1d29a592ae8e",
    "sourceSHA256": "1b2de33e693c146abfabfadb9ed7a7f9403ce418a217e721e741733920fb352f",
    "archive": "Frontier_Sky_residents_6.zip",
    "original": "exec-287c0b2b-b48f-4d03-9640-9c125a23fa70.png",
    "profile": [
      "grower",
      "elder",
      "star ears",
      "sky"
    ],
    "width": 100,
    "feet": [
      [
        48.8281,
        89.0625
      ],
      [
        51.5625,
        89.0625
      ],
      [
        42.9688,
        89.0625
      ],
      [
        55.0781,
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
