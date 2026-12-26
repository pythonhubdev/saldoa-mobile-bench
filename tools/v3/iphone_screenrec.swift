// Records the iPhone's screen over the cable (the screen-capture device macOS offers for a connected iPhone, the one
// QuickTime Player uses) and writes every frame's capture time.
//
//   swiftc -O tools/v3/iphone_screenrec.swift -o tools/v3/iphone_screenrec
//   tools/v3/iphone_screenrec list
//   tools/v3/iphone_screenrec <device name or unique id> <out.mov> <seconds>   (SIGINT/SIGTERM stops it early)
//
// Writes <out.mov> (H.264, the device's own frames, not re-timed) and <out.mov>.frames.csv: one line per frame
// delivered, `pts_s,host_s,dropped` (presentation time from the capture clock, the Mac's host time when the frame
// arrived, and how many frames the capture output reported dropped just before it). The frame intervals are what
// METHODOLOGY-v3-ios.md asks to check before any blank-row number is used.
import AVFoundation
import CoreMediaIO
import Foundation

func allowScreenCaptureDevices() {
    var prop = CMIOObjectPropertyAddress(mSelector: CMIOObjectPropertySelector(kCMIOHardwarePropertyAllowScreenCaptureDevices),
                                         mScope: CMIOObjectPropertyScope(kCMIOObjectPropertyScopeGlobal),
                                         mElement: CMIOObjectPropertyElement(kCMIOObjectPropertyElementMain))
    var allow: UInt32 = 1
    CMIOObjectSetPropertyData(CMIOObjectID(kCMIOObjectSystemObject), &prop, 0, nil, UInt32(MemoryLayout<UInt32>.size), &allow)
}

func screenDevices() -> [AVCaptureDevice] {
    AVCaptureDevice.DiscoverySession(deviceTypes: [.external], mediaType: .muxed, position: .unspecified).devices
        + AVCaptureDevice.DiscoverySession(deviceTypes: [.external], mediaType: .video, position: .unspecified).devices
}

final class Recorder: NSObject, AVCaptureVideoDataOutputSampleBufferDelegate {
    let writer: AVAssetWriter
    var input: AVAssetWriterInput?
    var started = false
    var lines: [String] = []
    var dropped = 0
    init(url: URL) throws { writer = try AVAssetWriter(outputURL: url, fileType: .mov) }

    func captureOutput(_ output: AVCaptureOutput, didOutput sb: CMSampleBuffer, from connection: AVCaptureConnection) {
        let pts = CMSampleBufferGetPresentationTimeStamp(sb)
        if !started {
            guard let fd = CMSampleBufferGetFormatDescription(sb) else { return }
            let dim = CMVideoFormatDescriptionGetDimensions(fd)
            let inp = AVAssetWriterInput(mediaType: .video, outputSettings: [
                AVVideoCodecKey: AVVideoCodecType.h264, AVVideoWidthKey: dim.width, AVVideoHeightKey: dim.height,
                AVVideoCompressionPropertiesKey: [AVVideoAverageBitRateKey: 40_000_000, AVVideoExpectedSourceFrameRateKey: 120,
                                                  AVVideoAllowFrameReorderingKey: false]])
            inp.expectsMediaDataInRealTime = true
            writer.add(inp); input = inp
            writer.startWriting(); writer.startSession(atSourceTime: pts); started = true
            FileHandle.standardError.write("capturing \(dim.width)x\(dim.height)\n".data(using: .utf8)!)
        }
        let host = Double(mach_absolute_time()) * hostScale
        lines.append(String(format: "%.6f,%.6f,%d", pts.seconds, host, dropped)); dropped = 0
        if let inp = input, inp.isReadyForMoreMediaData { inp.append(sb) }
    }

    func captureOutput(_ output: AVCaptureOutput, didDrop sb: CMSampleBuffer, from connection: AVCaptureConnection) { dropped += 1 }
}

let hostScale: Double = { var tb = mach_timebase_info_data_t(); mach_timebase_info(&tb); return Double(tb.numer) / Double(tb.denom) / 1e9 }()

allowScreenCaptureDevices()
let args = CommandLine.arguments
// The device appears a moment after the property is set.
var devs: [AVCaptureDevice] = []
for _ in 0..<20 { devs = screenDevices(); if !devs.isEmpty { break }; Thread.sleep(forTimeInterval: 0.25) }
if args.count < 2 || args[1] == "list" {
    for d in devs { print("\(d.localizedName)\t\(d.uniqueID)\t\(d.modelID)") }
    exit(0)
}
guard args.count == 4, let secs = Double(args[3]) else { print("usage: iphone_screenrec <device> <out.mov> <seconds>"); exit(2) }
guard let dev = devs.first(where: { $0.uniqueID == args[1] || $0.localizedName == args[1] || $0.uniqueID.hasPrefix(args[1]) }) else {
    print("no screen-capture device \(args[1]); found: \(devs.map { $0.localizedName })"); exit(1)
}
let url = URL(fileURLWithPath: args[2]); try? FileManager.default.removeItem(at: url)
let rec = try Recorder(url: url)
let session = AVCaptureSession()
session.beginConfiguration()
session.addInput(try AVCaptureDeviceInput(device: dev))
let out = AVCaptureVideoDataOutput()
out.alwaysDiscardsLateVideoFrames = false
let q = DispatchQueue(label: "rec")
out.setSampleBufferDelegate(rec, queue: q)
session.addOutput(out)
session.commitConfiguration()
session.startRunning()
let t0 = Date()
// SIGINT or SIGTERM ends the recording early and still writes a complete file (the harness stops it after a pass).
var stop = false
signal(SIGINT, SIG_IGN); signal(SIGTERM, SIG_IGN)
let sigs = [SIGINT, SIGTERM].map { DispatchSource.makeSignalSource(signal: $0, queue: .main) }
for s in sigs { s.setEventHandler { stop = true }; s.resume() }
FileHandle.standardError.write("recording \(dev.localizedName) for up to \(secs) s\n".data(using: .utf8)!)
while !stop && Date().timeIntervalSince(t0) < secs { RunLoop.current.run(until: Date().addingTimeInterval(0.05)) }
session.stopRunning()
q.sync {}
let done = DispatchSemaphore(value: 0)
rec.input?.markAsFinished()
rec.writer.finishWriting { done.signal() }
done.wait()
try ("pts_s,host_s,dropped\n" + rec.lines.joined(separator: "\n") + "\n").write(toFile: args[2] + ".frames.csv", atomically: true, encoding: .utf8)
let ts = rec.lines.compactMap { Double($0.split(separator: ",")[0]) }
let iv = zip(ts.dropFirst(), ts).map { ($0 - $1) * 1000 }.sorted()
if !iv.isEmpty {
    print(String(format: "frames %d, interval ms: median %.2f, p95 %.2f, max %.2f", ts.count, iv[iv.count / 2], iv[Int(Double(iv.count) * 0.95)], iv.last!))
}
