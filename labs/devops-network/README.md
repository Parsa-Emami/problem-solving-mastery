# DevOps 60 · owned networking lab

This lab opens ephemeral **IPv4 loopback** listeners only. It accepts no host,
port, namespace, packet, credential or cloud input. It needs Python 3.11+ and
the standard library, no admin privileges, Docker or paid account. Run it in
your own sandbox; if a runner blocks loopback sockets, treat it as an
environment limitation rather than substituting fabricated network evidence.

From the repository root:

```sh
python3 labs/devops-network/lab.py all
python3 -m unittest discover -s tests -p 'test_devops_network.py'
```

| Case | Predict before running | What it actually demonstrates |
| --- | --- | --- |
| `transport` | Was a TCP connection established? | Real local TCP connect to a listener. No HTTP response is required. |
| `refused` | What happens if a port is bound but not listening? | Real local refusal, not a silent drop. |
| `timeout` | Can a successful TCP connect still end in a timeout? | Real HTTP response timeout after TCP connect. The service deliberately pauses. |
| `ready` | What would a healthy probe return? | A real local HTTP exchange returning scripted 200. |
| `unhealthy` | Is a readiness error the same as a closed port? | A real local HTTP exchange returning scripted 503; no DB is started. |
| `upstream` | What signal does a gateway commonly surface? | A real local HTTP exchange returning scripted 502; no separate proxy or upstream is started. |
| `dns` | What layer is missing a result? | Synthetic hosts-map lookup; **not** a live DNS query, TTL model or DNS server. |
| `routes` | Which route wins for each destination? | An in-memory longest-prefix exercise, not a router or OS route change. |

After each case, write the expected signal, observed signal, layer, next test,
and what the result does not establish. For packet captures, real TLS, VLAN,
OSPF, Kubernetes CNI and VPC exercises, follow the
[networking guide](../../docs/devops-networking.md). Keep privileged changes,
packet captures and fault injection confined to disposable environments you
own. This fixture never edits host routes, DNS, firewalls or credentials.
