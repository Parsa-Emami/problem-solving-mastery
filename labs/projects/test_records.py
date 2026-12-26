"""Run both command-line programs with temporary, synthetic input only."""

import json
from pathlib import Path
import subprocess
import tempfile
import unittest


HERE = Path(__file__).resolve().parent


class History(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        folder = tempfile.TemporaryDirectory()
        cls.addClassCleanup(folder.cleanup)
        cls.program = Path(folder.name) / "history"
        subprocess.run(["rustc", "--edition=2021", HERE / "history.rs", "-o", cls.program],
                       check=True, timeout=60)

    def notebook(self, mode, content):
        with tempfile.TemporaryDirectory() as folder:
            source = Path(folder) / "notes.txt"
            source.write_bytes(content)
            return subprocess.run([self.program, mode, source], cwd=folder, capture_output=True, timeout=10)

    def test_exp301__preview_archive_and_shared_history(self):
        source = "blue leaf\r\n  blå sjö\nblue sky\n \t\n水\u2003seven".encode()
        for mode, copies in [("preview", 0), ("archive", 4), ("intern", 3)]:
            with self.subTest(mode=mode):
                result = self.notebook(mode, source)
                self.assertEqual(result.returncode, 0, result.stderr)
                self.assertEqual(result.stdout, "blue\nblå\nblue\n\n水\n".encode())
                self.assertEqual(result.stderr, f"records=5 owned={copies}\n".encode())

    def test_exp301__case_sensitive_reuse_and_invalid_text(self):
        changed = self.notebook("intern", "blue leaf\nblå sjö\nBlue sky\n".encode())
        self.assertEqual(changed.returncode, 0)
        self.assertEqual(changed.stdout, "blue\nblå\nBlue\n".encode())
        self.assertEqual(changed.stderr, b"records=3 owned=3\n")
        for mode, data in [("archive", b"blue leaf\n\xff\n"), ("invalid", b"blue")]:
            result = self.notebook(mode, data)
            self.assertEqual(result.returncode, 2)
            self.assertEqual(result.stdout, b"")
            self.assertTrue(result.stderr)

    def test_exp301__compiler_rejects_live_borrow_during_clear(self):
        result = subprocess.run(
            ["python3", "tests/test_fieldwork_native.py",
             "Fieldwork.test_exp301_compile_and_reject_borrow", "-v"],
            cwd=HERE.parents[1], capture_output=True, text=True, timeout=160,
        )
        self.assertEqual(result.returncode, 0, result.stdout + result.stderr)
        self.assertIn("Ran 1 test", result.stderr)
        self.assertNotIn("skipped", result.stderr)


class Measurements(unittest.TestCase):
    def setUp(self):
        self.root = Path(self.enterContext(tempfile.TemporaryDirectory()))
        self.sheet = self.root / "classroom.bin"
        self.out = self.root / "table.json"

    def invoke(self, *args, expected=0):
        result = subprocess.run(["python3", HERE / "records.py", *args], cwd=self.root,
                                capture_output=True, text=True, timeout=5)
        self.assertEqual(result.returncode, expected, result.stderr)
        return result.stderr

    def load_report(self):
        self.invoke("report", self.sheet, self.out)
        return json.loads(self.out.read_text())

    def test_reverse_90__six_byte_rows_round_trip_with_endian_comparison(self):
        self.invoke("sample", self.sheet)
        hex_rows = ["01023412feff", "010300010080", "01010000ffff", "0102ffff0100"]
        self.assertEqual(self.sheet.read_bytes().hex(), "".join(hex_rows))
        result = self.load_report()
        self.assertEqual(result["count"], 4)
        self.assertEqual(result["sum"], 4660 - 2 + 256 - 32768 - 1 + 65535 + 1)
        self.assertEqual([row["repacked"] for row in result["rows"]], hex_rows)
        self.assertEqual([row["offset"] for row in result["rows"]], [0, 6, 12, 18])
        self.assertEqual([row["if_big_endian"] for row in result["rows"]][:2],
                         [[13330, -257], [1, 128]])
        self.assertEqual([(row["version"], row["channel"], row["reading"], row["adjustment"])
                          for row in result["rows"]],
                         [(1, 2, 4660, -2), (1, 3, 256, -32768), (1, 1, 0, -1), (1, 2, 65535, 1)])

    def test_reverse_90__swapping_adjustments_changes_rows_but_not_total(self):
        self.sheet.write_bytes(bytes.fromhex("01010000ffff 0102ffff0100"))
        original = self.load_report()
        self.sheet.write_bytes(bytes.fromhex("010100000100 0102ffffffff"))
        changed = self.load_report()
        self.assertEqual((original["sum"], changed["sum"]), (65535, 65535))
        self.assertEqual([row["adjusted"] for row in original["rows"]], [-1, 65536])
        self.assertEqual([row["adjusted"] for row in changed["rows"]], [1, 65534])

    def test_reverse_90__invalid_tail_keeps_existing_report(self):
        first = "01023412feff"
        self.sheet.write_bytes(bytes.fromhex(first))
        self.load_report()
        old = self.out.read_bytes()
        for payload, hint in [(first + "0103000100", "Truncated row at byte 6"),
                              (first + "020300010080", "Unsupported version 2 at byte 6"),
                              ("", "Empty worksheet")]:
            with self.subTest(payload=payload):
                self.sheet.write_bytes(bytes.fromhex(payload))
                self.assertIn(hint, self.invoke("report", self.sheet, self.out, expected=2))
                self.assertEqual(self.out.read_bytes(), old)
                self.assertEqual(list(self.root.glob(".worksheet-*")), [])
        self.sheet.write_bytes(bytes.fromhex(first))
        self.invoke("report", self.sheet, self.sheet, expected=2)
        self.assertEqual(self.sheet.read_bytes().hex(), first)
