"""Extract Okere state sprites, app icon and logo from the owner's brand sheet.

Crops (no redrawing or tracing) from assets/brand/okere-brand-sheet.png and
removes the flat cream background with a border-connected flood fill.
Re-run after the brand sheet changes:  python3 tools/brand/extract.py
Requires Pillow, numpy, scipy.
"""
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage

ROOT = Path(__file__).resolve().parents[2]
SHEET = ROOT / "assets/brand/okere-brand-sheet.png"
OUT = ROOT / "assets/okere"

# (left, top, right, bottom) in brand-sheet pixels (1536x1024).
STATES = {
    "idle": (15, 385, 322, 655),
    "curious": (325, 385, 615, 655),
    "happy": (615, 385, 920, 655),
    "encourage": (920, 385, 1225, 655),
    "proud": (1225, 370, 1530, 655),
    "sleepy": (15, 700, 322, 955),
    "thinking": (325, 695, 615, 955),
    "oops": (615, 705, 920, 955),
    "levelup": (920, 705, 1225, 955),
    "dusty": (1225, 725, 1530, 955),
}
ICON = (95, 18, 471, 373)  # blue rounded square
LOGO = (545, 55, 1195, 362)  # wordmark + tagline


def remove_bg(im: Image.Image, min_light=200, max_warm=55, erode=True) -> Image.Image:
    a = np.asarray(im.convert("RGB")).astype(int)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    bgish = (np.minimum(np.minimum(r, g), b) > min_light) & ((r - b) < max_warm)
    lab, _ = ndimage.label(bgish)
    border = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    bg = np.isin(lab, list(border))
    alpha = Image.fromarray(np.where(bg, 0, 255).astype(np.uint8))
    # soften the cut edge so it doesn't look jagged when scaled
    if erode:
        alpha = alpha.filter(ImageFilter.MinFilter(3))
    alpha = alpha.filter(ImageFilter.GaussianBlur(0.8))
    rgba = im.convert("RGBA")
    rgba.putalpha(alpha)
    return rgba.crop(rgba.getbbox())


def pad_square(im: Image.Image, size: int, fill=(0, 0, 0, 0), scale=1.0) -> Image.Image:
    canvas = Image.new("RGBA", (size, size), fill)
    w, h = im.size
    k = scale * size / max(w, h)
    im = im.resize((round(w * k), round(h * k)), Image.LANCZOS)
    canvas.alpha_composite(im, ((size - im.width) // 2, (size - im.height) // 2))
    return canvas


def main() -> None:
    sheet = Image.open(SHEET).convert("RGB")
    OUT.mkdir(parents=True, exist_ok=True)

    for name, box in STATES.items():
        sprite = remove_bg(sheet.crop(box))
        # 2x upscale so sprites stay crisp at ~200dp on 3x screens
        sprite = sprite.resize((sprite.width * 2, sprite.height * 2), Image.LANCZOS)
        pad_square(sprite, 600).save(OUT / f"{name}.png", optimize=True)

    logo = remove_bg(sheet.crop(LOGO), erode=False)
    logo = logo.resize((logo.width * 2, logo.height * 2), Image.LANCZOS)
    logo.save(OUT / "logo.png", optimize=True)

    # App icon: the full-bleed inner square of the blue tile (inset clears the rounded corners).
    icon_tile = sheet.crop(ICON)
    inset = 26
    inner = icon_tile.crop((inset, inset, icon_tile.width - inset, icon_tile.height - inset)).resize((1024, 1024), Image.LANCZOS)
    inner.save(ROOT / "assets/icon.png")
    # Android adaptive icon: launcher masks ~1/6 per side; keep the face inside the safe zone.
    fg = Image.new("RGBA", (1024, 1024))
    shrunk = inner.resize((740, 740), Image.LANCZOS)
    fg.paste(shrunk, (142, 142))
    # fill the outer band with the tile's edge blue so masks never show a seam
    edge = inner.resize((1024, 1024)).filter(ImageFilter.GaussianBlur(40))
    edge.paste(shrunk, (142, 142))
    edge.save(ROOT / "assets/android-icon-foreground.png")
    Image.new("RGB", (1024, 1024), inner.getpixel((30, 30))).save(ROOT / "assets/android-icon-background.png")
    mono = remove_bg(sheet.crop(STATES["idle"])).convert("LA")
    mono_a = np.asarray(mono)[..., 1]
    m = Image.fromarray(np.dstack([np.zeros_like(mono_a), mono_a]).astype(np.uint8), "LA").convert("RGBA")
    pad_square(m, 1024, scale=0.6).save(ROOT / "assets/android-icon-monochrome.png")
    # Splash: the logo on the app background. Android 12+ masks the splash icon to a
    # circle with diameter 2/3 of the canvas, so the logo's diagonal must fit inside it
    # (with a small margin) or the wordmark and tagline get chopped.
    circle = 1024 * 2 / 3 * 0.94
    diag = (logo.width ** 2 + logo.height ** 2) ** 0.5
    pad_square(logo, 1024, scale=circle * logo.width / diag / 1024).save(ROOT / "assets/splash-icon.png")
    inner.resize((48, 48), Image.LANCZOS).save(ROOT / "assets/favicon.png")
    print("extracted", len(STATES), "states + icon, logo, splash ->", OUT)


if __name__ == "__main__":
    main()
