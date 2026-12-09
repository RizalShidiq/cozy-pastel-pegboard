from pathlib import Path
from PIL import Image, ImageDraw

OUT_DIR = Path(__file__).resolve().parent.parent / "assets" / "icons"
OUT_DIR.mkdir(parents=True, exist_ok=True)

OUTLINE = (94, 76, 68, 255)
CREAM_PAPER = (255, 251, 245, 255)
SHADOW = (52, 38, 32, 55)


def blend_tint(color: tuple[int, int, int, int], target: tuple[int, int, int], ratio: float) -> tuple[int, int, int, int]:
    r = int(color[0] + (target[0] - color[0]) * ratio)
    g = int(color[1] + (target[1] - color[1]) * ratio)
    b = int(color[2] + (target[2] - color[2]) * ratio)
    return (r, g, b, 255)


ICONS = [
    {
        "filename": "proyek.ico",
        "label": "Proyek",
        "back": (223, 159, 139, 255),
        "front": (244, 194, 178, 255),
        "emblem_bg": (255, 247, 242, 245),
        "emblem_fg": (146, 86, 68, 255),
        "symbol": "sparkle",
    },
    {
        "filename": "materi.ico",
        "label": "Materi & Catatan",
        "back": (153, 184, 148, 255),
        "front": (196, 217, 192, 255),
        "emblem_bg": (246, 252, 245, 245),
        "emblem_fg": (71, 107, 67, 255),
        "symbol": "book",
    },
    {
        "filename": "dokumen.ico",
        "label": "Dokumen",
        "back": (222, 192, 116, 255),
        "front": (246, 226, 174, 255),
        "emblem_bg": (255, 252, 240, 245),
        "emblem_fg": (132, 103, 36, 255),
        "symbol": "doc",
    },
    {
        "filename": "kreatif.ico",
        "label": "Kreatif & Aset",
        "back": (178, 163, 216, 255),
        "front": (217, 208, 238, 255),
        "emblem_bg": (249, 247, 255, 245),
        "emblem_fg": (94, 77, 138, 255),
        "symbol": "flower",
    },
    {
        "filename": "arsip.ico",
        "label": "Arsip",
        "back": (143, 174, 200, 255),
        "front": (187, 209, 227, 255),
        "emblem_bg": (244, 250, 255, 245),
        "emblem_fg": (66, 98, 125, 255),
        "symbol": "archive",
    },
    {
        "filename": "cek-dulu.ico",
        "label": "Cek Dulu",
        "back": (212, 153, 171, 255),
        "front": (242, 204, 215, 255),
        "emblem_bg": (255, 246, 249, 245),
        "emblem_fg": (138, 74, 95, 255),
        "symbol": "inbox",
    },
]


def draw_symbol(draw: ImageDraw.ImageDraw, symbol: str, fg: tuple[int, int, int, int], bg: tuple[int, int, int, int]) -> None:
    cx, cy = 512, 608
    r = 124
    draw.ellipse((cx - r, cy - r, cx + r, cy + r), fill=bg, outline=OUTLINE, width=14)

    if symbol == "sparkle":
        pts = [
            (cx, cy - 72),
            (cx + 22, cy - 22),
            (cx + 72, cy),
            (cx + 22, cy + 22),
            (cx, cy + 72),
            (cx - 22, cy + 22),
            (cx - 72, cy),
            (cx - 22, cy - 22),
        ]
        draw.polygon(pts, fill=fg)
        draw.ellipse((cx + 46, cy - 62, cx + 68, cy - 40), fill=fg)

    elif symbol == "book":
        draw.rounded_rectangle((cx - 72, cy - 52, cx - 4, cy + 52), radius=14, outline=fg, width=16)
        draw.rounded_rectangle((cx + 4, cy - 52, cx + 72, cy + 52), radius=14, outline=fg, width=16)
        draw.line((cx, cy - 48, cx, cy + 50), fill=fg, width=14)
        draw.line((cx - 50, cy - 18, cx - 22, cy - 18), fill=fg, width=10)
        draw.line((cx - 50, cy + 10, cx - 22, cy + 10), fill=fg, width=10)
        draw.line((cx + 22, cy - 18, cx + 50, cy - 18), fill=fg, width=10)
        draw.line((cx + 22, cy + 10, cx + 50, cy + 10), fill=fg, width=10)

    elif symbol == "doc":
        draw.rounded_rectangle((cx - 54, cy - 68, cx + 54, cy + 68), radius=16, outline=fg, width=15)
        draw.line((cx - 28, cy - 24, cx + 28, cy - 24), fill=fg, width=13)
        draw.line((cx - 28, cy + 4, cx + 28, cy + 4), fill=fg, width=13)
        draw.line((cx - 28, cy + 32, cx + 10, cy + 32), fill=fg, width=13)

    elif symbol == "flower":
        pr = 34
        offsets = [(0, -40), (40, 0), (0, 40), (-40, 0)]
        for ox, oy in offsets:
            draw.ellipse((cx + ox - pr, cy + oy - pr, cx + ox + pr, cy + oy + pr), fill=fg)
        draw.ellipse((cx - 22, cy - 22, cx + 22, cy + 22), fill=bg, outline=fg, width=10)

    elif symbol == "archive":
        draw.rounded_rectangle((cx - 72, cy - 56, cx + 72, cy - 20), radius=12, fill=fg)
        draw.rounded_rectangle((cx - 62, cy - 22, cx + 62, cy + 58), radius=14, outline=fg, width=15)
        draw.rounded_rectangle((cx - 24, cy + 6, cx + 24, cy + 24), radius=9, fill=fg)

    elif symbol == "inbox":
        draw.rounded_rectangle((cx - 68, cy + 4, cx + 68, cy + 56), radius=16, outline=fg, width=15)
        draw.line((cx, cy - 64, cx, cy - 2), fill=fg, width=15)
        draw.line((cx - 28, cy - 28, cx, cy + 2), fill=fg, width=15)
        draw.line((cx + 28, cy - 28, cx, cy + 2), fill=fg, width=15)


def render_folder_icon(spec: dict) -> Image.Image:
    size = 1024
    img = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img, "RGBA")

    draw.rounded_rectangle((108, 824, 916, 898), radius=36, fill=SHADOW)

    draw.rounded_rectangle((96, 176, 444, 340), radius=54, fill=spec["back"], outline=OUTLINE, width=22)
    draw.rounded_rectangle((96, 248, 928, 840), radius=68, fill=spec["back"], outline=OUTLINE, width=22)
    draw.rectangle((118, 250, 422, 320), fill=spec["back"])

    draw.rounded_rectangle((158, 294, 866, 460), radius=34, fill=CREAM_PAPER, outline=OUTLINE, width=18)

    draw.rounded_rectangle((96, 358, 928, 846), radius=68, fill=spec["front"], outline=OUTLINE, width=22)

    highlight = blend_tint(spec["front"], (255, 255, 255), 0.42)
    draw.rounded_rectangle((132, 386, 892, 422), radius=18, fill=highlight)

    draw_symbol(draw, spec["symbol"], spec["emblem_fg"], spec["emblem_bg"])

    return img


def main() -> None:
    for old_ico in OUT_DIR.glob("*.ico"):
        old_ico.unlink()

    rendered = []
    for spec in ICONS:
        hi = render_folder_icon(spec)
        ico_path = OUT_DIR / spec["filename"]
        hi.save(
            ico_path,
            format="ICO",
            sizes=[(256, 256), (128, 128), (64, 64), (48, 48), (32, 32), (16, 16)],
        )
        rendered.append((spec["label"], hi.resize((180, 180), Image.Resampling.LANCZOS)))
        print(f"Generated {ico_path}")

    sheet = Image.new("RGBA", (1200, 260), (71, 60, 56, 255))
    for i, (_, thumb) in enumerate(rendered):
        x = 30 + i * 192
        sheet.alpha_composite(thumb, (x, 40))
    preview_path = OUT_DIR / "preview-icons.png"
    sheet.save(preview_path)
    print(f"Generated preview {preview_path}")


if __name__ == "__main__":
    main()
