# PBE-F01.3 exact-head verification

The daily publisher can advance main using the Actions token without triggering a normal push workflow. A separate read-only workflow runs on trusted main push and after successful same-repository publication, checking the immutable event SHA. It executes the existing Node, Python and real browser tests and build, and never publishes or changes training records. Acceptance is limited to the matching verified SHA; a later generated commit needs a fresh run.
