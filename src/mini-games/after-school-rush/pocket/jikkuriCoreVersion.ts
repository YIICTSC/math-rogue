// Version only the Jikkuri program identity for revised kernels. Older normal/full
// HTTP entries can remain warm without instantiating their timer in mode 2.
export const JIKKURI_CORE_REVISION='jikkuri-abi-2-v1';
export const JIKKURI_MODE2_CORE_IDS=["ardu-racer","buck-clockwork","canal-colorworks","catacomb-archive","clockwork-arc-lab","cloud-notebook","dazzle-glasswind","downdraft-shaft","farkle-classroom-dice","frostglass-twin-dock","komorebi-shadow-press","lagunita-lakeshore","lantern-circuit","letterpress-paths","library-book-relay","microtd-garden-lab","moonlight-mini-putt","observatory-lens","orbit-ledger","overnight-gear-courier","phase-rail-workshop","poop-panic-puddle-park","prism-seal-bench","rain-garden-relay","reverse-mermaid-hockey","rift-glowlane","satellite-relay","sirene-tide-lantern","snowline-repair-cart","star-peg-solitaire","starlight-memory-post","stellar-impact","sunbeam-sums","tackle-box-pilot","tailwind-handoff-lab","windward-ring-flight","word-window-archive"] as const;
export type JikkuriCoreId=typeof JIKKURI_MODE2_CORE_IDS[number];
export function jikkuriCoreUrl(id:JikkuriCoreId,untimed:boolean,base=import.meta.env.BASE_URL):string|undefined{
 if(!untimed)return undefined;
 return base+'arcade/'+id+'/core.wasm?rush-core='+JIKKURI_CORE_REVISION;
}
