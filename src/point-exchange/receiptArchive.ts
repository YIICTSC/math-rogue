import { deflateSync, inflateSync, strFromU8, strToU8 } from 'fflate';

export const POINT_RECEIPT_LIMIT = 8192;
const PLAINTEXT_TAIL = 128;
const MAX_PACK_BYTES = 8 * 1024 * 1024;
const CHUNK_SIZE = 8192;
type ReceiptArchive = { version: 1; bytes: number; data: string };

function toBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += CHUNK_SIZE) {
    binary += String.fromCharCode(...bytes.subarray(i, i + CHUNK_SIZE));
  }
  return btoa(binary);
}

export function readPointReceipts(plain: unknown, archive: unknown): string[] {
  if (!Array.isArray(plain)) throw Error('invalid point receipts');
  const tail = plain.filter((r): r is string => typeof r === 'string');
  if (archive === undefined) return tail.slice(-POINT_RECEIPT_LIMIT);
  const pack = archive as Partial<ReceiptArchive> | null;
  if (!pack || pack.version !== 1 || typeof pack.bytes !== 'number' ||
      !Number.isSafeInteger(pack.bytes) || pack.bytes < 2 || pack.bytes > MAX_PACK_BYTES ||
      typeof pack.data !== 'string' || pack.data.length > Math.ceil(MAX_PACK_BYTES / 3) * 4) {
    throw Error('invalid point receipt archive');
  }
  const encoded = atob(pack.data);
  const buffer = Uint8Array.from(encoded, char => char.charCodeAt(0));
  const unpacked = inflateSync(buffer, { out: new Uint8Array(pack.bytes + 1) });
  if (unpacked.length !== pack.bytes) throw Error('invalid point receipt archive length');
  const older: unknown = JSON.parse(strFromU8(unpacked));
  if (!Array.isArray(older) || older.length > POINT_RECEIPT_LIMIT ||
      !older.every((r): r is string => typeof r === 'string')) throw Error('invalid point receipt archive entries');
  return [...older, ...tail].slice(-POINT_RECEIPT_LIMIT);
}

export function packPointReceipts(receipts: string[]) {
  if (receipts.length <= PLAINTEXT_TAIL) return;
  const head = JSON.stringify(receipts.slice(0, -PLAINTEXT_TAIL));
  if (head.length > MAX_PACK_BYTES) return;
  const bytes = strToU8(head);
  if (bytes.length > MAX_PACK_BYTES) return;
  const data = toBase64(deflateSync(bytes, { level: 1 }));
  if (data.length + 80 >= head.length) return;
  return { receipts: receipts.slice(-PLAINTEXT_TAIL), receiptArchive: { version: 1, bytes: bytes.length, data } };
}
