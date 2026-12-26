# Release an export and retire its predecessor

Use a dedicated scratch directory on Linux with Python 3.11+, Git and OpenSSL 3 with Ed25519 support. These commands create a new local Git repository in a new directory, commit only two generated files and generate a disposable key there. The key is for this exercise only. Do not upload, reuse or commit the scratch folder. No remote is configured.

```sh
work=$(mktemp -d)
python3 labs/projects/release.py demo "$work/export"
cat "$work/export/checks.jsonl"
tar tf "$work/export/promoted.tar"
python3 labs/projects/run.py devsecops supply principal-90
```

## Release checks

The three child jobs examine the local source tree, enforce an empty dependency list and run eight checks against three invoice rows. A clean Git status is a source hygiene check. A reviewer still has to inspect the change and decide if it should ship. A plan of eight only applies to this three-row fixture. Keep the expected count outside the job result.

Change the header of the CSV in a disposable run and repeat the policy job. Record the exit code. Use a new attempt number in the tests, then supply both a passing and a failed result for the same attempt in both orders. The gate must retain the conflict. Evidence from an earlier run cannot substitute for the selected attempt.

## Supply chain

Inspect the subject in `export.json` and compare it with the SHA-256 digest of the tar file. Verify the statement using the public key.

```sh
(
  cd "$work/export" || exit 1
  sha256sum build.tar promoted.tar
  openssl pkeyutl -verify -rawin -pubin -inkey lab.pub -in export.json -sigfile export.sig
)
```

Run the altered-archive test. The previously promoted file must survive unchanged. In a separate run, sign a statement missing the mode and one containing the wrong revision. The gate must require one complete matching record. This exercise uses a local key pair, a fixed builder label and a trusted local job controller. A production service would need independent trust roots, authenticated job reports and separation of signer and approver. The [OpenSSL manual](https://docs.openssl.org/3.5/man1/openssl-pkeyutl/) describes the signing and verification commands.

## Technical leadership

The migration writes JSON Lines beside the original CSV. A reads a total, B identifies free orders and C compares all lines. Verify that a change to one line can escape a totals-only review. Each replacement runs in a separate process. The SQLite evidence table records the file versions and actual calls made through the exercise read method. Access outside this instrumented path cannot be inferred.

Retirement disables the old read path in the exercise. The old file remains for inspection. Compare Q2 retirement with C delayed until Q3. The four-quarter net gains are 8 and −4 engineer-days respectively. Quarters are planning assumptions. The test checks the point of retirement and the break-even calculation. Have a peer own C, introduce a late legacy read and explain which evidence should reopen the decision. Record the owner, rollback condition and earliest reconsideration date.
