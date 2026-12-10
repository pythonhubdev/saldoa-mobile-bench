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
