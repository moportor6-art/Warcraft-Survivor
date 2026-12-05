// d2dc6: pasa los cuadros de un DC6 a PNG (uno por cuadro): d2dc6 <archivo.dc6> <pal.dat> <carpeta>
package main

import (
	"fmt"
	"image"
	"image/color"
	"image/png"
	"os"
	"path/filepath"

	"github.com/OpenDiablo2/OpenDiablo2/d2common/d2fileformats/d2dc6"
)

func main() {
	b, _ := os.ReadFile(os.Args[1])
	pb, _ := os.ReadFile(os.Args[2])
	d, err := d2dc6.Load(b)
	if err != nil {
		fmt.Println(err)
		os.Exit(2)
	}
	os.MkdirAll(os.Args[3], 0755)
	for i, f := range d.Frames {
		img := image.NewRGBA(image.Rect(0, 0, int(f.Width), int(f.Height)))
		px := d.DecodeFrame(i)
		for j, c := range px {
			if c == 0 {
				continue
			}
			img.SetRGBA(j%int(f.Width), j/int(f.Width), color.RGBA{pb[int(c)*3+2], pb[int(c)*3+1], pb[int(c)*3], 255})
		}
		o, _ := os.Create(filepath.Join(os.Args[3], fmt.Sprintf("%03d.png", i)))
		png.Encode(o, img)
		o.Close()
	}
	fmt.Println(len(d.Frames))
}
