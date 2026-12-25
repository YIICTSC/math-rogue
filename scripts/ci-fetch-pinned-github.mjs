// Fetch only an exact public GitHub commit/path for the existing upstream proofs.
// Callers still run their original pinned blob, notice and native/WASM checks.
// A transient raw transport failure may use GitHub's official Contents endpoint;
// neither credentials, alternate refs nor unverified fallback bytes are used.
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const MAX_CONTENT = 1024 * 1024;
const MAX_RESPONSE = 2 * MAX_CONTENT;
const transientCurl = new Set([5, 6, 7, 18, 28, 52, 56]);

export function parsePinnedRawUrl(raw) {
  const m = /^https:\/\/raw\.githubusercontent\.com\/([A-Za-z0-9-]+)\/([A-Za-z0-9_.-]+)\/([a-f0-9]{40})\/([^?#]+)$/.exec(raw);
  if (!m || m[2] === '.' || m[2] === '..') throw new Error('expected a public raw GitHub URL with a full commit SHA');
  const [, owner, repo, pin, encoded] = m;
  const segments = encoded.split('/').map(part => {
    const name = decodeURIComponent(part);
    if (!name || name === '.' || name === '..' || /[\/\\\u0000-\u001f\u007f]/.test(name)) throw new Error('invalid GitHub file path');
    return name;
  });
  const path = segments.join('/');
  const escaped = segments.map(encodeURIComponent).join('/');
  return {
    path,
    raw: 'https://raw.githubusercontent.com/' + owner + '/' + repo + '/' + pin + '/' + escaped,
    api: 'https://api.github.com/repos/' + owner + '/' + repo + '/contents/' + escaped + '?ref=' + pin,
  };
}

export function gitBlobSha(bytes) {
  return createHash('sha1').update('blob ' + bytes.length + '\0').update(bytes).digest('hex');
}

export function decodeContents(body, expectedPath) {
  const p = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(body));
  if (!p || Array.isArray(p) || p.type !== 'file' || p.path !== expectedPath ||
      p.encoding !== 'base64' || typeof p.content !== 'string' ||
      !Number.isSafeInteger(p.size) || p.size < 0 || p.size > MAX_CONTENT ||
      typeof p.sha !== 'string' || !/^[a-f0-9]{40}$/.test(p.sha)) {
    throw new Error('invalid Contents API file metadata for ' + expectedPath);
  }
  const encoded = p.content.replace(/[\r\n]/g, '');
  if (!/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(encoded)) {
    throw new Error('invalid Contents API base64 for ' + expectedPath);
  }
  const bytes = Buffer.from(encoded, 'base64');
  if (bytes.toString('base64') !== encoded || bytes.length !== p.size || gitBlobSha(bytes) !== p.sha) {
    throw new Error('Contents API size or Git blob SHA mismatch for ' + expectedPath);
  }
  return bytes;
}

// Explicit public headers; no credential configuration, authorization, or redirects.
// Preserve the runner's normal proxy and trust configuration, but not its tokens.
export function publicRequest(url, api) {
  const env = {};
  for (const name of ['PATH', 'LANG', 'LC_ALL', 'HTTP_PROXY', 'HTTPS_PROXY', 'ALL_PROXY', 'NO_PROXY',
    'http_proxy', 'https_proxy', 'all_proxy', 'no_proxy', 'SSL_CERT_FILE', 'SSL_CERT_DIR',
    'CURL_CA_BUNDLE', 'REQUESTS_CA_BUNDLE']) {
    if (process.env[name] !== undefined) env[name] = process.env[name];
  }
  const args = ['--disable', '--silent', '--show-error', '--globoff', '--proto', '=https',
    '--connect-timeout', '10', '--max-time', '25', '--max-filesize', String(MAX_RESPONSE),
    '--user-agent', 'Learning-Rogue-CI/1.0',
    '--header', api ? 'Accept: application/vnd.github+json' : 'Accept: application/octet-stream'];
  if (api) args.push('--header', 'X-GitHub-Api-Version: 2022-11-28');
  args.push('--write-out', '\n%{http_code}', url);
  const r = spawnSync('curl', args, { env, maxBuffer: MAX_RESPONSE + 4096, timeout: 30000 });
  if (r.error) {
    if (r.error.code === 'ETIMEDOUT') return { status: 0, transient: true };
    throw r.error;
  }
  if (r.status !== 0) {
    if (transientCurl.has(r.status)) return { status: 0, transient: true };
    throw new Error('curl failed (exit ' + r.status + ') for ' + url);
  }
  const data = r.stdout;
  if (!data || data.length < 4 || !/^\n\d{3}$/.test(data.subarray(-4).toString('ascii'))) {
    throw new Error('no valid HTTP result for ' + url);
  }
  return { status: Number(data.subarray(-3).toString('ascii')), body: data.subarray(0, -4) };
}

export function fetchPinned(raw, request = publicRequest, notice = m => console.error(m)) {
  const { path, raw: rawUrl, api } = parsePinnedRawUrl(raw);
  const r = request(rawUrl, false);
  if (r.status === 200) {
    if (!Buffer.isBuffer(r.body) || r.body.length > MAX_CONTENT) throw new Error('invalid raw response for ' + path);
    return r.body;
  }
  if (!r.transient && r.status !== 408 && !(r.status >= 500 && r.status < 600)) {
    throw new Error('raw GitHub HTTP ' + r.status + ' for ' + path);
  }
  notice('Transient raw GitHub failure (' + (r.status || 'transport') + '); verifying exact pinned Contents API: ' + path);
  const response = request(api, true);
  if (response.status !== 200 || !Buffer.isBuffer(response.body)) {
    throw new Error('GitHub Contents API HTTP ' + response.status + ' for ' + path);
  }
  return decodeContents(response.body, path);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2);
  if (args.length !== 1 && !(args.length === 3 && args[1] === '-o' && args[2].length > 0)) {
    throw new Error('usage: node scripts/ci-fetch-pinned-github.mjs raw-url [-o output]');
  }
  const bytes = fetchPinned(args[0]);
  if (args.length === 3) writeFileSync(args[2], bytes);
  else process.stdout.write(bytes);
}
