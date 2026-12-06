// d2sprite: compone las animaciones de Diablo II (COF + capas DCC) en una hoja PNG para Warcraft Survivor.
// uso: d2sprite -raiz r1,r2 -tipo chars|monsters -tok BA -modo WL -arma 1HS -capas HD=LIT,TR=LIT,RH=AXE -pal act1 -dirs 8 -sal hoja.png
// Filas de la hoja: S, SE, E, NE, N, NW, W, SW (sentido de las agujas al revés en pantalla), columnas: cuadros.
// Escribe en stdout un JSON con w, h, ox, oy, n, fps.
package main

import (
	"encoding/json"
	"flag"
	"fmt"
	"image"
	"image/color"
	"image/png"
	"os"
	"path/filepath"
	"strings"

	"github.com/OpenDiablo2/OpenDiablo2/d2common/d2enum"
	"github.com/OpenDiablo2/OpenDiablo2/d2common/d2fileformats/d2cof"
	"github.com/OpenDiablo2/OpenDiablo2/d2common/d2fileformats/d2dc6"
	"github.com/OpenDiablo2/OpenDiablo2/d2common/d2fileformats/d2dcc"
)

var nombres = []string{"HD", "TR", "LG", "RA", "LA", "RH", "LH", "SH", "S1", "S2", "S3", "S4", "S5", "S6", "S7", "S8"}

func buscar(raices []string, rel string) []byte {
	for _, r := range raices {
		p := filepath.Join(r, strings.ToLower(rel))
		if b, err := os.ReadFile(p); err == nil {
			return b
		}
	}
	return nil
}

// cualquier armadura disponible para esa capa (si la pedida no existe)
func cualquiera(raices []string, dir, prefijo, sufijo string) []byte {
	for _, r := range raices {
		ents, err := os.ReadDir(filepath.Join(r, strings.ToLower(dir)))
		if err != nil {
			continue
		}
		for _, e := range ents {
			n := strings.ToLower(e.Name())
			if strings.HasPrefix(n, strings.ToLower(prefijo)) && strings.HasSuffix(n, strings.ToLower(sufijo)) && len(n) == len(prefijo)+3+len(sufijo) {
				b, _ := os.ReadFile(filepath.Join(r, strings.ToLower(dir), e.Name()))
				return b
			}
		}
	}
	return nil
}

func main() {
	raiz := flag.String("raiz", "", "carpetas con data/ (separadas por coma, la primera manda)")
	tipo := flag.String("tipo", "chars", "chars o monsters")
	tok := flag.String("tok", "", "código (BA, AI, DZ, ZM…)")
	modo := flag.String("modo", "NU", "modo (NU, WL, RN, A1, A2, SC, DT, GH, S1…)")
	arma := flag.String("arma", "HTH", "clase de arma")
	capas := flag.String("capas", "", "armadura de cada capa, p. ej. HD=LIT,RH=AXE")
	pal := flag.String("pal", "act1", "paleta")
	ndirs := flag.Int("dirs", 8, "direcciones de salida")
	sal := flag.String("sal", "", "png de salida")
	solo := flag.String("solo", "", "solo estas capas (p. ej. RH,LH): para el brillo del arma")
	sinTransp := flag.Bool("opaco", false, "dibujar también las capas transparentes como opacas")
	flag.Parse()
	raices := strings.Split(*raiz, ",")
	T, M, W := strings.ToUpper(*tok), strings.ToUpper(*modo), strings.ToUpper(*arma)
	base := fmt.Sprintf("data/global/%s/%s/", *tipo, T)
	cofB := buscar(raices, base+"cof/"+T+M+W+".cof")
	if cofB == nil {
		fmt.Fprintln(os.Stderr, "no hay cof", T+M+W)
		os.Exit(2)
	}
	cof, err := d2cof.Unmarshal(cofB)
	if err != nil {
		fmt.Fprintln(os.Stderr, "cof:", err)
		os.Exit(2)
	}
	armad := map[string]string{}
	for _, kv := range strings.Split(*capas, ",") {
		if p := strings.SplitN(kv, "=", 2); len(p) == 2 {
			armad[strings.ToUpper(p[0])] = strings.ToUpper(p[1])
		}
	}
	palB := buscar(raices, "data/global/palette/"+*pal+"/pal.dat")
	var paleta [256]color.RGBA
	for i := 0; i < 256; i++ {
		paleta[i] = color.RGBA{palB[i*3+2], palB[i*3+1], palB[i*3], 255}
	}
	// capas DCC (o DC6 en algunos monstruos, como Mefisto)
	type cuadro struct {
		x, y, w, h int
		px         []byte
	}
	type capa struct {
		dirs  int
		frame func(dir, f int) *cuadro
	}
	lay := map[d2enum.CompositeType]*capa{}
	transp := map[d2enum.CompositeType]bool{}
	for _, l := range cof.CofLayers {
		n := nombres[l.Type]
		if *solo != "" && !strings.Contains(","+strings.ToUpper(*solo)+",", ","+n+",") {
			continue
		}
		wc := strings.TrimSpace(strings.ToUpper(l.WeaponClass.String()))
		if wc == "" {
			wc = W
		}
		a := armad[n]
		if a == "" {
			a = "LIT"
		}
		dir := base + n + "/"
		b := buscar(raices, dir+T+n+a+M+wc+".dcc")
		if b == nil && armad[n] == "" {
			b = cualquiera(raices, dir, T+n, M+wc+".dcc")
		}
		if b != nil {
			d, err := d2dcc.Load(b)
			if err != nil {
				fmt.Fprintln(os.Stderr, "dcc", n, err)
				continue
			}
			lay[l.Type] = &capa{dirs: d.NumberOfDirections, frame: func(di, f int) *cuadro {
				dd := d.Directions[di]
				if f >= len(dd.Frames) {
					return nil
				}
				return &cuadro{dd.Box.Left, dd.Box.Top, dd.Box.Width, dd.Box.Height, dd.Frames[f].PixelData}
			}}
		} else {
			b = buscar(raices, dir+T+n+a+M+wc+".dc6")
			if b == nil && armad[n] == "" {
				b = cualquiera(raices, dir, T+n, M+wc+".dc6")
			}
			if b == nil {
				fmt.Fprintln(os.Stderr, "falta capa", n, a, M, wc)
				continue
			}
			d, err := d2dc6.Load(b)
			if err != nil {
				fmt.Fprintln(os.Stderr, "dc6", n, err)
				continue
			}
			fpd := int(d.FramesPerDirection)
			cache := map[int]*cuadro{}
			lay[l.Type] = &capa{dirs: int(d.Directions), frame: func(di, f int) *cuadro {
				if f >= fpd {
					return nil
				}
				i := di*fpd + f
				if c, ok := cache[i]; ok {
					return c
				}
				fr := d.Frames[i]
				c := &cuadro{int(fr.OffsetX), int(fr.OffsetY) - int(fr.Height), int(fr.Width), int(fr.Height), d.DecodeFrame(i)}
				cache[i] = c
				return c
			}}
		}
		transp[l.Type] = l.Transparent && !*sinTransp
	}
	nf := cof.FramesPerDirection
	// caja común a todas las direcciones, cuadros y capas
	minx, miny, maxx, maxy := 1<<30, 1<<30, -(1 << 30), -(1 << 30)
	for _, c := range lay {
		for di := 0; di < c.dirs; di++ {
			for f := 0; f < nf; f++ {
				q := c.frame(di, f)
				if q == nil || q.w == 0 {
					continue
				}
				if q.x < minx {
					minx = q.x
				}
				if q.y < miny {
					miny = q.y
				}
				if q.x+q.w > maxx {
					maxx = q.x + q.w
				}
				if q.y+q.h > maxy {
					maxy = q.y + q.h
				}
			}
		}
	}
	if len(lay) == 0 || maxx <= minx {
		fmt.Fprintln(os.Stderr, "sin capas")
		os.Exit(2)
	}
	w, h := maxx-minx, maxy-miny
	img := image.NewRGBA(image.Rect(0, 0, w*nf, h**ndirs))
	for fila := 0; fila < *ndirs; fila++ {
		d64 := ((64 - fila*64 / *ndirs) % 64 + 64) % 64
		cd := d2cof.Dir64ToCof(d64, cof.NumberOfDirections)
		for f := 0; f < nf; f++ {
			for _, ct := range cof.Priority[cd][f] {
				c, ok := lay[ct]
				if !ok {
					continue
				}
				q := c.frame(d2dcc.Dir64ToDcc(d64, c.dirs), f)
				if q == nil {
					continue
				}
				for y := 0; y < q.h; y++ {
					for x := 0; x < q.w; x++ {
						ci := q.px[x+y*q.w]
						if ci == 0 {
							continue
						}
						X, Y := f*w+(q.x-minx)+x, fila*h+(q.y-miny)+y
						col := paleta[ci]
						if transp[ct] {
							o := img.RGBAAt(X, Y)
							col = color.RGBA{uint8((int(o.R) + int(col.R)) / 2), uint8((int(o.G) + int(col.G)) / 2), uint8((int(o.B) + int(col.B)) / 2), func() uint8 { if o.A > 160 { return o.A }; return 160 }()}
						}
						img.SetRGBA(X, Y, col)
					}
				}
			}
		}
	}
	fo, _ := os.Create(*sal)
	png.Encode(fo, img)
	fo.Close()
	json.NewEncoder(os.Stdout).Encode(map[string]int{"w": w, "h": h, "ox": -minx, "oy": -miny, "n": nf, "vel": cof.Speed, "dirsCof": cof.NumberOfDirections})
}
