"""Generate 1024 app icon, Android adaptive foreground, and splash image from brand PNGs."""

from __future__ import annotations

from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / "assets"


def fit_center(
    src: Path,
    out: Path,
    canvas: int = 1024,
    scale: float = 0.55,
    background: tuple[int, ...] = (255, 255, 255, 255),
) -> None:
    img = Image.open(src).convert("RGBA")
    w, h = img.size
    max_dim = int(canvas * scale)
    ratio = min(max_dim / w, max_dim / h)
    nw, nh = max(1, int(w * ratio)), max(1, int(h * ratio))
    img = img.resize((nw, nh), Image.Resampling.LANCZOS)
    base = Image.new("RGBA", (canvas, canvas), background)
    base.paste(img, ((canvas - nw) // 2, (canvas - nh) // 2), img)
    if background[3] == 255 and out.suffix.lower() == ".png":
        base.convert("RGB").save(out, optimize=True)
    else:
        base.save(out, optimize=True)


def favicon(src: Path, out: Path, size: int = 48) -> None:
    img = Image.open(src).convert("RGBA")
    w, h = img.size
    ratio = min(size / w, size / h) * 0.9
    nw, nh = max(1, int(w * ratio)), max(1, int(h * ratio))
    img = img.resize((nw, nh), Image.Resampling.LANCZOS)
    base = Image.new("RGBA", (size, size), (255, 255, 255, 255))
    base.paste(img, ((size - nw) // 2, (size - nh) // 2), img)
    base.save(out, optimize=True)


def main() -> None:
    mark = ASSETS / "logo-mark.png"
    full = ASSETS / "logo-full.png"
    if not mark.is_file() or not full.is_file():
        raise SystemExit("Missing assets/logo-mark.png or assets/logo-full.png")

    fit_center(mark, ASSETS / "app-icon.png", scale=0.58, background=(255, 255, 255, 255))
    fit_center(
        mark,
        ASSETS / "adaptive-icon-foreground.png",
        scale=0.52,
        background=(0, 0, 0, 0),
    )
    fit_center(full, ASSETS / "splash-logo.png", scale=0.88, background=(255, 255, 255, 255))
    favicon(mark, ASSETS / "favicon.png")
    print("Generated app-icon.png, adaptive-icon-foreground.png, splash-logo.png, favicon.png")


if __name__ == "__main__":
    main()
