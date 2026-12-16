"""Audit the provisional 108 line WAVs without acting on approval or production."""
import array, hashlib, json, sys, wave
from collections import Counter
from pathlib import Path

root=Path(sys.argv[1]); output=Path(sys.argv[2])
runs={"smoke":("49809196808","be01c95e47f05cb26f952422319eed41fc0679c5"),"bulk":("49815138698","f6d9e17627ced43f3ff37a4aebd6c6dccf869388")}
ids=set()
speaker_to_files={}
metrics=[]
def analyze(where,item,kind,seen_wave):
    raw=item["rawWav"]
    f=(where/raw["path"]).resolve()
    assert f.is_relative_to(where.resolve()) and f not in seen_wave, str(f)
    seen_wave.add(f)
    data=f.read_bytes()
    assert hashlib.sha256(data).hexdigest()==raw["sha256"] and len(data)==raw["bytes"],str(f)
    with wave.open(str(f),"rb") as w:
        rate,channels,width,frames=w.getframerate(),w.getnchannels(),w.getsampwidth(),w.getnframes()
        assert rate>12000 and 1<=channels<=2 and width==2 and frames>0
        assert abs(raw["durationMs"]-round(frames/rate*1000))<2
        pcm=array.array("h", w.readframes(frames))
        if sys.byteorder=="big":pcm.byteswap()
        peak=max(abs(x) for x in pcm)
        nonquiet=[i for i in range(0,len(pcm),channels) if max(abs(x) for x in pcm[i:i+channels])>=328]
        first,last=(nonquiet[0],nonquiet[-1]) if nonquiet else (0,0)
        lead=round(first/channels/rate*1000); tail=round((len(pcm)-last-1)/channels/rate*1000)
        clips=sum(abs(x)>=32760 for x in pcm)
    why=[]
    if not nonquiet:why.append("NO_SPEECH_LEVEL_AUDIO")
    if lead>=350:why.append("LEADING_QUIET_350MS")
    if tail>=500:why.append("TRAILING_QUIET_500MS")
    if clips/max(1,len(pcm))>.001:why.append("CLIP_FRACTION_OVER_0_1_PERCENT")
    metrics.append(dict(kind=kind,speakerId=item["speakerId"],utteranceId=item["utteranceId"],ms=raw["durationMs"],rate=rate,channels=channels,bytes=len(data),peak=peak,leadMs=lead,tailMs=tail,clipSamples=clips,flags=why))
    return raw["path"]
def lines(where,file):
    return [json.loads(l) for l in (where/file).read_text(encoding="utf-8").splitlines() if l.strip()]
for where in sorted(root.rglob("index.jsonl")):
    where=where.parent
    cohort="smoke" if "smoke" in str(where) else "bulk"
    refs={}
    seen=set()
    def provenance(item):
        assert item["version"]==1 and (item["runId"],item["sourceCommit"])==runs[cohort]
        assert item["verdict"]=="pending" and item["reasonCodes"]==["PROVISIONAL_REFERENCE"]
        assert item["round"]==9 and isinstance(item["seed"],int)
    for item in lines(where,"references.jsonl"):
        provenance(item)
        speaker=item["speakerId"]
        assert speaker not in refs and speaker not in speaker_to_files
        ref=analyze(where,item,"reference",seen)
        assert ref==f'references/{speaker}/9-{item["seed"]}.wav'
        refs[speaker]=ref
        speaker_to_files[speaker]=0
    for item in lines(where,"index.jsonl"):
        provenance(item)
        rid=item["utteranceId"];speaker=item["speakerId"]
        assert rid not in ids and item["referenceWav"]==refs[speaker]
        assert item["gameplayOgg"] is None and item["asr"] is None
        assert analyze(where,item,"line",seen)==f'raw/{rid}/9-{item["seed"]}.wav'
        ids.add(rid);speaker_to_files[speaker]+=1
    assert seen==set(p.resolve() for p in where.rglob("*.wav")),where
assert len(ids)==108 and len(speaker_to_files)==18 and set(speaker_to_files.values())=={6}
assert len(metrics)==126
summary=dict(lines=len(ids),provisionalSpeakers=len(speaker_to_files),wavFiles=len(metrics),unitCounts=dict(Counter((m["kind"]+" "+f) for m in metrics for f in m["flags"])),
  naturalness="not evaluated",sameSpeakerAcousticSimilarity="not evaluated",referenceBinding="per-utterance provenance and exact artifact WAV digests verified")
output.write_text(json.dumps(dict(summary=summary,rows=metrics),ensure_ascii=False,indent=2),encoding="utf-8")
print(json.dumps(summary,ensure_ascii=False))
