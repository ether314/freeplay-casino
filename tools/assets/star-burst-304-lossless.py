# Art lane, queue 1022 and 1031: an exact 304 copy of the star burst for the 801 to 900 by 1001 to 1200 window at 2x, where the box is 256 to 311 device px
# and the 288 copy reads 40.0 dB at 311 px (upscaled 8 percent). Cut from the 384 master with the lane's lossless recipe.
from PIL import Image

SRC = 'assets/symbols-3d/webp/star-burst.webp'
OUT = 'assets/symbols-3d/webp/star-burst-304.webp'
im = Image.open(SRC).convert('RGBa').resize((304, 304), Image.LANCZOS).convert('RGBA')
im.save(OUT, 'WEBP', lossless=True, method=6)
print(OUT, im.size)
