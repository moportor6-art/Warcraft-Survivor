// d2fx: pasa un DCC suelto de Diablo II (proyectil u overlay de aura/efecto) a una hoja PNG.
// uso: d2fx -dcc archivo.dcc -pal pal.dat -dirs 8 -sal hoja.png
// Filas: direcciones en el mismo orden que d2sprite (S, SE, E, NE, N, NW, W, SW…), columnas: cuadros.
// Los colores se guardan opacos (índice 0 = transparente): el juego los dibuja con mezcla aditiva como el original.
// Escribe en stdout un JSON con w, h, ox, oy, n, dirs.
package main

import (
	"encoding/json"
	"flag"
	"fmt"
	"image"
	"image/color"
	"image/png"
	"os"

	"github.com/OpenDiablo2/OpenDiablo2/d2common/d2fileformats/d2cof"
	"github.com/OpenDiablo2/OpenDiablo2/d2common/d2fileformats/d2dcc"
)

var _ = d2cof.Dir64ToCof

func main() {
	dccP := flag.String("dcc", "", "archivo DCC")
	palP := flag.String("pal", "", "pal.dat")
	ndirs := flag.Int("dirs", 0, "direcciones de salida (0 = las del archivo, máx. 16)")
	sal := flag.String("sal", "", "png de salida")
	flag.Parse()
	b, err := os.ReadFile(*dccP)
	if err != nil {
		fmt.Fprintln(os.Stderr, err)
		os.Exit(2)
	}
	pb, _ := os.ReadFile(*palP)
	var paleta [256]color.RGBA
	for i := 0; i < 256; i++ {
		paleta[i] = color.RGBA{pb[i*3+2], pb[i*3+1], pb[i*3], 255}
	}
	d, err := d2dcc.Load(b)
	if err != nil {
		fmt.Fprintln(os.Stderr, "dcc:", err)
		os.Exit(2)
	}
	nd := *ndirs
	if nd <= 0 {
		nd = d.NumberOfDirections
		if nd > 16 {
			nd = 16
		}
	}
	if d.NumberOfDirections == 1 {
		nd = 1
	}
	minx, miny, maxx, maxy := 1<<30, 1<<30, -(1 << 30), -(1 << 30)
	nf := 0
	for _, dd := range d.Directions {
		bx := dd.Box
		if bx.Left < minx {
			minx = bx.Left
		}
		if bx.Top < miny {
			miny = bx.Top
		}
		if bx.Left+bx.Width > maxx {
			maxx = bx.Left + bx.Width
		}
		if bx.Top+bx.Height > maxy {
			maxy = bx.Top + bx.Height
		}
		if len(dd.Frames) > nf {
			nf = len(dd.Frames)
		}
	}
	w, h := maxx-minx, maxy-miny
	img := image.NewRGBA(image.Rect(0, 0, w*nf, h*nd))
	for fila := 0; fila < nd; fila++ {
		di := 0
		if d.NumberOfDirections > 1 {
			d64 := ((64-fila*64/nd)%64 + 64) % 64
			di = d2dcc.Dir64ToDcc(d64, d.NumberOfDirections)
		}
		dd := d.Directions[di]
		bx := dd.Box
		for f := 0; f < len(dd.Frames); f++ {
			px := dd.Frames[f].PixelData
			for y := 0; y < bx.Height; y++ {
				for x := 0; x < bx.Width; x++ {
					c := px[x+y*bx.Width]
					if c == 0 {
						continue
					}
					img.SetRGBA(f*w+(bx.Left-minx)+x, fila*h+(bx.Top-miny)+y, paleta[c])
				}
			}
		}
	}
	fo, _ := os.Create(*sal)
	png.Encode(fo, img)
	fo.Close()
	json.NewEncoder(os.Stdout).Encode(map[string]int{"w": w, "h": h, "ox": -minx, "oy": -miny, "n": nf, "dirs": nd})
}
