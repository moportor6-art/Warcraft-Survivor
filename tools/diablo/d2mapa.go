// d2mapa: hornea un mapa de Diablo II (DS1 + sus DT1) en una imagen y una rejilla de paso para Warcraft Survivor.
// uso: d2mapa -raiz r1,r2 -ds1 ruta/al.ds1 [-dt1 a.dt1,b.dt1] -acto 1 -cel 8 -sal mapa.png -rej rejilla.bin
// La imagen sigue la vista isométrica original (baldosas de 160×80): suelo, sombras y muros (los muros quedan en el suelo).
// La rejilla (1 = no se pasa) sale de las banderas de cada subbaldosa (5×5 por baldosa) de suelo y muros.
// Escribe en stdout un JSON con w, h, gw, gh, cel, ox, oy (origen de la baldosa 0,0) e inicio.
package main

import (
	"encoding/json"
	"flag"
	"fmt"
	"hash/fnv"
	"image"
	"image/color"
	"image/png"
	"os"
	"path/filepath"
	"strings"

	"github.com/OpenDiablo2/OpenDiablo2/d2common/d2enum"
	"github.com/OpenDiablo2/OpenDiablo2/d2common/d2fileformats/d2ds1"
	"github.com/OpenDiablo2/OpenDiablo2/d2common/d2fileformats/d2dt1"
)

func buscar(raices []string, rel string) []byte {
	rel = strings.ToLower(strings.ReplaceAll(rel, "\\", "/"))
	rel = strings.TrimPrefix(rel, "/")
	if i := strings.Index(rel, "data/global/"); i >= 0 {
		rel = rel[i:]
	}
	if !strings.HasPrefix(rel, "data/") {
		rel = "data/global/tiles/" + strings.TrimPrefix(rel, "tiles/")
	}
	for _, r := range raices {
		if b, err := os.ReadFile(filepath.Join(r, rel)); err == nil {
			return b
		}
	}
	return nil
}

type clave struct{ st, sq, tp int32 }

func main() {
	raiz := flag.String("raiz", "", "carpetas con data/")
	ds1P := flag.String("ds1", "", "ruta del DS1 (relativa a data/global/tiles o absoluta en la raíz)")
	dt1s := flag.String("dt1", "", "DT1 extra separados por coma")
	acto := flag.Int("acto", 1, "acto (paleta)")
	cel := flag.Int("cel", 8, "tamaño de la celda de la rejilla en píxeles del mapa")
	sal := flag.String("sal", "", "png de salida")
	rejP := flag.String("rej", "", "rejilla de salida (1 byte por celda)")
	sinMuros := flag.Bool("sinmuros", false, "no dibujar los muros superiores")
	flag.Parse()
	raices := strings.Split(*raiz, ",")
	// varios DS1 (salas de un laberinto) con su desplazamiento en baldosas: "a.ds1@0,0;b.ds1@13,0"
	type pieza struct {
		ds     *d2ds1.DS1
		dx, dy int
	}
	var piezas []pieza
	archivos := []string{}
	W, Hh := 0, 0
	for _, parte := range strings.Split(*ds1P, ";") {
		ruta, dx, dy := parte, 0, 0
		if i := strings.Index(parte, "@"); i >= 0 {
			ruta = parte[:i]
			fmt.Sscanf(parte[i+1:], "%d,%d", &dx, &dy)
		}
		b := buscar(raices, ruta)
		if b == nil {
			fmt.Fprintln(os.Stderr, "no hay ds1", ruta)
			os.Exit(2)
		}
		d, err := d2ds1.Unmarshal(b)
		if err != nil {
			fmt.Fprintln(os.Stderr, "ds1:", err)
			os.Exit(2)
		}
		piezas = append(piezas, pieza{d, dx, dy})
		archivos = append(archivos, d.Files...)
		if dx+d.Width() > W {
			W = dx + d.Width()
		}
		if dy+d.Height() > Hh {
			Hh = dy + d.Height()
		}
	}
	tiles := map[clave][]*d2dt1.Tile{}
	if *dt1s != "" {
		archivos = append(archivos, strings.Split(*dt1s, ",")...)
	}
	for _, f := range archivos {
		if !strings.HasSuffix(strings.ToLower(f), ".dt1") {
			f = strings.TrimSuffix(f, filepath.Ext(f)) + ".dt1"
		}
		db := buscar(raices, f)
		if db == nil {
			continue
		}
		dt, err := d2dt1.LoadDT1(db)
		if err != nil {
			continue
		}
		for i := range dt.Tiles {
			t := &dt.Tiles[i]
			k := clave{t.Style, t.Sequence, t.Type}
			tiles[k] = append(tiles[k], t)
		}
	}
	pb := buscar(raices, fmt.Sprintf("data/global/palette/act%d/pal.dat", *acto))
	var pal [256]color.RGBA
	for i := 0; i < 256; i++ {
		pal[i] = color.RGBA{pb[i*3+2], pb[i*3+1], pb[i*3], 255}
	}
	// variante de cada baldosa: al azar fijo según su posición (con la rareza de cada una)
	variante := func(op []*d2dt1.Tile, x, y, capa int) *d2dt1.Tile {
		if len(op) == 1 {
			return op[0]
		}
		tot := int32(0)
		for _, t := range op {
			if t.RarityFrameIndex > 0 {
				tot += t.RarityFrameIndex
			}
		}
		h := fnv.New32a()
		fmt.Fprintf(h, "%d,%d,%d", x, y, capa)
		if tot <= 0 {
			return op[int(h.Sum32())%len(op)]
		}
		r := int32(h.Sum32() % uint32(tot))
		for _, t := range op {
			if t.RarityFrameIndex <= 0 {
				continue
			}
			if r < t.RarityFrameIndex {
				return t
			}
			r -= t.RarityFrameIndex
		}
		return op[0]
	}
	// lienzo: la baldosa (x,y) tiene su vértice superior en ((x-y)·80, (x+y)·40)
	minX, maxX := -Hh*80-80, W*80+80
	minY, maxY := -260, (W+Hh)*40+120
	cw, chh := maxX-minX, maxY-minY
	ox, oy := -minX, -minY
	img := image.NewRGBA(image.Rect(0, 0, cw, chh))
	pinta := func(t *d2dt1.Tile, px, py int, ancho int, alfa uint8) {
		minYb := int32(0)
		maxYb := int32(0)
		for _, bl := range t.Blocks {
			if int32(bl.Y) < minYb {
				minYb = int32(bl.Y)
			}
			if int32(bl.Y)+32 > maxYb {
				maxYb = int32(bl.Y) + 32
			}
		}
		alto := maxYb - minYb
		if h := t.Height; h < 0 && -h > alto {
			alto = -h
		}
		if alto <= 0 {
			return
		}
		px0 := make([]byte, int32(ancho)*alto)
		d2dt1.DecodeTileGfxData(t.Blocks, &px0, -minYb, int32(ancho))
		for yy := int32(0); yy < alto; yy++ {
			for xx := 0; xx < ancho; xx++ {
				c := px0[yy*int32(ancho)+int32(xx)]
				if c == 0 {
					continue
				}
				X, Y := px+xx, py+int(yy+minYb)
				if X < 0 || Y < 0 || X >= cw || Y >= chh {
					continue
				}
				col := pal[c]
				if alfa < 255 {
					o := img.RGBAAt(X, Y)
					a := int(alfa)
					col = color.RGBA{uint8((int(o.R)*(255-a) + 0*a) / 255), uint8((int(o.G)*(255-a) + 0*a) / 255), uint8((int(o.B)*(255-a) + 0*a) / 255), 255}
				}
				img.SetRGBA(X, Y, col)
			}
		}
	}
	org := func(x, y int) (int, int) { return ox + (x-y)*80, oy + (x+y)*40 }
	// banderas de paso por subbaldosa
	bloq := make([]bool, W*5*Hh*5)
	hayPiso := make([]bool, W*Hh)
	marca := func(t *d2dt1.Tile, x, y int) {
		for i := 0; i < 25; i++ {
			if t.SubTileFlags[i].BlockWalk {
				sx, sy := i%5, i/5
				bloq[(y*5+sy)*W*5+x*5+sx] = true
			}
		}
	}
	// pase 1: muros bajos, suelo y sombras
	for _, pz := range piezas {
		ds := pz.ds
		for ly := 0; ly < ds.Height(); ly++ {
			for lx := 0; lx < ds.Width(); lx++ {
				x, y := lx+pz.dx, ly+pz.dy
				px, py := org(x, y)
				for i := range ds.Walls {
					t := ds.Walls[i].Tile(lx, ly)
					if t == nil || t.Hidden() || t.Prop1 == 0 || !t.Type.LowerWall() {
						continue
					}
					op := tiles[clave{int32(t.Style), int32(t.Sequence), int32(t.Type)}]
					if op == nil {
						continue
					}
					dt := variante(op, x, y, 10+i)
					pinta(dt, px-80, py+80, 160, 255)
					marca(dt, x, y)
				}
				for i := range ds.Floors {
					t := ds.Floors[i].Tile(lx, ly)
					if t == nil || t.Hidden() || t.Prop1 == 0 {
						continue
					}
					op := tiles[clave{int32(t.Style), int32(t.Sequence), 0}]
					if op == nil {
						continue
					}
					dt := variante(op, x, y, i)
					pinta(dt, px-80, py, int(dt.Width), 255)
					marca(dt, x, y)
					hayPiso[y*W+x] = true
				}
				for i := range ds.Shadows {
					t := ds.Shadows[i].Tile(lx, ly)
					if t == nil || t.Hidden() || t.Prop1 == 0 {
						continue
					}
					op := tiles[clave{int32(t.Style), int32(t.Sequence), int32(d2enum.TileShadow)}]
					if op == nil {
						continue
					}
					dt := variante(op, x, y, 20+i)
					pinta(dt, px-80, py+80, int(dt.Width), 110)
				}
			}
		}
	}
	// pase 2: muros (en el suelo, por orden de profundidad)
	for _, pz := range piezas {
		ds := pz.ds
		for ly := 0; ly < ds.Height(); ly++ {
			for lx := 0; lx < ds.Width(); lx++ {
				x, y := lx+pz.dx, ly+pz.dy
				px, py := org(x, y)
				for i := range ds.Walls {
					t := ds.Walls[i].Tile(lx, ly)
					if t == nil || t.Hidden() || t.Prop1 == 0 || !t.Type.UpperWall() {
						continue
					}
					op := tiles[clave{int32(t.Style), int32(t.Sequence), int32(t.Type)}]
					if op == nil {
						continue
					}
					dt := variante(op, x, y, 30+i)
					marca(dt, x, y)
					if *sinMuros {
						continue
					}
					pinta(dt, px-80, py+80, 160, 255)
					if t.Type == d2enum.TileRightPartOfNorthCornerWall {
						if op2 := tiles[clave{int32(t.Style), int32(t.Sequence), int32(d2enum.TileLeftPartOfNorthCornerWall)}]; op2 != nil {
							pinta(variante(op2, x, y, 30+i), px-80, py+80, 160, 255)
						}
					}
				}
			}
		}
	}
	nObj := 0
	for _, pz := range piezas {
		nObj += len(pz.ds.Objects)
	}
	// recorte a lo dibujado
	bx0, by0, bx1, by1 := cw, chh, 0, 0
	for y := 0; y < chh; y++ {
		for x := 0; x < cw; x++ {
			if img.Pix[(y*cw+x)*4+3] != 0 {
				if x < bx0 {
					bx0 = x
				}
				if x > bx1 {
					bx1 = x
				}
				if y < by0 {
					by0 = y
				}
				if y > by1 {
					by1 = y
				}
			}
		}
	}
	rc := img.SubImage(image.Rect(bx0, by0, bx1+1, by1+1)).(*image.RGBA)
	fo, _ := os.Create(*sal)
	png.Encode(fo, rc)
	fo.Close()
	ox -= bx0
	oy -= by0
	w, h := bx1-bx0+1, by1-by0+1
	// rejilla en píxeles del mapa: cada celda mira la subbaldosa que tiene debajo
	gw, gh := (w+*cel-1) / *cel, (h+*cel-1) / *cel
	rej := make([]byte, gw*gh)
	libres := 0
	sumX, sumY := 0, 0
	for gy := 0; gy < gh; gy++ {
		for gx := 0; gx < gw; gx++ {
			mx := float64(gx**cel+*cel/2-ox) / 80
			my := float64(gy**cel+*cel/2-oy) / 40
			wx := (mx + my) / 2 // baldosas
			wy := (my - mx) / 2
			tx, ty := int(wx), int(wy)
			if wx < 0 || wy < 0 || tx >= W || ty >= Hh || !hayPiso[ty*W+tx] {
				rej[gy*gw+gx] = 1
				continue
			}
			sx, sy := int(wx*5), int(wy*5)
			if bloq[sy*W*5+sx] {
				rej[gy*gw+gx] = 1
				continue
			}
			libres++
			sumX += gx
			sumY += gy
		}
	}
	os.WriteFile(*rejP, rej, 0644)
	ini := []int{w / 2, h / 2}
	if libres > 0 {
		ini = []int{sumX / libres * *cel, sumY / libres * *cel}
	}
	json.NewEncoder(os.Stdout).Encode(map[string]interface{}{"w": w, "h": h, "gw": gw, "gh": gh, "cel": *cel, "ox": ox, "oy": oy, "tw": W, "th": Hh, "inicio": ini, "libres": libres, "objetos": nObj})
}
