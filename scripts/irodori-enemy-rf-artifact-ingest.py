"""Reconcile raw RF GitHub artifacts only. No TTS/ASR, acceptance or repo changes."""
import argparse
import hashlib
import json
import re
import shutil
import wave
from collections import Counter, defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PINNED_SOURCE = "1dec6adbad296c611d41075b9a07ad52bb7516b3"
APPROVED_ORIGINAL = 49810135300
PROVISIONAL_RUNS = {
    49809196808:("smoke","be01c95e47f05cb26f952422319eed41fc0679c5"),
    49815138698:("bulk","f6d9e17627ced43f3ff37a4aebd6c6dccf869388"),
}
ALTERNATE_IDS = {
    49788108615:{"standard-hs_00-attack-r4-0","standard-mg_02-damage-r4-0"},
    49792130761:{"standard-hs_05-attack-r4-0","standard-hs_15-attack-r4-0","standard-hs_43-damage-r4-0","standard-mg_06-attack-r4-0"},
    # This extra bundle stays optional and outside the 320 canonical lines.
    "C109":{"standard-hs_03-attack-r4-0","standard-hs_11-attack-r4-0","standard-hs_27-attack-r4-0","standard-mg_21-spawn-r4-0"},
}
HEX = re.compile(r"[0-9a-f]{64}")
SAFE_ID = re.compile(r"(?:standard|vacation)-(?:hs|mg)_[0-9]{2}-(?:spawn|attack|defense|skill|damage|defeat)")
APPROVED_NAME = re.compile(r"rf-candidate-raw-([0-9]+)-shard-([0-9]+)")
PROVISIONAL_NAME = re.compile(r"provisional-reference-raw-(smoke|bulk)-([0-9]+)")


def load(path):
    return json.loads(path.read_text(encoding="utf-8"))


def jsonl(path):
    return [json.loads(line) for line in path.read_text(encoding="utf-8").splitlines() if line.strip()]


def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def put(path, data):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def path_in(root, relative):
    relative = Path(relative)
    if relative.is_absolute() or ".." in relative.parts or not relative.parts:
        raise ValueError(f"Unsafe artifact path: {relative}")
    path = root / relative
    if not path.is_file() or path.is_symlink() or not path.resolve().is_relative_to(root.resolve()):
        raise ValueError(f"Missing or unsafe artifact member: {path}")
    return path


def check_wav(root, name, digest, size):
    path = path_in(root, name)
    if not isinstance(digest,str) or not HEX.fullmatch(digest) or not isinstance(size,int) or not 44 < size <= 8_000_000:
        raise ValueError(f"Unexpected WAV metadata: {path}")
    if path.stat().st_size != size or sha(path) != digest:
        raise ValueError(f"Artifact WAV integrity mismatch: {path}")
    with wave.open(str(path),"rb") as w:
        if w.getframerate() < 8000 or w.getnchannels() not in (1,2) or w.getnframes() <= 0:
            raise ValueError(f"Invalid PCM WAV header: {path}")
    return path


def approved_shards(needed, refs):
    groups = defaultdict(list)
    for row in needed.values():
        if row["speaker"] in refs:
            groups[row["speaker"]].append(row)
    sets = [[] for _ in range(14)]
    for _, group in sorted(groups.items(), key=lambda kv:(-len(kv[1]),kv[0])):
        sets[min(range(len(sets)),key=lambda i:(len(sets[i]),i))].extend(r["id"] for r in group)
    return [set(values) for values in sets]


def provisional_shards(needed, refs):
    speakers = sorted({r["speaker"] for r in needed.values() if r["speaker"] not in refs})
    if len(speakers)!=18:
        raise ValueError("Pinned provisional cohort must have 18 speakers")
    def rows(speakers):
        return {rid for rid,row in needed.items() if row["speaker"] in speakers}
    return {("smoke",0):rows(speakers[:2]), **{("bulk",i):rows(speakers[2:][i::3]) for i in range(3)}}


def stage(artifact, out, entry, wav, approved):
    rid = entry["id"]
    if not SAFE_ID.fullmatch(rid):
        raise ValueError(f"Invalid ID: {rid}")
    digest = entry["raw_sha256"]
    incoming = {**entry,"file":entry["attempt_key"]+".wav","artifact":artifact,"reference_status":"approved" if approved else "provisional"}
    if not re.fullmatch(re.escape(rid)+r"-r[0-9]+-[0-9]+\.wav",incoming["file"]):
        raise ValueError(f"Invalid attempt key: {incoming['file']}")
    dest=out / incoming["file"]
    if dest.exists() and sha(dest)!=digest:
        # A retry can have a different sample; preserve its identity separately
        # inside its independently named source directory, never overwrite.
        raise ValueError(f"Conflicting WAV in {artifact}: {dest.name}")
    if not dest.exists():
        shutil.copyfile(wav,dest)
    return incoming


def reconcile(manifest, ledger_path, approved_folders, provisional_folders, out, retry_run=None):
    ledger=load(ledger_path)
    ledger_sha=sha(ledger_path)
    refs=ledger["references"]
    if ledger["manifest_sha256"]!=sha(manifest):
        raise ValueError("Manifest hash differs from the pinned production ledger")
    unchanged=ledger["accepted"]
    needed={r["id"]:r for r in load(manifest)["rows"] if r["id"] not in unchanged}
    ref_counts=Counter("approved" if row["speaker"] in refs else "provisional" for row in needed.values())
    if len(unchanged)!=580 or ref_counts!={"approved":212,"provisional":108}:
        raise ValueError(f"Unexpected R0 target: adopted={len(unchanged)}, pending={ref_counts}")
    a_split,p_split=approved_shards(needed,refs),provisional_shards(needed,refs)
    seen,proof=set(),[]
    def meta(entries):
        return dict(version=1,unverified=True,revision=ledger["revision"],upstream=ledger["upstream"],
                    source_ledger_sha256=ledger_sha,production_source=PINNED_SOURCE,outputs=entries)
    for parent in approved_folders:
        for folder in sorted(parent.iterdir()) if parent.is_dir() else []:
            match=APPROVED_NAME.fullmatch(folder.name)
            if not match or not folder.is_dir():
                continue
            run,shard=map(int,match.groups())
            if run not in (APPROVED_ORIGINAL,retry_run) or not 0<=shard<14:
                raise ValueError(f"Unexpected approved shard: {folder}")
            index=load(path_in(folder,"raw-index.json"))
            if any(index.get(k)!=v for k,v in meta([]).items() if k!="outputs") or int(index["run_id"])!=run or index["shard"]!=shard:
                raise ValueError(f"Pinned approved-source fields mismatch: {folder}")
            staged=out/"approved"/folder.name
            staged.mkdir(parents=True,exist_ok=True)
            entries=[]
            for item in index["outputs"]:
                rid=item["id"]
                row=needed.get(rid)
                if rid not in a_split[shard] or not row or item["speaker"]!=row["speaker"] or item["text"]!=row["text"] or item["reference_sha256"]!=refs[row["speaker"]]["sha256"]:
                    raise ValueError(f"Approved artifact ID/reference differs from plan: {rid}")
                path=check_wav(folder,item["file"],item["raw_sha256"],item["raw_bytes"])
                entries.append(stage(folder.name,staged,item,path,True))
                seen.add(rid)
            put(staged/"raw-index.json",meta(entries))
            proof.append(dict(source=folder.name,run=run,shard=shard,rows=len(entries),errors=len(index.get("errors",[])),status="approved"))
    for run,parent in provisional_folders.items():
        cohort,commit=PROVISIONAL_RUNS[run]
        for folder in sorted(parent.iterdir()) if parent.is_dir() else []:
            match=PROVISIONAL_NAME.fullmatch(folder.name)
            if not match or not folder.is_dir():
                continue
            name,serial=match.groups()
            shard=int(serial)
            if name!=cohort or (cohort,shard) not in p_split:
                raise ValueError(f"Provisional shard name does not match run {run}: {folder}")
            def row_origin(row):
                if str(row["runId"])!=str(run) or row["sourceCommit"]!=commit or row["version"]!=1 or row["round"]!=9 or row["verdict"]!="pending" or row["reasonCodes"]!=["PROVISIONAL_REFERENCE"]:
                    raise ValueError(f"Unexpected provisional origin: {row.get('utteranceId')}")
            raw_refs={}
            for record in jsonl(path_in(folder,"references.jsonl")):
                row_origin(record)
                audio=record["rawWav"]
                speaker=record["speakerId"]
                rid=record["utteranceId"]
                if speaker in refs or speaker in raw_refs or rid not in p_split[(cohort,shard)] or needed[rid]["speaker"]!=speaker or needed[rid]["text"]!=record["text"]:
                    raise ValueError(f"Unexpected provisional reference identity: {speaker}/{rid}")
                if audio["path"]!=f"references/{speaker}/{record['round']}-{record['seed']}.wav":
                    raise ValueError(f"Incorrect provisional reference path: {speaker}")
                path=check_wav(folder,audio["path"],audio["sha256"],audio["bytes"])
                raw_refs[speaker]=(audio,path)
            staged=out/"provisional"/f"{run}-{folder.name}"
            staged.mkdir(parents=True,exist_ok=True)
            entries=[]
            for record in jsonl(path_in(folder,"index.jsonl")):
                row_origin(record)
                rid,speaker=record["utteranceId"],record["speakerId"]
                row=needed.get(rid)
                if rid not in p_split[(cohort,shard)] or not row or row["speaker"]!=speaker or row["text"]!=record["text"] or speaker not in raw_refs:
                    raise ValueError(f"Unexpected provisional utterance identity: {rid}")
                reference,reference_path=raw_refs[speaker]
                audio=record["rawWav"]
                round_id,seed=record["round"],record["seed"]
                if audio["path"]!=f"raw/{rid}/{round_id}-{seed}.wav" or record["referenceWav"]!=reference["path"]:
                    raise ValueError(f"Incorrect provisional raw/reference relation: {rid}")
                path=check_wav(folder,audio["path"],audio["sha256"],audio["bytes"])
                # Budget metadata was not available in this producer's JSONL.
                # Reproduce its exact time-budget algorithm from pinned source.
                spoken=rf["READING_OVERRIDES"].get(rid,row["text"])
                num=len(rf["normalized"](spoken))+sum("\u4e00"<=c<="\u9fff" for c in spoken)
                seconds=round(max(1.25,min(8.5,(.55+(num)*.14)*1.13)),2)
                ref_out=staged/"references"/reference["path"].split("/",1)[1]
                ref_out.parent.mkdir(parents=True,exist_ok=True)
                if not ref_out.exists():
                    shutil.copyfile(reference_path,ref_out)
                item=dict(id=rid,speaker=speaker,text=row["text"],raw_bytes=audio["bytes"],raw_sha256=audio["sha256"],
                          reference_file=str(ref_out.relative_to(staged)),reference_sha256=reference["sha256"],
                          expected_reading=rf["QA_ONLY_READINGS"].get(rid,spoken),spoken_text=spoken,seed=seed,
                          max_seconds=seconds+.35,seconds=seconds,attempt_key=f"{rid}-r{round_id}-{seed}")
                entries.append(stage(folder.name,staged,item,path,False))
                seen.add(rid)
            put(staged/"raw-index.json",meta(entries))
            proof.append(dict(source=folder.name,run=run,shard=shard,rows=len(entries),status="provisional"))
    missing=sorted(set(needed)-seen)
    counts=Counter("approved" if needed[r]["speaker"] in refs else "provisional" for r in seen)
    return dict(total=320,unique_raw_ready=len(seen),complete=not missing,missing=missing,approved_ready=counts["approved"],provisional_ready=counts["provisional"],
                reference_ledger_sha256=ledger_sha,artifacts=proof,qa_executed=False,accepted_unchanged=580)


def isolate_alternates(roots, out):
    if not roots.is_dir():
        return 0
    count=0
    for folder in sorted(roots.iterdir()):
        if folder.name not in ("C107","C108","C109") or not folder.is_dir():
            continue
        allow=ALTERNATE_IDS[{"C107":49788108615,"C108":49792130761,"C109":"C109"}[folder.name]]
        dest=out/folder.name
        dest.mkdir(parents=True,exist_ok=True)
        for path in folder.rglob("*"):
            if path.is_file() and not path.is_symlink() and path.stem in allow and path.suffix in (".wav",".ogg") and path.stat().st_size<=8_000_000:
                shutil.copyfile(path,dest/path.name)
                count+=1
    return count


def main():
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--manifest",type=Path,required=True)
    ap.add_argument("--reference-ledger",type=Path,required=True)
    ap.add_argument("--downloads",type=Path,required=True)
    ap.add_argument("--out",type=Path,required=True)
    ap.add_argument("--approved-retry-run",type=int)
    ap.add_argument("--require-complete",action="store_true")
    a=ap.parse_args()
    if a.out.resolve().is_relative_to(ROOT):
        ap.error("assembly output must be a temporary directory outside the source checkout")
    a.out.mkdir(parents=True,exist_ok=True)
    result=reconcile(a.manifest,a.reference_ledger,[a.downloads/"approved",a.downloads/"approved-retry"],
        {r:a.downloads/f"provisional-{r}" for r in PROVISIONAL_RUNS},a.out,a.approved_retry_run)
    result["isolated_alternate_files"]=isolate_alternates(a.downloads/"alternate",a.out/"alternate-not-in-qa")
    put(a.out/"coverage.json",result)
    print(json.dumps(result,ensure_ascii=False))
    if a.require_complete and not result["complete"]:
        raise SystemExit("Coverage incomplete; no ASR was run")


import runpy
rf=runpy.run_path(str(Path(__file__).with_name("irodori-enemy-rf.py")))
if __name__=="__main__":
    main()
