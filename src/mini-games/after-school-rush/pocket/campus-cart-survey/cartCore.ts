export type Palette='original'|'pocket';
export type Scene='title'|'levels'|'field'|'complete';
export interface CartCore {cart_begin(stage:number,short:number,external:number):void;cart_tick(edge:number):number;cart_get(i:number):number}
export const rooms=[{"en":"Copper Hall","ka":"どうの ろうか","rows":["##########","#wwwwwwww#","#S.1..3.H#","#w.w.w.ww#","#ww2ww4ww#","##########"]},{"en":"Arch Garden","ka":"アーチの にわ","rows":["##########","#w2ww#4ww#","#S.1.....#","#.w#ww#.w#","#....3..H#","##########"]},{"en":"Mirror Yard","ka":"かがみの にわ","rows":["##########","#H.......#","#ww#.w.w.#","#w4w.#2w.#","#3.....1S#","##########"]},{"en":"Greenhouse","ka":"おんしつ","rows":["##########","#S.1..4ww#","#w.w....H#","#2www..3.#","#ww#www..#","##########"]},{"en":"North Ramp","ka":"きたの スロープ","rows":["##########","#S.#w.w4w#","#..1...w.#","#w#2w3...#","#wwww.#.H#","##########"]},{"en":"Map Studio","ka":"ちずの アトリエ","rows":["##########","#w2..3..H#","#ww.#w#w.#","#S.1.w4w.#","#ww..wwww#","##########"]},{"en":"Bell Terrace","ka":"かねの ひろば","rows":["##########","#w4w3...H#","#w#.ww.w.#","#2ww.w.w.#","#S..1....#","##########"]},{"en":"Dusk Fence","ka":"ゆうぐれの さく","rows":["##########","#S.1...w2#","###w.#ww.#","#w4w.3...#","#wwww...H#","##########"]},{"en":"East Gate","ka":"ひがしの もん","rows":["##########","###w###w##","#S..1...H#","###.w#w..#","#wwww2...#","##########"]}] as const;
export const fields=["phase","age","pos","cart","heading","mounted","stamped","tickets","left","event","serial","steps","goal","score","room","side","parkings","boards","boxed","bumps","mask","next"] as const;
export type CartField=typeof fields[number];
export type CartFrame=Record<CartField,number>;
export function readCart(core:CartCore):CartFrame{
 return Object.fromEntries(fields.map((name,i)=>[name,core.cart_get(i)])) as CartFrame;
}
export async function openCart(url:string,signal:AbortSignal):Promise<CartCore>{
 const r=await fetch(url,{signal});if(!r.ok)throw Error('Cart '+r.status);
 const {instance}=await WebAssembly.instantiate(await r.arrayBuffer());const c=instance.exports as unknown as CartCore;
 if(typeof c.cart_begin!=='function'||typeof c.cart_tick!=='function'||typeof c.cart_get!=='function')throw Error('Invalid cart engine');
 return c;
}
