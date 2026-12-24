package main

import (
	"errors"
	"os"
	"os/exec"
	"path/filepath"
	"syscall"
	"unsafe"
)

// ventana abre el juego sin barras de navegador, con la tarjeta grafica potente.
func ventana(url string) (*exec.Cmd, error) {
	datos := filepath.Join(os.Getenv("LOCALAPPDATA"), "KUWON", "ventana")
	for _, base := range []string{"ProgramFiles(x86)", "ProgramFiles", "LOCALAPPDATA"} {
		for _, r := range []string{`Microsoft\Edge\Application\msedge.exe`, `Google\Chrome\Application\chrome.exe`} {
			d := os.Getenv(base)
			exe := filepath.Join(d, r)
			if _, err := os.Stat(exe); d == "" || err != nil {
				continue
			}
			c := exec.Command(exe, "--app="+url, "--user-data-dir="+datos, "--no-first-run", "--no-default-browser-check", "--start-maximized", "--force_high_performance_gpu", "--autoplay-policy=no-user-gesture-required", "--disable-background-mode")
			return c, c.Start()
		}
	}
	return nil, errors.New("KUWON necesita Microsoft Edge o Google Chrome para abrir su ventana.")
}

func avisa(t string) {
	a, _ := syscall.UTF16PtrFromString(t)
	b, _ := syscall.UTF16PtrFromString("KUWON")
	syscall.NewLazyDLL("user32.dll").NewProc("MessageBoxW").Call(0, uintptr(unsafe.Pointer(a)), uintptr(unsafe.Pointer(b)), 0x40)
}
