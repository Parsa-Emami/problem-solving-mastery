"""Reproduce two segmented Part 3 checks locally. No downloads or source text in Git."""
import hashlib
import html
import json
import re
import subprocess
import sys
import wave
from pathlib import Path

# Filenames occur on the corpus pages in this order. 8.mp3 really is the
# eighth turn of speaker 57. Omit turns with substantial examiner overlap.
S02 = (1, 2, 4, 5, 6, 8, 9, 10, 11, 14)
H57 = (1, 2, 4, 5, 6, 7, 8, 10, 13, 14, 16, 17, 18, 19)
FILES = {
    "S02": [f"5-{n}.mp3" for n in S02],
    "H57": ["8.mp3" if n == 8 else f"7-41-{n:02}.mp3" for n in H57],
}
# SHA-256 over ordered per-file digests and over the selected transcript.
HASHES = {
    "S02": ("bced3e4dff8bcfba5e00c86d794c5b1493738e66ed31f4e1ceb04de00c2d0261", "e8b3c2e75ed945246526e8785aa072527a9bf3963fc8be0cb4c1871998efbdf9"),
    "H57": ("2cb4fa2b38a8aa45c2fb85ba68102ab43c452df319af50598d49e1332b803529", "d005a8e4d72de51838498556f9d70d6e48ce6b4e37d0281aac1fe7b3059baabf"),
}


def text_hash(row):
    return hashlib.sha256(json.dumps(row, sort_keys=True).encode()).hexdigest()


def clean(fragment):
    text = html.unescape(re.sub(r"<[^>]*>", "", fragment))
    return " ".join(re.sub(r"\{[^}]*\}", "", text).split())


def university(path, speaker):
    source = path.read_text(encoding="utf8")
    def field(key):
        pattern = r'<span id="ctl00_ContentPlaceHolder1_lbl' + key + r'"[^>]*>(.*?)</td>'
        return re.search(pattern, source, re.S).group(1)
    header = clean(field("PersonalInfo").replace("<br>", " "))
    ref = int(re.search(r"IELTS Speaking Score : (\d+) ", header)[1])
    if not header.startswith(f"Speaker : {speaker} ") or not header.endswith("Part 3"):
        raise ValueError("Unexpected speaker or part")
    lines = [clean(line) for line in re.split(r"<br\s*/?>", field("DisplayConversation"), flags=re.I)]
    turns = [(t[0], t[2:].strip()) for t in lines if re.match(r"^[ES]:", t)]
    if any(label != "ES"[i % 2] for i, (label, _) in enumerate(turns)):
        raise ValueError("Unexpected turn order")
    return ref, [t for _, t in turns[::2]], [t for _, t in turns[1::2]]


def official(source, directory):
    parser = Path(__file__).with_name("speaking_extract.py")
    rows = json.loads(subprocess.check_output([sys.executable, str(parser), str(source)]))
    row = rows[1]
    ref, _, _ = university(directory / "8.html", 8)
    if ref != row["reference"] or row["part"] != 3:
        raise ValueError("Official and university labels disagree")
    # Token offsets into the reviewed official transcript. The second
    # recording begins two words into turn 2. These are answer windows only.
    def extract(field, ranges):
        words = row[field].split()
        return " ".join(w for start, end in ranges for w in words[start:end])
    return dict(id="S02", part=3, reference=ref,
                candidate=extract("candidate", [(0, 3), (5, 57), (87, 126), (127, 353), (376, 386)]),
                prompt=extract("prompt", [(0, 47), (55, 71), (86, 188), (202, 214)]))


def corpus(directory):
    ref, prompts, answers = university(directory / "57.html", 57)
    source = html.unescape((directory / "57.html").read_text(encoding="utf8"))
    archive = html.unescape((directory / "53662.html").read_text(encoding="utf8"))
    # Match the original video identifiers as well as the official page label.
    media = re.search(r'\?vid=([0-9a-f]{32})&tvId=(\d+)\b', source)
    original = re.search(r'\?tvid=(\d+)&videoid=([0-9a-f]{32})\b', archive)
    if (not media or not original or media.groups() != original.groups()[::-1]
            or media.groups() != ("fe8779bfb3f1972d5a7df0701cc448a1", "345101100")
            or f"<title>雅思官方口语示例_Part3-{ref}分-" not in archive):
        raise ValueError("Check IELTS China title and both player identifiers")
    if len(prompts) != 19 or len(answers) != 19:
        raise ValueError("Incomplete speaker 57")
    return dict(id="H57", part=3, reference=ref,
                candidate=" ".join(answers[n-1] for n in H57),
                prompt=" ".join(prompts[n-1] for n in H57))


def render(directory, rows):
    for row in rows:
        key = row["id"]
        clips = [directory / name for name in FILES[key]]
        bundle = hashlib.sha256()
        for clip in clips:
            bundle.update(hashlib.sha256(clip.read_bytes()).digest())
        if (bundle.hexdigest(), text_hash(row)) != HASHES[key]:
            raise ValueError(f"Source content changed for {key}. Review the alignment again.")
    for row in rows:
        key = row["id"]
        with wave.open(str(directory / (key + ".wav")), "wb") as wav:
            wav.setparams((1, 2, 16000, 0, "NONE", ""))
            for name in FILES[key]:
                pcm = subprocess.check_output([
                    "ffmpeg", "-nostdin", "-v", "error", "-f", "mp3", "-i", str(directory / name),
                    "-ac", "1", "-ar", "16000", "-f", "s16le", "-"
                ])
                if not pcm:
                    raise ValueError(f"Empty audio in {name}")
                wav.writeframesraw(pcm)
            print(key, len(FILES[key]), "clips", wav.getnframes() / 16000, "seconds")
    (directory / "paired.json").write_text(json.dumps(rows), encoding="utf8")


if __name__ == "__main__":
    if len(sys.argv) != 3:
        raise SystemExit("Usage: python3 eduhk.py official-ielts.html private-directory")
    root = Path(sys.argv[2]).resolve()
    render(root, [official(Path(sys.argv[1]), root), corpus(root)])
