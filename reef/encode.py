"""Encode the aquarium loop with a shared palette and bounded file size."""
from pathlib import Path
from PIL import Image
import numpy as np

output = Path("dist/reef.gif")
images = [Image.open(f"frames/{i}.png").convert("RGB") for i in range(72)]
atlas = Image.new("RGB", (8 * 160, 9 * 90))
for i, image in enumerate(images):
    atlas.paste(image.resize((160, 90)), (160 * (i % 8), 90 * (i // 8)))
palette = Image.new("P", (1, 1))
palette.putpalette(atlas.quantize(96, method=Image.Quantize.MAXCOVERAGE).getpalette()[:288]
                   + atlas.quantize(160).getpalette()[:480])
for width, threshold in [(800, 9), (720, 12), (640, 14), (544, 16), (448, 18)]:
    frames = []
    previous = None
    for image in images:
        raw = np.asarray(image.resize((width, width * 9 // 16)), dtype=np.int16)
        if previous is not None:
            static = np.max(np.abs(raw - previous), axis=2) < threshold
            raw = np.where(static[..., None], previous, raw)
        previous = raw
        indexed = Image.fromarray(raw.astype('uint8')).quantize(palette=palette, dither=0)
        frames.append(indexed)
    frames[0].save(output, save_all=True, append_images=frames[1:],
                   loop=0, duration=[80, 90, 80] * 24, optimize=True, disposal=1)
    if output.stat().st_size < 4900000:
        break
with Image.open(output) as check:
    assert check.n_frames == 72 and check.info['loop'] == 0
    assert 20000 < output.stat().st_size < 5000000
    print(check.size, check.n_frames, output.stat().st_size)
