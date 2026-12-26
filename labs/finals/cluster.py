"""Build the quote service and exercise a fenced, single-node kind deployment."""
import argparse
import json
import os
from pathlib import Path
import secrets
import shutil
import subprocess
import tempfile
import time

HERE = Path(__file__).resolve().parent
LABELS = {'app': 'quote'}
SELECTOR = {'matchLabels': LABELS}


def manifests(image):
    def probe(path):
        return {'httpGet': {'path': '/'+path, 'port': 8080}, 'periodSeconds': 2, 'timeoutSeconds': 1,
                'failureThreshold': 3}
    container = {
        'name': 'quote', 'image': image, 'imagePullPolicy': 'Never', 'args': ['blue', 'ok'],
        'ports': [{'containerPort': 8080}],
        'readinessProbe': probe('ready'), 'livenessProbe': probe('live'),
        'resources': {'requests': {'cpu': '25m', 'memory': '32Mi'}, 'limits': {'cpu': '500m', 'memory': '128Mi'}},
        'securityContext': {'allowPrivilegeEscalation': False, 'capabilities': {'drop': ['ALL']},
                            'readOnlyRootFilesystem': True}}
    pod = {'automountServiceAccountToken': False, 'containers': [container],
           'terminationGracePeriodSeconds': 3,
           'securityContext': {'runAsNonRoot': True, 'runAsUser': 65532,
                               'seccompProfile': {'type': 'RuntimeDefault'}}}
    return [
        {'apiVersion': 'apps/v1', 'kind': 'Deployment', 'metadata': {'name': 'quote'},
         'spec': {'replicas': 2, 'minReadySeconds': 2, 'selector': SELECTOR,
                  'strategy': {'type': 'RollingUpdate', 'rollingUpdate': {'maxUnavailable': 0, 'maxSurge': 1}},
                  'template': {'metadata': {'labels': LABELS}, 'spec': pod}}},
        {'apiVersion': 'v1', 'kind': 'Service', 'metadata': {'name': 'quote'},
         'spec': {'selector': LABELS, 'ports': [{'port': 8080, 'targetPort': 8080}]}},
        {'apiVersion': 'policy/v1', 'kind': 'PodDisruptionBudget', 'metadata': {'name': 'quote'},
         'spec': {'minAvailable': 1, 'selector': SELECTOR}},
    ]


def exercise(kube, image):
    for spec in manifests(image):
        kube('create', '-f', '-', obj=spec)

    def get(kind):
        return json.loads(kube('get', kind, '-o', 'json'))

    def wait(check):
        until = time.monotonic()+100
        while time.monotonic() < until:
            result = check()
            if result:
                return result
            time.sleep(1)
        raise RuntimeError(('unmet rollout condition', kube('get', 'deployment,pod,pdb,endpointslice', '-o', 'wide')))

    def pods():
        return {p['metadata']['name']: p for p in get('pods')['items'] if not p['metadata'].get('deletionTimestamp')}

    def routable():
        return sorted(e['targetRef']['name'] for s in get('endpointslices')['items']
                      if s['metadata']['labels'].get('kubernetes.io/service-name') == 'quote'
                      for e in (s.get('endpoints') or []) if e.get('conditions', {}).get('ready'))

    def healthy(version):
        group = pods()
        current = routable()
        if len(current) != 2 or current != sorted(group):
            return
        if any(p['spec']['containers'][0]['args'] != [version, 'ok'] for p in group.values()):
            return
        if get('pdb/quote').get('status', {}).get('disruptionsAllowed') == 1:
            return current

    def execute(sender, snippet):
        try:
            return kube('exec', sender, '--', 'python', '-I', '-c', snippet).strip()
        except subprocess.CalledProcessError:
            return None

    def query(sender, version, population):
        ip = get('service/quote')['spec']['clusterIP']
        snippet = ('import urllib.request;print(urllib.request.urlopen("http://'+ip+
                   ':8080/quote/10",timeout=4).read().decode())')
        def receipt():
            raw = execute(sender, snippet)
            if raw:
                doc = json.loads(raw)
                if doc['cents'] != 970:
                    raise RuntimeError(doc)
                if doc['instance'] in population and doc['build'] == version:
                    return doc
        return wait(receipt)

    def change(version, mode):
        patch = {'spec': {'template': {'spec': {'containers': [{'name': 'quote', 'args': [version, mode]}]}}}}
        kube('patch', 'deployment/quote', '-p', json.dumps(patch))

    evidence = {}
    for version in ('blue', 'green'):
        if version == 'green':
            change(version, 'ok')
        current = wait(lambda: healthy(version))
        evidence[version] = {'pods': current, 'receipt': query(current[0], version, current)}
    change('blue', 'cold')

    def blocked():
        for name, pod in pods().items():
            if pod['spec']['containers'][0]['args'] == ['blue', 'cold'] and pod.get('status', {}).get('phase') == 'Running':
                return name
    failed = wait(blocked)
    snippet = ('import http.client;c=http.client.HTTPConnection("127.0.0.1",8080,timeout=3);'
               'c.request("GET","/ready");print(c.getresponse().status)')
    status = wait(lambda: execute(failed, snippet))
    if status != '503' or routable() != current:
        raise RuntimeError('unready replica affected routing')
    evidence['blocked'] = {'rejected': failed, 'status': status, 'receipt': query(failed, 'green', current)}
    kube('rollout', 'undo', 'deployment/quote')
    restored = wait(lambda: healthy('green'))
    if current != restored:
        raise RuntimeError('stable replicas were unexpectedly replaced')
    evidence['restored'] = {'pods': restored, 'receipt': query(restored[0], 'green', restored)}
    return evidence


def run():
    name = 'final-'+secrets.token_hex(6)
    image = 'mastery-quote:'+name
    with tempfile.TemporaryDirectory() as root:
        directory = Path(root)/'build'
        directory.mkdir()
        for source in ('Dockerfile', 'quote.py'):
            shutil.copyfile(HERE/source, directory/source)
        config = str(Path(root)/'config')
        env = dict(os.environ, KUBECONFIG=config, KIND_EXPERIMENTAL_PROVIDER='docker')

        def command(*args, timeout=180):
            subprocess.run(args, check=True, env=env, timeout=timeout)

        def kube(*args, obj=None):
            return subprocess.run(['kubectl', '--kubeconfig', config, '--context', 'kind-'+name,
                                   '--namespace', 'final', '--request-timeout=20s', *args],
                                  check=True, env=env, timeout=45, text=True, stdout=subprocess.PIPE,
                                  input=json.dumps(obj) if obj else None).stdout

        command('docker', 'build', '-t', image, str(directory))
        try:
            try:
                command('kind', 'create', 'cluster', '--name', name, '--kubeconfig', config,
                        '--wait', '150s', timeout=320)
                command('kind', 'load', 'docker-image', image, '--name', name)
                kube('create', 'namespace', 'final')
                kube('label', 'namespace', 'final', 'pod-security.kubernetes.io/enforce=restricted')
                return exercise(kube, image)
            finally:
                command('kind', 'delete', 'cluster', '--name', name, '--kubeconfig', config)
        finally:
            command('docker', 'image', 'rm', image)


if __name__ == '__main__':
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('--report', type=Path)
    cli.add_argument('--render', action='store_true', help='print the three Kubernetes objects without running them')
    args = cli.parse_args()
    if args.render:
        print(json.dumps(manifests('mastery-quote:example'), indent=2))
    else:
        result = run()
        if args.report:
            with args.report.open('x') as out:
                json.dump(result, out, indent=2)
        print(json.dumps(result))
