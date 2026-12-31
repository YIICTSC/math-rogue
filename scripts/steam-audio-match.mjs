// Compare only decoded audio from the repository; this never re-encodes music.
// A conservative false-negative is safe (both original and alternate ship).
import { spawn, spawnSync } from 'node:child_process';

const rate = 4000;
export async function resolveSteamFfmpeg() {
  const optional = (await import('ffmpeg-static')).default;
  for (const candidate of [process.env.STEAM_TEST_FFMPEG, 'ffmpeg', optional]) {
    if (candidate && spawnSync(candidate, ['-version'], { stdio: 'ignore' }).status === 0) return candidate;
  }
  throw new Error('Install FFmpeg before building the Steam audio size audit (no unverified deletion).');
}

function comparisonPCM(ffmpeg, absolute, channels) {
  return new Promise((resolve, reject) => {
    const child = spawn(ffmpeg, ['-nostdin', '-v', 'error', '-xerror', '-i', absolute,
      '-map', '0:a:0', '-vn', '-sn', '-dn', '-ac', String(channels), '-ar', String(rate), '-f', 's16le', '-'],
    { stdio: ['ignore', 'pipe', 'pipe'] });
    const chunks = [];
    let bytes = 0, tooLarge = false;
    child.stdout.on('data', chunk => {
      if (tooLarge) return;
      bytes += chunk.length;
      if (bytes > 32_000_000) { tooLarge = true; child.kill(); return; }
      chunks.push(chunk);
    });
    child.stderr.resume();
    child.on('error', reject);
    child.on('close', code => code === 0 && bytes > 0 && !tooLarge && bytes % (channels * 2) === 0
      ? resolve(Buffer.concat(chunks, bytes)) : reject(new Error('Audio comparison decode failed')));
  });
}
function metrics(a, b, channels, ch, lag, start, end, maxSamples = Infinity) {
  const aFrames = a.length / (channels * 2), bFrames = b.length / (channels * 2);
  const first = Math.max(start, 0, -lag), last = Math.min(end, aFrames, bFrames - lag);
  if (last <= first) return { score: 1, ratio: 1, rmsA: 0, rmsB: 0, count: 0 };
  const step = Math.max(1, Math.floor((last - first) / maxSamples));
  let xx = 0, yy = 0, xy = 0, count = 0;
  for (let i = first; i < last; i += step) {
    const x = a.readInt16LE((i * channels + ch) * 2);
    const y = b.readInt16LE(((i + lag) * channels + ch) * 2);
    xx += x*x; yy += y*y; xy += x*y; count++;
  }
  const rmsA = Math.sqrt(xx / count), rmsB = Math.sqrt(yy / count);
  if (rmsA < 8 && rmsB < 8) return { score: 1, ratio: 1, rmsA, rmsB, count };
  return { score: xx > 0 && yy > 0 ? xy/Math.sqrt(xx*yy) : 0, ratio: xx > 0 ? Math.sqrt(yy/xx) : Infinity, rmsA, rmsB, count };
}

function edgeRms(a, channels, ch, start, end) {
  let xx = 0;
  for (let i = start; i < end; i++) {
    const x = a.readInt16LE((i * channels + ch) * 2);
    xx += x*x;
  }
  return end > start ? Math.sqrt(xx/(end-start)) : 0;
}
function alignedMatch(a, b, channels, lag) {
  const aFrames = a.length / (2 * channels), bFrames = b.length / (2 * channels);
  const first = Math.max(0, -lag), last = Math.min(aFrames, bFrames - lag);
  if (last <= first || (last-first) < .9*Math.max(aFrames,bFrames)) return false;
  for (let ch = 0; ch < channels; ch++) {
    const total = metrics(a,b,channels,ch,lag,first,last);
    if (total.score < .985 || total.ratio < .85 || total.ratio > 1.18) return false;
    // Encoders may add silent padding; don't discard an alternate containing
    // an audible intro, tail or inserted sound even if most of its song matches.
    const aLimit = Math.max(16,total.rmsA*.06), bLimit = Math.max(16,total.rmsB*.06);
    if (edgeRms(a,channels,ch,0,first) > aLimit || edgeRms(a,channels,ch,last,aFrames) > aLimit
      || edgeRms(b,channels,ch,0,first+lag) > bLimit || edgeRms(b,channels,ch,last+lag,bFrames) > bLimit) return false;
    // Cover every decoded sample in half-second windows, not just selected
    // stretches. A different arrangement or local edit should remain shipped.
    for (let start = first; start < last; start += rate/2) {
      const block = metrics(a,b,channels,ch,lag,start,Math.min(last,start+rate/2));
      if (block.score < .94 || block.ratio < .8 || block.ratio > 1.25) return false;
    }
  }
  return true;
}
export function sameSteamDecodedAudio(a,b,channels) {
  if (![1,2].includes(channels) || !a.length || !b.length || a.length%(2*channels) || b.length%(2*channels)) return false;
  const n=Math.min(a.length,b.length)/(2*channels);
  // Delay tolerance is at most 250 ms and 10% of a short effect.
  if (Math.abs(a.length-b.length)/(2*channels)>Math.min(rate/4,n*.1)) return false;
  if (alignedMatch(a,b,channels,0)) return true;
  const maxLag=Math.min(Math.floor(rate*.12),Math.floor(n*.1));
  let best=-1, bestLag=0;
  const scoreAt = lag => {
    let score=0;
    for(let ch=0;ch<channels;ch++) score+=metrics(a,b,channels,ch,lag,0,n,4096).score;
    return score/channels;
  };
  // Align codec delay; both channels must use the same lag.
  for(let lag=-maxLag;lag<=maxLag;lag+=4){
    const score=scoreAt(lag);
    if(score>best || (score===best && Math.abs(lag)<Math.abs(bestLag))){best=score;bestLag=lag;}
  }
  const approx=bestLag;
  for(let lag=Math.max(-maxLag,approx-3);lag<=Math.min(maxLag,approx+3);lag++){
    const score=scoreAt(lag);
    if(score>best || (score===best && Math.abs(lag)<Math.abs(bestLag))){best=score;bestLag=lag;}
  }
  return alignedMatch(a,b,channels,bestLag);
}

export async function matchesSteamCanonical(ffmpeg, alternate, canonical, channels) {
  const [a,b] = await Promise.all([comparisonPCM(ffmpeg,alternate,channels),comparisonPCM(ffmpeg,canonical,channels)]);
  return sameSteamDecodedAudio(a,b,channels);
}
