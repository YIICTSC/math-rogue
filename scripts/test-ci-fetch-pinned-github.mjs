import assert from 'node:assert/strict';
import { parsePinnedRawUrl, gitBlobSha, decodeContents, fetchPinned } from './ci-fetch-pinned-github.mjs';

const pin = '0123456789abcdef0123456789abcdef01234567';
const raw = 'https://raw.githubusercontent.com/Author/Project/' + pin + '/dir/a%20file.txt';
const target = parsePinnedRawUrl(raw);
assert.deepEqual(target, {
  path: 'dir/a file.txt', raw,
  api: 'https://api.github.com/repos/Author/Project/contents/dir/a%20file.txt?ref=' + pin,
});
for (const url of [
  raw.replace(pin, 'main'), raw.replace('raw.githubusercontent.com', 'other.example'),
  raw + '?ref=main', raw + '#other', raw.replace('dir/', '../'),
  raw.replace('dir/', '%2e%2e/'), raw.replace('dir/', 'a%2Fb/'),
  raw.replace('dir/', 'a%5Cb/'), raw.replace('dir/', '%00/'),
  raw.replace('dir/', 'a//'), raw.replace('Project', '..'),
  raw.replace('https://', 'http://'), raw.replace('dir/', '%zz/'),
]) assert.throws(() => parsePinnedRawUrl(url));

const bytes = Buffer.from([0, 10, 13, 255, 49, 32, 10]);
const canonical = bytes.toString('base64');
const file = { type: 'file', path: target.path, size: bytes.length, encoding: 'base64',
  content: canonical.slice(0, 4) + '\n' + canonical.slice(4) + '\n', sha: gitBlobSha(bytes) };
const json = data => Buffer.from(JSON.stringify(data));
assert.equal(gitBlobSha(Buffer.from('hello\n')), 'ce013625030ba8dba906f756967f9e9ca394464a');
assert.deepEqual(decodeContents(json(file), target.path), bytes);
for (const bad of [
  { path: 'different.txt' }, { type: 'dir' }, { type: 'symlink' }, { encoding: 'none' },
  { size: bytes.length + 1 }, { size: -1 }, { size: '7' }, { sha: '0'.repeat(40) },
  { sha: 'invalid' }, { content: canonical + '!' }, { content: 'A===' },
  { content: canonical.replace('=', '') }, { content: ' ' + canonical },
  { content: Buffer.from('wrong! ').toString('base64') },
]) assert.throws(() => decodeContents(json({ ...file, ...bad }), target.path));
assert.throws(() => decodeContents(Buffer.from('not json'), target.path));
assert.throws(() => decodeContents(Buffer.from([0xff]), target.path));
assert.throws(() => decodeContents(json([file]), target.path));
assert.throws(() => decodeContents(json({ ...file, size: 1, content: 'Zh==',
  sha: gitBlobSha(Buffer.from('f')) }), target.path));

const quiet = () => {};
let calls = [];
assert.deepEqual(fetchPinned(raw, (url, api) => {
  calls.push([url, api]); return { status: 200, body: bytes };
}, quiet), bytes);
assert.deepEqual(calls, [[raw, false]]);
for (const failure of [{ status: 503 }, { status: 502 }, { status: 408 }, { status: 0, transient: true }]) {
  calls = [];
  assert.deepEqual(fetchPinned(raw, (url, api) => {
    calls.push([url, api]); return api ? { status: 200, body: json(file) } : failure;
  }, quiet), bytes);
  assert.deepEqual(calls, [[raw, false], [target.api, true]]);
}
for (const status of [301, 401, 403, 404, 429, 0]) {
  calls = [];
  assert.throws(() => fetchPinned(raw, (url, api) => {
    calls.push([url, api]); return { status };
  }, quiet));
  assert.deepEqual(calls, [[raw, false]]);
}
for (const fail of [{ status: 403 }, { status: 503 }, { status: 429 },
  { status: 200, body: json({ ...file, sha: '0'.repeat(40) }) },
  { status: 200, body: Buffer.from('invalid') }]) {
  calls = [];
  assert.throws(() => fetchPinned(raw, (url, api) => {
    calls.push([url, api]); return api ? fail : { status: 503 };
  }, quiet));
  assert.deepEqual(calls, [[raw, false], [target.api, true]]);
}
console.log('Pinned GitHub fetch: exact raw bytes, transient-only official API fallback, canonical base64, size and Git blob SHA; no fallback on denial or invalid content.');
