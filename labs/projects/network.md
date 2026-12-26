# Observe negative DNS caching on loopback

```sh
python3 labs/projects/name_service.py
python3 labs/projects/run.py network
```

Use Python 3.11+. The server binds to a temporary UDP port on 127.0.0.1, accepts one fixed classroom question for book.demo.test and returns either an SOA record with a negative answer or a documentation address. The exercise does not contact public resolvers or change system settings. Only the negative cache is implemented. This deliberately narrow parser is suitable for these generated packets.

Predict the remaining lifetime when A asks at second 45, after a record has been created. Compare A's response with B's first observation. Check both the answer and the authority's UDP request count. A cache hit must preserve the original expiry and generate no new datagram. The cache clock is injected so that expiry boundaries are repeatable.

Repeat with the SOA TTL set to 30. Ask once at 35 before publication, then compare at 45 and 65. Remove the intermediate request and explain the changed result. Keep the timestamp, answer, source and number of upstream requests in your report. See [RFC 2308](https://www.rfc-editor.org/rfc/rfc2308.html) for the negative cache rules.
