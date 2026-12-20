
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdir} from 'node:fs/promises';
import {chromium} from 'playwright';

const pages='https://yiictsc.github.io/math-rogue/';
const alias='https://learning-rogue.yishigeict.chatgpt.site/';
const output='/tmp/pocket-thirty-four-live';
const game='[data-mini-game-id="AFTER_SCHOOL_RUSH"]';
const saved='learning-rogue:licensed-pocket-wave:v1';
const recent='learning_rogue_recent_mini_game_v1';
const rows=[["roof/hopper-spire-pilot","action","Hopper","OBONO"],["gym/pocket-breakout-v","action","Breakout-V","boochow"],["lab/pocket-hollow-seeker","explore","Hollow Seeker","OBONO"],["roof/pocket-flappy-ball","action","Flappy Ball","Chris Martinez / Scott Allen"],["lab/pocket-waterline","puzzle","Waternet","Willems Davy"],["yard/pocket-pawn-path","puzzle","Pawn Path","Fran J. Alvarez"],["yard/pocket-cloudgarden","care","Toyokumono","OBONO"],["roof/pocket-rooftop-rescue","action","Rooftop Rescue","Bert van’t Veer"],["yard/pocket-maze-rider","explore","Maze Rider","FreezingSnail"],["lab/pocket-joinery","puzzle","Chie Magari Ita","OBONO"],["lab/pocket-light-greenhouse","puzzle","Laser Maze","Frank van de Ven"],["roof/pocket-starcross","puzzle","PiCross","Press Play On Tape"],["yard/pocket-research-rally","race","ArduRacer","Tony Mamacos"],["lab/pocket-montana","puzzle","Montana","Frank van de Ven"],["yard/pocket-pocketchi","care","Pocketchi","Fran J. Alvarez"],["gym/pocket-ardu-skiing","sports","Ardu Skiing","Frank van de Ven"],["lab/pocket-logix","puzzle","Logix","Filmote"],["lab/pocket-knight-move","puzzle","Knight Move","OBONO"],["gym/pocket-reverse-mermaid-hockey","sports","Reverse Mermaid Hockey","TEAM a.r.g."],["lab/pocket-ring-puzzle","puzzle","Ring Puzzle","Skuratovich Sergey"],["lab/pocket-santa-packer","puzzle","Santa's Happy Little Packer","Erwin Ried"],["lab/pocket-floor-fall","puzzle","Floor Fall","Pharap"],["roof/pocket-stellar-impact","action","Stellar Impact","Athene Allen"],["yard/pocket-incher","explore","Incher","Dial (DLeinHellios)"],["lab/pocket-go-home-specimen-lab","puzzle","Go Home","Frank van de Ven"],["lab/pocket-tiles-mosaic","puzzle","Tiles","Frank van de Ven"],["lab/pocket-star-peg-solitaire","puzzle","Peg Solitaire","Frank van de Ven"],["yard/pocket-dazzle-glasswind","action","Dazzle Dash","Peter Brown"],["roof/pocket-jump-boy-2","action","Jump Boy 2","t-iwasaki"],["yard/pocket-tackle-box","care","Tackle Box","Matt Greer"],["lab/pocket-undertow-beacon","puzzle","Undertow","bitb4nger"],["yard/pocket-lagunita-lakeshore","care","Lagunita","Renato Grottesi / Guus Sliepen"],["yard/pocket-octet-night","care","Octet Night","Fran J. Alvarez"],["lab/pocket-ardudemon-starvault","explore","ArduDemon","Sublinear"]];
const groups=[{"core":"arcade/hopper-pilot/core.wasm","required":true,"notices":["arcade/hopper-pilot/COPYING.txt","arcade/hopper-pilot/SOURCE.txt","arcade/hopper-pilot/BUILD.txt"]},{"core":"arcade/hollow-pilot/core.wasm","required":true,"notices":["arcade/hollow-pilot/COPYING.txt","arcade/hollow-pilot/SOURCE.txt","arcade/hollow-pilot/BUILD.txt"]},{"core":"arcade/breakout-v/core.wasm","required":true,"notices":["licenses/boochow-breakout-v-MIT.txt","arcade/breakout-v/BUILD.txt"]},{"core":"arcade/flappy-ball/core.wasm","required":true,"notices":["licenses/martinez-allen-flappy-ball-BSD-3-Clause.txt","arcade/flappy-ball/BUILD.txt"]},{"core":"arcade/pawn-path/core.wasm","required":true,"notices":["licenses/fran-alvarez-pawn-path-BSD-3-Clause.txt","arcade/pawn-path/BUILD.txt"]},{"core":"arcade/waterline-pilot/core.wasm","required":true,"notices":["arcade/waterline-pilot/COPYING.txt","arcade/waterline-pilot/SOURCE.txt","arcade/waterline-pilot/BUILD.txt"]},{"core":"arcade/cloudgarden-pilot/core.wasm","required":true,"notices":["arcade/cloudgarden-pilot/COPYING.txt","arcade/cloudgarden-pilot/SOURCE.txt","arcade/cloudgarden-pilot/BUILD.txt"]},{"core":"arcade/rooftop-rescue/core.wasm","required":true,"notices":["licenses/bert-veer-rooftop-rescue-MIT.txt","arcade/rooftop-rescue/SOURCE.txt"]},{"core":"arcade/maze-rider/core.wasm","required":true,"notices":["licenses/freezingsnail-maze-rider-MIT.txt","arcade/maze-rider/BUILD.txt","arcade/maze-rider/SOURCE.txt"]},{"core":"arcade/joinery-pilot/core.wasm","required":true,"notices":["arcade/joinery-pilot/COPYING.txt","arcade/joinery-pilot/SOURCE.txt","arcade/joinery-pilot/BUILD.txt"]},{"core":"arcade/laser-maze/core.wasm","required":true,"notices":["licenses/frank-van-de-ven-laser-maze-MIT.txt","arcade/laser-maze/SOURCE.txt","arcade/laser-maze/BUILD.txt"]},{"core":"arcade/starcross-pilot/core.wasm","required":true,"notices":["arcade/starcross-pilot/COPYING.txt","arcade/starcross-pilot/SOURCE.txt","arcade/starcross-pilot/BUILD.txt"]},{"core":"arcade/ardu-racer/core.wasm","required":true,"notices":["licenses/tony-mamacos-ardu-racer-MIT.txt","arcade/ardu-racer/SOURCE.txt","arcade/ardu-racer/BUILD.txt"]},{"core":"arcade/montana/core.wasm","required":true,"notices":["licenses/frank-van-de-ven-montana-MIT.txt","arcade/montana/SOURCE.txt","arcade/montana/BUILD.txt"]},{"core":"arcade/pocketchi-pilot/core.wasm","required":true,"notices":["arcade/pocketchi-pilot/COPYING.txt","arcade/pocketchi-pilot/SOURCE.txt","arcade/pocketchi-pilot/BUILD.txt"]},{"core":"arcade/ardu-skiing/core.wasm","required":true,"notices":["licenses/frank-van-de-ven-ardu-skiing-MIT.txt","arcade/ardu-skiing/SOURCE.txt","arcade/ardu-skiing/BUILD.txt"]},{"core":"arcade/logix-pilot/core.wasm","required":true,"notices":["arcade/logix-pilot/COPYING.txt","arcade/logix-pilot/SOURCE.txt","arcade/logix-pilot/BUILD.txt"]},{"core":"arcade/knight-move-pilot/core.wasm","required":true,"notices":["arcade/knight-move-pilot/COPYING.txt","arcade/knight-move-pilot/SOURCE.txt","arcade/knight-move-pilot/BUILD.txt"]},{"core":"arcade/reverse-mermaid-hockey/core.wasm","required":true,"notices":["arcade/reverse-mermaid-hockey/COPYING.txt","arcade/reverse-mermaid-hockey/SOURCE.txt","arcade/reverse-mermaid-hockey/BUILD.txt"]},{"core":"arcade/ring-puzzle-pilot/core.wasm","required":true,"notices":["arcade/ring-puzzle-pilot/COPYING.txt","arcade/ring-puzzle-pilot/SOURCE.txt","arcade/ring-puzzle-pilot/BUILD.txt"]},{"core":"arcade/santas-happy-little-packer/core.wasm","required":true,"notices":["arcade/santas-happy-little-packer/COPYING.txt","arcade/santas-happy-little-packer/SOURCE.txt","arcade/santas-happy-little-packer/BUILD.txt"]},{"core":"arcade/floor-fall-pilot/core.wasm","required":true,"notices":["arcade/floor-fall-pilot/LICENSE.txt","arcade/floor-fall-pilot/SOURCE.txt","arcade/floor-fall-pilot/BUILD.txt"]},{"core":"arcade/incher/core.wasm","required":true,"notices":["arcade/incher/COPYING.txt","arcade/incher/SOURCE.txt","arcade/incher/BUILD.txt"]},{"core":"arcade/stellar-impact/core.wasm","required":true,"notices":["arcade/stellar-impact/COPYING.txt","arcade/stellar-impact/SOURCE.txt","arcade/stellar-impact/BUILD.txt"]},{"core":"arcade/ardudemon-starvault/core.wasm","required":true,"notices":["arcade/ardudemon-starvault/COPYING.txt","arcade/ardudemon-starvault/SOURCE.txt","arcade/ardudemon-starvault/BUILD.txt"]},{"core":"arcade/octet-night-pilot/core.wasm","required":true,"notices":["arcade/octet-night-pilot/COPYING.txt","arcade/octet-night-pilot/SOURCE.txt","arcade/octet-night-pilot/BUILD.txt"]},{"core":"arcade/lagunita-lakeshore/core.wasm","required":true,"notices":["arcade/lagunita-lakeshore/COPYING.txt","arcade/lagunita-lakeshore/SOURCE.txt","arcade/lagunita-lakeshore/BUILD.txt"]},{"core":"arcade/undertow-beacon/core.wasm","required":true,"notices":["arcade/undertow-beacon/COPYING.txt","arcade/undertow-beacon/SOURCE.txt","arcade/undertow-beacon/BUILD.txt"]},{"core":"arcade/tackle-box-pilot/core.wasm","required":true,"notices":["arcade/tackle-box-pilot/COPYING.txt","arcade/tackle-box-pilot/SOURCE.txt","arcade/tackle-box-pilot/BUILD.txt"]},{"core":"arcade/jump-boy-2/core.wasm","required":true,"notices":["arcade/jump-boy-2/COPYING.txt","arcade/jump-boy-2/SOURCE.txt","arcade/jump-boy-2/BUILD.txt"]},{"core":"arcade/dazzle-glasswind/core.wasm","required":true,"notices":["arcade/dazzle-glasswind/COPYING.txt","arcade/dazzle-glasswind/SOURCE.txt","arcade/dazzle-glasswind/BUILD.txt"]},{"core":"arcade/star-peg-solitaire/core.wasm","required":true,"notices":["arcade/star-peg-solitaire/COPYING.txt","arcade/star-peg-solitaire/SOURCE.txt","arcade/star-peg-solitaire/BUILD.txt"]},{"core":"arcade/tiles-mosaic/core.wasm","required":true,"notices":["arcade/tiles-mosaic/COPYING.txt","arcade/tiles-mosaic/SOURCE.txt","arcade/tiles-mosaic/BUILD.txt"]},{"core":"arcade/go-home-specimen-lab/core.wasm","required":true,"notices":["arcade/go-home-specimen-lab/COPYING.txt","arcade/go-home-specimen-lab/SOURCE.txt","arcade/go-home-specimen-lab/BUILD.txt"]}];
const manifest={"arcade/hopper-pilot/core.wasm":"5a251e48f59e64018a3ac238acd970b6eb3c2df0","arcade/hopper-pilot/COPYING.txt":"3657729a686db9f9184055fb51b78417672e3849","arcade/hopper-pilot/SOURCE.txt":"58ebbd0d797ac21b4653298ee869fe6571110e37","arcade/hopper-pilot/BUILD.txt":"4df48b3a5c443e85d8781c7eb5f08dda24fca0d2","arcade/hollow-pilot/core.wasm":"48cfae1cbfb60401be75f333b4403dae7460fc20","arcade/hollow-pilot/COPYING.txt":"3657729a686db9f9184055fb51b78417672e3849","arcade/hollow-pilot/SOURCE.txt":"568e349b68242de7dd17d2831024f9a8dd80742c","arcade/hollow-pilot/BUILD.txt":"df18e62db9deef1a678f856baf53e7f043965b84","arcade/breakout-v/core.wasm":"452b31bf35f338796eb50be3e9bdfb8b0c1a0fd0","licenses/boochow-breakout-v-MIT.txt":"9ee3f675b13b913182c06459134b605d9d81bee2","arcade/breakout-v/BUILD.txt":"fe6857eb1adb9bc3fe71927bfa886ed6dc54f9f0","arcade/flappy-ball/core.wasm":"c210872773f9b3de0e4d2bc71d50ff83f02bd643","licenses/martinez-allen-flappy-ball-BSD-3-Clause.txt":"be1670d311cd7a1811c4c41a9e8998d928879690","arcade/flappy-ball/BUILD.txt":"f2b4dbe2380f36358442996327c12b2a8e806004","arcade/pawn-path/core.wasm":"7a3d53a69750d5b763b2faca4c67abfaf143bdb2","licenses/fran-alvarez-pawn-path-BSD-3-Clause.txt":"6a38b50ab4552acb5aaefeec9680edf63d074652","arcade/pawn-path/BUILD.txt":"eb5f8516b0ad9fd638ac24fb6f8d529813111611","arcade/waterline-pilot/core.wasm":"b02a4d19c3ac71227bd92164ee12697143476525","arcade/waterline-pilot/COPYING.txt":"da8ede189b5fe253e55a6262f8fc9ec92b611172","arcade/waterline-pilot/SOURCE.txt":"b4e9ea81e429e33a113981f2e2d566cdf15f3d3b","arcade/waterline-pilot/BUILD.txt":"eb71e8738f0dee4fbd89e9df2250c135c7ec68ff","arcade/cloudgarden-pilot/core.wasm":"b19a67254bfb0a546d7ebebaf17fd3f5fe2b8393","arcade/cloudgarden-pilot/COPYING.txt":"3657729a686db9f9184055fb51b78417672e3849","arcade/cloudgarden-pilot/SOURCE.txt":"a9b115014b133af51682ea6671d3042b06c61a01","arcade/cloudgarden-pilot/BUILD.txt":"d7abeeed6bd82602a1d7800264d8cb9da3f90d30","arcade/rooftop-rescue/core.wasm":"7165ce257089941e90b10fb110e537e6c73b45cc","licenses/bert-veer-rooftop-rescue-MIT.txt":"132a19e04fe8a96798aa9c06ea520f633be7d072","arcade/rooftop-rescue/SOURCE.txt":"19ed67eb3df6932f3ff7baf16803d12c491dab14","arcade/maze-rider/core.wasm":"8f955fc0f7a4d045551cfa5e163b2aa77c0e4c90","licenses/freezingsnail-maze-rider-MIT.txt":"7af9c95f2fcaec9a5470bf01774a29c5736dae66","arcade/maze-rider/BUILD.txt":"ecf2f8ef88a31d05c1444b90ab5cf4c1f118031d","arcade/maze-rider/SOURCE.txt":"9c33d32c86d11ff3bff09721997048f375996867","arcade/joinery-pilot/core.wasm":"29b115e506ea717f95e09bd54da8f76970abac25","arcade/joinery-pilot/COPYING.txt":"3657729a686db9f9184055fb51b78417672e3849","arcade/joinery-pilot/SOURCE.txt":"b340e2ae620ea416340db34f00fdfccbaca90f5d","arcade/joinery-pilot/BUILD.txt":"56ee480d74c94c013abd9c60fa5ddb0e8b6b29fe","arcade/laser-maze/core.wasm":"51d40033426718726e30f9febf6f6c80ce0e22ee","licenses/frank-van-de-ven-laser-maze-MIT.txt":"9887401fa858ccb8e9ca484ad8e4f27b79cba514","arcade/laser-maze/SOURCE.txt":"58be6a00d67c1c7174fa919a1f7ca95faefa6767","arcade/laser-maze/BUILD.txt":"34fc9ca7e7f6e71ff34de2f69894c357edde1a51","arcade/starcross-pilot/core.wasm":"0a1278923eeae4faa3fe3ec2b38d000365a11535","arcade/starcross-pilot/COPYING.txt":"71571dcf6371c49b06accff8f5e30c90a2d8c2c4","arcade/starcross-pilot/SOURCE.txt":"4ae0633a72ec89937b50cb61e6ac4b9d105bedb6","arcade/starcross-pilot/BUILD.txt":"b35d55f5eb72283873f4c47c9a6e360b71076362","arcade/ardu-racer/core.wasm":"c726ecce43382a9f9b379c01bb56488bdeb29f73","licenses/tony-mamacos-ardu-racer-MIT.txt":"1c18c132ce693514a17f3231e6c341beb52cee55","arcade/ardu-racer/SOURCE.txt":"940f6639114edc01f8e1728709c8f366c43f0ec3","arcade/ardu-racer/BUILD.txt":"15cef926ba74fbbfe62cdf3a7371e06d455df09e","arcade/montana/core.wasm":"d9a8d6ed9984d840f34210f4b172ef29eb9a7bae","licenses/frank-van-de-ven-montana-MIT.txt":"5fb80ca3f22bb69e8b17b06a1fd6813e170768bb","arcade/montana/SOURCE.txt":"e2527899d583a4aa94a32341edb0b8099b7bce18","arcade/montana/BUILD.txt":"1b02c2f75273b342e22be8302fd927726f547918","arcade/pocketchi-pilot/core.wasm":"9a4d9635070c01abb466abb81924c494a7ad8f2d","arcade/pocketchi-pilot/COPYING.txt":"5886fdb7d5303e18dd1da2fc6c64249dabf034b8","arcade/pocketchi-pilot/SOURCE.txt":"3233dc14999ba20831fe5a22641f892b75b1ff2c","arcade/pocketchi-pilot/BUILD.txt":"80b9da5b69dadadb5720cb719697b3e170ae31e7","arcade/ardu-skiing/core.wasm":"b5bcb9877211231742cc0c21cbafa0d674469f2b","licenses/frank-van-de-ven-ardu-skiing-MIT.txt":"5fb80ca3f22bb69e8b17b06a1fd6813e170768bb","arcade/ardu-skiing/SOURCE.txt":"94a43ea799231a96c385485272e36627523172e7","arcade/ardu-skiing/BUILD.txt":"c85387c6c54143dd359d49733dcd9851d14620f8","arcade/logix-pilot/core.wasm":"f2f8c7c6f0835b18f9d3ed77936d1d9c64c57ba7","arcade/logix-pilot/COPYING.txt":"e1977321f267b3b651e3f56a61c38ba3bb90f609","arcade/logix-pilot/SOURCE.txt":"e2101caf7234c499f3dc1f2924243855cea83715","arcade/logix-pilot/BUILD.txt":"462012b980a52952bd249778ad3be6e74639616a","arcade/knight-move-pilot/core.wasm":"52762cee90e044b45960894a584ce49d53d8727c","arcade/knight-move-pilot/COPYING.txt":"3657729a686db9f9184055fb51b78417672e3849","arcade/knight-move-pilot/SOURCE.txt":"896c6fbeb593cf01aa8212db0c23d687fd15e242","arcade/knight-move-pilot/BUILD.txt":"ec8c070cab8029a7ee91682058eb4e3622837670","arcade/reverse-mermaid-hockey/core.wasm":"6e9591218891cdf5f51c55c3f6e3389d74d6dfed","arcade/reverse-mermaid-hockey/COPYING.txt":"552626b3f708381770aa99ec85a47f118791cdbc","arcade/reverse-mermaid-hockey/SOURCE.txt":"a6b39429b436ea472da48f25b485568bba5b408c","arcade/reverse-mermaid-hockey/BUILD.txt":"2418f68419f3867dce85af9351981446dd10f34c","arcade/ring-puzzle-pilot/core.wasm":"9f9f829e0b892d95cc30e4d1a978e6a9e5ad3444","arcade/ring-puzzle-pilot/COPYING.txt":"6d7836a7bae1eb5e33311ec98cca9eceba3b3d61","arcade/ring-puzzle-pilot/SOURCE.txt":"e3808cf64fb43dadcc44dc3ab2c7889c7232c3da","arcade/ring-puzzle-pilot/BUILD.txt":"2aef7221795b0fd4b84c7c8b600639952c4ba5bb","arcade/santas-happy-little-packer/core.wasm":"a99d9b01370903e5376707a39f4cbbe17224bd69","arcade/santas-happy-little-packer/COPYING.txt":"a4948a71c62205e0c71c04df90a956c19b4cbe72","arcade/santas-happy-little-packer/SOURCE.txt":"a12593f546b50dd3adfa170e21e08ee1aea3791c","arcade/santas-happy-little-packer/BUILD.txt":"d2d32fa7b82fe46d7ba64ccd66edc54e9e6d2701","arcade/floor-fall-pilot/core.wasm":"eb0117f84158a70a18b3254d1b33de2dbfa2db34","arcade/floor-fall-pilot/LICENSE.txt":"261eeb9e9f8b2b4b0d119366dda99c6fd7d35c64","arcade/floor-fall-pilot/SOURCE.txt":"1cb3b0ee6cd728936733a087cc3bb222eb70f077","arcade/floor-fall-pilot/BUILD.txt":"d10c302f6f0f4b9a2b1b774570e87df1eda29a35","arcade/incher/core.wasm":"cc12babfc7f406f8ddd38d2ae789dbc23e38e555","arcade/incher/COPYING.txt":"a99d5828623483af71291f8169c71b3e5f4f0ec5","arcade/incher/SOURCE.txt":"f0e6bb7867cb37aabe6c7f97d6f5ab0bd8612a0b","arcade/incher/BUILD.txt":"81465a53c5fc91ac8c6bf32d7c87bbd446ec28a6","arcade/stellar-impact/core.wasm":"85c17d4d27f8d68c9bb8dea9c261f89f1ca6bbca","arcade/stellar-impact/COPYING.txt":"cd5d45d14572a6d97ff74b580384ddb860a91f2b","arcade/stellar-impact/SOURCE.txt":"2682b58fe099c2115948f06d3bf55e04992f21bf","arcade/stellar-impact/BUILD.txt":"7dd79a2dcfad9585c37e6641db82456cbc3a2dc9","arcade/ardudemon-starvault/core.wasm":"1265140ad991efcc09b18d997023bbd8b4a93308","arcade/ardudemon-starvault/COPYING.txt":"d9ded25aee5ad2cef1bb5425ccf72e899ca457cb","arcade/ardudemon-starvault/SOURCE.txt":"0e117e5a44981a4f5413f8f03ca19e474748403d","arcade/ardudemon-starvault/BUILD.txt":"ed8314de86b2ba3f3dcbbdecb1dcee0c089d8e5a","arcade/octet-night-pilot/core.wasm":"eba3c006672bb44fc21b4057064a88add3e6ae95","arcade/octet-night-pilot/COPYING.txt":"6a38b50ab4552acb5aaefeec9680edf63d074652","arcade/octet-night-pilot/SOURCE.txt":"5077fe05ed198cfab4a77258a7e8c627f3728ae7","arcade/octet-night-pilot/BUILD.txt":"5093ae5216926d3db8394884a503d22e0d08a893","arcade/lagunita-lakeshore/core.wasm":"3a97d97bc2b5233351ee120969bc9bc568592bba","arcade/lagunita-lakeshore/COPYING.txt":"c16405b237b7e698e78302764f9bd5f4e6016b7b","arcade/lagunita-lakeshore/SOURCE.txt":"c4a9836798b11dbf10232410cec0f58690f3803b","arcade/lagunita-lakeshore/BUILD.txt":"15fed865a32a1db8238d4d180ff3383416b30dcb","arcade/undertow-beacon/core.wasm":"5f849f7137d58f88119a9ca83c168acb505797aa","arcade/undertow-beacon/COPYING.txt":"9d3331ac5f60ceb7155043ede5da27cd9099bd22","arcade/undertow-beacon/SOURCE.txt":"74580dea092741d7f1fcfd83749704e0bd494924","arcade/undertow-beacon/BUILD.txt":"8680437426b8e7c802a2b64b5eb121c1295db462","arcade/tackle-box-pilot/core.wasm":"89fe8e06281f2e8e2182d952bdc11c4e17ab0d11","arcade/tackle-box-pilot/COPYING.txt":"b5d6ac92dd7e809f8b61e6204485568e5e195923","arcade/tackle-box-pilot/SOURCE.txt":"2de739581f7216877c747a40607fb7e742decefa","arcade/tackle-box-pilot/BUILD.txt":"addaef0a4959a036a8231b9b260a91c43991a56d","arcade/jump-boy-2/core.wasm":"ba4df4b5076e594fb36714c3714bf624210b6cab","arcade/jump-boy-2/COPYING.txt":"48fc72b1ba66c00690ad5c53a6f59c8c9460e00a","arcade/jump-boy-2/SOURCE.txt":"a5d2a3c275e264cbf0069bb4975243e94368259e","arcade/jump-boy-2/BUILD.txt":"a280288744701dd3595c4e2417f6c78f5b414e5d","arcade/dazzle-glasswind/core.wasm":"5cb26f712da93818329c493ec61952bc44c01e8a","arcade/dazzle-glasswind/COPYING.txt":"c640fe0f30827d40a13a31f1b4e8e5a1828b91eb","arcade/dazzle-glasswind/SOURCE.txt":"0c0f1d1174bc9ad5683e7707f57cc03cdd871efd","arcade/dazzle-glasswind/BUILD.txt":"067f66a82c92a70709bf4344873bdfb073235872","arcade/star-peg-solitaire/core.wasm":"5fd49fd553b1f3086743bc3f58f4f02e739d4b2d","arcade/star-peg-solitaire/COPYING.txt":"d411c1e28af4f33193a82d4ae3a325a55540c405","arcade/star-peg-solitaire/SOURCE.txt":"4b6d4ea129e15b629167861a2c3a8682a3a0734b","arcade/star-peg-solitaire/BUILD.txt":"ed80dc07423d983412d585d43973b54cd1d816ca","arcade/tiles-mosaic/core.wasm":"7ffab7013bb015b5c26f2d7a84f17627f015f564","arcade/tiles-mosaic/COPYING.txt":"5fb80ca3f22bb69e8b17b06a1fd6813e170768bb","arcade/tiles-mosaic/SOURCE.txt":"021432d9e44de3681d98abdd36d8b223720b37d5","arcade/tiles-mosaic/BUILD.txt":"216b845f9d7241bed8af493529f69caf283eabd9","arcade/go-home-specimen-lab/core.wasm":"29da63952e741b896c10ca90f6b60a799e0713f7","arcade/go-home-specimen-lab/COPYING.txt":"5fb80ca3f22bb69e8b17b06a1fd6813e170768bb","arcade/go-home-specimen-lab/SOURCE.txt":"2dea4b1d3708b050206257027a1c89edcc9c52e3","arcade/go-home-specimen-lab/BUILD.txt":"c9e9d60f89af9b9be012f313f3e180a5c44f62dd"};
const modes=[{"id":"yard/pocket-octet-night","kind":"octet-night","shell":".octet-night-pilot","attr":"data-oc-","control":"data-oc-control","core":"arcade/octet-night-pilot/core.wasm","upstream":"https://github.com/franalvarez21/OctetNight/blob/695be4d739d4765a25bb9e416ab123957b8a6e0d/OctetNight/src/utils/Cycle.h","trial":"[data-oc-embedded]"},{"id":"lab/pocket-ardudemon-starvault","kind":"ardudemon-starvault","shell":".ardudemon-starvault","attr":"data-starvault-","control":"data-starvault-control","core":"arcade/ardudemon-starvault/core.wasm","upstream":"https://github.com/sub1inear/ArduDemon/blob/18f34655d8038e0dafc6ceaaf671db4aa545adbd/src/dungeon.cpp#L65-L95","trial":"[data-starvault-trial=\"1\"]"}];
const W=34,H=24,SEED=62531;
const adj=[[1,-1,0],[2,1,0],[4,0,-1],[8,0,1]];
function walkRoute(tiles,x,y,goalX,goalY){
 const q=[[x,y]],parent=new Map([[x+y*W,null]]),end=goalX+goalY*W;
 for(let i=0;i<q.length;i++){
  const [ax,ay]=q[i],id=ax+ay*W;
  if(id===end)break;
  for(const [key,dx,dy] of adj){
   const bx=ax+dx,by=ay+dy,k=bx+by*W;
   if(bx<0||by<0||bx>=W||by>=H||!tiles[k]||parent.has(k))continue;
   q.push([bx,by]);parent.set(k,[id,key]);
  }
 }
 if(!parent.has(end))return null;
 const keys=[];let p=end;
 while(parent.get(p)){const [last,d]=parent.get(p);keys.push(d);p=last;}
 return keys.reverse();
}


function starvaultDriver({page,host,hold,reach}){
 const attr=n=>host.getAttribute('data-starvault-'+n),v=async key=>Number(await attr(key));
 async function ticks(n){
  const target=(await v('tick'))+n;
  for(let i=0;i<1000;i++){
   if(await attr('phase')!=='0')return;
   const left=target-await v('tick');
   if(left===0)return;
   assert(left>0,'a 30Hz Starvault frame was skipped');
   await page.clock.runFor(left>5?Math.floor((left-3)*1000/30):4);
  }
  throw Error('The Starvault clock stopped');
 }
 async function solve(wins){
  await host.focus();
  await reach(async()=>await attr('scene')==='arena'&&await attr('phase')==='0','loaded playable Starvault');
  const keeper=(await attr('enemies')).split(';')[0].split(':').map(Number);
  let old=0,unhold=async()=>{};
  try{
   for(let i=0;i<180&&await attr('phase')==='0';i++){
    const tiles=[...(await attr('tiles'))].map(Number),x=await v('x'),y=await v('y');
    let direction;
    if(wins){
     const stars=tiles.flatMap((t,i)=>t===2?[i]:[]);
     const goals=stars.length?stars.map(k=>[k%W,Math.floor(k/W)]):[[await v('gate-x'),await v('gate-y')]];
     const best=goals.map(([a,b])=>walkRoute(tiles,x,y,a,b)).filter(Boolean).sort((a,b)=>a.length-b.length)[0];
     assert(best?.length,'each real rune and illuminated gate are connected');
     direction=best[0]|16;
    }else{
     const to=walkRoute(tiles,x,y,keeper[0],keeper[1]);
     direction=to.length>1?to[0]:0; // Wait one square from the live keeper; no debug loss.
    }
    if(direction!==old){await unhold();unhold=direction?await hold(direction):async()=>{};old=direction;}
    await ticks(wins?4:5);
   }
  }finally{await unhold();await page.clock.runFor(75);}
  assert.equal(await v('phase'),wins?1:2);
  assert.equal(await v('played'),1);
  if(wins){
   assert.equal(await v('runes'),await v('need'));assert(await v('hits')>=2);assert(await v('score')>0);
  }else{
   assert.equal(await v('hp'),0);assert.equal(await v('hits'),0);
  }
 }
 return {attr,v,ticks,solve};
}


/** Actual controls only; DOM observations never write game state. */
function octetDriver({host,reach,tap}){
 const attr=key=>host.getAttribute('data-oc-'+key);
 const expect=(key,value,label=key)=>reach(async()=>await attr(key)===String(value),'Octet Night '+label);
 const move=async (direction,steps)=>{for(let n=0;n<steps;n++)await tap(direction);};
 async function firstSeed(){
  await tap(2);await expect('x',2,'reach the sun bed');
  await tap(32);await expect('seeds',3,'sow the actual seed');
  assert.notEqual((await attr('beds'))[10],'0');
 }
 async function solve({first=false}={}){
  if(!first)await firstSeed();
  await move(2,3);await expect('x',5,'reach the moon bed');
  await tap(32);await expect('seeds',2,'sow by the moon bed');
  await move(1,3);await expect('x',2);
  await reach(async()=>(await attr('beds'))[10]==='5','Octet Night daylight crop grows');
  await tap(32);await expect('sun',1,'harvest in daylight');
  await move(2,3);await expect('x',5);
  await reach(async()=>(await attr('beds'))[13]==='5','Octet Night moonlight crop grows');
  await tap(32);await expect('moon',1,'harvest in moonlight');
  await tap(2);await expect('x',6,'reach the crate');
  await tap(32);await expect('phase',4,'deliver both crops');
  assert.equal(await attr('delivered'),'2');assert.equal(await attr('species'),'3');
 }
 return {attr,expect,firstSeed,solve};
}

const fixture=JSON.stringify({v:1,entries:Object.fromEntries(modes.map((a,i)=>[a.id,{best:i+1}]))});
const normalPath='?play=after-school-rush&miniGame=AFTER_SCHOOL_RUSH&debug=1';
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const start=Date.now();
const headers={'cache-control':'no-cache'};
const shaBlob=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
async function fetchPath(base,path){
 const u=new URL(path,base);
 for(let attempt=0;attempt<4;attempt++){
  try{
   const r=await fetch(u,{headers,signal:AbortSignal.timeout(25000)});
   if((r.status<500&&r.status!==429)||attempt===3){
    const bytes=Buffer.from(await r.arrayBuffer());
    return {path,url:r.url,status:r.status,type:r.headers.get('content-type')||'',sha:shaBlob(bytes),length:bytes.length};
   }
   await r.body?.cancel();
   console.log('LIVE ASSET EDGE RETRY',r.status,path,attempt);
  }catch(error){if(attempt===3)throw error;}
  await delay(650*(attempt+1));
 }
}
async function assetGate(base,tag){
 // Allow the public cache to catch up independent of the deployment status.
 let ready=false;
 for(let i=0;i<14;i++){
  const q=await Promise.all(modes.map(x=>fetchPath(base,x.core).catch(e=>({problem:e.message}))));
  if(q.every((file,index)=>file.status===200&&file.sha===manifest[modes[index].core])){ready=true;break;}
  console.log('LIVE AWAIT EDGE',i,JSON.stringify(q));
  await delay(12000);
 }
 assert(ready,'new exact WASM did not reach the public Pages edge');
 let size=0;
 const items=Object.keys(manifest);
 for(let i=0;i<items.length;i+=8){
  await Promise.all(items.slice(i,i+8).map(async path=>{
   const info=await fetchPath(base,path);
   assert.equal(info.status,200,path+' HTTP');
   assert.equal(info.sha,manifest[path],path+' bytes must equal exact committed Git blob');
   assert(info.type.includes(path.endsWith('.wasm')?'application/wasm':'text/plain'),path+' MIME '+info.type);
   size+=info.length;
  }));
 }
 console.log('LIVE EXACT',tag,items.filter(x=>x.endsWith('.wasm')).length,'WASM',items.filter(x=>x.endsWith('.txt')).length,'notices',size,'bytes');
}
async function newPage(browser,size={width:1152,height:800},touch=false){
 const ctx=await browser.newContext({viewport:size,locale:'ja-JP',hasTouch:touch,isMobile:touch,serviceWorkers:'block'});
 await ctx.route(/^https?:\/\//,route=>{
  const dest=new URL(route.request().url());
  return [new URL(pages).origin,new URL(alias).origin].includes(dest.origin)?route.continue():route.abort();
 });
 await ctx.addInitScript(({fixture,saved,recent})=>{
  if(window!==top||sessionStorage.getItem('pocket-release-qa'))return;
  sessionStorage.setItem('pocket-release-qa','1');
  localStorage.setItem(saved,fixture);
  localStorage.setItem(recent,'AFTER_SCHOOL_RUSH');
  localStorage.setItem('pixel_spire_language_mode_v1','HIRAGANA');
  localStorage.setItem('pixel_spire_first_adventure_started_v1','true');
 },{fixture,saved,recent});
 const p=await ctx.newPage();
 p.setDefaultTimeout(28000);
 return {p,ctx,touch,interact:(button,hold=0)=>touch?button.tap():button.click({delay:hold})};
}
function target(base,key){const u=new URL(base);if(key)u.search=key;u.searchParams.set('releaseQa',String(start));return u.href;}
async function enterList(qa,base,query){
 const {p,interact}=qa;
 const response=await p.goto(target(base,query),{waitUntil:'domcontentloaded',timeout:95000});
 assert(response?.ok(),p.url()+' returned '+response?.status());
 const isDebug=query.includes('adminDebug');
 const possible=['あとで','後で','あとで決める','あとで きめる','ランキングに参加しない','ランキングに さんかしない'];
 for(let i=0;i<85;i++){
  const notice=p.locator('[role=dialog][aria-labelledby=web-play-limit-title]');
  if(await notice.isVisible()){await interact(notice.getByRole('button').first()).catch(()=>{});continue;}
  const grade=p.locator('[data-gamepad-initial-scope="student-grade"] [data-gamepad-zone="student-grade-options"][data-gamepad-order="0"]').first();
  if(await grade.isVisible()){await interact(grade).catch(()=>{});continue;}
  const later=p.getByRole('button',{name:new RegExp('^(?:'+possible.join('|')+')$')}).first();
  if(await later.isVisible()){await interact(later).catch(()=>{});continue;}
  const mini=p.getByRole('button',{name:/^(ミニゲーム|みにげーむ)$/}).first();
  if(await mini.isVisible()){
   if(!isDebug){assert.equal(await p.locator('[data-recent-mini-game-id=AFTER_SCHOOL_RUSH]').count(),0);assert.equal(await p.locator('.asr-root').count(),0);}
   const success=await (qa.touch?mini.tap({timeout:1500}):mini.click({timeout:1500})).then(()=>true,()=>false);
   if(success){await p.locator('.mini-launch-grid').waitFor();return;}
  }
  await delay(350);
 }
 throw Error('Could not open titles: '+(await p.locator('body').innerText()).slice(0,1400));
}
const library=p=>p.getByRole('button',{name:/^(お題図鑑|おだいずかん)$/});
async function openShelf(qa,base){
 const {p,interact}=qa;
 await enterList(qa,base,'adminDebug=1');
 assert.equal(await p.locator(game).count(),1);
 await interact(p.locator(game));
 const picker=p.locator('[data-gamepad-initial-scope^=mode-selection-]').first();await picker.waitFor();
 const math=picker.getByRole('button',{name:/^(計算|けいさん)$/}).first();
 if(await math.isVisible())await interact(math);
 await interact(picker.getByRole('button',{name:/1(?:けた|ケタ).*(?:たしざん|たし算)/}).first());
 await interact(picker.getByRole('button',{name:/この(?:条件|じょうけん)で\s*(?:開始|かいし|はじめる)/}).first());
 await interact(library(p));
 await p.locator('[data-asr-library-entry]').first().waitFor();
}
async function checkPublic(browser,base,tag){
 const q=await newPage(browser);
 const {p,ctx}=q;
 try{
  await enterList(q,base,normalPath);
  assert.equal(await p.locator(game).count(),0);
  assert.equal(await p.evaluate(k=>localStorage.getItem(k),saved),fixture);
  console.log('LIVE NONDEBUG HIDDEN',p.url());
  await openShelf(q,base);
  const all=p.locator('[data-asr-library-entry]');
  const keys=()=>all.evaluateAll(els=>els.map(e=>e.getAttribute('data-asr-library-entry')).sort());
  assert.deepEqual(await keys(),rows.map(([id])=>id).sort());
  assert.equal(await p.locator('.asr-chapter-tabs,.asr-action-stage,.asr-original,.asr-chapter-menu').count(),0);
  for(const genre of ['action','puzzle','explore','care','race','sports']){
   await p.locator('[data-pocket-genre="'+genre+'"]').click();
   const listed=await keys();assert.deepEqual(listed,rows.filter(row=>row[1]===genre).map(row=>row[0]).sort());
   console.log('LIVE GENRE',tag,genre,listed.length);
  }
  await p.screenshot({path:output+'/'+tag+'-six-shelves.png'});
  const assets=await p.evaluate(()=>Array.from(document.querySelectorAll('script[type=module][src]'),x=>x.src));
  console.log('LIVE MAIN MODULE',tag,JSON.stringify(assets));
 }finally{await ctx.close();}
}
async function playGame(browser,base,tag,g,i){
 const touch=tag==='alias'?i===0:i===1;
 const viewport=touch?{width:568,height:320}:{width:1152,height:800};
 const qa=await newPage(browser,viewport,touch);
 const {p,ctx,interact}=qa;
 try{
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  await openShelf(qa,base);
  const card=p.locator('[data-asr-library-entry="'+g.id+'"]');
  const row=rows.find(r=>r[0]===g.id);
  const label=await card.innerText();assert(label.includes(row[2])&&label.includes(row[3]),'title/author: '+label);
  await p.clock.install({time:new Date()});
  const response=p.waitForResponse(r=>[new URL(g.core,base).pathname,new URL(g.core,pages).pathname].includes(new URL(r.url()).pathname)&&r.status()===200);
  await interact(card);
  const wasm=await response,bytes=await wasm.body();assert.equal(shaBlob(bytes),manifest[g.core]);
  const host=p.locator(g.shell),lcd=host.locator('.arduboy-display');
  const attr=k=>host.getAttribute(g.attr+k);
  const n=async k=>{const v=await attr(k);return v===null?NaN:Number(v);};
  const snapshot=()=>host.evaluate(el=>Object.fromEntries(Array.from(el.attributes).filter(a=>a.name.startsWith('data-')).map(a=>[a.name,a.value])));
  const reach=async(fn,label,limit=440,step=14)=>{
   for(let i=0;i<limit;i++){
    if(await fn())return;
    await p.clock.runFor(step);
   }
   throw Error(g.kind+' never reached '+label+' '+JSON.stringify(await snapshot()));
  };
  const phase=v=>reach(async()=>await n('phase')===v,'phase '+v);
  const scene=v=>reach(async()=>await attr('scene')===v,'scene '+v);
  const shot=name=>p.screenshot({path:output+'/'+tag+'-'+g.kind+'-'+name+'.png',timeout:12000});
  const keys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x'};
  const control=n=>host.locator('['+g.control+'="'+n+'"]');
  const first=g.kind==='ardudemon-starvault'?'scene':'phase', value=first==='phase'?0:'cover';
  await p.locator(g.shell+'['+g.attr+first+'="'+value+'"]').waitFor();
  await shot('full-title');
  // Real browser inputs, controlling the cadence only. Underlying campaign state is never injected.
  await p.clock.pauseAt(await p.evaluate(()=>Date.now())+650);
  const cdp=touch?await ctx.newCDPSession(p):null,held=new Map();
  async function geometry(m){
   const b=await control(m).boundingBox();
   assert(b&&b.width>=43.5&&b.height>=43.5&&b.x>=0&&b.y>=0&&b.x+b.width<=viewport.width+.5&&b.y+b.height<=viewport.height+.5,'live reachable control '+m+' '+JSON.stringify(b));
   assert(await control(m).evaluate(el=>{const r=el.getBoundingClientRect();return el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));}),'actual centre receives pointer '+m);
   return {id:Object.keys(keys).indexOf(String(m))+1,x:b.x+b.width/2,y:b.y+b.height/2};
  }
  for(const m of Object.keys(keys))await geometry(m);
  const canvas=lcd.locator('canvas');assert(await canvas.evaluate(c=>c.width===128&&c.height===64));
  const lcdBox=await canvas.boundingBox();
  assert(lcdBox&&Math.abs(lcdBox.width/lcdBox.height-2)<.035&&Math.abs(lcdBox.x+lcdBox.width/2-viewport.width/2)<3,'2:1 centred LCD '+JSON.stringify(lcdBox));
  if(!touch)await host.focus();
  async function press(m){
   if(!touch){await p.keyboard.down(keys[m]);return;}
   held.set(m,await geometry(m));
   await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[...held.values()]});
  }
  async function releaseAll(...ms){
   if(!touch){for(const m of ms)await p.keyboard.up(keys[m]);return;}
   for(const m of ms)held.delete(m);
   const points=[...held.values()];
   await cdp.send('Input.dispatchTouchEvent',{type:points.length?'touchMove':'touchEnd',touchPoints:points});
  }
  const tap=async(m,time=58)=>{await press(m);await p.clock.runFor(time);await releaseAll(m);await p.clock.runFor(46);};
  const expected=JSON.parse(fixture);
  let score=NaN;
  if(g.kind==='octet-night'){
   const oc=octetDriver({host,reach,tap});
   await tap(16);await phase(1);await tap(16);await phase(2);
   assert.equal(await n('stage'),0);
   await tap(32);assert.equal(await attr('qualified'),null,'acting on an empty path cannot qualify');
   await oc.firstSeed();assert(await attr('qualified'));await shot('first-seed-sown');
   await oc.solve({first:true});await phase(4);
   const seeds=await n('seeds'),delivered=await n('delivered'),species=await n('species');
   score=100*(await n('stage')+1)+20*delivered+2*seeds;
   assert.equal(delivered,2);assert.equal(species,3);
   assert.equal(await p.evaluate(()=>localStorage.getItem('learning-rogue:octet-night-evening-wind:v1')),'2');
   assert.equal(await n('unlocked'),2);await shot('two-crops-delivered');
   await tap(16);await phase(2);assert.equal(await n('stage'),1);await shot('second-garden');
   console.log('LIVE OCTET SUNLIGHT AND MOONLIGHT HARVEST, DELIVERY AND SECOND GARDEN',tag,JSON.stringify({touch,delivered,species,score,seeds}));
  }else{
   await tap(16,67);await scene('select');await tap(16,67);await scene('arena');
   assert.equal(await n('rooms'),6);assert.equal(await n('trial'),0);
   const init=await n('steps');await tap(32,67);
   assert.equal(await n('steps'),init+2,'B dash crosses two grid squares');
   await shot('two-square-dash');
   const hold=async(mask)=>{
    const ms=Object.keys(keys).map(Number).filter(m=>mask&m);
    if(cdp){
     const points=await Promise.all(ms.map(geometry));
     await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:points});
     return ()=>cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    }
    for(const m of ms)await p.keyboard.down(keys[m]);
    return async()=>{for(const m of ms.toReversed())await p.keyboard.up(keys[m]);};
   };
   const run=starvaultDriver({page:p,host,hold,reach});
   await run.solve(true);
   assert.equal(await n('phase'),1);score=await n('score');
   const hits=await n('hits'),runes=await n('runes'),steps=await n('steps');assert.equal(runes,await n('need'));assert(hits>=2);
   assert.deepEqual(await p.evaluate(()=>JSON.parse(localStorage.getItem('learning-rogue:ardudemon-starvault:v1'))),{best:score,unlocked:2});
   await shot('runes-and-exit-cleared');
   await tap(16,67);
   await reach(async()=>await n('stage')===1&&await n('phase')===0,'next real vault unlocks');
   await shot('second-vault');
   console.log('LIVE ARDUDEMON DASH, KEEPER, ALL RUNES AND EXIT',tag,JSON.stringify({touch,dash:2,runes,hits,steps,score}));
  }
  await cdp?.detach();
  const best=await p.evaluate(k=>JSON.parse(localStorage.getItem(k)||'{}'),saved);
  assert(score>0);assert(best.entries[g.id].best>expected.entries[g.id].best,'genuine full result improved Rush personal score');
  assert.equal(best.entries[g.id].best,score);
  expected.entries[g.id].best=score;
  assert.equal(await p.locator('[data-licensed-embedded],'+g.trial).count(),0,'full edition only');
  const title=await host.getAttribute('aria-label');
  const hrefs=await host.locator('footer a[href]').evaluateAll(els=>els.map(a=>a.href));
  for(const path of groups.find(m=>m.core===g.core).notices){
   assert([new URL(path,base).href,new URL(path,pages).href].some(x=>hrefs.includes(x)),'credits '+path);
  }
  assert(hrefs.includes(g.upstream),'exact pinned credit link');
  await p.clock.resume();
  await interact(host.getByRole('button',{name:/^(戻る|もどる)$/}));
  await card.waitFor();
  assert.deepEqual(await p.evaluate(k=>JSON.parse(localStorage.getItem(k)||'{}'),saved),expected,'discoveries preserved and only genuine full result score changed');
  assert.deepEqual(errors,[]);
  console.log('LIVE FULL GAME OPEN, INPUT, NOTICE, RETURN',tag,g.kind,JSON.stringify({title,touch,score}));
 }finally{await ctx.close();}
}

await mkdir(output,{recursive:true});
const browser=await chromium.launch();
try{
 const failures=[];
 for(const [base,tag] of [[pages,'pages'],[alias,'alias']]){
  try{await assetGate(base,tag);}
  catch(error){failures.push(tag+'/assets: '+error);console.log('LIVE HOST ASSET FAILURE',tag,String(error));}
  try{await checkPublic(browser,base,tag);}
  catch(error){failures.push(tag+'/entrance: '+error);console.log('LIVE HOST UI FAILURE',tag,String(error));continue;}
  for(let i=0;i<modes.length;i++){
   try{await playGame(browser,base,tag,modes[i],i);}
   catch(error){failures.push(tag+'/'+modes[i].kind+': '+error);console.log('LIVE GAME FAILURE',tag,modes[i].kind,String(error));}
  }
 }
 assert.deepEqual(failures,[],'both actual hosts and both new full editions');
}finally{await browser.close();}
