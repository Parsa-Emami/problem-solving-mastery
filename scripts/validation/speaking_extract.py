"""Extract labelled Speaking turns in memory from a local IELTS.org HTML snapshot."""
import json
import re
import sys
from html.parser import HTMLParser
from pathlib import Path


def require(condition, message):
    if not condition:
        raise ValueError(message)


class Panels(HTMLParser):
    """Fail closed on changed panel headers, speaker labels and missing turns."""

    def __init__(self):
        super().__init__()
        self.sections = []
        self.panel_depth = 0
        self.caption = None
        self.part = None
        self.text = None

    def handle_starttag(self, tag, attrs):
        if tag == 'div':
            if self.panel_depth:
                self.panel_depth += 1
            elif 'video-player__transcript-panel' in dict(attrs).get('class', '').split():
                require(self.caption and self.part, 'Missing transcript heading')
                self.panel_depth = 1
                self.turns = []
                self.speaker = None
        elif tag in ('p', 'h3'):
            require(self.text is None, 'Unexpected nested paragraph')
            self.text = []
        elif tag == 'br' and self.text is not None:
            self.text.append(' ')

    def handle_data(self, data):
        if self.text is not None:
            self.text.append(data)

    def handle_endtag(self, tag):
        if tag == 'div' and self.panel_depth:
            self.panel_depth -= 1
            if not self.panel_depth:
                self.finish_panel()
            return
        if tag not in ('p', 'h3') or self.text is None:
            return
        text = ' '.join(''.join(self.text).split())
        self.text = None
        if tag == 'h3':
            self.caption = re.fullmatch(r'Band ([0-9](?:\.5)?) \| ([^,]+), .+', text)
            self.part = None
        elif self.panel_depth:
            label = re.match(r'^([^:]+):\s*', text)
            if label:
                who = label[1]
                require(who in ('Examiner', self.caption[2]), 'Unknown speaker')
                self.speaker = 'prompt' if who == 'Examiner' else 'candidate'
                text = text[label.end():]
            require(self.speaker and ':' not in text, 'Unattributed or merged speech')
            if text:
                self.turns.append((self.speaker, text))
        elif self.caption:
            match = re.fullmatch(r'Part ([123]): .+', text)
            if match:
                self.part = int(match[1])

    def finish_panel(self):
        require(self.turns and self.turns[0][0] == 'prompt', 'Missing examiner prompt')
        row = dict(reference=float(self.caption[1]), part=self.part)
        for side in ('candidate', 'prompt'):
            row[side] = ' '.join(t for who, t in self.turns if who == side)
            require(row[side], 'Empty speaker channel')
        self.sections.append(row)
        self.caption = self.part = None


if __name__ == '__main__':
    parser = Panels()
    parser.feed(Path(sys.argv[1]).read_text(encoding='utf-8'))
    parser.close()
    require(not parser.panel_depth and parser.sections, 'Incomplete snapshot')
    json.dump(parser.sections, sys.stdout)
