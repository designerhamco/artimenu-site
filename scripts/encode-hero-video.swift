// usage: swift encode.swift <rec-dir> <out.mp4> <outWidth> <outHeight> <bitrate> [fps]
// Resamples variable-rate screencast frames onto a constant frame rate H.264 file.
import Foundation
import AVFoundation
import CoreImage
import ImageIO

let a = CommandLine.arguments
let dir = URL(fileURLWithPath: a[1]), outURL = URL(fileURLWithPath: a[2])
let W = Int(a[3])!, H = Int(a[4])!, bitrate = Int(a[5])!, fps = a.count > 6 ? Int(a[6])! : 30

struct Frame: Decodable { let file: String; let t: Double }
struct Rec: Decodable { let frames: [Frame]; let startWall: Double; let total: Double }
let rec = try JSONDecoder().decode(Rec.self, from: Data(contentsOf: dir.appendingPathComponent("frames.json")))

try? FileManager.default.removeItem(at: outURL)
let writer = try AVAssetWriter(outputURL: outURL, fileType: .mp4)
let input = AVAssetWriterInput(mediaType: .video, outputSettings: [
  AVVideoCodecKey: AVVideoCodecType.h264, AVVideoWidthKey: W, AVVideoHeightKey: H,
  AVVideoCompressionPropertiesKey: [
    AVVideoAverageBitRateKey: bitrate, AVVideoProfileLevelKey: AVVideoProfileLevelH264HighAutoLevel,
    AVVideoMaxKeyFrameIntervalKey: fps * 2, AVVideoAllowFrameReorderingKey: true,
  ],
])
input.expectsMediaDataInRealTime = false
let adaptor = AVAssetWriterInputPixelBufferAdaptor(assetWriterInput: input, sourcePixelBufferAttributes: [
  kCVPixelBufferPixelFormatTypeKey as String: kCVPixelFormatType_32BGRA, kCVPixelBufferWidthKey as String: W, kCVPixelBufferHeightKey as String: H,
])
writer.add(input)
writer.movieFragmentInterval = .invalid
writer.shouldOptimizeForNetworkUse = true
writer.startWriting(); writer.startSession(atSourceTime: .zero)
let ctx = CIContext(options: [.workingColorSpace: CGColorSpace(name: CGColorSpace.sRGB)!])
let cs = CGColorSpace(name: CGColorSpace.sRGB)!

let frames = rec.frames
let count = Int((rec.total * Double(fps)).rounded())
var j = 0
var cache: (Int, CVPixelBuffer)? = nil
for k in 0..<count {
  let t = rec.startWall + Double(k) / Double(fps)
  while j + 1 < frames.count && frames[j + 1].t <= t { j += 1 }
  var buffer: CVPixelBuffer
  if let c = cache, c.0 == j { buffer = c.1 } else {
    let src = CGImageSourceCreateWithURL(dir.appendingPathComponent("frames/" + frames[j].file) as CFURL, nil)!
    let cg = CGImageSourceCreateImageAtIndex(src, 0, nil)!
    var img = CIImage(cgImage: cg)
    img = img.transformed(by: CGAffineTransform(scaleX: CGFloat(W) / img.extent.width, y: CGFloat(H) / img.extent.height))
    var pb: CVPixelBuffer?
    CVPixelBufferPoolCreatePixelBuffer(nil, adaptor.pixelBufferPool!, &pb)
    ctx.render(img, to: pb!, bounds: CGRect(x: 0, y: 0, width: W, height: H), colorSpace: cs)
    buffer = pb!; cache = (j, buffer)
  }
  while !input.isReadyForMoreMediaData { Thread.sleep(forTimeInterval: 0.005) }
  adaptor.append(buffer, withPresentationTime: CMTime(value: CMTimeValue(k), timescale: CMTimeScale(fps)))
}
input.markAsFinished()
let sem = DispatchSemaphore(value: 0)
writer.finishWriting { sem.signal() }
sem.wait()
print("wrote \(count) frames, status \(writer.status.rawValue) \(writer.error?.localizedDescription ?? "")")
