"""Read and generate only the invented version-1 classroom measurement format."""

import argparse
import json
import os
from pathlib import Path
import struct
import tempfile


ROW = struct.Struct("<BBHh")
SAMPLE = ((1, 2, 4660, -2), (1, 3, 256, -32768), (1, 1, 0, -1), (1, 2, 65535, 1))


def report(source, output):
    if output.exists() and source.samefile(output):
        raise ValueError("Use separate worksheet and report files")
    with tempfile.TemporaryDirectory(dir=output.parent, prefix=".worksheet-") as directory:
        staged = Path(directory) / "batch.json"
        count = total = 0
        with source.open("rb") as rows, staged.open("w", encoding="utf-8") as writer:
            writer.write('{"rows":[')
            while raw := rows.read(ROW.size):
                offset = count * ROW.size
                if len(raw) != ROW.size:
                    raise ValueError(f"Truncated row at byte {offset}")
                version, channel, reading, adjustment = ROW.unpack(raw)
                if version != 1:
                    raise ValueError(f"Unsupported version {version} at byte {offset}")
                repacked = ROW.pack(version, channel, reading, adjustment)
                if repacked != raw:
                    raise ValueError(f"Round trip failed at byte {offset}")
                adjusted = reading + adjustment
                if count:
                    writer.write(",")
                json.dump({
                    "offset": offset, "version": version, "channel": channel,
                    "reading": reading, "adjustment": adjustment, "adjusted": adjusted,
                    "repacked": repacked.hex(), "if_big_endian": struct.unpack(">BBHh", raw)[2:],
                }, writer)
                total += adjusted
                count += 1
            if not count:
                raise ValueError("Empty worksheet")
            writer.write(f'],"count":{count},"sum":{total}}}\n')
        os.replace(staged, output)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    commands = parser.add_subparsers(dest="command", required=True)
    sample = commands.add_parser("sample", help="Create a fresh four-row synthetic worksheet")
    sample.add_argument("worksheet", type=Path)
    read = commands.add_parser("report", help="Check the classroom rows and publish a JSON report")
    read.add_argument("worksheet", type=Path)
    read.add_argument("output", type=Path)
    args = parser.parse_args()
    try:
        if args.command == "sample":
            with args.worksheet.open("xb") as writer:
                for row in SAMPLE:
                    writer.write(ROW.pack(*row))
        else:
            report(args.worksheet, args.output)
    except (ValueError, OSError) as error:
        parser.error(str(error))


if __name__ == "__main__":
    main()
