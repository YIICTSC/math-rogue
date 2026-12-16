"""Synthetic fixture tests only; no generated candidates, writes, or approvals."""
import importlib.util
import json
from pathlib import Path
import unittest

spec=importlib.util.spec_from_file_location('wave',Path(__file__).with_name('verify-irodori-enemy-wave.py'))
wave=importlib.util.module_from_spec(spec)
spec.loader.exec_module(wave)
BASE='a'*40
OLD=b'OggS fake old fixture'
NEW=b'OggS fake new fixture'
HISTORY='standard-hs_01-spawn'
SLOT='vacation-mg_02-attack'
MISC='standard-hs_42-defeat'
def row(i):
    return {'id':i,'path':wave.canonical(i)[1]}
def encoded(data):
    return json.dumps(data).encode()

class Tests(unittest.TestCase):
    def setUp(self):
        self.catalog=encoded({'rows':[row(HISTORY),row(SLOT),row(MISC)]})
        self.historical=encoded({'total':3,'accepted':[{**row(HISTORY),'sha256':wave.sha(OLD)}]})
        self.approval={**row(SLOT),'oldSha256':wave.sha(OLD),'newSha256':wave.sha(NEW),'rawSha256':'f'*64,
            'decision':'passed','reviewEvidence':'fixture-only:1','runtimeCapMs':7500}
        self.wrapper={'schema':1,'baseCommit':BASE,'catalogSha256':wave.sha(self.catalog),
            'productionCommit':'b'*40,'approvalReportSha256':'c'*64,'approved':[self.approval]}
    def validate(self):
        return wave.validate_documents(self.catalog,self.historical,encoded(self.wrapper),BASE,
            historical_count=1,catalog_count=3,catalog_hash=wave.sha(self.catalog))
    def test_fixture_valid(self):
        h,v,_=self.validate()
        self.assertEqual((list(h),list(v)),([HISTORY],[SLOT]))
        self.assertEqual(wave.validate_audio(self.approval,OLD,NEW,lambda _:500),500)
    def test_duplicate_json_fields_fail(self):
        with self.assertRaisesRegex(ValueError,'Duplicate'):wave.load_json(b'{"a":1,"a":2}')
    def test_no_approval_fails(self):
        self.wrapper['approved']=[]
        with self.assertRaisesRegex(ValueError,'No approvals'):self.validate()
    def test_old_release_or_duplicate_fail(self):
        self.wrapper['approved']=[{**self.approval,**row(HISTORY),'runtimeCapMs':2600}]
        with self.assertRaisesRegex(ValueError,'already-published'):self.validate()
        self.wrapper['approved']=[self.approval.copy(),self.approval]
        with self.assertRaisesRegex(ValueError,'Duplicate'):self.validate()
    def test_pending_and_metadata_forgery_fail(self):
        self.approval['decision']='pending'
        with self.assertRaisesRegex(ValueError,'passed review'):self.validate()
        self.approval['decision']='passed';self.approval['runtimeCapMs']=9600
        with self.assertRaisesRegex(ValueError,'Untrusted runtime cap'):self.validate()
    def test_wrong_base_fails(self):
        self.wrapper['baseCommit']='b'*40
        with self.assertRaisesRegex(ValueError,'different exact base'):self.validate()
    def test_invalid_paths_and_byte_hashes_are_rejected(self):
        self.approval['path']='public/sfx/enemy-voices/../../clip.ogg'
        with self.assertRaisesRegex(ValueError,'Unmatched ID/path'):self.validate()
        with self.assertRaisesRegex(ValueError,'Old clip hash'):wave.validate_audio(self.approval,NEW,NEW)
        with self.assertRaisesRegex(ValueError,'Approved OGG bytes'):wave.validate_audio(self.approval,OLD,OLD)
    def test_decode_duration_must_fit_verified_runtime(self):
        with self.assertRaisesRegex(ValueError,'playback window'):wave.validate_audio(self.approval,OLD,NEW,lambda _:7500.1)
    def test_exact_diff_excludes_unexpected_files(self):
        p=self.approval['path'];touched={p,wave.VERIFIER,wave.WAVE}
        wave.diff_policy([p],touched,{wave.VERIFIER})
        with self.assertRaisesRegex(ValueError,'Unexpected release diff'):wave.diff_policy([p],touched|{'doc.zip'},{wave.VERIFIER})
        with self.assertRaisesRegex(ValueError,'Unexpected support'):wave.diff_policy([p],touched,{'doc.zip'})

if __name__=='__main__':
    unittest.main()
