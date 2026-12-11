import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {
  ARDUBOY_CART_MAX_BYTES, buildArduboyCartBin, hasArduboyCartSignature, parseArduboyCartBin,
} from '../src/mini-games/arduboy/arduboyCartBin.ts';

function record(address, type, data) {
  const prefix = [data.length, address >>> 8, address & 255, type, ...data];
  return ':' + [...prefix, (-prefix.reduce((a, b) => a + b, 0)) & 255]
    .map(n => n.toString(16).padStart(2, '0')).join('');
}
// Independently authored AVR fixture: reset vector is rjmp -1 (stable idle); rest is test filler.
const instructions = [0xff, 0xcf, ...Array.from({length: 30}, (_, i) => i)];
const hex = [record(0, 4, [0, 0]), record(0, 0, instructions), record(0, 1, [])].join('\r\n');
const fxData = Uint8Array.from({length: 311}, (_, i) => i & 255);
const fxSave = Uint8Array.from({length: 4030}, (_, i) => i & 127);
const titleBitmap = Uint8Array.from({length: 1024}, (_, i) => i & 255);
const result = await buildArduboyCartBin({title: '試験のゲーム', hexText: hex, fxData, fxSave, titleBitmap});
const flash = Buffer.from(result.buffer);
assert.equal(result.length, 12544);
assert.equal(hasArduboyCartSignature(result), true);
assert.equal(hasArduboyCartSignature(fxData), false);
for (const [slotPage, prior, next, category] of [
  [0, 65535, 5, 0], [5, 0, 10, 1], [10, 5, 48, 1],
]) {
  const base = slotPage * 256;
  assert.equal(flash.toString('ascii', base, base + 7), 'ARDUBOY');
  assert.equal(flash[base + 7], category);
  assert.equal(flash.readUInt16BE(base + 8), prior);
  assert.equal(flash.readUInt16BE(base + 10), next);
  assert.equal(flash.readUInt16BE(base + 12), next - slotPage);
}
// A save follows the data on a 4 KiB sector boundary (page 32).\nconst header = 2560;
assert.equal(flash[header + 14], 1);
assert.equal(flash.readUInt16BE(header + 15), 15);
assert.equal(flash.readUInt16BE(header + 17), 16);
assert.equal(flash.readUInt16BE(header + 19), 32);
assert.equal(flash.readUInt16BE(header + 21), 2);
assert.deepEqual([...flash.subarray(15 * 256 + 20, 15 * 256 + 28)], [24,149,0,16,24,149,0,32]);
assert.deepEqual([...flash.subarray(16 * 256, 16 * 256 + fxData.length)], [...fxData]);
assert.deepEqual([...flash.subarray(32 * 256, 32 * 256 + fxSave.length)], [...fxSave]);
const idInput = Buffer.alloc(768, 255);
idInput.set(instructions); idInput.set(fxData, 256);
assert.deepEqual(flash.subarray(header + 25, header + 57), createHash('sha256').update(idInput).digest());
assert.equal(flash.subarray(48 * 256).every(x => x === 255), true);
const [boot, category, game] = parseArduboyCartBin(result);
assert.deepEqual([boot.title, category.title, game.title], ['Bootloader', 'Games', '試験のゲーム']);
assert.equal(game.slotPage, 10);
assert.deepEqual(game.titleBitmap, titleBitmap);
assert.equal(game.program.length, 128);
assert.equal(game.data.length, 512);
assert.equal(game.save.length, 4096);
assert.equal(game.program[0], 0xff);
const legacy = result.slice(); legacy.fill(255, header + 21, header + 23);
assert.equal(parseArduboyCartBin(legacy)[2].data.length, 4096);
const plain = await buildArduboyCartBin({title: 'Plain', hexText: hex});
const plainGame = parseArduboyCartBin(plain)[2];
assert.equal(plainGame.data.length + plainGame.save.length, 0);
assert.deepEqual([...plainGame.program.subarray(0, 32)], instructions);
for (const [sample, error] of [
  [hex.replace(/\w\w$/, '00'), /checksum/],
  [hex.slice(0, hex.lastIndexOf('\r\n')), /No complete/],
  [[record(0,4,[0,1]), record(0,0,instructions),record(0,1,[])].join('\n'), /29 KiB/],
  [[record(0,0,instructions), record(0,0,[0,0]),record(0,1,[])].join('\n'), /Conflicting/],
]) await assert.rejects(buildArduboyCartBin({title: 'Invalid', hexText: sample}), error);
await assert.rejects(buildArduboyCartBin({title: 'Too large', hexText: hex, fxData: new Uint8Array(ARDUBOY_CART_MAX_BYTES)}), /16 MiB/);
await assert.rejects(buildArduboyCartBin({title: 'Wrong bitmap', hexText: hex, titleBitmap: new Uint8Array(2)}), /1,024/);
assert.throws(() => parseArduboyCartBin(fxData), /Not a complete/);
assert.throws(() => parseArduboyCartBin(result.subarray(0, 33 * 256)), /links are invalid/);
const corrupt = result.slice(); corrupt[header + 16] = 255;
assert.throws(() => parseArduboyCartBin(corrupt), /points outside/);
if (process.env.ARDUBOY_LEGAL_FIXTURE_HEX) {
  const legal = await readFile(process.env.ARDUBOY_LEGAL_FIXTURE_HEX, 'utf8');
  const data = (process.env.ARDUBOY_LEGAL_FIXTURE_DATA && await readFile(process.env.ARDUBOY_LEGAL_FIXTURE_DATA)) || undefined;
  const save = (process.env.ARDUBOY_LEGAL_FIXTURE_SAVE && await readFile(process.env.ARDUBOY_LEGAL_FIXTURE_SAVE)) || undefined;
  const packed = await buildArduboyCartBin({title: 'Cart Builder reference', hexText: legal, fxData: data, fxSave: save});
  const selected = parseArduboyCartBin(packed).at(-1);
  assert.ok(selected.program.length > 4096);
  if (data) { assert.equal(Buffer.compare(Buffer.from(selected.data.subarray(0, data.length)), data), 0); }
  if (save) { assert.equal(Buffer.compare(Buffer.from(selected.save.subarray(0, save.length)), save), 0); }
  console.log('PASS publisher-provided title roundtrip: cart ' + packed.length + ' bytes; program ' + selected.program.length + ' bytes; FX ' + (data?.length ?? 0) + ' bytes; save ' + (save?.length ?? 0) + ' bytes.');
}
console.log('PASS one-game FX cart structure, FX relocation, padding, hash, roundtrip, validation and limits.');
