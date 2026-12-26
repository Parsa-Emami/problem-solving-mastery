# Compile an order migration and test Pod admission

These two labs exercise generated C++ clients and the Kubernetes API server. Run either test module independently from the repository root. The complete project discovery command also starts the cluster, so use the individual commands below for a compiler-only session.

## Reproduce the build environment

The `native` job in `.github/workflows/projects.yml` uses Ubuntu 24.04. It installs the Protocol Buffers compiler and development library. The runner already supplies Python 3, a C++17 compiler, Docker, kind and kubectl. Locally use Python 3.11 or later. No Python packages are needed. For a disposable Ubuntu 24.04 development machine the compiler setup is

```sh
sudo apt-get update -qq
sudo apt-get install -y --no-install-recommends python3 g++ protobuf-compiler libprotobuf-dev
python3 --version
g++ --version
protoc --version
```

Use a matched compiler and C++ runtime supporting proto3 optional fields. Record the versions with the results. The workflow does not pin exact package, kind or kubectl versions.

## Archlab · read the same bytes with three clients

```sh
python3 -m unittest discover -s labs/projects -p test_protobuf.py -v
```

The suite copies `orders.proto` and `orders.cc` into temporary storage, runs the code generator and links the client with libprotobuf and pthreads. Its three tests cover reader compatibility, invalid or inconsistent amounts, and attempted reuse of the retired field number and name.

For an independent replay, use the following Bash subshell. It creates a private build directory and removes only that directory when the subshell exits. The binary inputs and generated source stay outside the checkout.

```bash
(
  set -eu
  work=$(mktemp -d)
  trap 'rm -rf -- "$work"' EXIT
  cp labs/projects/orders.proto labs/projects/orders.cc "$work/"
  cd "$work"
  protoc --cpp_out=. orders.proto
  g++ -std=c++17 orders.cc orders.pb.cc -lprotobuf -pthread -o orders
  printf 'order_id: "A" total: "7.05"\n' | protoc --encode=lab.Old orders.proto > old.bin
  ./orders dual < old.bin > dual.bin
  printf 'order_id: "A" total_cents: 705\n' | protoc --encode=lab.Retired orders.proto > new.bin
  protoc --decode=lab.Bridge orders.proto < dual.bin
  od -An -tx1 dual.bin
  for reader in old read retired
  do
    ./orders "$reader" < dual.bin
    printf '\n'
  done
  ./orders read < old.bin
  printf '\n'
  ./orders read < new.bin
  printf '\n'
  printf 'order_id: "A" total: "7.05" total_cents: 750\n' |
    protoc --encode=lab.Bridge orders.proto > conflict.bin
  status=0
  ./orders read < conflict.bin || status=$?
  test "$status" -eq 3
)
```

The generated client modes read one binary message from standard input. Mode `dual` converts an old message to a bridge message. The readers print integer cents. Exit 2 indicates an unusable row or invocation. Exit 3 indicates disagreement and sends a reconciliation notice to standard error.

| Binary input | Old reader | Bridge reader `read` | Retired reader |
| --- | --- | --- | --- |
| old.bin | 705 | 705 | exit 2 |
| dual.bin | 705 | 705 | 705 |
| new.bin | exit 2 | 705 | 705 |

### Break and repair

In the temporary copy, encode an order carrying only explicit zero cents. Compare its decoded fields with an order containing just the ID. Temporarily replace the presence check with a truthiness check. Capture both exit codes, restore the presence check and repeat. Give a peer the two binary fixtures or their hexadecimal dumps, the compiler versions and the reader matrix. Explain which readers must be upgraded before writers can omit tag 2.

For a second challenge, create a temporary schema adding a discount at tag 2 inside `Retired`. Leave both reservations intact. Save the compiler diagnostic, choose an unused tag, regenerate and compare the original fixtures. The example covers generated binary messages only. It does not test JSON relays, storage backfills or a production rollout.

## Containers · exercise server-side admission

Use a disposable Linux environment with a running Docker daemon, permission to create containers, kind and kubectl on PATH. The provider can download the kind node image and the fixture uses `registry.k8s.io/pause:3.10`. The workflow uses the kind default node image and the cluster's latest Restricted policy. Capture tool versions and the node image reported during creation to identify the tested environment. These commands create real resources. Use a dedicated Docker environment.

```bash
docker version
kind version
kubectl version --client
python3 -m unittest discover -s labs/projects -p test_admission.py -v
```

The suite creates a randomly named kind cluster with the prefix `mastery-` and ten hexadecimal characters. It uses a private temporary kubeconfig, forces the Docker provider and passes the exact cluster context and `workshop` namespace to kubectl. Keep these boundaries intact. The harness creates the namespace, labels it for Restricted enforcement and persists one baseline Pod named `live`. No learner-supplied Kubernetes context is required.

| Operation | Expected evidence |
| --- | --- |
| Create a compliant trial Pod via `--dry-run=server` | Returned Pod is named trial |
| Remove an init or helper control, then remove each Pod default independently | Each rejection names the affected control and reports a PodSecurity violation |
| List persisted Pods | Only pod/live appears |
| Send a compliant diagnostic container to the ephemeral subresource with `dryRun=All` | The response includes diagnostic |
| Add SYS_ADMIN to that dry-run candidate | Admission denies the capabilities change |
| Fetch live again | No ephemeral container was persisted |

The setup waits up to 150 seconds for cluster readiness within a 320-second creation timeout. Cleanup is registered before creation. On normal completion or an ordinary test failure it deletes only the generated cluster by name with its private kubeconfig, then removes the temporary directory. A forced process termination can interrupt cleanup. Keep the creation transcript. If cleanup was interrupted, inspect `kind get clusters` on the same Docker host, match the complete generated name to that run and remove only that verified cluster using a separate temporary kubeconfig. Never select a cluster by prefix alone. Downloaded Docker images can remain cached.

### Break and repair

In a disposable test copy, add a second compliant init container. Delete its capability drop on the dry-run candidate alone. Predict the failing container index and save the server diagnostic. Restore the drop and compare the accepted object with a fresh list of persisted Pods. Keep the namespace labels and both dry-run flags unchanged.

Then extend the diagnostic case with a second independent dry-run that omits its privilege-escalation setting. Match the rejection to the specific field, restore the setting and verify the stored Pod still has no ephemeral containers. Supply the candidate diffs, policy version, test transcript and cleanup outcome. Admission establishes the API decision for these requests. It does not establish runtime confinement or application readiness.
