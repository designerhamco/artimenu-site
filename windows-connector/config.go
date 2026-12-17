package main

import (
	"encoding/json"
	"os"
	"path/filepath"
)

// PrinterConfig is the receipt printer this PC prints on.
//
//	kind "windows": a printer installed in Windows (USB receipt printers with their driver), by queue name;
//	kind "network": a LAN receipt printer, sent straight to host:port (usually 9100);
//	kind "file": dev builds only, writes each job to the data folder (for testing without a printer).
type PrinterConfig struct {
	Kind string `json:"kind"`
	Name string `json:"name,omitempty"`
	Host string `json:"host,omitempty"`
	Port int    `json:"port,omitempty"`
}

// CardConfig is the card terminal (VAN) connection. Provider "" = none.
type CardConfig struct {
	Provider string `json:"provider"`
	CatID    string `json:"catId,omitempty"`
	TestMode bool   `json:"testMode,omitempty"`
}

type Config struct {
	Printer         PrinterConfig `json:"printer"`
	Card            CardConfig    `json:"card"`
	AutostartChosen bool          `json:"autostartChosen"`
	// ExtraOrigins: more ArtiMenu site addresses to answer (e.g. a new domain), edited in config.json only.
	ExtraOrigins []string `json:"extraOrigins,omitempty"`
}

func loadConfig(dir string) Config {
	var config Config
	raw, err := os.ReadFile(filepath.Join(dir, "config.json"))
	if err == nil {
		_ = json.Unmarshal(raw, &config)
	}
	return config
}

func saveConfig(dir string, config Config) error {
	raw, err := json.MarshalIndent(config, "", "  ")
	if err != nil {
		return err
	}
	temp := filepath.Join(dir, "config.json.tmp")
	if err := os.WriteFile(temp, raw, 0o600); err != nil {
		return err
	}
	return os.Rename(temp, filepath.Join(dir, "config.json"))
}
