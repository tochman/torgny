"""Makes the four films for writers (US-0214): the pictures in shots/, the voice in voice/ and the words in script.md
and subtitles-en.md become film-N.mp4, film-N.webp, film-N.sv.vtt and film-N.en.vtt in public/guide/.

Use: python3 docs/guide/films.py        all films
     python3 docs/guide/films.py 3      only film 3
Needs Google Chrome, which draws the pictures, ffmpeg and cwebp. Nothing is sent anywhere.
"""
import html
import json
import os
import re
import subprocess
import sys
import tempfile
import textwrap

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '../../public/guide')
CHROME = os.environ.get(
    'CHROME', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome')
FPS = 25
STAGE = 3200  # a drawn picture is this wide, so that the view can move inside it without blur
CARD = 2.2    # seconds for the title of films 2 to 4, without voice
LEAD = 0.6    # before the voice in film 1
PAUSE = 0.8   # between two pieces of the voice
TAIL = 1.0    # after the voice
FADE = 0.3    # from one picture to the next, inside the pause
MOVE = 1.6    # a move of the view
LOUDNESS = -16
PEAK = -2     # dB for single samples, which keeps the real peaks under -1.5
LINE = 42     # characters in a line of subtitles


# ---------- What each picture shows ----------
# A view is (x, y, width) in the screen's own pixels; the height follows from 16:9.
# A move is (sentence, view): 2 is when the third sentence of the piece begins, and 2.5 the middle of it.

def shot(name, view, *moves, ring=None):
    return {'shot': name, 'views': [(None, view), *moves], 'ring': ring}


def card(title, small):
    return {'card': (title, small), 'views': [(None, (0, 0, 1280))]}


def letter(subject, *lines):
    return {'letter': (subject, lines), 'views': [(None, (0, 0, 1280))]}


DATE = 'januari 2027'
FILMS = [
    ('Så kommer du med', [
        card('Så kommer du med', f'Film 1 av 4 · {DATE}'),
        shot('01-skribenter', (40, 150, 700), (1, (92, 578, 600))),
        letter('Du är inbjuden att skriva för Torgny', 'Hej Nils Prov!',
               'Välj ett lösenord här, så kan du skriva och skicka in texter till redaktionen: …',
               'Länken fungerar i 7 dagar.'),
        shot('02-losenord', (380, 90, 520), (0.4, (388, 200, 504)), ring=(392, 261, 496, 58)),
        shot('03-villkor-smal', (0, 92, 560), (1, (0, 228, 560)), (2, (0, 386, 560)),
             (2.5, (0, 760, 560))),
        shot('05-mina-texter-tom', (0, 0, 640), (0.5, (8, 2, 512)), ring=(396, 6, 112, 52)),
    ]),
    ('Så skriver du', [
        shot('06-ny-text', (10, 110, 820), (1, (8, 126, 500)), (2, (286, 126, 548)),
             ring=(16, 182, 816, 86)),
        shot('08-text-smal', (0, 505, 560)),
        shot('08-text-smal', (0, 946, 560), (1, (0, 800, 560)), ring=(8, 831, 466, 108)),
        shot('09-bild', (374, 66, 532), (2.45, (374, 318, 532))),
        shot('11-klar', (800, 170, 480), (0.4, (858, 192, 396)), ring=(984, 288, 93, 56)),
        shot('10-forhandsgranska', (24, 92, 660), (0.3, (60, 196, 500))),
    ]),
    ('Så skickar du in', [
        shot('11-klar', (800, 170, 480), (0.5, (858, 192, 396)), ring=(870, 288, 116, 56)),
        shot('14-saknas-smal', (0, 128, 560), ring=(8, 229, 544, 135)),
        shot('14-saknas-smal', (0, 250, 560), (0.5, (0, 428, 560)), ring=(8, 436, 544, 108)),
        shot('12-inskickad-smal', (0, 128, 560), ring=(265, 171, 86, 44)),
        shot('13-lista-vantar-smal', (0, 128, 560), ring=(449, 223, 86, 44)),
        shot('12-inskickad-smal', (0, 200, 560), (1, (0, 312, 560)), ring=(8, 404, 129, 60)),
    ]),
    ('Efter beslutet', [
        letter('Din text har fått en kommentar',
               'Redaktionen har returnerat din text med en kommentar. Kommentaren finns i Torgnys '
               'verktyg. Där kan du ändra texten och skicka in den igen.'),
        shot('17-returnerad-smal', (0, 128, 560), ring=(8, 229, 544, 132)),
        letter('Beslut om din text',
               'Redaktionen har avböjt din text. Det finns en kommentar till beslutet i Torgnys '
               'verktyg.'),
        shot('18-publicerad-smal', (0, 128, 560), ring=(418, 260, 117, 44)),
        card('Lycka till!', 'Guiden: torgnymagasin.se/skribenter'),
    ]),
]
# The picture that stands still on the page, before a film is played.
POSTERS = [('05-mina-texter-tom', (0, 0, 640)), ('11-klar', (10, 90, 640)),
           ('12-inskickad', (10, 80, 640)), ('17-returnerad', (10, 90, 640))]


# ---------- Drawing ----------

def run(*command):
    done = subprocess.run(command, capture_output=True, text=True)
    if done.returncode:
        sys.exit(f'{command[0]} failed:\n{done.stderr[-3000:]}')
    return done


MARK = open(f'{HERE}/../../public/torgny-wordmark.svg', encoding='utf-8').read()
MARK = MARK[MARK.index('<svg'):]
CSS = f"""
@font-face{{font-family:A;src:url('file://{HERE}/../../node_modules/@fontsource-variable/archivo/files/archivo-latin-wght-normal.woff2');font-weight:100 900}}
*{{box-sizing:border-box}} body{{margin:0;font-family:A,sans-serif;color:#111;background:#fff;overflow:hidden}}
b,small,p{{display:block;margin:0}}
.stage{{position:relative;transform-origin:0 0;width:1280px;height:720px}} .stage img{{position:absolute}}
.ring{{position:absolute;border:4px solid #ff8200;border-radius:5px}}
.card{{background:#111;color:#fff;height:720px;padding:96px 100px;display:flex;flex-direction:column;justify-content:space-between}}
.card svg{{width:350px;height:auto}} .card b{{font-size:112px;font-weight:900;letter-spacing:-.025em;line-height:1}}
.card small{{font-size:46px;font-weight:600;color:#cfcfcf}}
.desk{{background:#f4f2ef;height:720px;padding:44px 60px}} .letter{{background:#fff;border:3px solid #111;height:632px;padding:48px 56px}}
.letter b{{font-size:54px;font-weight:800;letter-spacing:-.01em;line-height:1.1;margin-bottom:26px}} .letter p{{font-size:43px;line-height:1.36;font-weight:500}}
"""


def draw(picture, path, width=STAGE):
    """Draws everything that the picture's views show. Gives the drawn part, as a view."""
    if 'shot' in picture:
        # The smallest 16:9 part of the screen that holds every view.
        views = [view for _, view in picture['views']]
        x, y = min(v[0] for v in views), min(v[1] for v in views)
        right = max(v[0] + v[2] for v in views)
        bottom = max(v[1] + v[2] * 9 / 16 for v in views)
        part = (x, y, max(right - x, (bottom - y) * 16 / 9))
        name = picture['shot']
        screen = 560 if name.endswith('-smal') else 1280
        inside = (f'<img src="file://{HERE}/shots/{name}.webp" '
                  f'style="width:{screen}px;left:{-x}px;top:{-y}px">')
        if picture['ring']:
            a, b, c, d = picture['ring']
            inside += (f'<span class="ring" style="left:{a - x}px;top:{b - y}px;'
                       f'width:{c}px;height:{d}px"></span>')
    else:
        part = (0, 0, 1280)
        if 'card' in picture:
            title, small = picture['card']
            inside = f'<div class="card">{MARK}<b>{title}</b><small>{small}</small></div>'
        else:
            subject, lines = picture['letter']
            words = ''.join(f'<p>{html.escape(line)}</p>' for line in lines)
            inside = f'<div class="desk"><div class="letter"><b>{subject}</b>{words}</div></div>'
    with open(path + '.html', 'w', encoding='utf-8') as page:
        page.write(f'<!doctype html><meta charset="utf-8"><style>{CSS}</style>'
                   f'<div class="stage" style="transform:scale({width / part[2]})">{inside}</div>')
    run(CHROME, '--headless=new', '--disable-gpu', '--disable-background-networking',
        '--disable-extensions', '--no-first-run', '--allow-file-access-from-files',
        '--hide-scrollbars', '--force-device-scale-factor=1',
        f'--window-size={width},{width * 9 // 16}', f'--user-data-dir={path}.chrome',
        f'--screenshot={path}', f'file://{path}.html')
    return part


def moving(picture, part, sentences, start):
    """The ffmpeg filter that shows the views, moving gently between them. `start` is when the voice begins."""
    views = [view for _, view in picture['views']]
    if len(views) == 1 and views[0] == part:
        return 'null'

    def through(values):
        words = f'{values[0]:.3f}'
        for before, after, (when, _) in zip(values, values[1:], picture['views'][1:]):
            first, last = sentences[int(when)]
            at = start + first + (when % 1) * (last - first)
            k = f'clip((on/{FPS}-{at:.3f})/{MOVE},0,1)'
            words += f'+({after - before:.3f})*{k}*{k}*(3-2*{k})'
        return words

    k = STAGE / part[2]
    left = through([(x - part[0]) * k for x, _, _ in views])
    right = through([(x + w - part[0]) * k for x, _, w in views])
    top = through([(y - part[1]) * k for _, y, _ in views])
    bottom = through([(y + w * 9 / 16 - part[1]) * k for _, y, w in views])
    corners = [left, top, right, top, left, bottom, right, bottom]
    return ("perspective=" + ':'.join(f"{name}='{value}'" for name, value in zip(
        ('x0', 'y0', 'x1', 'y1', 'x2', 'y2', 'x3', 'y3'), corners))
        + ':interpolation=linear:sense=source:eval=frame')


# ---------- Words ----------

def sentences_of(file):
    """For each film, its sentences in order."""
    text = open(f'{HERE}/{file}', encoding='utf-8').read()
    films = []
    for film in text.split('\n## ')[1:]:
        paragraphs = [p.strip() for p in film.split('\n\n')[1:] if p.strip()]
        films.append([s for p in paragraphs for s in re.split(r'(?<=[.?!]) (?=[A-ZÅÄÖ])', p)])
    return films


def cues(sentence, start, end):
    """One or two lines at a time. A long sentence is shown in parts, each as long as its share of the letters."""
    words = sentence.split()
    count = -(-len(textwrap.wrap(sentence, LINE)) // 2)
    parts = []
    for left in range(count, 0, -1):
        if left == 1:
            parts.append(' '.join(words))
            break
        target = len(' '.join(words)) / left

        def badness(i):
            # Near the middle, preferably after a comma or a full stop, and never a part too long for two lines.
            head, rest = ' '.join(words[:i]), ' '.join(words[i:])
            pause = head[-1] in ',:.' or words[i] in ('och', 'and', 'men', 'but')
            too_long = (len(textwrap.wrap(head, LINE)) > 2
                        or len(textwrap.wrap(rest, LINE)) > 2 * (left - 1))
            return abs(len(head) - target) - (14 if pause else 0) + (1000 if too_long else 0)
        cut = min(range(1, len(words)), key=badness)
        parts.append(' '.join(words[:cut]))
        words = words[cut:]
    assert ' '.join(parts) == sentence
    letters, at, made = sum(map(len, parts)), start, []
    for part in parts:
        until = at + (end - start) * len(part) / letters
        lines = [part]
        if len(part) > LINE:
            places = [m.start() for m in re.finditer(' ', part)]
            cut = min(places, key=lambda i: max(i, len(part) - i))
            lines = [part[:cut], part[cut + 1:]]
        assert len(lines) <= 2 and max(map(len, lines)) <= LINE + 6, lines
        made.append([at, until, '\n'.join(lines)])
        at = until
    return made


def clock(seconds):
    ms = round(seconds * 1000)
    return f'{ms // 3600000:02}:{ms // 60000 % 60:02}:{ms // 1000 % 60:02}.{ms % 1000:03}'


def write_subtitles(path, sentences, times):
    made = [cue for s, (start, end) in zip(sentences, times) for cue in cues(s, start, end)]
    for cue, following in zip(made, made[1:] + [[made[-1][1] + 1]]):
        cue[1] = min(cue[1] + 0.4, following[0])  # a little longer, but never two at once
    with open(path, 'w', encoding='utf-8') as file:
        file.write('WEBVTT\n')
        for start, end, text in made:
            file.write(f'\n{clock(start)} --> {clock(end)}\n{text}\n')


# ---------- A film ----------

def loudness(path):
    said = run('ffmpeg', '-hide_banner', '-i', path, '-af', 'ebur128', '-f', 'null', '-').stderr
    return float(re.findall(r'I:\s+(-?[\d.]+) LUFS', said)[-1])


def make(number):
    title, pictures = FILMS[number - 1]
    timing = json.load(open(f'{HERE}/voice/timing.json'))
    pieces = [timing[f'{number}-{i}'] for i in range(1, len(pictures) + 1)]
    swedish, english = (sentences_of(f)[number - 1] for f in ('script.md', 'subtitles-en.md'))
    assert len(swedish) == len(english) == sum(map(len, pieces)), (
        f'Film {number}: {len(swedish)} Swedish and {len(english)} English sentences, '
        f'{sum(map(len, pieces))} spoken')

    # When each piece of the voice begins, and how long each picture stays.
    clips = list(zip(pictures, pieces))
    at = LEAD
    if number > 1:
        clips.insert(0, (card(title, f'Film {number} av 4 · {DATE}'), None))
        at = CARD
    begins, cuts = [], []  # a cut is when the next picture starts to show
    for piece in pieces:
        begins.append(at)
        at += piece[-1][1] + PAUSE
        cuts.append(at - (PAUSE + FADE) / 2)
    length = at - PAUSE + TAIL
    if number > 1:
        cuts.insert(0, CARD - FADE - 0.1)
    times = [(b + s, b + e) for b, piece in zip(begins, pieces) for s, e in piece]
    out = f'{OUT}/film-{number}'
    write_subtitles(f'{out}.sv.vtt', swedish, times)
    write_subtitles(f'{out}.en.vtt', english, times)

    with tempfile.TemporaryDirectory() as tmp:
        # One at a time: several Chromes that start at the same moment can stop each other.
        parts = [draw(picture, f'{tmp}/{i}.png') for i, (picture, _) in enumerate(clips)]
        name, view = POSTERS[number - 1]
        draw(shot(name, view), f'{tmp}/poster.png', 1280)
        run('cwebp', '-quiet', '-q', '85', f'{tmp}/poster.png', '-o', f'{out}.webp')

        inputs, graph = [], []
        shown = [0, *cuts[:-1]]
        ends = [cut + FADE for cut in cuts[:-1]] + [length]
        voice = iter(begins)
        for i, ((picture, piece), part) in enumerate(zip(clips, parts)):
            inputs += ['-i', f'{tmp}/{i}.png']
            move = moving(picture, part, piece, next(voice) - shown[i]) if piece else 'null'
            # Without a move one frame is enough, and it is repeated last.
            still = f'loop=-1:1:0,setpts=N/{FPS}/TB'
            steps = ([f'scale=1280:720:flags=lanczos,{still}'] if move == 'null'
                     else [still, move, 'scale=1280:720:flags=area'])
            graph.append(f'[{i}:v]format=yuv444p,' + ','.join(steps)
                         + f',trim=duration={ends[i] - shown[i]:.3f},setpts=PTS-STARTPTS,'
                         f'setsar=1,fps={FPS}[v{i}]')
        last = 'v0'
        for i in range(1, len(clips)):
            graph.append(f'[{last}][v{i}]xfade=duration={FADE}:offset={shown[i]:.3f}[x{i}]')
            last = f'x{i}'
        graph.append(f'[{last}]fade=in:d={FADE},fade=out:st={length - 0.5:.3f}:d=0.5,'
                     'format=yuv420p[picture]')
        for j, begin in enumerate(begins):
            path = f'{HERE}/voice/{number}-{j + 1}.mp3'
            inputs += ['-i', path]
            graph.append(f'[{len(clips) + j}:a]volume={LOUDNESS - loudness(path):.2f}dB,'
                         f'adelay={round(begin * 1000)}:all=1[a{j}]')
        graph.append(''.join(f'[a{j}]' for j in range(len(begins)))
                     + f'amix=inputs={len(begins)}:normalize=0:duration=longest,'
                     f'alimiter=limit={10 ** (PEAK / 20):.4f}:level=0:attack=2:release=60,'
                     f'aresample=48000,apad=whole_dur={length:.3f},atrim=duration={length:.3f}[sound]')
        run('ffmpeg', '-y', '-hide_banner', *inputs, '-filter_complex', ';'.join(graph),
            '-map', '[picture]', '-map', '[sound]', '-t', f'{length:.3f}',
            '-c:v', 'libx264', '-preset', 'slow', '-crf', '20', '-profile:v', 'high',
            '-pix_fmt', 'yuv420p', '-g', str(FPS * 2), '-c:a', 'aac', '-b:a', '112k', '-ac', '1',
            '-movflags', '+faststart', '-map_metadata', '-1', '-metadata', f'title={title}',
            '-metadata:s:a:0', 'language=swe', f'{out}.mp4')
    size = os.path.getsize(f'{out}.mp4') / 1e6
    print(f'film-{number}: {length:.1f} seconds, {size:.1f} MB, {loudness(out + ".mp4")} LUFS')
    assert 40 <= length <= 75 and size <= 15, 'The film is too short, too long or too large'


if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    for chosen in [int(n) for n in sys.argv[1:]] or range(1, len(FILMS) + 1):
        make(chosen)
