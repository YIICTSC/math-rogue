import hashlib,json,subprocess,sys
from pathlib import Path
root,source,out=map(Path,sys.argv[1:]);out.mkdir(parents=True,exist_ok=True)
m=json.loads((source/"docs/irodori-enemy-rf-manifest.json").read_text(encoding="utf-8")); rows={r["id"]:r for r in m["rows"]}
l=json.loads((source/"docs/irodori-enemy-rf-progress.json").read_text(encoding="utf-8"))
report=[]
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def run(c):return subprocess.check_output(c,text=True).strip()
def duration(p): return float(run(["ffprobe","-v","error","-show_entries","format=duration","-of","default=nw=1:nk=1",str(p)]))
for idx in sorted(root.rglob("references.jsonl")):
 for line in idx.read_text(encoding="utf-8").splitlines():
  item=json.loads(line); rid=item["utteranceId"]; row=rows[rid]; sid=row["speaker"];assert sid==item["speakerId"]
  assert sid not in l["references"] and rid not in l["accepted"]
  old=source/row["path"];new=idx.parent/item["rawWav"]["path"]
  assert old.is_file() and new.is_file() and sha(new)==item["rawWav"]["sha256"]
  dur_old=duration(old);dur_new=duration(new)
  combined=out/f"{sid}.mp3"
  subprocess.run(["ffmpeg","-v","error","-y","-i",str(old),"-i",str(new),"-f","lavfi","-t","0.65","-i","anullsrc=r=24000:cl=mono","-filter_complex","[0:a]aresample=24000,aformat=channel_layouts=mono,asetpts=PTS-STARTPTS[a];[1:a]aresample=24000,aformat=channel_layouts=mono,asetpts=PTS-STARTPTS[b];[a][2:a][b]concat=n=3:v=0:a=1[out]","-map","[out]","-codec:a","libmp3lame","-q:a","3",str(combined)],check=True)
  report.append(dict(speakerId=sid,role=row["role"],expectedGender=row["gender"],canonicalId=rid,canonicalText=row["text"],legacyPath=row["path"],legacySha256=sha(old),referenceArtifactPath=item["rawWav"]["path"],referenceSha256=sha(new),
    legacyMs=round(dur_old*1000),provisionalMs=round(dur_new*1000),provisionalBeginsAtMs=round((dur_old+.65)*1000),listenFile=combined.name,verdict="pending",reason="Canonical in-game slot matches fictional speaker and line. Perceived likeness and naturalness require listening; filename alone proves neither."))
assert len(report)==18 and len({x["speakerId"] for x in report})==18
(out/"comparison.json").write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding="utf-8")
guide=["# 仮参照18話者の試聴（既存 → 仮参照）","前半がゲーム内の従来音声、0.65秒の間をおいて後半が今回の未承認参照。各ペアは同じキャラクターの同じ台詞。","比較音源の出所までを検証。似ているか、台詞外の声がないか、自然かは未判定。",""]
for r in sorted(report,key=lambda x:x["speakerId"]):guide.append(f'- {r["speakerId"]} / {r["role"]}：{r["canonicalText"]}（後半開始 {r["provisionalBeginsAtMs"]/1000:.2f} 秒）')
(out/"README.md").write_text("\n".join(guide)+"\n",encoding="utf-8")
print(json.dumps({"same_line_legacy_comparison_pairs":len(report),"minimum_legacy_ms":min(r["legacyMs"] for r in report),"all_unapproved":True,"durational_flags_over_33pct":sum(abs(r["legacyMs"]-r["provisionalMs"])/r["legacyMs"]>.33 for r in report)}))
