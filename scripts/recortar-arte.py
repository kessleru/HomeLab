"""Recorte com o modelo isnet-general-use (rembg) para as artes de massinha sobre branco.
O modelo dá a máscara (sem sombra de chão); aqui só limpa a borda:
- tira o branco misturado nos pixels de borda (desfaz a mistura com o fundo branco);
- aperta a máscara 1 px para não sobrar contorno claro no tema escuro.
Uso: python3 scripts/recortar-arte.py entrada.png saida.webp largura [--grade CxL]"""
import sys
import numpy as np
from PIL import Image, ImageFilter
from rembg import new_session, remove

_sess = None
def mask_of(im):
    global _sess
    _sess = _sess or new_session("isnet-general-use")
    return remove(im, session=_sess, only_mask=True)

def cutout(im):
    im = im.convert("RGB")
    m = mask_of(im).filter(ImageFilter.MinFilter(3))          # aperta 1 px
    a = np.asarray(m).astype(np.float32) / 255
    a = np.clip((a - 0.08) / 0.84, 0, 1)                       # corta o véu quase transparente
    rgb = np.asarray(im).astype(np.float32)
    aa = np.maximum(a, 1e-3)[..., None]
    fg = np.clip((rgb - 255 * (1 - aa)) / aa, 0, 255)          # desfaz a mistura com o branco
    edge = (a > 0) & (a < 1)
    out = rgb.copy(); out[edge] = fg[edge]
    return Image.fromarray(np.dstack([out.astype(np.uint8), (a * 255).astype(np.uint8)]), "RGBA")

def crop_resize(im, width, pad=10):
    bb = im.getchannel("A").point(lambda v: 255 if v > 20 else 0).getbbox()
    im = im.crop((max(0, bb[0] - pad), max(0, bb[1] - pad), min(im.width, bb[2] + pad), min(im.height, bb[3] + pad)))
    return im.resize((width, round(im.height * width / im.width)), Image.LANCZOS)

if __name__ == "__main__":
    src, dst, width = sys.argv[1], sys.argv[2], int(sys.argv[3])
    out = crop_resize(cutout(Image.open(src)), width)
    out.save(dst, quality=92, method=6)
    print(dst, out.size)
