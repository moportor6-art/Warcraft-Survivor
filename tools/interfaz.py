"""Interfaz de Warcraft III para el juego: bordes y fondos de las ventanas y botones (9 partes para CSS
border-image) y la fuente Friz Quadrata. Usa tools/blp.cjs (lector de BLP de mdx-m3-viewer) para la transparencia.
uso: python3 tools/interfaz.py <datos War3.w3mod> <carpeta www>
"""
import os, shutil, subprocess, sys, tempfile
from PIL import Image

DATOS, WWW = sys.argv[1:3]
SAL = os.path.join(WWW, 'assets/ui')
BLP = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'blp.cjs')
os.makedirs(SAL, exist_ok=True)

def leer(ruta):
    raw = tempfile.mktemp(suffix='.raw')
    w, h = map(int, subprocess.check_output(['node', BLP, os.path.join(DATOS, ruta), raw]).split())
    im = Image.frombytes('RGBA', (w, h), open(raw, 'rb').read()); os.remove(raw)
    return im

def nueve(ruta, nombre):
    """Tira de 8 piezas de WC3 (izq, der, arriba, abajo, esquinas) → imagen 3×3 para border-image."""
    tira = leer(ruta); k = tira.size[1]
    p = [tira.crop((i * k, 0, (i + 1) * k, k)) for i in range(8)]
    out = Image.new('RGBA', (3 * k, 3 * k))
    out.paste(p[4], (0, 0)); out.paste(p[2].rotate(-90), (k, 0)); out.paste(p[5], (2 * k, 0))
    out.paste(p[0], (0, k)); out.paste(p[1], (2 * k, k))
    out.paste(p[6], (0, 2 * k)); out.paste(p[3].rotate(-90), (k, 2 * k)); out.paste(p[7], (2 * k, 2 * k))
    out.save(os.path.join(SAL, nombre + '.png'))
    return k

def fondo(ruta, nombre):
    leer(ruta).convert('RGB').save(os.path.join(SAL, nombre + '.webp'), quality=88)

k1 = nueve('UI/Widgets/EscMenu/Human/human-options-menu-border.blp', 'borde_menu')
fondo('UI/Widgets/EscMenu/Human/human-options-menu-background.blp', 'fondo_menu')
k2 = nueve('UI/Widgets/EscMenu/Human/human-options-button-border-up.blp', 'borde_boton')
k3 = nueve('UI/Widgets/EscMenu/Human/human-options-button-border-down.blp', 'borde_boton_abajo')
fondo('UI/Widgets/EscMenu/Human/human-options-button-background-disabled.blp', 'fondo_boton')
k4 = nueve('UI/Widgets/ToolTips/Human/human-tooltip-border.blp', 'borde_tooltip')
fondo('UI/Widgets/ToolTips/Human/human-tooltip-background.blp', 'fondo_tooltip')
# fuente de la interfaz (la que usa la versión en español)
fuente = os.path.join(DATOS, '_Locales/esES.w3mod/Fonts/FRIZQT__.TTF')
os.makedirs(os.path.join(WWW, 'assets/fuentes'), exist_ok=True)
shutil.copy(fuente, os.path.join(WWW, 'assets/fuentes/FRIZQT__.TTF'))
print('interfaz: bordes de', k1, k2, k3, k4, 'px · fuente Friz Quadrata')
