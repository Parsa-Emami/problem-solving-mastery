"""Independent Python oracles drive the Node CLI against temporary input files."""

from collections import Counter
from itertools import combinations
import json
from math import comb
from pathlib import Path
import random
import subprocess
import tempfile
import unittest


PROGRAM = Path(__file__).resolve().with_name("stream.mjs")


def grid_bytes(grids):
    return "\n\n".join("\n".join(json.dumps(row) for row in grid) for grid in grids).encode()


def enumerate_routes(grid):
    totals = []
    for down in combinations(range(4), 2):
        r = c = 0
        path = [grid[0][0]]
        for move in range(4):
            if move in down:
                r += 1
            else:
                c += 1
            path.append(grid[r][c])
        if None not in path:
            totals.append(sum(path))
    if not totals:
        return {"cost": None, "count": "0"}
    cheapest = min(totals)
    return {"cost": str(cheapest), "count": str(totals.count(cheapest))}


class StreamReports(unittest.TestCase):
    def setUp(self):
        self.root = Path(self.enterContext(tempfile.TemporaryDirectory()))
        self.input = self.root / "input file"
        self.output = self.root / "report.json"

    def report(self, mode, data, *args, reject=False):
        self.input.write_bytes(data)
        previous = b'["previous publication"]\n'
        self.output.write_bytes(previous)
        result = subprocess.run(["node", PROGRAM, mode, self.input, self.output, *map(str, args)],
                                cwd=self.root, capture_output=True, timeout=10)
        self.assertEqual(list(self.root.glob(".report-*")), [])
        self.assertEqual(self.input.read_bytes(), data)
        if reject:
            self.assertNotEqual(result.returncode, 0)
            self.assertTrue(result.stderr)
            self.assertEqual(self.output.read_bytes(), previous)
            return
        self.assertEqual(result.returncode, 0, result.stderr)
        return json.loads(self.output.read_bytes())

    def test_node__every_single_cut_and_one_byte_reads(self):
        samples = [("blå\r\n水\nend", ["blå", "水", "end"]),
                   ("blå\r\n\n水\nend\n", ["blå", "", "水", "end"])]
        # Feed exactly two slices for each position, including inside the CRLF.
        script = """
          import {readFileSync} from 'node:fs'
          const {lines} = await import(process.argv[1])
          const bytes = readFileSync(process.argv[2])
          const out = []
          for (let i = 0; i <= bytes.length; i++) {
            out.push(await Array.fromAsync(lines([bytes.subarray(0,i), bytes.subarray(i)], 4)))
          }
          console.log(JSON.stringify(out))
        """
        for text, want in samples:
            payload = text.encode()
            self.assertEqual(self.report("lines", payload, "--chunk", 1), want)
            actual = subprocess.run(["node", "--input-type=module", "-e", script,
                                     PROGRAM.as_uri(), self.input], capture_output=True, timeout=5, check=True)
            self.assertEqual(json.loads(actual.stdout), [want] * (len(payload) + 1))

    def test_node__byte_limit_flush_and_atomic_failures(self):
        self.assertEqual(self.report("lines", "🌱\r\na\rb\nx\r".encode(), "--chunk", 1, "--limit", 4),
                         ["🌱", "a\rb", "x\r"])
        self.assertEqual(self.report("lines", b""), [])
        for data in ("ok\n🌱a".encode(), b"ok\n1234\r", b"ok\n\xe2\x82", b"ok\n\xff\n"):
            with self.subTest(data=data):
                self.report("lines", data, "--limit", 4, "--chunk", 1, reject=True)

    def test_node__same_file_is_rejected_before_publication(self):
        self.input.write_bytes(b"source")
        attempt = subprocess.run(["node", PROGRAM, "lines", self.input, self.input],
                                 capture_output=True, timeout=5)
        self.assertNotEqual(attempt.returncode, 0)
        self.assertEqual(self.input.read_bytes(), b"source")
        self.assertEqual(list(self.root.glob(".report-*")), [])

    def test_mastery_24__all_512_obstacle_patterns_against_enumeration(self):
        grids = []
        for mask in range(512):
            cells = [None if mask & (1 << i) else weight
                     for i, weight in enumerate([1, 1, 1, 1, 9, 1, 1, 1, 1])]
            grids.append([cells[:3], cells[3:6], cells[6:]])
        self.assertEqual(self.report("grid", grid_bytes(grids), "--chunk", 31),
                         [enumerate_routes(grid) for grid in grids])

    def test_mastery_24__changed_cost_blocked_cell_and_large_exact_counts(self):
        grids = [[[1] * 3] * 3, [[1, None, 1], [1] * 3, [1] * 3], [[0] * 40] * 40,
                 [[2**53 - 1, 2**53 - 1, 1]]]
        result = self.report("grid", grid_bytes(grids))
        self.assertEqual(result, [{"cost": "5", "count": "6"}, {"cost": "5", "count": "3"},
                                  {"cost": "0", "count": str(comb(78, 39))},
                                  {"cost": str(2**54 - 1), "count": "1"}])

    def test_mastery_24__bad_second_grid_keeps_previous_report(self):
        for invalid in (b"[1,2]\n[3]", b"[-1]", b"[2.5]", b"[1.00000000000000001]", b"[true]", b"[", b""):
            with self.subTest(row=invalid):
                self.report("grid", b"[1]\n\n" + invalid, "--chunk", 2, reject=True)

    def test_interview_90__ties_change_and_empty_inputs(self):
        for data, k, want in [(b"b\na\nc\nb\nc\na\nd", 2, ["b", "a"]),
                              (b"b\na\nc\nb\nc\na\nd\nd\nd", 2, ["d", "b"]),
                              (b"", 2, []), (b"a\n", 0, []), (b"\nx\nx\n", 5, ["x", ""])]:
            actual = self.report("labels", data, "--k", k, "--chunk", 1)
            self.assertEqual([row["label"] for row in actual], want)
        self.report("labels", b"x", "--k", -1, reject=True)

    def test_interview_90__heap_matches_independent_full_sort(self):
        options = ["", "x", "x ", "é", "e\u0301", "水", "__proto__"] + [str(i) for i in range(150)]
        labels = random.Random(73).choices(options, k=3000)
        payload = ("\n".join(labels) + "\n").encode()
        counts = Counter(labels)
        first = {label: labels.index(label) for label in counts}
        ordered = sorted(counts, key=lambda key: (-counts[key], first[key]))
        for k in (1, 7, 64, len(counts) + 5):
            want = [{"label": label, "count": counts[label], "first": first[label]} for label in ordered[:k]]
            self.assertEqual(self.report("labels", payload, "--k", k, "--chunk", 53), want)
