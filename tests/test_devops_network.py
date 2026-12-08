import importlib.util
import json
from pathlib import Path
import subprocess
import sys
import unittest

LAB = Path(__file__).resolve().parents[1] / "labs" / "devops-network" / "lab.py"
spec = importlib.util.spec_from_file_location("owned_lab", LAB)
lab = importlib.util.module_from_spec(spec)
spec.loader.exec_module(lab)


class NetworkLab(unittest.TestCase):
    def test_transport_and_application_are_distinct(self):
        self.assertEqual(lab.run("transport")["observation"], "connected")
        self.assertEqual(lab.run("refused")["observation"], "connection_refused")
        result = lab.run("timeout")
        self.assertEqual(result["layer"], "HTTP")
        self.assertEqual(result["observation"], "response_timeout")
        self.assertEqual([lab.run(case)["status"] for case in ("ready", "unhealthy", "upstream")],
                         [200, 503, 502])

    def test_route_and_dns_models_are_deterministic(self):
        result = lab.run("routes")
        self.assertEqual([row["prefix"] for row in result["matches"]],
                         ["10.42.8.64/28", "10.42.8.64/26", "10.42.8.0/24", "0.0.0.0/0"])
        self.assertEqual(lab.run("dns"), {"case": "dns", "layer": "resolution_model",
                                         "observation": "synthetic_only", "known": "127.0.0.1", "missing": None})

    def test_cli_runs_every_fixed_case_and_rejects_targets(self):
        proc = subprocess.run([sys.executable, str(LAB), "all"], capture_output=True, check=True, timeout=10)
        self.assertEqual([record["case"] for record in json.loads(proc.stdout)], list(lab.CASES))
        failed = subprocess.run([sys.executable, str(LAB), "192.0.2.1"], capture_output=True, timeout=5)
        self.assertEqual(failed.returncode, 2)
