# Reusable notebook buffers and classroom measurement files

Use Python 3.11 or later and a current Rust compiler supporting edition 2021. Both programs use only their standard libraries. Work at the repository root in a shell with temporary storage. Use the synthetic notes and measurement fixtures from this lab only.

## Exp301 · keep a word after its owner changes

Compile the command and read the same four notes in three modes. Every note occupies one line. The preview borrows a slice until the input buffer is cleared. The two archive modes print their history only after the input buffer and deduplication pool have been dropped.

```sh
work=$(mktemp -d)
rustc --version
rustc --edition=2021 labs/projects/history.rs -o "$work/history"
printf 'blue leaf\n  blå sjö \nblue sky\n\t \n' > "$work/notes.txt"
"$work/history" preview "$work/notes.txt"
"$work/history" archive "$work/notes.txt"
"$work/history" intern "$work/notes.txt"
python3 -m unittest discover -s labs/projects -p test_records.py -k exp301 -v
```

Standard output contains the first word per note, preserving a blank result for whitespace-only notes. Expect blue, blå, blue and a blank line. Standard error reports the record count and the number of owned nonempty word copies. These are logical copies counted by the program. Allocator overhead, reference-count updates and storage for empty strings are excluded.

| Mode | Owned nonempty words | What survives buffer reuse |
| --- | --- | --- |
| preview | 0 | Output already written to the stream |
| archive | 3 | One independent snapshot for each occurrence |
| intern | 2 | Shared storage for equal words, one history entry per occurrence |

Change the third note to “Blue sky”. Predict the counts before running again. Capture both outputs and check whether the first two rows changed. Whitespace follows Rust Unicode splitting rules. The preview may emit earlier rows before a later read failure. Archive modes keep history in memory until the entire file has been read.

### Break and repair

In a disposable copy, try holding the borrowed first word across a call to clear and using it afterward. Compare your compiler message with the existing controlled example.

```sh
python3 tests/test_fieldwork_native.py Fieldwork.test_exp301_compile_and_reject_borrow -v
```

The test compiles and runs the accepted example, then compiles the intentionally rejected configuration and checks diagnostic E0502. Explain which two borrows overlap. Repair your version by taking ownership only at the history boundary. Save the compiler version, failing diagnostic and successful copy counts. The combined project suite requires rustc and fails if the toolchain is missing.

## Reverse-90 · verify an invented six-byte worksheet

The generator creates exactly four fictional measurement rows in a fresh file. Never point the reader at an executable, an unrelated binary or external data. A report is a JSON document containing individual observations, a count and the sum of adjusted readings.

```sh
work=$(mktemp -d)
python3 labs/projects/records.py sample "$work/classroom.bin"
python3 labs/projects/records.py report "$work/classroom.bin" "$work/table.json"
python3 -m json.tool "$work/table.json"
python3 -m unittest discover -s labs/projects -p test_records.py -k reverse_90 -v
```

| Offset in each row | Width in bytes | Interpretation |
| --- | --- | --- |
| 0 | 1 | Unsigned version, exactly 1 |
| 1 | 1 | Unsigned channel |
| 2 | 2 | Unsigned little-endian reading |
| 4 | 2 | Signed little-endian adjustment |

The first row is `01 02 34 12 FE FF`. Expect reading 4660 and adjustment −2. Compare the alternative interpretation in `if_big_endian` with the supplied reading. Repacking alone cannot establish byte order because either convention can reproduce its own input. Match every `repacked` field to the source row. Adjusted values can exceed the unsigned reading range.

### Break and repair

The last two readings are 0 and 65535. Swap only their adjustment bytes in a separate synthetic fixture. A total-only check cannot catch the change. Compare both adjusted values by channel, then restore the original pairing. Save each input in hexadecimal and provide the two per-row comparisons.

Now remove the final byte of the generated sample. The following replay must fail at offset 18 and leave the previous report byte-for-byte unchanged.

```sh
cp "$work/table.json" "$work/before.json"
head -c 23 "$work/classroom.bin" > "$work/short.bin"
if python3 labs/projects/records.py report "$work/short.bin" "$work/table.json"
then
  echo "Unexpected acceptance"
else
  cmp "$work/before.json" "$work/table.json" && echo "Previous report preserved"
fi
```

The publisher stages the report in the destination directory and replaces the old file only after every row passes validation. It rejects empty batches, unsupported versions and partial tails. Keep one writer per destination on a local filesystem. The checks cover these classroom records only. They do not ensure power-loss durability.
