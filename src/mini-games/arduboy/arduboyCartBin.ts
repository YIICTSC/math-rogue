/**
 * Arduboy FX flashcart encoding (one game). Implements the published layout used by
 * Mr.Blinky's CC0 flashcart-builder.py, not the optional menu-return AVR code patch:
 * https://github.com/MrBlinky/Arduboy-Python-Utilities/blob/master/flashcart-builder.py
 * Pure bytes only: callers handle trusted origins, file selection, and downloading.
 */
const PAGE = 256;
const SCREEN = 1024;
const SLOT_HEAD = PAGE + SCREEN;
const MISSING = 0xffff;
const PROGRAM_LIMIT = 29 * 1024;
const HEX_TEXT_LIMIT = 384 * 1024;
export const ARDUBOY_CART_MAX_BYTES = 16 * 1024 * 1024;
const SIGNATURE = new TextEncoder().encode('ARDUBOY');
const encoder = new TextEncoder();

export interface ArduboyCartInput {
  title: string;
  hexText: string;
  fxData?: Uint8Array;
  fxSave?: Uint8Array;
  /** SSD1306 128×64, one byte per column of each eight-pixel-high band. */
  titleBitmap?: Uint8Array;
  bootBitmap?: Uint8Array;
  categoryBitmap?: Uint8Array;
}

export interface ArduboyCartEntry {
  title: string;
  slotPage: number;
  category: number;
  /** Views onto the input cart; pads may be present. Empty for category/title screens. */
  program: Uint8Array;
  data: Uint8Array;
  save: Uint8Array;
  titleBitmap: Uint8Array;
}

function bad(reason: string): never {
  throw new Error(reason);
}

export function hasArduboyCartSignature(bytes: Uint8Array): boolean {
  return SIGNATURE.every((byte, i) => bytes[i] === byte);
}

function aligned(n: number, block: number): number {
  return Math.ceil(n / block) * block;
}

function put16(bytes: Uint8Array, offset: number, n: number): void {
  if (!Number.isInteger(n) || n < 0 || n > MISSING) bad('Arduboy flash page is outside the address range.');
  bytes[offset] = n >>> 8;
  bytes[offset + 1] = n & 255;
}

function get16(bytes: Uint8Array, offset: number): number {
  return (bytes[offset] << 8) | bytes[offset + 1];
}

function readProgram(input: string): Uint8Array<ArrayBuffer> {
  if (!input || input.length > HEX_TEXT_LIMIT) bad('The Intel HEX file is missing or too large.');
  const program = new Uint8Array(PROGRAM_LIMIT).fill(255);
  const seen = new Uint8Array(PROGRAM_LIMIT);
  let high = 0;
  let upper = 0;
  let eof = false;
  for (const raw of input.replace(/^\uFEFF/, '').split(/\r\n|\n|\r/)) {
    const line = raw.trim();
    if (!line) continue;
    if (eof || !/^:(?:[\da-f]{2}){5,260}$/i.test(line)) bad('Invalid Intel HEX record.');
    const bytes = Uint8Array.from(line.slice(1).match(/../g)!, (pair) => Number.parseInt(pair, 16));
    const [count, hi, lo, type] = bytes;
    const offset = (hi << 8) | lo;
    if (bytes.length !== count + 5 || bytes.reduce((sum, value) => sum + value, 0) % 256) {
      bad('Intel HEX record length or checksum is wrong.');
    }
    if (type === 0) {
      const start = upper + offset;
      if (start + count > PROGRAM_LIMIT) bad('Program exceeds the 29 KiB Arduboy application area.');
      for (let i = 0; i < count; i++) {
        const address = start + i;
        const value = bytes[i + 4];
        if (seen[address] && program[address] !== value) bad('Conflicting overlapping Intel HEX data.');
        program[address] = value;
        seen[address] = 1;
      }
      if (count) high = Math.max(high, start + count);
    } else if (offset === 0 && type === 1 && count === 0) {
      eof = true;
    } else if (offset === 0 && count === 2 && (type === 2 || type === 4)) {
      upper = ((bytes[4] << 8) | bytes[5]) * (type === 2 ? 16 : 65536);
    } else if (!(offset === 0 && count === 4 && (type === 3 || type === 5))) {
      bad('Unsupported Intel HEX record.');
    }
  }
  if (!eof || high < 2 || !seen[0] || !seen[1] || (program[0] === 255 && program[1] === 255)) {
    bad('No complete Arduboy program found in the Intel HEX file.');
  }
  return program.slice(0, aligned(high, PAGE));
}

function writeTitle(bytes: Uint8Array, offset: number, title: string): void {
  const plain = title.replace(/[\u0000-\u001f\u007f]/g, ' ').trim() || 'Arduboy';
  const written = encoder.encodeInto(plain, bytes.subarray(offset + 57, offset + PAGE - 4)).written;
  bytes.fill(0, offset + 57 + written, offset + 57 + written + 4);
}

function writeSlot(bytes: Uint8Array, page: number, previous: number, next: number, category: number, title: string, bitmap?: Uint8Array): void {
  const offset = page * PAGE;
  bytes.set(SIGNATURE, offset);
  bytes[offset + 7] = category;
  put16(bytes, offset + 8, previous);
  put16(bytes, offset + 10, next);
  put16(bytes, offset + 12, next - page);
  writeTitle(bytes, offset, title);
  if (bitmap) bytes.set(bitmap, offset + PAGE);
  else bytes.fill(0, offset + PAGE, offset + SLOT_HEAD);
}

export async function buildArduboyCartBin(input: ArduboyCartInput): Promise<Uint8Array<ArrayBuffer>> {
  if ([input.titleBitmap, input.bootBitmap, input.categoryBitmap].some(bitmap => bitmap && bitmap.length !== SCREEN)) bad('Each title screen must be 1,024 bytes.');
  const program = readProgram(input.hexText);
  // Two title/category slots then one playable slot; the following erased page terminates the linked list.
  const gamePage = (SLOT_HEAD / PAGE) * 2;
  const programOffset = gamePage * PAGE + SLOT_HEAD;
  const dataOffset = programOffset + program.length;
  const dataLength = aligned(input.fxData?.length ?? 0, PAGE);
  const saveLength = aligned(input.fxSave?.length ?? 0, 4096);
  const saveOffset = saveLength ? aligned(dataOffset + dataLength, 4096) : dataOffset + dataLength;
  const end = saveOffset + saveLength;
  if (end + PAGE > ARDUBOY_CART_MAX_BYTES) bad('The result exceeds the 16 MiB Arduboy FX flashcart capacity.');
  const bin = new Uint8Array(end + PAGE).fill(255);
  const digestBytes = new Uint8Array(program.length + dataLength).fill(255);
  digestBytes.set(program);
  if (input.fxData) digestBytes.set(input.fxData, program.length);
  const identifier = new Uint8Array(await crypto.subtle.digest('SHA-256', digestBytes));

  // The conventional first slot name lets Ardens recognize this as a full cart, not FX data.
  writeSlot(bin, 0, MISSING, 5, 0, 'Bootloader', input.bootBitmap ?? input.titleBitmap);
  writeSlot(bin, 5, 0, gamePage, 1, 'Games', input.categoryBitmap ?? input.titleBitmap);
  writeSlot(bin, gamePage, 5, end / PAGE, 1, input.title, input.titleBitmap);

  const offset = gamePage * PAGE;
  const lastHalf = program.subarray(program.length - 128);
  bin[offset + 14] = program.length / 128 - Number(lastHalf.every((byte) => byte === 255));
  put16(bin, offset + 15, programOffset / PAGE);
  bin.set(identifier, offset + 25);
  if (dataLength && input.fxData) {
    const page = dataOffset / PAGE;
    put16(bin, offset + 17, page);
    put16(bin, offset + 21, dataLength / PAGE);
    program.set([0x18, 0x95, page >>> 8, page & 255], 0x14);
    bin.set(input.fxData, dataOffset);
  }
  if (saveLength && input.fxSave) {
    const page = saveOffset / PAGE;
    put16(bin, offset + 19, page);
    program.set([0x18, 0x95, page >>> 8, page & 255], 0x18);
    bin.set(input.fxSave, saveOffset);
  }
  bin.set(program, programOffset);
  return bin;
}

export function parseArduboyCartBin(bytes: Uint8Array): ArduboyCartEntry[] {
  if (!hasArduboyCartSignature(bytes) || bytes.length < SLOT_HEAD || bytes.length > ARDUBOY_CART_MAX_BYTES || bytes.length % PAGE) {
    bad('Not a complete Arduboy FX flashcart image.');
  }
  const result: ArduboyCartEntry[] = [];
  const length = bytes.length;
  let previous = MISSING;
  let offset = 0;
  while (offset < length) {
    if (bytes.subarray(offset).every((byte) => byte === 255)) break;
    if (offset + SLOT_HEAD > length || !hasArduboyCartSignature(bytes.subarray(offset, offset + 7))) {
      bad('Arduboy flashcart slot header is missing.');
    }
    const next = get16(bytes, offset + 10) * PAGE;
    if (get16(bytes, offset + 8) !== previous || next < offset + SLOT_HEAD || next > length
      || next !== offset + get16(bytes, offset + 12) * PAGE) bad('Arduboy flashcart slot links are invalid.');
    const programStart = get16(bytes, offset + 15);
    const dataStart = get16(bytes, offset + 17);
    const saveStart = get16(bytes, offset + 19);
    const dataPages = get16(bytes, offset + 21);
    const contentStart = offset + SLOT_HEAD;
    const programLength = bytes[offset + 14] * 128;
    const startData = dataStart === MISSING ? next : dataStart * PAGE;
    const startSave = saveStart === MISSING ? next : saveStart * PAGE;
    const dataEnd = dataPages === MISSING || dataStart === MISSING ? startSave : startData + dataPages * PAGE;
    if (programStart === MISSING) {
      if (dataStart !== MISSING || saveStart !== MISSING) bad('Unexpected data or save in a category slot.');
    } else if (programStart * PAGE !== contentStart || !programLength || programLength > PROGRAM_LIMIT
        || contentStart + programLength > Math.min(startData, startSave)
        || startData > next || startSave > next || (dataStart !== MISSING && (startData > startSave || dataEnd > startSave))
        || (saveStart !== MISSING && startSave % 4096)) {
      bad('Arduboy flashcart program or data points outside its slot.');
    }
    const tail = bytes.subarray(offset + 57, offset + PAGE);
    const endTitle = tail.indexOf(0);
    result.push({
      title: new TextDecoder().decode(endTitle === -1 ? tail : tail.subarray(0, endTitle)),
      slotPage: offset / PAGE, category: bytes[offset + 7],
      program: bytes.subarray(contentStart, programStart !== MISSING ? contentStart + programLength : contentStart),
      data: bytes.subarray(startData, dataStart === MISSING ? startData : dataEnd),
      save: bytes.subarray(startSave, next),
      titleBitmap: bytes.subarray(offset + PAGE, contentStart),
    });
    previous = offset / PAGE;
    offset = next;
  }
  if (!result.some(({program}) => program.length)) bad('The flashcart does not contain any programs.');
  return result;
}
