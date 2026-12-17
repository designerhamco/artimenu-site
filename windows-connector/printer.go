package main

import (
	"errors"
	"fmt"
	"net"
	"os"
	"path/filepath"
	"strconv"
	"strings"
	"time"
)

// ESC/POS: initialise, and feed + partial cut (ignored by printers without a cutter). Same as the Android app.
var (
	escInit       = []byte{0x1B, 0x40}
	escFeedAndCut = []byte{0x1B, 0x64, 0x04, 0x1D, 0x56, 0x42, 0x00}
)

func (p PrinterConfig) configured(dev bool) bool {
	switch p.Kind {
	case "windows":
		return p.Name != ""
	case "network":
		return p.Host != "" && p.Port > 0
	case "file":
		return dev
	}
	return false
}

// connection is the site's label for the printer: "windows" (a Windows printer) or "network".
func (p PrinterConfig) connection() string {
	if p.Kind == "network" {
		return "network"
	}
	return "windows"
}

func (p PrinterConfig) displayName() string {
	switch p.Kind {
	case "network":
		return p.Host + ":" + strconv.Itoa(p.Port)
	case "file":
		return "파일로 저장 (개발용)"
	}
	return p.Name
}

// validate checks a printer choice from the settings page.
func (p PrinterConfig) validate(dev bool) (PrinterConfig, error) {
	p.Name = strings.TrimSpace(p.Name)
	p.Host = strings.TrimSpace(p.Host)
	switch p.Kind {
	case "":
		return PrinterConfig{}, nil
	case "windows":
		if p.Name == "" {
			return p, errors.New("프린터를 골라 주세요.")
		}
		return PrinterConfig{Kind: "windows", Name: p.Name}, nil
	case "network":
		if net.ParseIP(p.Host) == nil {
			return p, errors.New("프린터 IP 주소를 확인해 주세요. (예: 192.168.0.100)")
		}
		if p.Port == 0 {
			p.Port = 9100
		}
		if p.Port < 1 || p.Port > 65535 {
			return p, errors.New("포트 번호를 확인해 주세요. 보통 9100이에요.")
		}
		return PrinterConfig{Kind: "network", Host: p.Host, Port: p.Port}, nil
	case "file":
		if dev {
			return PrinterConfig{Kind: "file"}, nil
		}
	}
	return p, errors.New("알 수 없는 프린터 종류예요.")
}

// sendToPrinter prints receipts (each already ESC/POS raster bytes from the site) one after another, each cut.
func sendToPrinter(p PrinterConfig, dataDir string, dev bool, receipts [][]byte) error {
	if !p.configured(dev) {
		return errors.New("연결 프로그램에서 영수증 프린터를 아직 고르지 않았어요.")
	}
	var job []byte
	job = append(job, escInit...)
	for _, receipt := range receipts {
		job = append(job, receipt...)
		job = append(job, escFeedAndCut...)
	}
	switch p.Kind {
	case "windows":
		return rawPrint(p.Name, job)
	case "network":
		return sendNetwork(p.Host, p.Port, job)
	case "file":
		dir := filepath.Join(dataDir, "prints")
		if err := os.MkdirAll(dir, 0o700); err != nil {
			return err
		}
		name := fmt.Sprintf("print-%s.bin", time.Now().Format("20060102-150405.000"))
		return os.WriteFile(filepath.Join(dir, name), job, 0o600)
	}
	return errors.New("알 수 없는 프린터 종류예요.")
}

func sendNetwork(host string, port int, data []byte) error {
	conn, err := net.DialTimeout("tcp", net.JoinHostPort(host, strconv.Itoa(port)), 5*time.Second)
	if err != nil {
		return fmt.Errorf("네트워크 프린터(%s:%d)에 연결하지 못했어요. 프린터 전원과 IP 주소를 확인해 주세요.", host, port)
	}
	defer conn.Close()
	_ = conn.SetWriteDeadline(time.Now().Add(30 * time.Second))
	if _, err := conn.Write(data); err != nil {
		return errors.New("네트워크 프린터로 보내다 끊겼어요. 다시 인쇄해 주세요.")
	}
	return nil
}

// testReceipt is the connector's own test print: plain ASCII text (printers draw it without fonts), then a cut.
// Korean receipts are drawn by the site; use 시험 인쇄 in 매장 운영 › 설정 › 인쇄 for those.
func testReceipt(p PrinterConfig, dev bool) []byte {
	text := "\x1B\x61\x01" + // centre
		"\x1B\x45\x01ArtiMenu Connector\x1B\x45\x00\n" +
		"TEST PRINT OK\n\n" +
		"\x1B\x61\x00" +
		"version: " + version + "\n" +
		"printer: " + asciiOnly(p.displayName()) + "\n" +
		"time: " + time.Now().Format("2006-01-02 15:04:05") + "\n"
	return []byte(text)
}

func asciiOnly(text string) string {
	var out strings.Builder
	for _, r := range text {
		if r >= 0x20 && r < 0x7F {
			out.WriteRune(r)
		} else {
			out.WriteByte('?')
		}
	}
	return out.String()
}
