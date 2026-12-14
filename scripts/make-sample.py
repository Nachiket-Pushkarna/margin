"""Regenerate the first-run sample PDF and install icons."""
from pathlib import Path

from PIL import Image, ImageDraw
from reportlab.pdfbase.pdfmetrics import stringWidth
from reportlab.pdfgen.canvas import Canvas


OUT = Path(__file__).resolve().parents[1] / "public"
PAGES = [
    ("A quieter kind of looking", [
        "The morning light moved slowly across the floor. It reached the edge of the rug and made a small, bright triangle there. I had walked past that spot every morning for years. This was the first time I had stopped to see it.",
        "Attention begins in the space between seeing something and deciding what it is. Stay there a moment longer. A tree becomes a cluster of separate movements. A street becomes something you can hear in layers.",
        "There is no special equipment for this. You need only choose a small thing and give it a little more time than usual.",
    ]),
    ("Choose something small", [
        "Start with an object that would never make a list of interesting things. A cup will do. Set it somewhere you can see it from more than one side.",
        "Notice where the color ends and the shadow begins. Let your eye follow the handle. When you think you have seen everything, move a few inches and look again.",
        "The exercise ends when you can describe one detail that would help a friend pick out this particular cup from a shelf of similar ones.",
    ]),
    ("The second glance", [
        "On the first glance, a familiar room confirms what you already know. The chair is in its place. The window is open. There is enough light to read.",
        "The second glance is slower. You might see a loose thread on the chair or a stripe of reflected sky across the ceiling. These details were available the whole time.",
        "Try returning to a scene later in the day. A change in the light can bring forward something your eyes passed over in the morning.",
    ]),
    ("Take the longer way", [
        "A short walk changes when you remove the need to arrive. Try a familiar block and give yourself time to stop whenever something asks for a second look.",
        "Pause where you usually cross. Listen for the farthest sound you can separate from the rest, then the nearest one.",
        "At home, write down one thing you saw and one thing you heard. Two honest details can bring back more of the walk than a full account of the route.",
    ]),
    ("Leave room in the margin", [
        "When you read, mark a sentence that makes you stop. It may be a sentence you disagree with, or one that puts an old feeling into words.",
        "Come back the next day and read it again. Sometimes the sentence still holds. Sometimes it only mattered because of what happened just before you picked up the book.",
        "Keep the lines that reward another visit. A few good marks can turn a book into a conversation you can return to.",
    ]),
    ("Begin again tomorrow", [
        "A practice of attention is made from brief returns. You will forget for a day or a week. Start again with whatever is nearest.",
        "Look out the window and name one thing that has changed. A branch has lost a leaf. Someone has moved a chair. There is a new crack in the pavement.",
        "Tomorrow, give yourself another minute. The view will be ready.",
    ]),
]


def paragraph(pdf, text, x, y, width):
    line = ""
    for word in text.split():
        trial = f"{line} {word}".strip()
        if stringWidth(trial, "Times-Roman", 18) > width:
            pdf.drawString(x, y, line)
            y -= 26
            line = word
        else:
            line = trial
    pdf.drawString(x, y, line)
    return y - 46


pdf = Canvas(str(OUT / "paying-attention.pdf"), pagesize=(480, 620), invariant=True, pageCompression=True)
pdf.setTitle("The Art of Paying Attention")
for number, (heading, paragraphs) in enumerate(PAGES, 1):
    pdf.setFillColor("#fffdf7")
    pdf.rect(0, 0, 480, 620, fill=1, stroke=0)
    pdf.setFillColor("#617057")
    pdf.setFont("Helvetica-Bold", 10)
    pdf.drawString(46, 566, "T H E   A R T   O F   P A Y I N G   A T T E N T I O N")
    pdf.setStrokeColor("#cdd2bf")
    pdf.line(46, 548, 434, 548)
    pdf.setFillColor("#283125")
    pdf.setFont("Times-Bold", 32)
    pdf.drawString(46, 495, heading)
    pdf.setFont("Times-Roman", 18)
    y = 444
    for contents in paragraphs:
        y = paragraph(pdf, contents, 46, y, 388)
    pdf.setFont("Helvetica", 10)
    pdf.setFillColor("#617057")
    pdf.drawCentredString(240, 36, str(number))
    pdf.showPage()
pdf.save()

for size, filename in [(180, "apple-touch-icon.png"), (192, "icon-192.png"), (512, "icon-512.png")]:
    image = Image.new("RGB", (512, 512), "#303c2c")
    draw = ImageDraw.Draw(image)
    draw.line([(141, 174), (173, 166), (214, 170), (256, 194), (298, 170), (339, 166),
               (371, 174), (371, 322), (334, 314), (295, 319), (256, 339), (217, 319),
               (178, 314), (141, 322), (141, 174)], fill="#f8f1dc", width=14, joint="curve")
    draw.line([(256, 194), (256, 339)], fill="#f8f1dc", width=14)
    image.resize((size, size), Image.Resampling.LANCZOS).save(OUT / filename)
