# Networking Lab · A path from process to client

[Open the lab](https://parsa-emami.github.io/problem-solving-mastery/#devops/network) · [Run the local fixture](../labs/devops-network/README.md)

Complete the nine core lessons before the five extensions if service troubleshooting is your priority. For each incident draw both directions of one request and identify the earliest layer you cannot yet verify. Label your evidence as live loopback, simulated, inferred or unknown. Never use other people’s traffic or infrastructure.

## A · Collect a baseline

Use Python 3.11+ from the repository root. These cases use ephemeral loopback ports or in-memory tables. No admin privileges are required. Predict success, refusal, delayed response, application unavailability and proxy failure before starting.

```sh
python3 labs/devops-network/lab.py transport
python3 labs/devops-network/lab.py refused
python3 labs/devops-network/lab.py timeout
python3 labs/devops-network/lab.py unhealthy
python3 labs/devops-network/lab.py upstream
python3 labs/devops-network/lab.py routes
```

The timeout fixture accepts a connection before delaying its response. The 502 and 503 fixtures send scripted HTTP results. Neither starts a proxy or a database. Compare with a healthy control using `python3 labs/devops-network/lab.py ready`. A synthetic DNS map cannot demonstrate recursive query behavior or TTL expiration.

## B · Trace routes and layer two

Use a disposable local Linux VM for read-only observation. Sketch three separate subnets and include the route selected for replies. In a paper example 10.42.8.64/26 covers .64 to .127. A more specific .80/28 covers .80 to .95. Explain which gateway receives traffic for .79, .80 and .96.

```sh
ip -br address
ip route
ip route get 192.0.2.8
ip -6 route
ip neigh
ip -6 neigh
ss -lnt
```

Use two simulated switches and two VLANs. Record MAC learning, ARP and the trunk allowlist before and after removing a lab VLAN. Restore the baseline. Repeat routing on a three-node triangle and compare IPv4 to an IPv6 /64. Record which decisions you actually measured.

## C · Compare TLS and HTTP

Use a fresh private directory on an owned workstation. The local certificate below is temporary. Keep the generated key private and never add it to a system trust store.

```sh
work_dir="$(mktemp -d)"
cd "$work_dir"
umask 077
openssl req -x509 -newkey rsa:2048 -nodes -days 1 \
  -subj '/CN=localhost' -addext 'subjectAltName=DNS:localhost' \
  -keyout key.pem -out cert.pem
openssl s_server -accept 127.0.0.1:8443 -cert cert.pem -key key.pem -www
```

From a second terminal in the same temporary directory, compare service names. The first request should validate the name and the second should fail identity verification. Keep verification enabled. Stop the server after the exercise and remove only your temporary files.

```sh
curl --noproxy '*' --cacert cert.pem https://localhost:8443/
curl --noproxy '*' --cacert cert.pem https://127.0.0.1:8443/
```

## D · Follow traffic to a workload

Use only the isolated kind cluster from DevOps 60. Verify its context first. Match Pod labels and readiness to EndpointSlice entries, then compare a successful request with a deliberately unavailable toy replica. Restore readiness and verify from the original client.

```sh
kubectl config current-context
kubectl get pods,svc -n devops60-lab
kubectl get endpointslice -n devops60-lab
kubectl get events -n devops60-lab --sort-by=.lastTimestamp
```

## E · Transfer to another topology

Draw two fictional zones with private service subnets. Track translation and client port pairs in each direction and distinguish routing from filtering. Compare a tunnel reducing available MTU, an exhausted DHCP pool and lost application readiness. Identify one observation that separates each pair. Use a simulator or paper when you do not have the relevant hardware.

## Lesson index

### [NET-01 · From process to packet on Linux](https://parsa-emami.github.io/problem-solving-mastery/#devops/network/NET-01)

Core · 75 min · DevOps days 3, 8

A process can exist without a bound socket. Distinguish the process, network namespace and interface used by a listener.

1. Draw client, resolver, route, listener and application.
2. Run transport and refused with the bundled lab. Identify the stage each reaches.
3. Compare ip -br address, ip route and ss -lnt on an owned VM.

**Evidence** — A diagram and three observations tied to rejected hypotheses.

**Transfer** — Only loopback works. Where do you start?

<details>
<summary>Compare after predicting</summary>

Check bind address and namespace before generalizing to other interfaces. A process list cannot prove successful binding.

</details>

[Linux ip-route](https://man7.org/linux/man-pages/man8/ip-route.8.html) · [Linux ss](https://man7.org/linux/man-pages/man8/ss.8.html)

### [NET-02 · IPv4 prefixes and route selection](https://parsa-emami.github.io/problem-solving-mastery/#devops/network/NET-02)

Core · 90 min · DevOps days 8, 52

The most specific matching route wins within a table. A default route covers everything without a more specific match.

1. Split 10.42.8.0/24 into three disjoint subnets.
2. Predict three next hops before running routes.
3. Add an overlapping /28 on paper and trace both directions.

**Evidence** — A table of ranges, next hops, return paths and observed differences.

**Transfer** — Which path covers .70 in 10.42.8.0/24 and 10.42.8.64/26?

<details>
<summary>Compare after predicting</summary>

The /26 spans .64 to .127 and is more specific. A low default metric cannot beat a more specific prefix in the same table.

</details>

[Linux routing](https://man7.org/linux/man-pages/man8/ip-route.8.html) · [CCNA blueprint](https://learningnetwork.cisco.com/s/ccna-exam-topics)

### [NET-03 · Ethernet, VLANs and redundancy](https://parsa-emami.github.io/problem-solving-mastery/#devops/network/NET-03)

Extension · 120 min · DevOps days 8

Switches learn source MACs. ARP resolves local IPv4 next hops. VLANs split broadcast domains, STP controls loops and LACP negotiates link aggregation.

1. Sketch two switches, two VLANs and a trunk.
2. Compare MAC and ARP tables in a simulator before and after segmentation.
3. Remove one allowed lab VLAN, predict the effect and restore it. Trace root bridge selection.

**Evidence** — A forwarding table and verified recovery.

**Transfer** — Which MAC does a host need for a remote IPv4 destination?

<details>
<summary>Compare after predicting</summary>

Normally the local gateway MAC. The destination IP remains remote. Uncoordinated parallel links can create loops.

</details>

[Cisco CCNA: network access](https://learningnetwork.cisco.com/s/ccna-exam-topics) · [ARP RFC 826](https://www.rfc-editor.org/rfc/rfc826)

### [NET-04 · IPv6 and dual stack](https://parsa-emami.github.io/problem-solving-mastery/#devops/network/NET-04)

Extension · 100 min · DevOps days 8, 10

IPv6 neighbor discovery uses ICMPv6. Router advertisements convey router and prefix information. SLAAC and DHCPv6 serve different needs.

1. Partition 2001:db8::/48 into three /64s on paper.
2. Trace link-local discovery and neighbor resolution.
3. Compare A and AAAA answers with separate application results.

**Evidence** — A family-by-family matrix and a reason one family could fail.

**Transfer** — Can a valid AAAA answer establish IPv6 reachability?

<details>
<summary>Compare after predicting</summary>

Check source selection, route, neighbor discovery and listener independently. Successful IPv4 can hide broken IPv6.

</details>

[IPv6 RFC 8200](https://www.rfc-editor.org/rfc/rfc8200) · [NDP RFC 4861](https://www.rfc-editor.org/rfc/rfc4861) · [SLAAC RFC 4862](https://www.rfc-editor.org/rfc/rfc4862)

### [NET-05 · TCP, UDP and timing](https://parsa-emami.github.io/problem-solving-mastery/#devops/network/NET-05)

Core · 110 min · DevOps days 9, 58

TCP establishes a stream before the application responds. UDP offers datagrams. An explicit error and silence imply different confidence.

1. Predict transport, refused and timeout outcomes.
2. Run each case three times and separate connection and response time.
3. Draw a UDP exchange and identify missing evidence.

**Evidence** — A timeline and an alternative explanation for silence.

**Transfer** — Can a completed handshake coexist with an HTTP timeout?

<details>
<summary>Compare after predicting</summary>

Yes. An accepted client can wait past its deadline for an application response. Refusal differs from an application timeout.

</details>

[TCP RFC 9293](https://www.rfc-editor.org/rfc/rfc9293) · [Wireshark User Guide](https://www.wireshark.org/docs/wsug_html_chunked/)

### [NET-06 · DNS, DHCP and resolver boundaries](https://parsa-emami.github.io/problem-solving-mastery/#devops/network/NET-06)

Core · 115 min · DevOps days 10, 31, 58

DHCP can supply resolver configuration. Applications can consult hosts files, caches and DNS in different orders. Negative results can persist.

1. Run the synthetic dns case.
2. Draw resolver chains for a VM and a Pod with A, AAAA, CNAME and TTL.
3. Model a stale negative cache after adding a record. Vary expiry.

**Evidence** — A timeline and a test to separate configuration from stale data.

**Transfer** — Why can DNS succeed while an application still fails?

<details>
<summary>Compare after predicting</summary>

It might use another resolver, family, namespace or cache. Check the same name at the same boundary. A hosts-map fixture cannot reproduce recursive DNS.

</details>

[DNS RFC 1034](https://www.rfc-editor.org/rfc/rfc1034) · [DNS RFC 1035](https://www.rfc-editor.org/rfc/rfc1035) · [DHCP RFC 2131](https://www.rfc-editor.org/rfc/rfc2131)

### [NET-07 · HTTP, TLS and proxies](https://parsa-emami.github.io/problem-solving-mastery/#devops/network/NET-07)

Core · 120 min · DevOps days 11, 12, 13

Server name indication can select a TLS endpoint. Verification checks identity. HTTP status arrives later and a proxy can generate it.

1. Draw the handshake and two HTTP hops.
2. Compare ready, unhealthy and upstream and label the scripted responses.
3. Test an owned certificate with correct and incorrect names using an isolated trust file.

**Evidence** — A trace separating certificate, gateway and readiness errors.

**Transfer** — Does a 503 prove a failed TLS negotiation?

<details>
<summary>Compare after predicting</summary>

An HTTP status requires an HTTP exchange. Identify the responding component and whether that hop used TLS. A scripted 502 cannot prove an upstream cause.

</details>

[HTTP semantics](https://www.rfc-editor.org/rfc/rfc9110) · [TLS 1.3 RFC 8446](https://www.rfc-editor.org/rfc/rfc8446) · [Nginx proxy module](https://nginx.org/en/docs/http/ngx_http_proxy_module.html)

### [NET-08 · Static routing, OSPF and BGP](https://parsa-emami.github.io/problem-solving-mastery/#devops/network/NET-08)

Extension · 150 min · DevOps days 29, 52

OSPF computes paths within a routing domain using costs. BGP distributes reachability under policy across domains.

1. Draw a triangle with costs 2, 3 and 8.
2. Compute shortest paths before and after losing the cost-2 link.
3. Add two fictional providers with different policies and trace replies.

**Evidence** — A convergence timeline and forwarding entries.

**Transfer** — Why might the lowest delay lose?

<details>
<summary>Compare after predicting</summary>

Delay may differ from configured cost. Policy and route eligibility restrict the candidates. The preferred policy path can have more hops.

</details>

[OSPFv2 RFC 2328](https://www.rfc-editor.org/rfc/rfc2328) · [BGP-4 RFC 4271](https://www.rfc-editor.org/rfc/rfc4271) · [CCNA blueprint](https://learningnetwork.cisco.com/s/ccna-exam-topics)

### [NET-09 · State, translation and path MTU](https://parsa-emami.github.io/problem-solving-mastery/#devops/network/NET-09)

Extension · 125 min · DevOps days 18, 39, 55

Translation, filtering and encapsulation affect different parts of a flow. Tunnel overhead reduces available payload.

1. Draw a translation table with return mapping.
2. Calculate an inner packet budget for a 1500-byte link with 80 bytes overhead.
3. Compare small and large exchanges on paper including MTU feedback.

**Evidence** — A packet-size budget and two explanations for stalls.

**Transfer** — What is the upper bound on the inner packet?

<details>
<summary>Compare after predicting</summary>

1420 bytes including its own headers. Further overhead or a smaller downstream MTU reduces it. Small probes alone cannot certify large transfers.

</details>

[IPv6 PMTUD RFC 8201](https://www.rfc-editor.org/rfc/rfc8201) · [AWS VPC security groups](https://docs.aws.amazon.com/vpc/latest/userguide/vpc-security-groups.html)

### [NET-10 · Container DNS and Kubernetes Services](https://parsa-emami.github.io/problem-solving-mastery/#devops/network/NET-10)

Core · 150 min · DevOps days 18, 30, 31, 39

Service names can resolve despite empty endpoints. Selection, readiness, ports and policy must agree.

1. Draw Docker bridge and Kubernetes Service paths.
2. Compare selectors, Pod labels and EndpointSlices in an isolated lab.
3. Change toy readiness, observe endpoints and recover.

**Evidence** — A client check paired with endpoint changes and enforcement caveats.

**Transfer** — No ready endpoints despite DNS success. What next?

<details>
<summary>Compare after predicting</summary>

Compare selectors with labels and inspect readiness before investigating HTTP logic. DNS resolution cannot prove backend health.

</details>

[Kubernetes Debug Services](https://kubernetes.io/docs/tasks/debug/debug-application/debug-service/) · [NetworkPolicy](https://kubernetes.io/docs/concepts/services-networking/network-policies/) · [Docker bridge networking](https://docs.docker.com/engine/network/drivers/bridge/)

### [NET-11 · Cloud return paths](https://parsa-emami.github.io/problem-solving-mastery/#devops/network/NET-11)

Core · 120 min · DevOps days 50, 52, 55

Subnet routes, network ACLs and security groups impose distinct conditions. Stateless rules can block a reply a stateful boundary allows.

1. Draw a load balancer, API and private database in two zones.
2. Trace ports forward and backward.
3. Remove a fictional return permission and compare with a missing route.

**Evidence** — A decision table at each boundary.

**Transfer** — Why check ephemeral ports on return?

<details>
<summary>Compare after predicting</summary>

Replies target the client source port. A stateless ACL evaluates the packet independently. Public subnet membership alone cannot guarantee reachability.

</details>

[AWS VPC route tables](https://docs.aws.amazon.com/vpc/latest/userguide/VPC_Route_Tables.html) · [AWS network ACLs](https://docs.aws.amazon.com/vpc/latest/userguide/vpc-network-acls.html) · [AWS security groups](https://docs.aws.amazon.com/vpc/latest/userguide/vpc-security-groups.html)

### [NET-12 · Wireless access and operations](https://parsa-emami.github.io/problem-solving-mastery/#devops/network/NET-12)

Extension · 95 min · DevOps days 55, 59

Association, authentication, segmentation, addressing and application reachability are separate observations.

1. Draw guest and enterprise SSIDs on separate VLANs.
2. Classify weak signal, missing lease and resolver tickets.
3. Plan rollback for a simulated test SSID.

**Evidence** — A decision tree with privacy-preserving evidence per layer.

**Transfer** — Association succeeds but no lease appears. What deserves attention?

<details>
<summary>Compare after predicting</summary>

Check VLAN placement, relay and pool capacity before diagnosing the application. Strong radio signal can coexist with no lease.

</details>

[Cisco CCNA: WLAN and access](https://learningnetwork.cisco.com/s/ccna-exam-topics) · [DHCP RFC 2131](https://www.rfc-editor.org/rfc/rfc2131)

### [NET-13 · Reversible changes and observations](https://parsa-emami.github.io/problem-solving-mastery/#devops/network/NET-13)

Core · 110 min · DevOps days 43, 49, 57

A baseline includes environment, expected output and timing. Repeatable comparisons give rollback criteria meaning.

1. Measure five timings using ready.
2. Define a threshold then introduce the synthetic timeout.
3. Restore healthy behavior and compare median, range and count.

**Evidence** — A worksheet with prediction, threshold and recovery evidence.

**Transfer** — Why can a low median hide an incident?

<details>
<summary>Compare after predicting</summary>

A minority may miss the objective. Report failures, timeouts and sample counts alongside latency. Five samples cannot support a precise tail estimate.

</details>

[Google SRE: implementing SLOs](https://sre.google/workbook/implementing-slos/) · [curl manual](https://curl.se/docs/manpage.html) · [OpenTelemetry](https://opentelemetry.io/docs/)

### [NET-14 · Capstone · Three layers](https://parsa-emami.github.io/problem-solving-mastery/#devops/network/NET-14)

Core · 180 min · DevOps days 57, 58, 59, 60

Identify the earliest unverified boundary and keep a competing hypothesis alive. Choose an observation that separates them.

1. Shuffle three unseen cases across DNS, routing, transport and proxy behavior.
2. Predict before revealing labels. Verify one repair in a disposable replica.
3. Repeat on a changed topology after seven days.

**Evidence** — A reproducible incident report, timeline, recovery checks and peer status.

**Transfer** — A local fix works but the original client fails. Is recovery complete?

<details>
<summary>Compare after predicting</summary>

Recheck the original client path and verify resolver, routing and service behavior against the initial acceptance check. Familiar symptoms alone cannot establish a cause.

</details>

[Google SRE: postmortems](https://sre.google/sre-book/postmortem-culture/) · [CCNA blueprint](https://learningnetwork.cisco.com/s/ccna-exam-topics)

## Independent assessment

- Baseline and bidirectional paths · 20 points
- Diagnosis and alternatives · 30 points
- Correction and rollback · 20 points
- Client verification and transfer · 20 points
- Reproducible documentation · 10 points

Aim for 80/100 across three unseen cases on different layers. Verify recovery, retest on a changed topology after seven days and identify which observations a reviewer reproduced.
