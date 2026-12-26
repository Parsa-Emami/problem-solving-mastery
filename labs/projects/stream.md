# Publish reports from real UTF-8 files

One reader feeds three independent reports. The command streams from an input file, writes a JSON array under a temporary sibling directory, then renames the completed report over the destination. Use local scratch files. A successful run replaces the named output.

## Run and verify

Start at the repository root with Node 24 and Python 3.11 or later. No package installation is required. The Python suite starts Node in child processes with temporary files and compares its output with independently computed answers.

```sh
python3 -m unittest discover -s labs/projects -p 'test_stream.py' -v
work=$(mktemp -d)
tool=labs/projects/stream.mjs
printf 'blå\r\n\n水\nend\n' > "$work/data"
node "$tool" lines "$work/data" "$work/lines.json" --chunk 1
cat "$work/lines.json"
```

Use the same shell throughout. Expect four records including the empty second one. The final newline closes the last record. The reader accepts LF and CRLF. Any other carriage return is data. Malformed UTF-8 aborts publication. The byte limit excludes delimiters, so a CR at the boundary needs the next byte to settle its meaning.

| Option | Default | Permitted values |
| --- | --- | --- |
| `--chunk` | 65536 | Read size in bytes from 1 through 1048576 |
| `--limit` | 1048576 | Bytes per record from 1 through 67108864 |
| `--k` | 2 | Nonnegative safe integer for labels only |

## Node · recover split records

Temporarily decode each chunk in isolation in a disposable copy. Compare a one-byte run with a single full-buffer read. Record the earliest divergent byte and explain why the following CR needs separate handling. Restore the stateful decoder. Keep the output of the two-slice test and the following failure demonstration.

```sh
cp "$work/lines.json" "$work/before"
printf 'ok\n🌱a' > "$work/long"
if node "$tool" lines "$work/long" "$work/lines.json" --limit 4 --chunk 1
then
  echo "Unexpected acceptance"
else
  cmp "$work/before" "$work/lines.json" && echo "Previous report preserved"
fi
```

## Interview-90 · rank labels under a memory constraint

```sh
printf 'b\na\nc\nb\nc\na\nd\n' > "$work/names"
node "$tool" labels "$work/names" "$work/top.json" --k 2
cat "$work/top.json"
printf 'd\nd\n' >> "$work/names"
node "$tool" labels "$work/names" "$work/top.json" --k 2
cat "$work/top.json"
```

The winners change from b and a to d and b. Each row gives the exact label, count and zero-based first index. Spaces, case, empty labels and Unicode normalization differences matter. Keep the worst retained label at the root. Reverse the tie comparison temporarily and find a failing file with three distinct labels. Restore it and compare against the seeded full sort. Explain in one minute why the size-k heap still needs a separate count map. With n records and u distinct labels, counting takes expected linear time and ranking costs O(u log(k + 1)) for positive k. The map stores all u keys.

## Mastery-24 · route a grid batch

```sh
printf '[1,1,1]\n[1,9,1]\n[1,1,1]\n\n[1,null,1]\n[1,1,1]\n[1,1,1]\n' > "$work/maps"
node "$tool" grid "$work/maps" "$work/routes.json" --chunk 3
cat "$work/routes.json"
```

Use rectangular JSON rows of nonnegative integer digits up to 9007199254740991 and `null` for blocked cells. Separate grids with exactly one empty line. A final newline is optional. Both example paths cost five and the two grids have two and three cheapest routes respectively. Costs and counts are exact decimal strings. An unreachable target has null cost and zero routes.

In a disposable copy, drop the upper predecessor on ties. Find the smallest grid where cost still passes and count fails. Restore the tie branch, then run the enumeration test over all 512 obstacle masks. Record the failing mask, the six route costs or exclusions and the corrected result. Only one row of cumulative states survives between input rows.

## Operational limits

Use different input and output files in existing directories. The publisher assumes one writer and a local filesystem with atomic replacement. It does not flush directory metadata for power-loss durability. A process kill can leave a temporary directory. Malformed input and ordinary read or parse failures leave the prior publication intact. The maximum record length bounds the reader, while label cardinality, grid width and path-count digits still affect memory use.
