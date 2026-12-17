//go:build !windows

package main

import "errors"

func autostartEnabled() bool { return false }

func setAutostart(on bool) error {
	if on {
		return errors.New("자동 실행은 윈도우에서만 쓸 수 있어요.")
	}
	return nil
}
