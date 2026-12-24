// KUWON para Windows: un solo archivo que abre el juego y deja usar el celular como control por el Wi-Fi de casa.
package main

import (
	"archive/zip"
	"bytes"
	"crypto/rand"
	"crypto/subtle"
	_ "embed"
	"encoding/hex"
	"encoding/json"
	"io/fs"
	"net"
	"net/http"
	"os"
	"path"
	"strings"
	"sync"
	"time"

	"github.com/gorilla/websocket"
	qr "github.com/skip2/go-qrcode"
)

//go:embed juego.zip
var juegoZip []byte

//go:embed control.html
var control []byte

const casa, red = "127.0.0.1:28976", ":28977" // el juego solo se ve en esta computadora; el control, en el Wi-Fi

type linea struct {
	c  *websocket.Conn
	mu sync.Mutex
}

func (l *linea) manda(b []byte) {
	l.mu.Lock()
	defer l.mu.Unlock()
	l.c.SetWriteDeadline(time.Now().Add(3 * time.Second))
	if l.c.WriteMessage(websocket.TextMessage, b) != nil {
		l.c.Close()
	}
}

type puente struct {
	archivos      fs.FS // el juego, para prestar las piezas del control
	mu            sync.Mutex
	juego, cel    *linea
	estado        []byte // lo ultimo que dijo el juego, para el celular que llega despues
	clave         string
	abierto       bool
	hubo          bool
	ultimaVentana time.Time
}

var sube = websocket.Upgrader{ReadBufferSize: 1024, WriteBufferSize: 4096}

// un lado habla y el otro escucha; el celular nuevo reemplaza al anterior
func (p *puente) atiende(w http.ResponseWriter, r *http.Request, esJuego bool) {
	c, err := sube.Upgrade(w, r, nil)
	if err != nil {
		return
	}
	c.SetReadLimit(8192)
	l := &linea{c: c}
	yo, otro := &p.cel, &p.juego
	if esJuego {
		yo, otro = &p.juego, &p.cel
	}
	p.mu.Lock()
	if *yo != nil {
		(*yo).manda([]byte(`{"t":"otro"}`))
		(*yo).c.Close()
	}
	*yo = l
	if esJuego {
		p.hubo = true
	}
	o, est := *otro, p.estado
	p.mu.Unlock()
	if esJuego {
		if o != nil {
			l.manda([]byte(`{"t":"cel","v":true}`))
		}
	} else {
		if est != nil {
			l.manda(est)
		}
		if o != nil {
			o.manda([]byte(`{"t":"cel","v":true}`))
		}
	}
	// si el celular se duerme o sale del Wi-Fi, se nota en segundos
	fin := make(chan struct{})
	vida := func() { c.SetReadDeadline(time.Now().Add(9 * time.Second)) }
	vida()
	c.SetPongHandler(func(string) error { vida(); return nil })
	go func() {
		t := time.NewTicker(3 * time.Second)
		defer t.Stop()
		for {
			select {
			case <-fin:
				return
			case <-t.C:
				if c.WriteControl(websocket.PingMessage, nil, time.Now().Add(2*time.Second)) != nil {
					c.Close()
					return
				}
			}
		}
	}()
	for {
		k, b, err := c.ReadMessage()
		if err != nil {
			break
		}
		vida()
		if k != websocket.TextMessage {
			continue
		}
		p.mu.Lock()
		if esJuego {
			p.estado = b
		}
		o := *otro
		p.mu.Unlock()
		if o != nil {
			o.manda(b)
		}
	}
	close(fin)
	c.Close()
	p.mu.Lock()
	mio := *yo == l
	if mio {
		*yo = nil
		if esJuego {
			p.estado = nil
			p.ultimaVentana = time.Now()
		}
	}
	o = *otro
	p.mu.Unlock()
	if mio && o != nil {
		if esJuego {
			o.manda([]byte(`{"t":"sinjuego"}`))
		} else {
			o.manda([]byte(`{"t":"cel","v":false}`))
		}
	}
}

// ipCasa: la direccion por la que esta computadora sale al Wi-Fi (no envia nada).
func ipCasa() string {
	if c, err := net.Dial("udp4", "192.0.2.1:9"); err == nil {
		ip := c.LocalAddr().(*net.UDPAddr).IP
		c.Close()
		if ip.IsGlobalUnicast() {
			return ip.String()
		}
	}
	as, _ := net.InterfaceAddrs()
	for _, a := range as {
		if n, ok := a.(*net.IPNet); ok && n.IP.To4() != nil && n.IP.IsPrivate() {
			return n.IP.String()
		}
	}
	return ""
}

func (p *puente) abrirCelular() (string, error) {
	p.mu.Lock()
	defer p.mu.Unlock()
	ip := ipCasa()
	if ip == "" {
		return "", errSinRed
	}
	if !p.abierto {
		ln, err := net.Listen("tcp4", red)
		if err != nil {
			return "", err
		}
		m := http.NewServeMux()
		m.HandleFunc("GET /{$}", func(w http.ResponseWriter, r *http.Request) {
			w.Header().Set("Content-Type", "text/html; charset=utf-8")
			w.Header().Set("Cache-Control", "no-store")
			w.Header().Set("Referrer-Policy", "no-referrer")
			w.Write(control)
		})
		// las piezas de porcelana del control: solo esa carpeta sale al Wi-Fi
		m.HandleFunc("GET /fotos/ui/{n}", func(w http.ResponseWriter, r *http.Request) {
			n := "fotos/ui/" + path.Base(r.PathValue("n"))
			b, err := fs.ReadFile(p.archivos, n)
			if err != nil {
				http.NotFound(w, r)
				return
			}
			w.Header().Set("Content-Type", tipos[path.Ext(n)])
			w.Header().Set("Cache-Control", "max-age=86400")
			w.Write(b)
		})
		m.HandleFunc("GET /mando", func(w http.ResponseWriter, r *http.Request) {
			if subtle.ConstantTimeCompare([]byte(r.URL.Query().Get("k")), []byte(p.clave)) != 1 {
				http.Error(w, "codigo vencido", http.StatusForbidden)
				return
			}
			p.atiende(w, r, false)
		})
		s := &http.Server{Handler: m, ReadHeaderTimeout: 5 * time.Second}
		go s.Serve(ln)
		p.abierto = true
	}
	return "http://" + ip + red + "/#" + p.clave, nil
}

type fallo string

func (f fallo) Error() string { return string(f) }

const errSinRed = fallo("sin red")

// fijos: el registro de Windows a veces dice que un .js es texto y el juego no abre
var tipos = map[string]string{".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".json": "application/json", ".webp": "image/webp", ".jpg": "image/jpeg", ".png": "image/png", ".woff2": "font/woff2", ".glb": "model/gltf-binary"}

func (p *puente) rutas(archivos fs.FS) http.Handler {
	p.archivos = archivos
	m := http.NewServeMux()
	m.HandleFunc("GET /", func(w http.ResponseWriter, r *http.Request) {
		n := strings.TrimPrefix(r.URL.Path, "/")
		if n == "" {
			n = "index.html"
		}
		b, err := fs.ReadFile(archivos, n)
		if err != nil {
			http.NotFound(w, r)
			return
		}
		t := tipos[path.Ext(n)]
		if t == "" {
			t = "application/octet-stream"
		}
		w.Header().Set("Content-Type", t)
		w.Header().Set("Cache-Control", "no-cache")
		http.ServeContent(w, r, "", time.Time{}, bytes.NewReader(b))
	})
	m.HandleFunc("GET /juego", func(w http.ResponseWriter, r *http.Request) { p.atiende(w, r, true) })
	m.HandleFunc("POST /api/celular", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		u, err := p.abrirCelular()
		if err != nil {
			json.NewEncoder(w).Encode(map[string]any{"error": "No encontré tu Wi-Fi. Conecta la computadora a la misma red que tu celular y prueba otra vez."})
			return
		}
		c, err := qr.New(u, qr.Medium)
		if err != nil {
			http.Error(w, "qr", 500)
			return
		}
		json.NewEncoder(w).Encode(map[string]any{"url": u, "qr": c.Bitmap()})
	})
	// solo esta computadora, y solo con su propio nombre
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.Host != casa {
			http.Error(w, "no", http.StatusForbidden)
			return
		}
		if o := r.Header.Get("Origin"); o != "" && !strings.EqualFold(o, "http://"+casa) {
			http.Error(w, "no", http.StatusForbidden)
			return
		}
		m.ServeHTTP(w, r)
	})
}

func main() {
	z, err := zip.NewReader(bytes.NewReader(juegoZip), int64(len(juegoZip)))
	if err != nil {
		avisa("El archivo de KUWON está dañado. Descárgalo otra vez.")
		return
	}
	ln, err := net.Listen("tcp4", casa)
	if err != nil { // ya estaba abierto: solo muestra la ventana
		if _, e := ventana("http://" + casa + "/"); e != nil {
			avisa(e.Error())
		}
		return
	}
	b := make([]byte, 6)
	rand.Read(b)
	p := &puente{clave: hex.EncodeToString(b), ultimaVentana: time.Now()}
	go (&http.Server{Handler: p.rutas(z), ReadHeaderTimeout: 5 * time.Second}).Serve(ln)
	if len(os.Args) > 1 && os.Args[1] == "--sin-ventana" { // para las pruebas
		select {}
	}
	if _, err := ventana("http://" + casa + "/"); err != nil {
		avisa(err.Error())
		return
	}
	for { // cuando se cierra la ventana, el programa termina solo
		time.Sleep(2 * time.Second)
		p.mu.Lock()
		espera := 15 * time.Second
		if !p.hubo {
			espera = 3 * time.Minute
		}
		adios := p.juego == nil && time.Since(p.ultimaVentana) > espera
		p.mu.Unlock()
		if adios {
			return
		}
	}
}
