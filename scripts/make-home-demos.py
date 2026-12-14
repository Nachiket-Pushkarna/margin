"""Render the homepage's silent product walkthroughs from the bundled sample."""
from functools import lru_cache
from pathlib import Path
import os
import subprocess

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / "public" / "showcase"
FONTS = Path(os.environ["WINDIR"]) / "Fonts"
FFMPEG = os.environ.get("MARGIN_FFMPEG", "ffmpeg")
WIDTH, HEIGHT, FPS = 960, 540, 20
INK = "#26213b"
MUTED = "#625b72"
PURPLE = "#5140a9"
PAGE = Image.open(ASSETS / "reader-marked.png").convert("RGB").crop((459, 125, 1203, 955))
PAGE = PAGE.resize((426, 475), Image.Resampling.LANCZOS)


@lru_cache
def font(size, face="segoeui"):
    return ImageFont.truetype(str(FONTS / f"{face}.ttf"), size)


def rounded(draw, box, fill, radius=10, outline=None):
    draw.rounded_rectangle(box, radius, fill=fill, outline=outline, width=1)


def text(draw, xy, content, size=17, color=INK, face="segoeui"):
    draw.text(xy, content, fill=color, font=font(size, face))


def cursor(draw, x, y):
    draw.polygon([(x, y), (x + 1, y + 22), (x + 6, y + 16), (x + 12, y + 24),
                  (x + 16, y + 21), (x + 11, y + 13), (x + 19, y + 12)],
                 fill="#2d2152", outline="white", width=2)


def pointer(t, stops):
    for (start, x, y), (end, xx, yy) in zip(stops, stops[1:]):
        if t <= end:
            value = max(0, min(1, (t - start) / (end - start)))
            value = value * value * (3 - 2 * value)
            return int(x + (xx - x) * value), int(y + (yy - y) * value)
    return stops[-1][1:]


def chip(draw, label, color="#eeebff"):
    rounded(draw, (26, 501, 934, 532), "#31294c", 7)
    text(draw, (41, 505), label, 15, color, "segoeuib")


def mark(image, box, color, opacity):
    patch = image.crop(box)
    image.paste(Image.blend(patch, Image.new("RGB", patch.size, color), opacity), box[:2])


def frame(kind, t):
    image = Image.new("RGB", (WIDTH, HEIGHT), "#e8e0f4")
    draw = ImageDraw.Draw(image)
    rounded(draw, (24, 18, 936, 493), "#fffdfb", 14, "#d2c9e2")
    draw.line((24, 62, 935, 62), fill="#d7d1e1")
    text(draw, (43, 25), "margin.", 23, INK, "segoeuib")
    text(draw, (348, 32), "The Art of Paying Attention", 16, MUTED)
    draw.rectangle((25, 63, 645, 478), fill="#edeef5")
    image.paste(PAGE, (117, 71))
    # The original PDF heading is left intact. The demos work with the paragraph below it.
    draw.line((645, 62, 645, 477), fill="#d7d1e1")
    for index, label in enumerate(("Contents", "Highlights", "Bookmarks", "Notes")):
        x = (655, 718, 789, 875)[index]
        selected = index == {"notes": 3, "highlight": 1, "bookmarks": 2, "export": 3}[kind]
        if selected:
            rounded(draw, (x - 2, 75, x + (71 if index < 3 else 50), 103), "#eee7fb", 6)
        text(draw, (x + 3, 80), label, 13, PURPLE if selected else MUTED, "segoeuib")
    draw.line((661, 113, 920, 113), fill="#e1dbea")
    rounded(draw, (660, 433, 920, 470), "#fbfafc", 7, "#d7d1e1")
    text(draw, (715, 442), "Export Markdown", 15, INK, "segoeuib")

    if kind == "notes":
        shown = 1.1 <= t
        writing = 2.5 <= t < 5.4
        saved = t >= 5.4
        if shown:
            mark(image, (157, 214, 427, 231), "#b393ec", .36)
        if 1.4 <= t < 2.5:
            rounded(draw, (245, 186, 360, 216), "#332a4f", 8)
            text(draw, (264, 190), "+ Add note", 15, "#fff", "segoeuib")
        if writing:
            rounded(draw, (204, 188, 535, 358), "#fdfafd", 13, "#a58ec3")
            text(draw, (219, 201), "Add note", 22, INK, "segoeuib")
            rounded(draw, (219, 239, 520, 298), "white", 7, "#beb0d6")
            note = "Try this with a favorite mug."
            text(draw, (229, 250), note[:int(max(0, t - 2.75) * 19)], 16)
            rounded(draw, (413, 310, 519, 342), PURPLE, 7)
            text(draw, (431, 316), "Save note", 15, "white")
        if saved:
            rounded(draw, (660, 126, 920, 187), "#f8f4fc", 8, "#d9c8f1")
            text(draw, (674, 134), "Page 2 · Text", 13, PURPLE, "segoeuib")
            text(draw, (674, 155), "Try this with a favorite mug.", 15)
        if t >= 7.0:
            rounded(draw, (300, 234, 574, 298), "#f0e6fe", 9, "#beaadf")
            text(draw, (314, 243), "Note", 15, PURPLE, "segoeuib")
            text(draw, (314, 266), "Try this with a favorite mug.", 16)
        label = "Select a passage" if t < 1.4 else "Choose Add note" if t < 2.5 else "Write and save your note" if t < 5.4 else "Hover over the marked passage to read it"
        stops = [(0, 151, 220), (.48, 160, 218), (1.25, 405, 222), (2.1, 292, 201),
                 (2.8, 238, 260), (4.3, 238, 260), (5.35, 468, 326), (6.9, 360, 223)]
    elif kind == "highlight":
        if t >= .65:
            end = int(159 + 273 * min(1, (t - .65) / 1.2))
            if end > 159:
                mark(image, (159, 214, end, 231), "#e8c34b" if t >= 3.45 else "#9cb4ef", .40)
        if 1.85 <= t < 3.45:
            rounded(draw, (220, 180, 396, 216), "#332a4f", 15)
            for i, color in enumerate(("#f4cf63", "#c0a9ef", "#9edab3", "#ebacc3")):
                x = 233 + i * 39
                draw.ellipse((x, 187, x + 22, 209), fill=color)
        if t >= 3.45:
            rounded(draw, (660, 126, 920, 195), "#fffaea", 8, "#e8ce85")
            text(draw, (674, 135), "Page 2", 13, "#71531d", "segoeuib")
            text(draw, (674, 158), "Start with an object…", 16)
        if t >= 5.6:
            rounded(draw, (156, 229, 409, 255), "#fff5cc", 7, "#efd782")
            text(draw, (166, 233), "Saved to Highlights", 14, "#674616", "segoeuib")
        label = "Select the passage to highlight" if t < 1.85 else "Choose a highlight color" if t < 3.45 else "Find the passage again in Highlights"
        stops = [(0, 156, 221), (.6, 159, 220), (1.82, 428, 221),
                 (3.4, 243, 200), (4.15, 280, 242), (5.65, 780, 168)]
    elif kind == "bookmarks":
        rounded(draw, (660, 123, 920, 161), "#fcfafd", 7, "#d7d1e1")
        action = "Bookmark this page" if t < 5.0 else "Edit this page’s bookmark"
        text(draw, (681, 132), action, 15, PURPLE, "segoeuib")
        if 2.0 <= t < 5.0:
            rounded(draw, (204, 188, 535, 358), "#fdfafd", 13, "#a58ec3")
            text(draw, (219, 201), "Bookmark page 2", 22, INK, "segoeuib")
            rounded(draw, (219, 239, 520, 298), "white", 7, "#beb0d6")
            reminder = "Revisit this morning."
            text(draw, (229, 250), reminder[:int(max(0, t - 2.3) * 17)], 16)
            rounded(draw, (381, 310, 519, 342), PURPLE, 7)
            text(draw, (394, 316), "Save bookmark", 15, "white")
        if t >= 5.0:
            rounded(draw, (660, 174, 920, 238), "#eee7fb" if t >= 6.4 else "#fcfafd", 8, "#d9c8f1")
            text(draw, (674, 183), "Page 2", 13, PURPLE, "segoeuib")
            text(draw, (674, 205), "Revisit this morning.", 15)
        label = "Bookmark the current page" if t < 2.0 else "Add an optional reminder and save" if t < 5.0 else "Choose a bookmark to return to its page"
        stops = [(0, 827, 91), (1.95, 774, 144), (2.4, 238, 260), (4.0, 238, 260),
                 (4.95, 460, 326), (6.45, 767, 206)]
    else:
        rounded(draw, (660, 126, 920, 185), "#f8f4fc", 8, "#d9c8f1")
        text(draw, (674, 135), "Page 2 · Text", 13, PURPLE, "segoeuib")
        text(draw, (674, 158), "Try this with a favorite mug.", 15)
        if t >= 2.25:
            rounded(draw, (346, 105, 908, 417), "#2c2641", 13)
            text(draw, (367, 120), "the-art-of-paying-attention-notes.md", 16, "#eee3ff", "consolab")
            draw.line((366, 153, 887, 153), fill="#75698c")
            lines = [
                ("# The Art of Paying Attention", "#e3d0ff"),
                ("", "#fff"),
                ("## Highlights", "#f9dc9d"),
                ("**Page 2**", "#f3ecfd"),
                ("> Start with an object…", "#d7edc1"),
                ("", "#fff"),
                ("## Notes", "#f9dc9d"),
                ("**Page 2 · Text**", "#f3ecfd"),
                ("> Try this with a favorite mug.", "#d7edc1"),
            ]
            for index, (line, color) in enumerate(lines):
                text(draw, (367, 168 + 23 * index), line, 16, color, "consola")
        label = "Choose Export Markdown in the reading sidebar" if t < 2.25 else "Open the Markdown file with your notes and page references"
        stops = [(0, 850, 158), (.6, 853, 165), (2.22, 800, 450), (3.3, 833, 418)]
    chip(draw, label)
    cursor(draw, *pointer(t, stops))
    return image


if __name__ == "__main__":
    for kind, seconds, poster in (("notes", 9, 7.3), ("highlight", 8, 5.9),
                                   ("bookmarks", 8, 6.8), ("export", 7, 3.0)):
        frame(kind, poster).save(ASSETS / f"{kind}-poster.webp", quality=86)
        args = [FFMPEG, "-hide_banner", "-loglevel", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24",
                "-s", f"{WIDTH}x{HEIGHT}", "-r", str(FPS), "-i", "-", "-an", "-c:v", "libx264",
                "-preset", "fast", "-crf", "23", "-pix_fmt", "yuv420p", "-movflags", "+faststart",
                str(ASSETS / f"{kind}.mp4")]
        with subprocess.Popen(args, stdin=subprocess.PIPE) as encoder:
            for index in range(seconds * FPS):
                encoder.stdin.write(frame(kind, index / FPS).tobytes())
            encoder.stdin.close()
            if encoder.wait():
                raise SystemExit("Could not encode " + kind)
