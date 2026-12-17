// ArtiMenu Windows connector (아티메뉴 연결 프로그램): a small program on the store's Windows PC that lets the
// ArtiMenu site (store operations in Chrome / Edge) print receipts on a receipt printer without the browser print
// dialog, and hand card payments to a card terminal. It listens only on 127.0.0.1 and answers only the ArtiMenu
// site. The site draws each receipt itself and sends ready ESC/POS bytes (lib/receipt-raster.ts), so this program
// never needs fonts. See docs/windows-connector.md.
package main

import (
	"flag"
	"fmt"
	"log"
	"net"
	"net/http"
	"os"
	"path/filepath"
	"time"
)

// version is set by build.sh (-X main.version=…).
var version = "dev"

const (
	listenAddr  = "127.0.0.1:27183"
	settingsURL = "http://127.0.0.1:27183/"
)

func main() {
	dev := flag.Bool("dev", false, "개발용: localhost 사이트를 허용하고 파일 프린터를 쓸 수 있어요")
	autostart := flag.Bool("autostart", false, "윈도우 시작 때 실행됨 (설정 화면을 열지 않아요)")
	noOpen := flag.Bool("no-open", false, "설정 화면을 열지 않아요")
	dataDir := flag.String("data", "", "설정 폴더 (기본: %APPDATA%\\ArtiMenu\\Connector)")
	flag.Parse()

	dir := *dataDir
	if dir == "" {
		base, err := os.UserConfigDir()
		if err != nil {
			base = "."
		}
		dir = filepath.Join(base, "ArtiMenu", "Connector")
	}
	if err := os.MkdirAll(dir, 0o700); err != nil {
		fmt.Fprintln(os.Stderr, "설정 폴더를 만들지 못했어요:", err)
		os.Exit(1)
	}
	setupLog(dir)

	listener, err := net.Listen("tcp", listenAddr)
	if err != nil {
		// Already running (or the port is taken): show the running one's settings instead of starting twice.
		log.Printf("listen failed (%v): opening the running connector", err)
		if !*autostart {
			openBrowser(settingsURL)
		}
		return
	}

	app := newApp(dir, *dev)
	if !app.config.AutostartChosen {
		// First run on this PC: start with Windows by default (the settings page can turn it off).
		if err := setAutostart(true); err != nil {
			log.Printf("autostart: %v", err)
		}
		app.config.AutostartChosen = true
		_ = app.saveConfig()
	}
	log.Printf("아티메뉴 연결 프로그램 %s on %s (dev=%v)", version, listenAddr, *dev)
	if !*autostart && !*noOpen {
		go func() {
			time.Sleep(300 * time.Millisecond)
			openBrowser(settingsURL)
		}()
	}
	server := &http.Server{Handler: app.routes(), ReadHeaderTimeout: 10 * time.Second}
	app.server = server
	if err := server.Serve(listener); err != nil && err != http.ErrServerClosed {
		log.Fatal(err)
	}
}

// setupLog writes to connector.log in the data folder (the Windows build has no console), restarting it past 1MB.
func setupLog(dir string) {
	path := filepath.Join(dir, "connector.log")
	if info, err := os.Stat(path); err == nil && info.Size() > 1<<20 {
		_ = os.Remove(path)
	}
	file, err := os.OpenFile(path, os.O_CREATE|os.O_APPEND|os.O_WRONLY, 0o600)
	if err != nil {
		return
	}
	log.SetOutput(file)
}
