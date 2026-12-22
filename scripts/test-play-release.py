import importlib.util
import json
import os
from pathlib import Path
import runpy
import unittest
from unittest.mock import MagicMock, patch

play = runpy.run_path(str(Path(__file__).with_name("play-release.py")))


class ReleaseTests(unittest.TestCase):
    def test_reservations_preserve_legacy_and_pin_new_name(self):
        source = '    versionCode 30\n    versionName "1.0.8"\n'
        original_history = {"49976229762": 29, "50998344129": 30}
        gradle, ledger = MagicMock(), MagicMock()
        gradle.read_text.side_effect = lambda: source_box[0]
        gradle.write_text.side_effect = lambda text: source_box.__setitem__(0, text)
        ledger.read_text.side_effect = lambda: ledger_box[0]
        ledger.write_text.side_effect = lambda text: ledger_box.__setitem__(0, text)
        source_box = [source]
        ledger_box = [json.dumps(original_history)]
        namespace = play["reserve"].__globals__
        with patch.dict(namespace, GRADLE=gradle, LEDGER=ledger):
            self.assertEqual(play["reserve"]("50998344129", 30, "1.0.8"), (30, "1.0.8"))
            self.assertEqual(play["retry_code"]("50998344129"), 30)
            gradle.write_text.assert_not_called()
            ledger.write_text.assert_not_called()
            self.assertEqual(play["reserve"]("100", 30, "1.1.1"), (31, "1.1.1"))
            self.assertEqual(source_box[0], '    versionCode 31\n    versionName "1.1.1"\n')
            self.assertEqual(json.loads(ledger_box[0]), {
                **original_history, "100": {"code": 31, "version_name": "1.1.1"}})
            self.assertEqual(play["retry_code"]("100"), 31)
            with self.assertRaisesRegex(ValueError, "cannot be used with retry_run"):
                play["retry_code"]("100", "1.1.1")
            self.assertEqual(play["reserve"]("101", 34, "1.2.0"), (35, "1.2.0"))
            self.assertEqual(play["reserve"]("100", 35, "1.1.1"), (31, "1.1.1"))
            with self.assertRaisesRegex(ValueError, "already reserved"):
                play["reserve"]("100", 35, "9.9.9")
            self.assertEqual(gradle.write_text.call_count, 2)
            self.assertEqual(ledger.write_text.call_count, 2)
            self.assertEqual(play["reserve"]("102", 36), (37, "1.2.0"))
            with self.assertRaisesRegex(ValueError, "original GitHub Actions run ID"):
                play["retry_code"]("100\n")
            with self.assertRaisesRegex(ValueError, "No Play reservation"):
                play["retry_code"]("999")

    def test_explicit_and_dispatched_default_app_metadata(self):
        dispatched = '        versionName "1.0.8"\n        versionCode 30\n'
        latest = "        versionName '1.4.0'  \n        versionCode 45  \n"
        chosen = play["resolve_name"](dispatched)
        self.assertEqual(chosen, "1.0.8")
        self.assertEqual(play["resolve_name"](dispatched, "1.1.1"), "1.1.1")
        self.assertEqual(play["gradle_source"](latest, chosen, 46),
                         "        versionName '1.0.8'  \n        versionCode 46  \n")
        self.assertEqual(play["gradle_source"](dispatched, '1.1.1'),
                         '        versionName "1.1.1"\n        versionCode 30\n')

    def test_rejects_noncanonical_names_before_writing_gradle(self):
        source = '    versionCode 30\n    versionName "1.0.8"\n'
        for value in ["1", "1.1", "1.2.3.4", "1..1", " 1.1.1", "1.1.1 ",
                      "1.1.1\ncode=7", '1.1.1";exit 1', "1.1.$(id)", "１.１.１", "01.1.1",
                      "1.1.1-beta", "1." + "1" * 50 + ".1"]:
            with self.subTest(value=value), self.assertRaisesRegex(ValueError, "version_name"):
                play["resolve_name"](source, value)
        with self.assertRaisesRegex(ValueError, "versionName"):
            play["gradle_source"](source * 2, "1.1.1", 31)
        with self.assertRaisesRegex(ValueError, "versionCode"):
            play["gradle_source"]('    versionName "1.0.8"\n', "1.1.1", 31)
        with self.assertRaisesRegex(ValueError, "versionCode"):
            play["gradle_source"](source, "1.1.1", 2_100_000_001)

    def setUp(self):
        self.api = MagicMock()
        self.api.bundles().list().execute.return_value = {"bundles": [{"versionCode": 19}]}
        self.api.apks().list().execute.return_value = {"apks": [{"versionCode": 20}]}
        self.api.tracks().list().execute.return_value = {"tracks": [
            {"releases": [{"versionCodes": ["21", "22"]}]}]}
        self.api.tracks().get().execute.return_value = {"releases": [
            {"status": "completed", "versionCodes": ["21"]},
            {"status": "draft", "name": "Actions AAB 22", "versionCodes": ["22"]}]}

    def upload(self, result):
        self.api.bundles().upload.return_value.next_chunk.return_value = (None, {"versionCode": result})
        with patch.dict(os.environ, GITHUB_RUN_ID="101", EXPECTED_CODE="23"), patch.dict(
                "sys.modules", {"googleapiclient.http": MagicMock()}):
            return play["execute"](self.api, {}, "upload")

    @unittest.skipUnless(importlib.util.find_spec("googleapiclient"),
                         "Install google-api-python-client to test chunk transport")
    def test_resume_response(self):
        from http.server import BaseHTTPRequestHandler, HTTPServer
        from threading import Thread

        class Receiver(BaseHTTPRequestHandler):
            def do_PUT(self):
                self.send_response(308)
                self.send_header("Range", "bytes=0-1023")
                self.end_headers()

        with HTTPServer(("127.0.0.1", 0), Receiver) as server:
            worker = Thread(target=server.handle_request, daemon=True)
            worker.start()
            transport = play["upload_transport"]()
            self.assertEqual(transport.timeout, 180)
            transport.proxy_info = None  # loopback test server
            response, _ = transport.request(f"http://127.0.0.1:{server.server_port}/", "PUT")
            self.assertEqual(response.status, 308)
            self.assertEqual(response["range"], "bytes=0-1023")
            transport.close()
            worker.join(2)

    def test_draft(self):
        self.assertEqual(play["latest"](self.api, {}), 22)
        self.assertTrue(self.upload(23))
        releases = self.api.tracks().update.call_args.kwargs["body"]["releases"]
        self.assertEqual([r["versionCodes"] for r in releases], [["21"], ["23"]])
        self.assertEqual(releases[-1]["status"], "draft")
        self.api.commit.assert_called_once_with(changesNotSentForReview=True)
        self.api.tracks().get().execute.return_value = {"releases": releases}
        self.assertFalse(self.upload(23))
        self.api.commit.assert_called_once()

    def test_lost_response(self):
        request = self.api.bundles().upload()
        request.next_chunk.side_effect = [TimeoutError(), (None, {"versionCode": 23})]
        self.assertTrue(self.upload(23))
        self.assertEqual(request.next_chunk.call_count, 2)
        request.http.http.close.assert_called_once()

    def test_reconcile(self):
        from unittest.mock import mock_open
        bundles = self.api.bundles().list().execute
        bundles.side_effect = [{}, {"bundles": [{"versionCode": 23,
                               "sha256": play["hashlib"].sha256(b"test").hexdigest()}]}]
        request = self.api.bundles().upload()
        request.next_chunk.side_effect = TimeoutError()
        with patch("builtins.open", mock_open(read_data=b"test")), patch(
                "hashlib.file_digest", return_value=play["hashlib"].sha256(b"test")):
            self.assertTrue(self.upload(23))
        self.assertEqual(request.next_chunk.call_count, 1)

    def test_pending_commit(self):
        pending = RuntimeError("Some of the Android App Bundle uploads are not completed yet.")
        pending.resp = MagicMock(status=400)
        self.api.commit.return_value.execute.side_effect = [pending, None]
        with patch("time.sleep") as sleep:
            self.assertTrue(self.upload(23))
            sleep.assert_called_once_with(45)
        self.api.bundles().upload.assert_called_once()
        self.assertEqual(self.api.commit.call_count, 2)
        self.assertTrue(all(c.kwargs["changesNotSentForReview"] for c in self.api.commit.call_args_list))

    def test_review_opt_in(self):
        error = RuntimeError("Changes are sent for review automatically.")
        error.resp = MagicMock(status=400)
        self.api.commit.return_value.execute.side_effect = [error, error, None]
        with patch.dict(os.environ, ALLOW_AUTO_REVIEW="false"):
            with self.assertRaisesRegex(RuntimeError, "explicit"):
                play["commit_draft"](self.api, {})
        self.api.commit.assert_called_once_with(changesNotSentForReview=True)
        with patch.dict(os.environ, ALLOW_AUTO_REVIEW="true"):
            self.assertTrue(self.upload(23))
        self.api.commit.assert_called_with()
        self.assertEqual(self.api.tracks().update.call_args.kwargs["body"]["releases"][-1]["status"], "draft")

    def test_unrelated_commit_error(self):
        error = RuntimeError("Invalid track")
        error.resp = MagicMock(status=400)
        self.api.commit.return_value.execute.side_effect = error
        with self.assertRaisesRegex(RuntimeError, "Invalid track"):
            self.upload(23)
        self.api.commit.assert_called_once()

    def test_mismatch(self):
        with self.assertRaises(RuntimeError):
            self.upload(24)
        self.api.commit.assert_not_called()

    def test_manual_draft(self):
        with self.assertRaises(RuntimeError):
            play["retained"]([{"status": "draft", "name": "Manual", "versionCodes": ["22"]}], 23)


if __name__ == "__main__":
    unittest.main()
