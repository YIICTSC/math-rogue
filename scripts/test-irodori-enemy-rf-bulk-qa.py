"""Unit coverage for raw artifact ingestion and the hold policy; no ASR or audio tools."""
from copy import deepcopy
import hashlib
import json
from pathlib import Path
import runpy
import tempfile
import unittest

qa = runpy.run_path(str(Path(__file__).with_name("irodori-enemy-rf-bulk-qa.py")))
prepare = qa["prepared_candidates"]
stage = qa["stage_classification"]


class Fixture(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.folder = Path(self.tmp.name)
        self.indices = [self.folder / "raw-index.json"]
        self.rids = ("standard-hs_00-attack", "standard-mg_06-attack")
        self.rows = {self.rids[0]: dict(speaker="ENEMY_HS_00", text="静かに。"), self.rids[1]: dict(speaker="ENEMY_MG_06", text="棘よ、走れ！")}
        self.refs = {"ENEMY_HS_00":{"sha256":"a"*64}}
        self.ledger_sha = "5"*64
        self.payload = dict(version=1, revision="revision", upstream="upstream", unverified=True, source_ledger_sha256=self.ledger_sha, outputs=[])
        for i, rid in enumerate(self.rids):
            wave = b"RIFFtestWAVE fixture " + bytes([i])
            file = rid+"-r4-0.wav"
            (self.folder/file).write_bytes(wave)
            item = dict(id=rid, **self.rows[rid], file=file,max_seconds=2.1, raw_sha256=hashlib.sha256(wave).hexdigest(),reference_sha256=("a" if i==0 else "b")*64)
            if i:
                item["reference_status"] = "provisional"
            self.payload["outputs"].append(item)

    def invoke(self, payload=None):
        self.indices[0].write_text(json.dumps(self.payload if payload is None else payload),encoding="utf-8")
        return prepare(self.indices,set(self.rids),self.rows,"revision","upstream",self.refs,self.ledger_sha)

    def test_reference_split_and_never_auto_accept_provisional(self):
        result=self.invoke()
        self.assertEqual({row["reference_status"] for _,row in result.values()},{"approved","provisional"})
        self.assertEqual(stage("pass_reading","pass_reading","approved"),"candidate_pass")
        self.assertEqual(stage("pass_reading","pass_reading","provisional"),"hold_provisional_reference")

    def test_metadata_and_provenance_fail_closed(self):
        for target,key,value in [(1,"reference_status","approved"),(1,"reference_status",None),(0,"reference_sha256","b"*64),
                                 (0,"file","../"+self.rids[0]+".wav"),(0,"text","別の台詞"),(0,"raw_sha256","d"*64)]:
            bad=deepcopy(self.payload)
            bad["outputs"][target][key]=value
            with self.assertRaises(ValueError):
                self.invoke(bad)
        for key,value in [("source_ledger_sha256","d"*64),("unverified",False),("revision","changed")]:
            bad=deepcopy(self.payload)
            bad[key]=value
            with self.assertRaises(ValueError):
                self.invoke(bad)

    def test_undercoverage_returns_only_existing_candidates_for_barrier(self):
        partial=deepcopy(self.payload)
        partial["outputs"].pop()
        self.assertEqual({rid for rid,_ in self.invoke(partial)},{self.rids[0]})


if __name__ == "__main__":
    unittest.main()
