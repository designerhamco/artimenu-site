//go:build !windows

package main

import "errors"

// Outside Windows (development on a Mac) there are no Windows printer queues: use a network or file printer.
func listPrinters() []string { return nil }

func rawPrint(name string, data []byte) error {
	return errors.New("윈도우 프린터는 윈도우에서만 쓸 수 있어요.")
}
