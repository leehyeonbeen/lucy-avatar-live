"""Records the avatar for the README: plays scenes in windows of their own and writes them as GIFs into docs/.

Quick test (after ./install.sh --build; needs ffmpeg):
    uv run --with pillow python tools/record.py think
"""
import base64, io, json, math, os, subprocess, sys, tempfile
from concurrent.futures import ThreadPoolExecutor
from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
BUILD = os.path.join(HERE, "../local/build")
DOCS = os.path.join(HERE, "../docs")
FPS = 10
FONT = ImageFont.truetype("/System/Library/Fonts/Helvetica.ttc", 15)
STAND = "avatar.quality('best');avatar.play('standby','stand');avatar.simulate(2.5);"  # the pictures are taken at her best, whatever the menu says
WORK = STAND + "avatar.play('coding','type');avatar.simulate(9);"
# A click on a part of her, as the mouse would make it: the strokes where it lands and her flinch, and then the reaction that is wanted.
# (across, down) is where on the spot, 0 to 1; the reaction may be one that belongs to another part.
CLICK = lambda spot, across, down, part, n: ("{const at=[];for(let y=.05;y<.95;y+=.005)for(let x=.3;x<.7;x+=.005)if(avatar.touched(x,y)[0]==='%s')at.push([x,y]);const range=(k,p)=>{const v=at.map((q)=>q[k]),a=Math.min(...v);return a+(Math.max(...v)-a)*p};"
                                       "const X=range(0,%f),Y=range(1,%f),far=(q)=>Math.hypot(q[0]-X,q[1]-Y),[x,y]=at.reduce((a,b)=>far(b)<far(a)?b:a);avatar.click(x,y);avatar.touch('%s',%s);"
                                       "window.webkit.messageHandlers.avatar.postMessage({type:'clicked',x,y})}" % (spot, across, down, part, json.dumps(n)))
# name: eight cells, four in a row, each (caption, what happens before, [(seconds, what starts it, what is done for every picture), ...]); talks: her lips move
SCENES = {
    "think": dict(wide=190, cells=[("choose a plan", STAND, [(7.5, "avatar.play('thinking','choose a plan');avatar.simulate(1.5)", "")]), ("go through her notes", STAND, [(7.5, "avatar.play('thinking','go through her notes');avatar.simulate(1)", "")]),
                                   ("turn a cube", STAND, [(7.5, "avatar.play('thinking','cube')", "")]), ("twirl a pen", STAND, [(7.5, "avatar.play('thinking','twirl a pen')", "")]),
                                   ("explain it to a duck", STAND, [(7.5, "avatar.play('thinking','explain it to a duck')", "")]), ("crouch and think", STAND, [(7.5, "avatar.play('thinking','crouch and think')", "")]),
                                   ("hands on her hips", STAND, [(7.5, "avatar.play('thinking','hands on her hips')", "")]), ("a closer look", STAND, [(7.5, "avatar.play('thinking','a closer look')", "")])]),
    # The deep dive is long: its beginning, and then the part where something finds her. Her copy and the wires take a moment to come.
    "work": dict(wide=190, cells=[("search the web", WORK, [(7.5, "avatar.play('coding','globe')", "")]), ("edit a file", WORK, [(7.5, "avatar.play('coding','assemble')", "")]),
                                  ("breach", WORK, [(7.5, "avatar.play('coding','breach')", "")]), ("work with her double", WORK, [(7.5, "avatar.play('coding','work with her double');avatar.simulate(2.5)", "")]),
                                  ("monowire", WORK, [(7.5, "avatar.play('coding','monowire');avatar.simulate(0.6)", "")]), ("deep dive", WORK, [(4, "avatar.play('coding','deep dive')", ""), (3.5, "avatar.simulate(6.5)", "")]),
                                  ("send out agents", WORK, [(7.5, "avatar.play('coding','dispatch')", "")]), ("open a large screen", WORK, [(7.5, "avatar.play('coding','expand')", "")])]),
    "breaks": dict(wide=190, cells=[("crouch and smoke", STAND, [(7.5, "avatar.play('standby','squat and smoke');avatar.simulate(1.2)", "")]), ("flick her lighter", STAND, [(7.5, "avatar.play('standby','flick her lighter');avatar.simulate(1)", "")]),
                                    ("fidget spinner", STAND, [(7.5, "avatar.play('standby','fidget spinner');avatar.simulate(1)", "")]), ("braindance", STAND, [(7.5, "avatar.play('standby','a braindance')", "")]),
                                    ("draw a heart", STAND, [(7.5, "avatar.play('standby','draw a heart')", "")]), ("drink water", STAND, [(7.5, "avatar.play('standby','drink water')", "")]),
                                    ("gaze at the moon", STAND, [(7.5, "avatar.play('standby','gaze at the moon')", "")]), ("blow a bubble", STAND, [(7.5, "avatar.play('standby','blow a bubble')", "")])]),
    # Twice the pictures a second: a click and her flinch are over in a quarter of a second.
    "touch": dict(wide=190, fps=20, cells=[("a knock on the head", STAND, [(1, "", ""), (5, CLICK("hair", 0.6, 0.55, "hair", "ow"), "")]), ("hands off", STAND, [(1, "", ""), (5, CLICK("hand", 1, 0.5, "hips", "the wire comes out"), "")]),
                                           ("poke back", STAND, [(1, "", ""), (5, CLICK("face", 0.6, 0.6, "face", "poke back"), "")]), ("startled", STAND, [(1, "", ""), (5, CLICK("belly", 0.6, 0.5, "belly", "ticklish"), "")]),
                                           ("smack it", STAND, [(1, "", ""), (5, CLICK("hand", 0.5, 0.5, "hand", "smack it"), "")]), ("kick it off", STAND, [(1, "", ""), (5, CLICK("leg", 0.5, 0.5, "leg", "kick it off"), "")]),
                                           ("an elbow", STAND, [(1, "", ""), (5, CLICK("shoulder", 0.5, 0.5, "back", "an elbow"), "")]), ("the heel", STAND, [(1, "", ""), (5, CLICK("foot", 0.5, 0.5, "foot", "the heel"), "")])]),
    "talk": dict(wide=190, talks=True, cells=[("show a slide", STAND, [(6, "avatar.play('speaking','show a slide')", "")]), ("a secret", STAND, [(6, "avatar.play('speaking','a secret')", "")]),
                                              ("snap", STAND, [(6, "avatar.play('speaking','snap her fingers')", "")]), ("thumbs up", STAND, [(6, "avatar.play('speaking','thumbs up')", "")]),
                                              ("first and second", STAND, [(6, "avatar.play('speaking','first and second')", "")]), ("brush it aside", STAND, [(6, "avatar.play('speaking','brush it aside')", "")]),
                                              ("underline it", STAND, [(6, "avatar.play('speaking','underline it')", "")]), ("who knows", STAND, [(6, "avatar.play('speaking','who knows')", "")])]),
}
ACROSS = 4  # cells in a row


def pointer(sheet, x, y, seconds):
    """Draws the mouse pointer on a cell's picture: it comes to the place, presses there and goes away again.

    The strokes of the click are drawn too, as in hit.js but larger and for longer: her own are lost in a GIF this small.

    Args:
        sheet: The picture that is drawn on.
        x: Where the click is, in points of the picture.
        y: The same, downwards.
        seconds: Time since the click; before it, less than 0.
    """
    age = seconds / 0.4
    if 0 <= age < 1:
        big, out = Image.new("RGBA", (400, 400)), 1 - (1 - age) ** 3  # drawn four times as large, for smooth edges
        for k in range(9):
            turn, near, far = 0.3 + k * 2 * math.pi / 9, 30 + 45 * out, 30 + 45 * out + 40 * (1 - age * 0.6) * (1 if k % 2 else 0.75)
            ImageDraw.Draw(big).line([(200 + math.cos(turn) * r, 200 + math.sin(turn) * r) for r in (near, far)], fill=(255, 216, 77, int(255 * min(1, (1 - age) * 1.8))), width=10)
        big = big.resize((100, 100), Image.LANCZOS)
        spot = Image.new("RGBA", sheet.size)
        spot.paste(big, (round(x) - 50, round(y) - 50))
        sheet.alpha_composite(spot)
    away = min(1, max(0, -seconds - 0.15) / 0.7) if seconds < 0 else min(1, max(0, seconds - 0.45) / 0.6)
    if away >= 1:
        return
    away = away * away * (3 - 2 * away)
    x, y, size = x + 60 * away, y + 75 * away, 17 * (0.8 if abs(seconds) < 0.1 else 1)
    big = Image.new("RGBA", (120, 120))  # drawn four times as large, for smooth edges
    shape = [(8 + px * size * 4, 8 + py * size * 4) for px, py in [(0, 0), (0, 1), (0.23, 0.79), (0.39, 1.15), (0.55, 1.08), (0.39, 0.73), (0.7, 0.71)]]
    draw = ImageDraw.Draw(big)
    draw.polygon(shape, fill=(255, 255, 255, 255))
    draw.line(shape + shape[:2], fill=(10, 10, 14, 255), width=5, joint="curve")
    small = big.resize((30, 30), Image.LANCZOS)
    small.putalpha(small.getchannel("A").point(lambda v: int(v * min(1, 2.5 * (1 - away)))))
    sheet.alpha_composite(small, (max(0, min(sheet.width - 30, round(x) - 2)), max(0, min(sheet.height - 30, round(y) - 2))))


def record(cell, talks, fps):
    """Plays one cell in a window of its own and returns its caption, its pictures and its click: (which picture, x, y), or None."""
    caption, before, parts = cell
    window = subprocess.Popen([os.path.join(BUILD, "avatar-overlay"), "80", "80", "300", BUILD], stdin=subprocess.PIPE, stdout=subprocess.PIPE, text=True)

    click = None

    def read(kind):
        nonlocal click
        for line in window.stdout:
            if line.startswith("{"):
                message = json.loads(line)
                if message.get("type") == "error":
                    raise SystemExit(message["message"][:500])
                if message.get("type") == "clicked":
                    click = (len(pictures), message["x"], message["y"])
                if message.get("type") == kind:
                    return message

    def run(code):
        window.stdin.write(json.dumps({"type": "eval", "js": "try{%s}catch(e){window.webkit.messageHandlers.avatar.postMessage({type:'error',message:e.message+e.stack})}" % code}) + "\n")
        window.stdin.flush()

    pictures = []
    read("ready")
    window.stdin.write(json.dumps({"type": "hide"}) + "\n")  # the windows stay off the screen; she is drawn all the same
    run("window.G=avatar.gaze;avatar.gaze=()=>{};" + before)
    for seconds, start, each in parts:
        run(start)
        for _ in range(round(seconds * fps)):
            run("%s;avatar.simulate(%f,%s);avatar.pump(true);window.webkit.messageHandlers.avatar.postMessage({type:'shot',png:document.querySelector('canvas').toDataURL('image/png')})" % (each, 1 / fps, "true" if talks else "false"))
            pictures.append(Image.open(io.BytesIO(base64.b64decode(read("shot")["png"].split(",")[1]))).convert("RGBA"))
    window.terminate()
    return caption, pictures, click


def make(name):
    scene = SCENES[name]
    with ThreadPoolExecutor(len(scene["cells"])) as pool:
        cells = list(pool.map(lambda cell: record(cell, scene.get("talks", False), scene.get("fps", FPS)), scene["cells"]))
    wide = scene["wide"]
    cut = lambda picture: (int(picture.width * 0.2), int(picture.height * 0.08), int(picture.width * 0.8), picture.height)
    box = cut(cells[0][1][0])
    high = round(wide * (box[3] - box[1]) / (box[2] - box[0]))
    label = 26 if cells[0][0] else 0  # a strip for the caption
    back = Image.new("RGBA", (wide, high))
    ImageDraw.Draw(back).rectangle((0, 0, wide, high), fill=(17, 19, 28, 255))
    for y in range(high):  # lighter towards the floor
        ImageDraw.Draw(back).line((0, y, wide, y), fill=(17 + 14 * y // high, 19 + 14 * y // high, 28 + 20 * y // high, 255))
    with tempfile.TemporaryDirectory() as folder:
        for n in range(min(len(pictures) for _, pictures, _ in cells)):
            rows = -(-len(cells) // ACROSS)
            sheet = Image.new("RGB", (wide * ACROSS, (high + label) * rows), (17, 19, 28))
            for k, (caption, pictures, click) in enumerate(cells):
                picture = back.copy()
                w, h = pictures[n].size
                box = cut(pictures[n])  # its own size: one window may come out larger than the rest
                picture.alpha_composite(pictures[n].crop(box).resize((wide, high), Image.LANCZOS))
                if click:
                    pointer(picture, (click[1] * w - box[0]) * wide / (box[2] - box[0]), (click[2] * h - box[1]) * high / (box[3] - box[1]), (n - click[0]) / scene.get("fps", FPS))
                x, y = wide * (k % ACROSS), (high + label) * (k // ACROSS)
                sheet.paste(picture.convert("RGB"), (x, y))
                ImageDraw.Draw(sheet).text((x + wide / 2, y + high + 12), caption, font=FONT, fill=(214, 220, 236), anchor="mm")
            sheet.save(os.path.join(folder, "%04d.png" % n))
        out = os.path.join(DOCS, name + ".gif")
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-framerate", str(scene.get("fps", FPS)), "-i", os.path.join(folder, "%04d.png"), "-vf",
                        "split[a][b];[a]palettegen=max_colors=128:stats_mode=diff[p];[b][p]paletteuse=dither=bayer:bayer_scale=5:diff_mode=rectangle", out], check=True)
    print("%s %.1f MB" % (out, os.path.getsize(out) / 1e6), flush=True)


if __name__ == "__main__":
    for name in sys.argv[1:] or SCENES:
        make(name)
