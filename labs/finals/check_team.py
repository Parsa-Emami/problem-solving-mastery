"""Isolated Git fixtures exercise bookkeeping, never human competence."""
import copy
import json
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest

import team
from production import MODES, rehearse


class TeamReview(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        folder = Path(cls.enterClassContext(tempfile.TemporaryDirectory()))
        result = folder/'results.json'
        subprocess.run([sys.executable, Path(__file__).with_name('run.py'), 'craft', '--report', result],
                       check=True, capture_output=True, timeout=30)
        cls.tests = json.loads(result.read_text())
        cls.release = [rehearse(mode) for mode in MODES]
        cls.cluster = {name: {'pods': [name+'1', name+'2'],
                              'receipt': {'instance': name+'1', 'build': name, 'cents': 970}}
                       for name in ('blue', 'green')}
        cls.cluster['blocked'] = {'status': '503', 'rejected': 'cold', 'receipt': cls.cluster['green']['receipt']}
        cls.cluster['restored'] = cls.cluster['green']

    def commit(self, actor):
        team.git(self.root, 'add', '.')
        team.git(self.root, '-c', 'user.name='+actor, '-c', 'user.email='+actor+'@example.invalid',
                 '-c', 'commit.gpgsign=false', 'commit', '-qm', 'Test evidence')

    def setUp(self):
        self.root = Path(self.enterContext(tempfile.TemporaryDirectory()))/'private'
        team.init(self.root, 'craft')
        self.submission = self.root/'submission.json'
        doc = json.loads(self.submission.read_text())
        doc['evidence'] = {key: 'Synthetic example in '+key for key in team.RECORDS}
        self.submission.write_text(json.dumps(doc))
        (self.root/'change.md').write_text('Private implementation fixture for a rounding change')
        for path, doc in [('tests', self.tests), ('rollout', self.release), ('cluster', self.cluster)]:
            team.save(self.root/(path+'.json'), doc)
        self.commit('owner')

    def ballot(self, role, actor, decision='approve'):
        team.prepare(self.root, role)
        file = self.root/(role+'.json')
        data = json.loads(file.read_text())
        data.update(decision=decision, gates=dict.fromkeys(team.GATES, True), levels=dict.fromkeys(team.RUBRIC, 4),
                    evidence={k:'Synthetic fixture for '+role+' '+k for k in team.RUBRIC},
                    challenge='Changed the workload for '+role, observation='Reconciled each line with the trial log')
        file.write_text(json.dumps(data))
        self.commit(actor)
        return data

    def test_separate_authors_and_frozen_revision(self):
        self.ballot('peer', 'reviewer')
        self.ballot('ops', 'operator')
        result = team.check(self.root)
        self.assertEqual((result['points'], result['status']), (100, 'review-target-met'))
        (self.root/'change.md').write_text('Amended the private implementation')
        with self.assertRaisesRegex(ValueError, 'outstanding'):
            team.check(self.root)
        self.commit('owner')
        with self.assertRaises((ValueError, subprocess.CalledProcessError)):
            team.check(self.root)

    def test_no_self_review_or_missing_vote(self):
        self.ballot('peer', 'owner')
        with self.assertRaisesRegex(ValueError, 'distinct'):
            team.check(self.root)

    def test_second_vote_must_be_independent(self):
        self.ballot('peer', 'reviewer')
        with self.assertRaisesRegex(ValueError, 'missing ops'):
            team.check(self.root)
        self.ballot('ops', 'Reviewer')
        with self.assertRaisesRegex(ValueError, 'distinct'):
            team.check(self.root)

    def test_veto_missing_gate_and_score_boundaries(self):
        first = self.ballot('peer', 'reviewer')
        second = self.ballot('ops', 'operator', 'hold')
        self.assertEqual(team.check(self.root)['status'], 'hold')
        votes = [first, second]
        second['decision'] = 'approve'
        second['gates']['data_reconciled'] = False
        self.assertEqual(team.score(votes)['status'], 'hold')
        second['gates']['data_reconciled'] = True
        second['levels']['transfer'] = 3
        self.assertEqual(team.score(votes)['points'], 95)
        self.assertEqual(team.score(votes)['status'], 'review-target-met')
        first['levels']['design'] = 3
        self.assertEqual(team.score(votes)['status'], 'hold')
        first['levels']['design'] = 2
        self.assertIn('moderate design', team.score(votes)['reasons'])
        for invalid in (True, 5, -1, 4.0):
            first['levels']['design'] = invalid
            with self.assertRaises(ValueError):
                team.score(votes)
        first['levels']['design'] = 4
        first['evidence']['leadership'] = ''
        with self.assertRaises(ValueError):
            team.score(votes)

    def test_blank_evidence_and_copied_reviews(self):
        first = self.ballot('peer', 'reviewer')
        with self.assertRaisesRegex(ValueError, 'independent'):
            team.score([first, first])
        data = json.loads(self.submission.read_text())
        data['evidence']['handoff_and_readback'] = ' '
        self.submission.write_text(json.dumps(data))
        self.commit('owner')
        with self.assertRaisesRegex(ValueError, 'distinct evidence'):
            team.prepare(self.root, 'ops')

    def test_invalid_reports_are_never_accepted(self):
        for key, value in [('methods', []), ('skipped', 1), ('passed', False), ('tests', 0)]:
            reports = copy.deepcopy(self.tests)
            reports['areas'][0]['final'][key] = value
            with self.assertRaises(ValueError):
                team.reports('craft', reports, self.release, self.cluster)
        with self.assertRaises(ValueError):
            team.reports('ops', self.tests, self.release, self.cluster)
        with self.assertRaises(ValueError):
            team.reports('craft', self.tests, self.release[:-1], self.cluster)
        for group, key, value in [('candidate', 'errors', 1), ('control', 'count', 0),
                                  ('candidate', 'p95_ms', 170), ('control', 'p95_ms', 200)]:
            corrupt = copy.deepcopy(self.release)
            corrupt[0]['stages'][0][group][key] = value
            with self.assertRaises(ValueError):
                team.reports('craft', self.tests, corrupt, self.cluster)
        release = copy.deepcopy(self.release)
        release[0]['recovery']['lost'] = 1
        with self.assertRaises(ValueError):
            team.reports('craft', self.tests, release, self.cluster)
        cluster = copy.deepcopy(self.cluster)
        cluster['blocked']['status'] = '200'
        with self.assertRaises(ValueError):
            team.reports('craft', self.tests, self.release, cluster)
