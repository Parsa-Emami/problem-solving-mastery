# Security 2027

[Course catalog](https://parsa-emami.github.io/problem-solving-mastery/#security/practice) · [Weekly roadmap](https://parsa-emami.github.io/problem-solving-mastery/#security/roadmap) · [Progress](https://parsa-emami.github.io/problem-solving-mastery/#security/progress)

**Reviewed 20 December 2026.** These are editorial priorities for 2027. One course takes eight weeks at six hours per week. The ten courses total 480 planned hours. Select one for a 56-day cycle, then allow up to two extra weeks for a fresh capstone and review. This schedule aims at a working foundation and portfolio evidence. It cannot guarantee professional proficiency.

## Pick a project

| Course | Start with | Week 8 deliverable |
| --- | --- | --- |
| [Application & API Security](https://parsa-emami.github.io/problem-solving-mastery/#security/course/appsec) | HTTP, basic tests | Order API authorization, input contract and retry test suite |
| [Identity, Passkeys & OAuth](https://parsa-emami.github.io/problem-solving-mastery/#security/course/identity) | Redirects and sessions | Enrollment, recovery and revocation dossier |
| [Cloud Security Architecture](https://parsa-emami.github.io/problem-solving-mastery/#security/course/cloud) | Routing and roles | Two-zone design and failover exercise |
| [Kubernetes & Container Security](https://parsa-emami.github.io/problem-solving-mastery/#security/course/containers) | Images and YAML | Workload admission review and traffic migration |
| [Software Supply Chain Security](https://parsa-emami.github.io/problem-solving-mastery/#security/course/supply) | Git and CI | Provenance, component inventory and release hold decision |
| [Detection Engineering](https://parsa-emami.github.io/problem-solving-mastery/#security/course/detection) | Tables and timestamps | Labeled replay, confusion matrix and alert budget |
| [Incident Response & Recovery](https://parsa-emami.github.io/problem-solving-mastery/#security/course/response) | Logs and UTC | Timed recovery exercise and incident review |
| [Vulnerability & Patch Management](https://parsa-emami.github.io/problem-solving-mastery/#security/course/patch) | Version comparison | Staged patch plan with active-version evidence |
| [Data Protection & Privacy Engineering](https://parsa-emami.github.io/problem-solving-mastery/#security/course/privacy) | Data flows | Minimized telemetry and tested retention rules |
| [AI Agent Security](https://parsa-emami.github.io/problem-solving-mastery/#security/course/agents) | JSON, permissions and tools | Stub-based evaluation of delegated actions and approvals |

For a full-stack engineer, begin with the order API. Reuse its synthetic orders for identity and telemetry work. For a platform role, pair DevOps 60 with one of supply chain, cloud or Kubernetes. For operations, connect detection metrics to incident decisions. Each course stands alone.

## Order API practicum

[Open the dashboard](https://parsa-emami.github.io/problem-solving-mastery/#security/course/appsec) · [Lab setup and expected results](../labs/appsec/README.md)

For Application & API Security use the six-hour schedule on the dashboard. Each week has four short lessons, a worked example, a policy lab, a coding assignment and a changed condition. Run the 50 contract checks in the browser, replay saved choices locally or implement the decisions in the student file. The HTTP rehearsal runs separately in Node 24.

Alongside the recall question and evidence, each week requires a passing policy lab. Week 8 requires all prior weeks and a saved self-review of at least 80/100. Restoring an older backup keeps your existing notes and queues missing labs for practice. Use the full progress backup to change devices. The policy JSON contains only choices and the Markdown project record includes your notes.

## Run one week

1. **30 minutes** on a phone. Read the model, select every matching row and check the first attempt. Explain an incorrect choice. Draft a prediction for the practical work.
2. **Three hours** building a table, local script or isolated test artifact from the supplied data. Include one favorable case, one rejected case and one boundary. Use the [starter kit](../labs/platform/README.md) and the interactive simulator in one week of each course. The same calculations work in the offline CLI.
3. **One hour** changing the stated condition. Retain the original expected outcome before changing the fixture. Record actual output and an observation that would invalidate your conclusion.
4. **30 minutes** checking the linked primary source online. Cite a specific section and document one simplification. Offline, work from the English workbook and flag assumptions for later verification.
5. **One hour** for evidence and recall. Store a synthetic artifact ID, observed outcome and a limitation. Reproduce the prior week without the answer. Keep the artifact itself in a private workspace. Export the JSON backup to continue on another device.

For five sessions set Weekly planner to 72 minutes a day. A single 15-minute phone session is useful for retrieval, but the eight-week estimate assumes the full six hours. On HTTPS or localhost save an offline copy in the planner. The downloadable workbook contains the questions and explanations. Live third-party documents remain external.

### Worked review

A canary returns one failed check in 100 attempts with no integrity issue. Under the example 1% policy it qualifies. A second failure in the same sample breaks the rule. One hundred clean requests cannot establish long-term reliability. Include the window, revision and a reason to revisit the sample size. Use this quality bar for evidence rather than copying the example into your submission.

| Criterion | 0 | 15 | 25 |
| --- | --- | --- | --- |
| Scope | Unknown | Named system | Assets, boundary, assumption and owner stated |
| Reproduction | No steps | Steps with partial output | Fresh run with inputs, expected and observed results |
| Negative test | Missing | Rejected example | Boundary and changed constraint verified |
| Decision | Unsupported | Reason given | Limit, reversal condition and dated follow-up |

Review the first four weeks together. At week 8 aim for 80/100 or higher and have a consenting peer reproduce a fresh case where possible. Label solo work. Course progress requires a solved case and self-reported evidence for each week. The app checks selections automatically. It cannot inspect a private project or certify the rubric. Reopening a week as a draft returns it to the planner.

## Why these priorities

- [Verizon 2026 DBIR findings](https://www.verizon.com/about/news/breach-industry-wide-dbir-finds) put third-party dependencies and software exposure high on the agenda. Use the supplier graph, patch queue and build quarantine exercises to connect ownership to release decisions.
- [OWASP ASVS](https://asvs.owasp.org/) and [API authorization guidance](https://api-security.owasp.org/editions/2023/en/0xa1-broken-object-level-authorization/) inform the order-service tests. [NIST SP 800-63B-4](https://csrc.nist.gov/pubs/sp/800/63/b/4/final) and [RFC 9700](https://www.rfc-editor.org/rfc/rfc9700.html) inform the identity lifecycle.
- [SLSA 1.2](https://slsa.dev/spec/v1.2/tracks) separates source and build evidence. [GitHub Actions guidance](https://docs.github.com/en/actions/reference/security/secure-use) informs workflow review. The [Kubernetes retirement notice](https://kubernetes.io/blog/2025/11/11/ingress-nginx-retirement/) motivates testing route behavior when migrating the Ingress NGINX controller. The core Ingress API and other controllers have different lifecycles.
- [NIST SP 800-61r3](https://csrc.nist.gov/pubs/sp/800/61/r3/final), [Google SRE](https://sre.google/workbook/alerting-on-slos/) and [FIRST EPSS](https://www.first.org/epss/how-it-works) inform response, measurement and prioritization. Example thresholds are fictional teaching policies.
- [NIST Privacy Framework 1.1](https://csrc.nist.gov/pubs/cswp/40/nist-privacy-framework-11/final) and [OpenTelemetry](https://opentelemetry.io/docs/security/handling-sensitive-data/) inform data minimization. [OWASP Agentic Applications 2026](https://genai.owasp.org/top-10-for-agentic-applications-2026/) and the [NIST agent initiative](https://www.nist.gov/caisi/ai-agent-standards-initiative) motivate testing authority, cancellation and tool costs with inert stubs.

For the next content review, recheck source editions and retired components, update impacted cases and exercise the offline kit. Give changed questions a new record identity or migrate past answers explicitly. No background process rewrites lessons from the web.
