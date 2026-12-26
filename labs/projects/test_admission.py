"""Admission checks against a new, disposable kind cluster. Never select a user context."""
import copy
import json
import os
from pathlib import Path
import secrets
import subprocess
import tempfile
import unittest


class Admission(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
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
        current = json.loads(self.kube('get','pod','live','-o','json'))
        helper = self.container('diagnostic')
        current['spec']['ephemeralContainers'] = [helper]
        command = ('replace','--raw',url,'-f','-')
        result = json.loads(self.kube(*command,obj=current))
        self.assertEqual(result['spec']['ephemeralContainers'][0]['name'],'diagnostic')
        helper['securityContext']['capabilities']['add'] = ['SYS_ADMIN']
        self.kube(*command,obj=current,denied='capabilities')
        saved = json.loads(self.kube('get','pod','live','-o','json'))
        self.assertFalse(saved['spec'].get('ephemeralContainers'))
