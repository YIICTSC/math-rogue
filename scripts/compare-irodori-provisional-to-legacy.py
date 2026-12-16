import hashlib,json,shutil,sys
from pathlib import Path
root,source,out=map(Path,sys.argv[1:]);out.mkdir(parents=True,exist_ok=True)
m=json.loads((source/"docs/irodori-enemy-rf-manifest.json").read_text(encoding="utf-8")); rows={r["id"]:r for r in m["rows"]}
l=json.loads((source/"docs/irodori-enemy-rf-progress.json").read_text(encoding="utf-8"))
report=[]
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
for idx in sorted(root.rglob("references.jsonl")):
 for line in idx.read_text(encoding="utf-8").splitlines():
  item=json.loads(line); rid=item["utteranceId"]; row=rows[rid]; sid=row["speaker"];assert sid==item["speakerId"]
  assert sid not in l["references"] and rid not in l["accepted"]
  old=source/row["path"];new=idx.parent/item["rawWav"]["path"]
  assert old.is_file() and new.is_file() and sha(new)==item["rawWav"]["sha256"]
  assert old.read_bytes()[:4]==b"OggS"
  pair=out/sid;pair.mkdir()
  shutil.copyfile(old,pair/"1-legacy.ogg")
  shutil.copyfile(new,pair/"2-provisional.wav")
  report.append(dict(speakerId=sid,role=row["role"],expectedGender=row["gender"],canonicalId=rid,canonicalText=row["text"],legacyPath=row["path"],legacySha256=sha(old),referenceArtifactPath=item["rawWav"]["path"],referenceSha256=sha(new),
    provisionalMs=item["rawWav"]["durationMs"],legacyListenFile=f"{sid}/1-legacy.ogg",provisionalListenFile=f"{sid}/2-provisional.wav",verdict="pending",reason="Canonical in-game slot matches fictional speaker and line. Perceived likeness and naturalness require listening; filename alone proves neither."))
assert len(report)==18 and len({x["speakerId"] for x in report})==18
(out/"comparison.json").write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding="utf-8")
guide=["# 仮参照18話者の試聴（既存 → 仮参照）","1-legacy.ogg が従来音声、2-provisional.wav が未承認参照。変換・音量調整はしていません。各ペアは同じキャラクターの同じ台詞。","比較音源の出所までを検証。似ているか、台詞外の声がないか、自然かは未判定。",""]
for r in sorted(report,key=lambda x:x["speakerId"]):guide.append(f'- {r["speakerId"]} / {r["role"]}：{r["canonicalText"]}')
(out/"README.md").write_text("\n".join(guide)+"\n",encoding="utf-8")
print(json.dumps({"same_line_legacy_comparison_pairs":len(report),"all_unapproved":True}))
