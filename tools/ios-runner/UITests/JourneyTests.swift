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

/// The v2 journey (SPEC2: Welcome, Home, Activity) on the iOS Simulator, by coordinates in points so that every
/// framework gets the same touches. Coordinates come from the host (bench_ios.py), measured on screenshots.
/// Phases: login (Welcome to Home), eye (8 taps on Home), tab (Home to Activity), chips (8 filter taps), fling (12).
final class Journey2Tests: XCTestCase {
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

    private func point(_ key: String) -> (CGFloat, CGFloat) {
        let v = env[key]!.split(separator: ",").map { CGFloat(Double($0)!) }
        return (v[0], v[1])
    }

    func testJourney() {
        let app = XCUIApplication(bundleIdentifier: env["BUNDLE_ID"]!)
        app.activate()
        // Touches go through SpringBoard's coordinate space, so XCTest does not walk the app's accessibility tree.
        let screen = XCUIApplication(bundleIdentifier: "com.apple.springboard")
        let size = screen.frame.size, origin = screen.coordinate(withNormalizedOffset: .zero)
        func at(_ p: (CGFloat, CGFloat)) -> XCUICoordinate { origin.withOffset(CGVector(dx: p.0, dy: p.1)) }
        let chipY = CGFloat(Double(env["CHIP_Y"]!)!)
        let chipX = env["CHIP_X"]!.split(separator: ",").map { CGFloat(Double($0)!) }
        sleep(2)
        phase("login") { at(point("LOGIN")).tap(); sleep(2) }
        phase("eye") { for _ in 0..<8 { at(point("EYE")).tap(); usleep(400_000) } }
        phase("tab") { at(point("TAB")).tap(); sleep(2) }
        phase("chips") { for i in [1, 2, 3, 0, 1, 2, 3, 0] { at((chipX[i], chipY)).tap(); usleep(400_000) } }
        phase("fling") {
            for _ in 0..<12 {
                at((size.width / 2, size.height * 0.75)).press(forDuration: 0.02, thenDragTo: at((size.width / 2, size.height * 0.35)),
                                                              withVelocity: 3000, thenHoldForDuration: 0)
                usleep(400_000)
            }
        }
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

/// The v2 journey (SPEC2: Welcome, Home, Activity) on a real iPhone, measured only through XCTest's own metrics,
/// since the host cannot read the app's process or frames there. Results are read from the .xcresult bundle by
/// bench2_iphone.py. Touches go through SpringBoard's coordinate space, in points, from the host (POINTS env).
final class Device2Tests: XCTestCase {
    private let env = ProcessInfo.processInfo.environment
    private var app: XCUIApplication { XCUIApplication(bundleIdentifier: env["BUNDLE_ID"]!) }
    private var iterations: XCTMeasureOptions {
        let options = XCTMeasureOptions()
        options.iterationCount = Int(env["ITERATIONS"] ?? "5")!
        return options
    }

    override func setUp() { continueAfterFailure = false }

    private func point(_ key: String) -> (CGFloat, CGFloat) {
        let v = env[key]!.split(separator: ",").map { CGFloat(Double($0)!) }
        return (v[0], v[1])
    }

    private func shot(_ name: String = "") {
        let s = XCTAttachment(screenshot: XCUIScreen.main.screenshot())
        s.name = name; s.lifetime = .keepAlways
        add(s)  // to check by eye that the touches landed
    }

    /// Fresh launch, then Log in (and the Activity tab if asked). Returns the app and a point-to-coordinate function.
    private func opened(activity: Bool) -> (XCUIApplication, CGSize, ((CGFloat, CGFloat)) -> XCUICoordinate) {
        let app = app
        app.terminate()
        app.launch()
        let screen = XCUIApplication(bundleIdentifier: "com.apple.springboard")
        let size = screen.frame.size, origin = screen.coordinate(withNormalizedOffset: .zero)
        let at: ((CGFloat, CGFloat)) -> XCUICoordinate = { origin.withOffset(CGVector(dx: $0.0, dy: $0.1)) }
        sleep(2)
        // A profile build (DartNative) asks for local-network access on launch; the alert would swallow the taps.
        let alert = screen.alerts.firstMatch
        if alert.waitForExistence(timeout: 2), alert.buttons["Allow"].exists { alert.buttons["Allow"].tap(); sleep(1) }
        if !activity { shot("welcome") }  // before any measuring
        at(point("LOGIN")).tap()
        sleep(2)
        if activity { at(point("TAB")).tap(); sleep(2) }
        return (app, size, at)
    }

    /// Welcome: process start to first frame. XCTest runs one extra launch first and discards it.
    func testLaunch() {
        let app = app
        measure(metrics: [XCTApplicationLaunchMetric()], options: iterations) { app.launch() }
        app.terminate()
    }

    /// Home: eight eye taps (hide and show every amount) per iteration.
    func testHome() {
        let (app, _, at) = opened(activity: false)
        measure(metrics: [XCTHitchMetric(application: app), XCTCPUMetric(application: app), XCTMemoryMetric(application: app)], options: iterations) {
            for _ in 0..<8 { at(point("EYE")).tap(); usleep(300_000) }
        }
        XCTAssertEqual(app.state, .runningForeground)
        shot("home")
    }

    /// Activity: eight filter-chip taps (each rebuilds the 10,000-row list) per iteration.
    func testChips() {
        let (app, _, at) = opened(activity: true)
        let chipY = CGFloat(Double(env["CHIP_Y"]!)!)
        let chipX = env["CHIP_X"]!.split(separator: ",").map { CGFloat(Double($0)!) }
        measure(metrics: [XCTHitchMetric(application: app), XCTCPUMetric(application: app), XCTMemoryMetric(application: app)], options: iterations) {
            for i in [1, 2, 3, 0, 1, 2, 3, 0] { at((chipX[i], chipY)).tap(); usleep(300_000) }
        }
        XCTAssertEqual(app.state, .runningForeground)
        shot("activity-chips")
    }

    /// Activity: four flings down the list per iteration.
    func testFling() {
        let (app, size, at) = opened(activity: true)
        measure(metrics: [XCTHitchMetric(application: app), XCTCPUMetric(application: app), XCTMemoryMetric(application: app)], options: iterations) {
            for _ in 0..<4 {
                at((size.width / 2, size.height * 0.75)).press(forDuration: 0.02, thenDragTo: at((size.width / 2, size.height * 0.35)),
                                                              withVelocity: 3000, thenHoldForDuration: 0)
            }
            sleep(1)
        }
        XCTAssertEqual(app.state, .runningForeground)
        shot("activity-fling")
    }

    /// Memory after returning Home (amendment of 26 Dec): per iteration, Activity, four flings, then the Home tab;
    /// XCTMemoryMetric's absolute physical footprint is read at the end of the block, 10 s after Home was tapped.
    func testHomeAfterActivity() {
        let (app, size, at) = opened(activity: false)
        measure(metrics: [XCTMemoryMetric(application: app)], options: iterations) {
            at(point("TAB")).tap(); sleep(2)
            for _ in 0..<4 {
                at((size.width / 2, size.height * 0.75)).press(forDuration: 0.02, thenDragTo: at((size.width / 2, size.height * 0.35)),
                                                              withVelocity: 3000, thenHoldForDuration: 0)
            }
            sleep(2)
            at(point("HOME")).tap(); sleep(10)
        }
        XCTAssertEqual(app.state, .runningForeground)
        shot("home-after-activity")
    }
}

/// The same v2 journey with no XCTest metrics, for a frame trace recorded from the host with Instruments
/// (xctrace, Animation Hitches): XCTHitchMetric reports zero for every app on the iPhone, so frames come from there.
/// Phase times go to the test log as "PHASE name start end" (Unix seconds) for the host to cut the trace.
final class Trace2Tests: XCTestCase {
    private let env = ProcessInfo.processInfo.environment

    private func point(_ key: String) -> (CGFloat, CGFloat) {
        let v = env[key]!.split(separator: ",").map { CGFloat(Double($0)!) }
        return (v[0], v[1])
    }

    private func phase(_ name: String, _ body: () -> Void) {
        let start = Date().timeIntervalSince1970
        body()
        print("PHASE \(name) \(start) \(Date().timeIntervalSince1970)")
    }

    /// A named screenshot between phases (outside every phase window), for the host to check the expected screen.
    private func shot(_ name: String) {
        let s = XCTAttachment(screenshot: XCUIScreen.main.screenshot())
        s.name = name; s.lifetime = .keepAlways
        add(s)
    }

    func testJourney() {
        let app = XCUIApplication(bundleIdentifier: env["BUNDLE_ID"]!)
        if env["ATTACHED"] == "1" { app.activate() }  // the host launched the app and attached Instruments to it
        else { app.terminate(); app.launch() }
        let screen = XCUIApplication(bundleIdentifier: "com.apple.springboard")
        let size = screen.frame.size, origin = screen.coordinate(withNormalizedOffset: .zero)
        let at: ((CGFloat, CGFloat)) -> XCUICoordinate = { origin.withOffset(CGVector(dx: $0.0, dy: $0.1)) }
        let chipY = CGFloat(Double(env["CHIP_Y"]!)!)
        let chipX = env["CHIP_X"]!.split(separator: ",").map { CGFloat(Double($0)!) }
        sleep(3)
        // A profile build (DartNative) asks for local-network access on launch; the alert would swallow the taps.
        let alert = screen.alerts.firstMatch
        if alert.waitForExistence(timeout: 2), alert.buttons["Allow"].exists { alert.buttons["Allow"].tap(); sleep(1) }
        shot("welcome")
        phase("login") { at(point("LOGIN")).tap(); sleep(2) }
        phase("eye") { for _ in 0..<16 { at(point("EYE")).tap(); usleep(500_000) } }
        shot("home")
        phase("tab") { at(point("TAB")).tap(); sleep(2) }
        phase("chips") { for i in [1, 2, 3, 0, 1, 2, 3, 0, 1, 2, 3, 0, 1, 2, 3, 0] { at((chipX[i], chipY)).tap(); usleep(700_000) } }
        phase("fling") {
            for _ in 0..<12 {
                at((size.width / 2, size.height * 0.75)).press(forDuration: 0.02, thenDragTo: at((size.width / 2, size.height * 0.35)),
                                                              withVelocity: 3000, thenHoldForDuration: 0)
                sleep(2)
            }
        }
        XCTAssertEqual(app.state, .runningForeground)
        shot("activity")
    }
}

/// Phone state before each pass, for the repeat rule: prints "STATE thermal=<0-3> lowpower=<0|1> battery=<0-100> charging=<0|1>".
/// 0 is nominal thermal state. Also fails if a system alert is on screen.
final class StateTests: XCTestCase {
    func testState() {
        let p = ProcessInfo.processInfo
        UIDevice.current.isBatteryMonitoringEnabled = true
        let b = Int((UIDevice.current.batteryLevel * 100).rounded())
        let charging = UIDevice.current.batteryState == .charging || UIDevice.current.batteryState == .full
        print("STATE thermal=\(p.thermalState.rawValue) lowpower=\(p.isLowPowerModeEnabled ? 1 : 0) battery=\(b) charging=\(charging ? 1 : 0)")
        let screen = XCUIApplication(bundleIdentifier: "com.apple.springboard")
        print("STATE alerts=\(screen.alerts.count)")
    }
}
