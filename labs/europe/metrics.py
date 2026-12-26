"""Read a synthetic HTML fragment offline. No crawler, requests or external APIs."""
from html.parser import HTMLParser
import json


class Samples(HTMLParser):
    def __init__(self):
        super().__init__()
        self.rows = []
        self.rejected = 0

    def handle_starttag(self, tag, attrs):
        if tag != 'li':
            return
        fields = dict(attrs)
        try:
            duration = int(fields['data-ms'])
            city = fields['data-city']
            if duration < 0 or not city:
                raise ValueError()
        except (TypeError, ValueError, KeyError):
            self.rejected += 1
        else:
            self.rows.append({'city': city, 'ms': duration})


HTML = """
<ul>
<li data-city="Lund" data-ms="80">A</li>
<li data-city="Gent" data-ms="150">B</li>
<li data-city="Lund" data-ms="120">C</li>
<li data-city="Gent">D</li>
<li data-city="Gent" data-ms="250">E</li>
<li data-city="Lund" data-ms="-1">F</li>
</ul>
"""


def samples():
    parser = Samples()
    parser.feed(HTML)
    parser.close()
    return parser.rows, parser.rejected


def check():
    rows, rejected = samples()
    totals = {}
    for row in rows:
        totals.setdefault(row["city"], []).append(row["ms"])
    summary = {city: sum(xs)/len(xs) for city, xs in totals.items()}
    if summary != {"Lund": 100, "Gent": 200} or rejected != 2:
        raise AssertionError((summary, rejected))
    print(json.dumps({"mean_ms": summary, "rejected": rejected}, sort_keys=True))


if __name__ == "__main__":
    check()
