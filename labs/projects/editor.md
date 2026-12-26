# Test the local editor with two tabs

Use Node 24, Python 3.11+ and Chromium. On Linux with browser prerequisites, run these commands from the extracted kit root. Installing the locked packages and the browser requires a network connection on a fresh machine.

```sh
npm ci --prefix labs/projects --ignore-scripts
labs/projects/node_modules/.bin/playwright install chromium
python3 labs/projects/run.py stacklab
```

The integration suite starts a local server for two assets and opens two pages in one clean Chromium context. A successful write by the first page leaves one pending delivery. Saving an older draft from the second page must preserve a recoverable copy. When the first transaction aborts, the second page must be able to claim revision 5.

Repeat the experiment manually from **Open local editor** on the workshop page. Record the individual draft request, the final transaction event, both store contents after reopening and the conflict copy. Change the second tab's title. Verify that an aborted transaction never reports a local commit. Use fictional data. No remote synchronization occurs.
