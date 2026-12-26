"""Admission checks against a new, disposable kind cluster. Never select a user context."""
import copy
import json
import os
from pathlib import Path
import secrets
import subprocess
import tempfile
import time
import shutil
import unittest


class VersionConflict(RuntimeError):
    """The kubelet changed the pod status between our GET and dry run."""


class Admission(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        for tool in ('kind','kubectl','docker'):
            if not shutil.which(tool):
                raise RuntimeError(tool+' is required for the cluster project')
        tmp = tempfile.TemporaryDirectory()
        cls.addClassCleanup(tmp.cleanup)
        cls.name = 'mastery-'+secrets.token_hex(5)
        cls.cfg = str(Path(tmp.name)/'kubeconfig')
        cls.env = dict(os.environ, KUBECONFIG=cls.cfg, KIND_EXPERIMENTAL_PROVIDER='docker')
        cls.addClassCleanup(cls.cleanup_cluster)
        subprocess.run(['kind','create','cluster','--name',cls.name,'--kubeconfig',cls.cfg,'--wait','150s'],
                       env=cls.env, timeout=320, check=True)
        cls.kube('create','namespace','workshop')
        cls.kube('label','namespace','workshop','pod-security.kubernetes.io/enforce=restricted',
                 'pod-security.kubernetes.io/enforce-version=latest')
        cls.kube('create','-f','-',obj=cls.pod('live'))

    @classmethod
    def cleanup_cluster(cls):
        subprocess.run(['kind','delete','cluster','--name',cls.name,'--kubeconfig',cls.cfg],
                       env=cls.env, timeout=100, check=True)

    @classmethod
    def kube(cls, *args, obj=None, denied=None):
        result = subprocess.run(['kubectl','--kubeconfig',cls.cfg,'--context','kind-'+cls.name,
                                 '--namespace','workshop','--request-timeout=15s',*args],
                                env=cls.env, text=True, capture_output=True, timeout=30,
                                input=json.dumps(obj) if obj else None)
        if result.returncode and 'Error from server (Conflict)' in result.stderr and 'object has been modified' in result.stderr:
            raise VersionConflict(result.stderr)
        if denied:
            if (not result.returncode or 'violates PodSecurity' not in result.stderr or
                    denied.lower() not in result.stderr.lower()):
                raise AssertionError((args,result.stdout,result.stderr))
        elif result.returncode:
            raise AssertionError((args,result.stderr))
        return result.stdout

    @staticmethod
    def container(name):
        return {'name':name, 'image':'registry.k8s.io/pause:3.10', 'imagePullPolicy':'IfNotPresent',
                'securityContext':{'allowPrivilegeEscalation':False, 'capabilities':{'drop':['ALL']}}}

    @classmethod
    def pod(cls, name):
        return {'apiVersion':'v1','kind':'Pod','metadata':{'name':name,'namespace':'workshop'},
                'spec':{'securityContext':{'runAsNonRoot':True,'runAsUser':65532,
                                           'seccompProfile':{'type':'RuntimeDefault'}},
                        'automountServiceAccountToken':False,'containers':[cls.container('app')]}}

    def test_containers__init_helper_inheritance(self):
        candidate = self.pod('trial')
        candidate['spec']['initContainers'] = [self.container('init')]
        candidate['spec']['containers'].append(self.container('helper'))
        cmd = ('create','--dry-run=server','-f','-','-o','json')
        self.assertEqual(json.loads(self.kube(*cmd,obj=candidate))['metadata']['name'],'trial')
        for group, index, key, match in [
            ('initContainers',0,'allowPrivilegeEscalation','allowPrivilegeEscalation'),
            ('containers',1,'capabilities','capabilities')]:
            invalid = copy.deepcopy(candidate)
            del invalid['spec'][group][index]['securityContext'][key]
            self.kube(*cmd,obj=invalid,denied=match)
        for key in ['seccompProfile','runAsNonRoot']:
            invalid = copy.deepcopy(candidate)
            del invalid['spec']['securityContext'][key]
            self.kube(*cmd,obj=invalid,denied=key)
        self.assertEqual(self.kube('get','pods','-o','name').strip(),'pod/live')

    def test_containers__ephemeral_subresource_is_checked_and_never_persisted(self):
        url = '/api/v1/namespaces/workshop/pods/live/ephemeralcontainers?dryRun=All'
        def get_pod():
            return json.loads(self.kube('get','pod','live','-o','json'))

        uid = get_pod()['metadata']['uid']

        def dry_run(helper, denied=None):
            # Rebase the proposed change on each fresh resourceVersion. Recheck
            # identity and absence of live diagnostics before every submission.
            for attempt in range(6):
                current = get_pod()
                self.assertEqual(current['metadata']['uid'],uid)
                self.assertFalse(current['spec'].get('ephemeralContainers'))
                current['spec']['ephemeralContainers'] = [helper]
                try:
                    return self.kube('replace','--raw',url,'-f','-',obj=current,denied=denied)
                except VersionConflict:
                    if attempt == 5:
                        raise
                    time.sleep(.1 * (attempt+1))

        helper = self.container('diagnostic')
        result = json.loads(dry_run(helper))
        self.assertEqual(result['spec']['ephemeralContainers'][0]['name'],'diagnostic')
        helper['securityContext']['capabilities']['add'] = ['SYS_ADMIN']
        dry_run(helper,denied='capabilities')
        saved = get_pod()
        self.assertEqual(saved['metadata']['uid'],uid)
        self.assertFalse(saved['spec'].get('ephemeralContainers'))
