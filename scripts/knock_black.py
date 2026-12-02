from PIL import Image
import os


def knock_black(src: str, dst: str, threshold: int = 40) -> None:
    im = Image.open(src).convert("RGBA")
    pixels = im.load()
    w, h = im.size
    for y in range(h):
        for x in range(w):
            r, g, b, a = pixels[x, y]
            if r <= threshold and g <= threshold and b <= threshold:
                pixels[x, y] = (r, g, b, 0)
    bbox = im.getbbox()
    if bbox:
        im = im.crop(bbox)
    im.save(dst, "PNG")
    print(dst, im.size, os.path.getsize(dst))


if __name__ == "__main__":
    knock_black("assets/logo-mark.png", "assets/logo-mark.png")
    knock_black("assets/logo-full.png", "assets/logo-full.png")
