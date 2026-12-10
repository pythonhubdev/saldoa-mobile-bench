import XCTest

/// The Saldoa journey on the iOS Simulator, by coordinates so that every framework gets the same touches.
/// Phase times go to the host file named by TEST_RUNNER_PHASES; the host samples the app's CPU and memory.
final class JourneyTests: XCTestCase {
    private let env = ProcessInfo.processInfo.environment

    private func phase(_ name: String, _ body: () -> Void) {
        let start = Date().timeIntervalSince1970
        body()
        let line = "\(name) \(start) \(Date().timeIntervalSince1970)\n"
        let file = FileHandle(forWritingAtPath: env["PHASES"]!)!
        file.seekToEndOfFile()
        file.write(line.data(using: .utf8)!)
        file.closeFile()
    }

    func testJourney() {
        let app = XCUIApplication(bundleIdentifier: env["BUNDLE_ID"]!)
        app.activate()
        let window = app.windows.firstMatch
        XCTAssertTrue(window.waitForExistence(timeout: 20))
        let size = window.frame.size, origin = window.coordinate(withNormalizedOffset: .zero)
        func at(_ x: CGFloat, _ y: CGFloat) -> XCUICoordinate { origin.withOffset(CGVector(dx: x, dy: y)) }
        func cell(_ i: Int) -> CGFloat { 20 + (size.width - 40) * (CGFloat(i) + 0.5) / 4 }
        // Heights are shared by all the apps (checked by eye): range cells, filter cells, tab bar.
        let rangeY = CGFloat(Double(env["RANGE_Y"]!)!), filterY = CGFloat(Double(env["FILTER_Y"]!)!)
        sleep(2)
        phase("range") { for i in 0..<8 { at(cell((i + 1) % 4), rangeY).tap(); usleep(300_000) } }
        phase("open") { at(size.width * 0.75, size.height - 62).tap(); sleep(2) }
        phase("scroll") {
            for _ in 0..<12 {
                at(size.width / 2, size.height * 0.75).press(forDuration: 0.02, thenDragTo: at(size.width / 2, size.height * 0.3), withVelocity: 3000, thenHoldForDuration: 0)
                usleep(400_000)
            }
        }
        sleep(1)
        phase("filter") { for i in [1, 2, 3, 0, 1, 2, 3, 0] { at(cell(i), filterY).tap(); usleep(400_000) } }
        XCTAssertEqual(app.state, .runningForeground)
    }
}

/// Measurements on a real iPhone, where the process can be read only through XCTest's own metrics.
/// Results are read from the .xcresult bundle by bench_iphone.py.
final class DeviceTests: XCTestCase {
    private let env = ProcessInfo.processInfo.environment
    private var app: XCUIApplication { XCUIApplication(bundleIdentifier: env["BUNDLE_ID"]!) }
    private var iterations: XCTMeasureOptions {
        let options = XCTMeasureOptions()
        options.iterationCount = Int(env["ITERATIONS"] ?? "5")!
        return options
    }

    override func setUp() { continueAfterFailure = false }

    /// Process start to first frame. XCTest runs one extra launch first and discards it.
    func testLaunch() {
        let app = app
        measure(metrics: [XCTApplicationLaunchMetric()], options: iterations) { app.launch() }
        app.terminate()
    }

    private func opened() -> (XCUIApplication, CGSize, (CGFloat, CGFloat) -> XCUICoordinate) {
        let app = app
        app.terminate()
        app.launch()
        // Touches go through SpringBoard's coordinate space. Asking the app for a coordinate makes XCTest walk its
        // accessibility tree on every touch, which would be counted as the app's own CPU.
        let screen = XCUIApplication(bundleIdentifier: "com.apple.springboard")
        let size = screen.frame.size, origin = screen.coordinate(withNormalizedOffset: .zero)
        sleep(3)
        return (app, size, { origin.withOffset(CGVector(dx: $0, dy: $1)) })
    }

    /// Eight range taps: each changes the chart's 48 bars.
    func testTaps() {
        let (app, size, at) = opened()
        let y = CGFloat(Double(env["RANGE_Y"]!)!)
        measure(metrics: [XCTCPUMetric(application: app), XCTMemoryMetric(application: app)], options: iterations) {
            for i in 0..<8 { at(20 + (size.width - 40) * (CGFloat((i + 1) % 4) + 0.5) / 4, y).tap() }
        }
        XCTAssertEqual(app.state, .runningForeground)
        let shot = XCTAttachment(screenshot: XCUIScreen.main.screenshot())
        shot.lifetime = .keepAlways
        add(shot)  // to check by eye that the touches landed
    }

    /// Four flings down the 10,000-row list in each iteration.
    func testScroll() {
        let (app, size, at) = opened()
        at(size.width * 0.75, size.height - 62).tap()
        sleep(2)
        measure(metrics: [XCTHitchMetric(application: app), XCTCPUMetric(application: app), XCTMemoryMetric(application: app)], options: iterations) {
            for _ in 0..<4 {
                at(size.width / 2, size.height * 0.75).press(forDuration: 0.02, thenDragTo: at(size.width / 2, size.height * 0.3), withVelocity: 3000, thenHoldForDuration: 0)
            }
        }
        XCTAssertEqual(app.state, .runningForeground)
        let shot = XCTAttachment(screenshot: XCUIScreen.main.screenshot())
        shot.lifetime = .keepAlways
        add(shot)  // to check by eye that the touches landed
    }
}
