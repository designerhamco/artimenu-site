package com.artimenu.app

import android.Manifest
import android.annotation.SuppressLint
import android.bluetooth.BluetoothManager
import android.bluetooth.BluetoothSocket
import android.content.Context
import android.content.pm.PackageManager
import android.hardware.usb.UsbConstants
import android.hardware.usb.UsbDevice
import android.hardware.usb.UsbDeviceConnection
import android.hardware.usb.UsbEndpoint
import android.hardware.usb.UsbInterface
import android.hardware.usb.UsbManager
import android.os.Build
import java.io.Closeable
import java.io.IOException
import java.net.InetSocketAddress
import java.net.Socket
import java.util.UUID

/** A short-lived connection to the receipt printer: opened for one print job, written, closed. */
interface PrinterLink : Closeable {
    fun write(bytes: ByteArray)
}

/** A problem the person can act on, said in Korean. */
class PrinterException(message: String) : IOException(message)

object PrinterLinks {
    private val SPP: UUID = UUID.fromString("00001101-0000-1000-8000-00805F9B34FB")

    fun open(context: Context, config: PrinterConfig): PrinterLink = when (config.connection) {
        "network" -> network(config)
        "bluetooth" -> bluetooth(context, config)
        "usb" -> usb(context, config)
        else -> throw PrinterException("프린터를 먼저 골라 주세요.")
    }

    private fun network(config: PrinterConfig): PrinterLink {
        val socket = Socket()
        try {
            socket.connect(InetSocketAddress(config.host, config.port), 5_000)
            socket.soTimeout = 10_000
        } catch (error: IOException) {
            socket.close()
            throw PrinterException("${config.host}:${config.port} 프린터에 연결하지 못했어요. 같은 와이파이인지, 주소가 맞는지 확인해 주세요.")
        }
        val stream = socket.getOutputStream()
        return object : PrinterLink {
            override fun write(bytes: ByteArray) { stream.write(bytes); stream.flush() }
            override fun close() { socket.close() }
        }
    }

    @SuppressLint("MissingPermission")
    private fun bluetooth(context: Context, config: PrinterConfig): PrinterLink {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S &&
            context.checkSelfPermission(Manifest.permission.BLUETOOTH_CONNECT) != PackageManager.PERMISSION_GRANTED) {
            throw PrinterException("블루투스 권한이 필요해요. 프린터 설정에서 권한을 허용해 주세요.")
        }
        val adapter = context.getSystemService(BluetoothManager::class.java)?.adapter
            ?: throw PrinterException("이 기기는 블루투스를 쓸 수 없어요.")
        if (!adapter.isEnabled) throw PrinterException("블루투스가 꺼져 있어요. 켜고 다시 시도해 주세요.")
        val socket: BluetoothSocket = try {
            adapter.getRemoteDevice(config.bluetoothAddress).createRfcommSocketToServiceRecord(SPP)
        } catch (error: Exception) {
            throw PrinterException("블루투스 프린터를 찾지 못했어요. 프린터 설정에서 다시 골라 주세요.")
        }
        try {
            adapter.cancelDiscovery()
            socket.connect()
        } catch (error: IOException) {
            socket.close()
            throw PrinterException("${config.name}에 연결하지 못했어요. 프린터 전원과 페어링을 확인해 주세요.")
        }
        val stream = socket.outputStream
        return object : PrinterLink {
            override fun write(bytes: ByteArray) { stream.write(bytes); stream.flush() }
            override fun close() {
                // Give the printer time to take the last bytes before the link drops.
                Thread.sleep(400)
                socket.close()
            }
        }
    }

    fun findUsbDevice(context: Context, config: PrinterConfig): UsbDevice? {
        val manager = context.getSystemService(UsbManager::class.java) ?: return null
        return manager.deviceList.values.firstOrNull { it.vendorId == config.usbVendorId && it.productId == config.usbProductId }
    }

    /** The interface and bulk-out endpoint a USB printer takes data on (printer class first). */
    fun usbOutput(device: UsbDevice): Pair<UsbInterface, UsbEndpoint>? {
        val interfaces = (0 until device.interfaceCount).map { device.getInterface(it) }
            .sortedBy { if (it.interfaceClass == UsbConstants.USB_CLASS_PRINTER) 0 else 1 }
        for (usbInterface in interfaces) {
            for (index in 0 until usbInterface.endpointCount) {
                val endpoint = usbInterface.getEndpoint(index)
                if (endpoint.type == UsbConstants.USB_ENDPOINT_XFER_BULK && endpoint.direction == UsbConstants.USB_DIR_OUT) {
                    return usbInterface to endpoint
                }
            }
        }
        return null
    }

    private fun usb(context: Context, config: PrinterConfig): PrinterLink {
        val manager = context.getSystemService(UsbManager::class.java)
            ?: throw PrinterException("이 기기는 USB 프린터를 쓸 수 없어요.")
        val device = findUsbDevice(context, config)
            ?: throw PrinterException("USB 프린터가 연결되어 있지 않아요. 케이블과 전원을 확인해 주세요.")
        if (!manager.hasPermission(device)) throw PrinterException("USB 프린터 사용 허용이 필요해요. 프린터 설정에서 다시 골라 주세요.")
        val (usbInterface, endpoint) = usbOutput(device)
            ?: throw PrinterException("이 USB 기기는 프린터로 쓸 수 없어요.")
        val connection: UsbDeviceConnection = manager.openDevice(device)
            ?: throw PrinterException("USB 프린터를 열지 못했어요.")
        if (!connection.claimInterface(usbInterface, true)) {
            connection.close()
            throw PrinterException("USB 프린터를 다른 앱이 쓰고 있어요.")
        }
        return object : PrinterLink {
            override fun write(bytes: ByteArray) {
                var offset = 0
                while (offset < bytes.size) {
                    val length = minOf(16_384, bytes.size - offset)
                    val chunk = bytes.copyOfRange(offset, offset + length)
                    val sent = connection.bulkTransfer(endpoint, chunk, length, 10_000)
                    if (sent < 0) throw PrinterException("USB 프린터로 보내지 못했어요. 케이블을 확인해 주세요.")
                    offset += sent
                }
            }
            override fun close() {
                connection.releaseInterface(usbInterface)
                connection.close()
            }
        }
    }
}
