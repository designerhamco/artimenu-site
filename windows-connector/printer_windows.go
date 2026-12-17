//go:build windows

package main

import (
	"fmt"
	"syscall"
	"unsafe"
)

var (
	winspool             = syscall.NewLazyDLL("winspool.drv")
	procOpenPrinter      = winspool.NewProc("OpenPrinterW")
	procClosePrinter     = winspool.NewProc("ClosePrinter")
	procStartDocPrinter  = winspool.NewProc("StartDocPrinterW")
	procEndDocPrinter    = winspool.NewProc("EndDocPrinter")
	procStartPagePrinter = winspool.NewProc("StartPagePrinter")
	procEndPagePrinter   = winspool.NewProc("EndPagePrinter")
	procWritePrinter     = winspool.NewProc("WritePrinter")
	procEnumPrinters     = winspool.NewProc("EnumPrintersW")
	procGetPrinter       = winspool.NewProc("GetPrinterW")
)

const (
	printerEnumLocal       = 0x2
	printerEnumConnections = 0x4
	printerAttrWorkOffline = 0x400
	printerStatusOffline   = 0x80
	printerStatusError     = 0x2
	printerStatusPaperOut  = 0x10
)

type docInfo1 struct {
	DocName    *uint16
	OutputFile *uint16
	Datatype   *uint16
}

type printerInfo4 struct {
	PrinterName *uint16
	ServerName  *uint16
	Attributes  uint32
}

type printerInfo2 struct {
	ServerName, PrinterName, ShareName, PortName, DriverName, Comment, Location           *uint16
	DevMode                                                                               uintptr
	SepFile, PrintProcessor, Datatype, Parameters                                         *uint16
	SecurityDescriptor                                                                    uintptr
	Attributes, Priority, DefaultPriority, StartTime, UntilTime, Status, Jobs, AveragePPM uint32
}

func utf16ToString(p *uint16) string {
	if p == nil {
		return ""
	}
	var chars []uint16
	for ptr := unsafe.Pointer(p); ; ptr = unsafe.Add(ptr, 2) {
		c := *(*uint16)(ptr)
		if c == 0 {
			break
		}
		chars = append(chars, c)
	}
	return syscall.UTF16ToString(chars)
}

// listPrinters returns the printers installed in Windows (local and connected), by queue name.
func listPrinters() []string {
	var needed, count uint32
	flags := uintptr(printerEnumLocal | printerEnumConnections)
	procEnumPrinters.Call(flags, 0, 4, 0, 0, uintptr(unsafe.Pointer(&needed)), uintptr(unsafe.Pointer(&count)))
	if needed == 0 {
		return nil
	}
	buffer := make([]byte, needed)
	r, _, _ := procEnumPrinters.Call(flags, 0, 4, uintptr(unsafe.Pointer(&buffer[0])), uintptr(needed),
		uintptr(unsafe.Pointer(&needed)), uintptr(unsafe.Pointer(&count)))
	if r == 0 {
		return nil
	}
	infos := unsafe.Slice((*printerInfo4)(unsafe.Pointer(&buffer[0])), count)
	names := make([]string, 0, count)
	for _, info := range infos {
		if name := utf16ToString(info.PrinterName); name != "" {
			names = append(names, name)
		}
	}
	return names
}

// printerProblem reads the queue's state; a printer Windows marks offline or in error is refused up front, since
// a job sent to it would only wait in the queue.
func printerProblem(handle uintptr) string {
	var needed uint32
	procGetPrinter.Call(handle, 2, 0, 0, uintptr(unsafe.Pointer(&needed)))
	if needed == 0 {
		return ""
	}
	buffer := make([]byte, needed)
	r, _, _ := procGetPrinter.Call(handle, 2, uintptr(unsafe.Pointer(&buffer[0])), uintptr(needed), uintptr(unsafe.Pointer(&needed)))
	if r == 0 {
		return ""
	}
	info := (*printerInfo2)(unsafe.Pointer(&buffer[0]))
	switch {
	case info.Attributes&printerAttrWorkOffline != 0 || info.Status&printerStatusOffline != 0:
		return "윈도우에서 프린터가 오프라인으로 되어 있어요. 프린터 전원과 케이블을 확인해 주세요."
	case info.Status&printerStatusPaperOut != 0:
		return "프린터에 용지가 없어요."
	case info.Status&printerStatusError != 0:
		return "프린터에 오류가 있어요. 프린터를 확인해 주세요."
	}
	return ""
}

// rawPrint sends bytes as-is (RAW) to a Windows printer queue, bypassing the driver's drawing.
func rawPrint(name string, data []byte) error {
	printerName, err := syscall.UTF16PtrFromString(name)
	if err != nil {
		return fmt.Errorf("프린터 이름을 확인해 주세요.")
	}
	var handle uintptr
	r, _, _ := procOpenPrinter.Call(uintptr(unsafe.Pointer(printerName)), uintptr(unsafe.Pointer(&handle)), 0)
	if r == 0 {
		return fmt.Errorf("윈도우 프린터 '%s'를 찾지 못했어요. 연결 프로그램에서 프린터를 다시 골라 주세요.", name)
	}
	defer procClosePrinter.Call(handle)
	if problem := printerProblem(handle); problem != "" {
		return fmt.Errorf("%s", problem)
	}
	docName, _ := syscall.UTF16PtrFromString("ArtiMenu receipt")
	datatype, _ := syscall.UTF16PtrFromString("RAW")
	doc := docInfo1{DocName: docName, Datatype: datatype}
	if r, _, _ := procStartDocPrinter.Call(handle, 1, uintptr(unsafe.Pointer(&doc))); r == 0 {
		return fmt.Errorf("프린터에 인쇄를 시작하지 못했어요.")
	}
	defer procEndDocPrinter.Call(handle)
	procStartPagePrinter.Call(handle)
	defer procEndPagePrinter.Call(handle)
	var written uint32
	r, _, _ = procWritePrinter.Call(handle, uintptr(unsafe.Pointer(&data[0])), uintptr(len(data)), uintptr(unsafe.Pointer(&written)))
	if r == 0 || int(written) != len(data) {
		return fmt.Errorf("프린터로 보내다 멈췄어요. 다시 인쇄해 주세요.")
	}
	return nil
}
