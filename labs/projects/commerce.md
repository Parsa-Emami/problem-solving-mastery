# Run a local storefront

One process runs a storefront and a private catalog origin on two ephemeral IPv4 loopback ports. Requests use real HTTP. SQLite stores the fulfillment evidence, invoice allocations, item, catalog and scheduled pickup reminders. Use fictional orders only.

## Start and verify

Use Python 3.11 or later with SQLite and an installed IANA time zone database. Run these commands at the repository root. The tests start their own listeners and create a fresh temporary database per method.

```sh
python3 -m unittest discover -s labs/projects -p 'test_commerce.py' -v
work=$(mktemp -d)
python3 labs/projects/commerce.py --db "$work/shop.sqlite"
```

Copy the printed URL into a second shell using the prompt below. Keep that shell open through the examples. The examples use curl with JSON support. Open the same URL in a browser for the accessible pickup form. Stop with Ctrl+C in the first shell. Repeat the last launch command and enter the new URL to inspect durable state. Omit the database argument to discard state on normal exit.

```sh
read -r base
curl -sS "$base/items/12"
curl -sS "$base/ledger"
```

## Craft · split a receipt

```sh
curl -sS --json '{"total":101,"weights":[["A",5],["B",3],["C",2]]}' "$base/allocate"
curl -sS --json '{"total":2,"weights":[["C",1],["A",1],["B",1],["Z",0]]}' "$base/allocate"
```

Expect 51, 30 and 20 cents for A through C on the first receipt. Totals and individual weights are nonnegative integers below 2 to the power of 63. Line identifiers are unique and ties use their ascending string order. The second receipt gives A and B one cent each. In a disposable copy, break the tie rule by using input order. Save the smallest failing permutation, fix it and verify every line against its exact fractional share.

## Architecture · admit a correction once

```sh
curl -sS --json '{"source":"s","revision":1,"delivery":"P","code":"D","total":5,"weights":[["A",1],["B",1]]}' "$base/feed"
curl -sS "$base/ledger"
curl -sS --json '{"source":"s","revision":2,"delivery":"P","code":"D","proof":"receipt","total":5,"weights":[["A",1],["B",1]]}' "$base/feed"
curl -sS "$base/ledger"
```

A source identifies a single partner record. Revisions increase and gaps are allowed. The latest accepted revision determines the hold. The ledger retains every accepted raw revision, including superseded evidence. Replays with identical JSON values are harmless. A changed record at an existing revision is a conflict. Unseen older revisions are stale.

| Input | Domain result | Billing |
| --- | --- | --- |
| S | dispatched | none |
| R | returned | none |
| D with disposal | discarded | none |
| D with receipt | delivered | one invoice per delivery |
| Anything else | held at the adapter | none |

The consumer receives only normalized events. A database writer transaction covers the revision check, event insert and invoice insert. A conflicting allocation for a previously billed delivery rolls back the entire change. Deduplicating by revision alone could bill two independent sources twice. Try changing the invoice key to the event sequence in a disposable copy. Race two sources, restore the delivery constraint and show the resulting ledger after restart. Provide the conflicting payload and a before-and-after ledger for review.

## Design · follow a catalog through a real reverse proxy

Start with a fresh server. Each clock change sets the elapsed second for both listeners. Values must increase or stay equal within the first 86,400 seconds.

```sh
clock_second() { curl -sS --json "{\"second\":$1}" "$base/clock"; }
read_catalog() { curl -si -H "Accept-Language: $1" "$base/catalog"; }
read_catalog nl
clock_second 30
read_catalog nl
clock_second 60
read_catalog nl
clock_second 61
read_catalog sv
clock_second 75
curl -sS -X PUT -H 'Accept-Language: nl' --json '{"title":"Krant"}' "$base/catalog"
clock_second 90
read_catalog nl
clock_second 120
read_catalog nl
curl -sS "$base/trace"
```

The write represents an origin-side edit. Each trace row gives the origin second, language, status and incoming validator. The gateway exposes the upstream outcome in `X-Cache`. At second 60 the origin sends 304 without a body and the gateway serves its cached bytes. Expect four contacts and three body transfers. Repeat on fresh storage with the following command replacing the read at second 90.

```sh
curl -si -H 'Accept-Language: nl' -H 'Cache-Control: no-cache' "$base/catalog"
```

Temporarily treat age 60 as fresh. Show the first differing origin row and repair the comparison. Compare response dates, ages, bodies and validators across the two correct runs.

## Fullstack · schedule the selected occurrence

Choose the default Stockholm time on the form. Submit without an offset, then choose 60 minutes east of UTC. Compare the displayed confirmation with the stored row. Alternatively use the API.

```sh
curl -si --json '{"id":"R2","local":"2027-10-31T02:30","zone":"Europe/Stockholm"}' "$base/reminders"
curl -si --json '{"id":"R2","local":"2027-10-31T02:30","zone":"Europe/Stockholm","offset":60}' "$base/reminders"
curl -sS "$base/reminders"
```

The repeated clock time requires an explicit choice. The later occurrence is 01h30 UTC. Test 28 March 2027 at 02h30 in Amsterdam, then explicitly change it to 03h30. Remove the UTC round trip in a disposable copy and demonstrate which nonexistent time it admits. Restore it and preserve the error, corrected confirmation and stored instant. Support is limited to Stockholm, Amsterdam, Brussels and Oslo for years 2000 through 2099.

## Backend · race two editors

On fresh storage both editors start with revision 7. Save both response headers and the final representation.

```sh
curl -si -X PUT -H 'If-Match: "v7"' --json '{"title":"Green","quantity":1}' "$base/items/12"
curl -si -X PUT -H 'If-Match: "v7"' --json '{"title":"Blue","quantity":4}' "$base/items/12"
curl -si "$base/items/12"
curl -si -X PUT -H 'If-Match: "v8"' --json '{"title":"Green","quantity":4}' "$base/items/12"
```

The stale replacement returns 412. A missing tag returns 428. Only one strong tag is supported per request. Remove the revision predicate in a disposable copy. Run the synchronized two-writer test and show the lost edit. Restore the conditional SQL update and demonstrate that either editor can win while exactly one succeeds.

## Limits

This is an unauthenticated loopback lab. JSON request bodies are limited to 64 KiB. No payment, reversal or notification leaves the store. Reminders are persisted schedules without a delivery worker. A later return or disposal requires separate financial reconciliation. The invoice table represents a single currency. The catalog accepts a single exact language code from nl, sv, fr and de. The clock, cache and trace reset on startup. The tests exercise HTTP and storage, with manual browser interaction for the form.
