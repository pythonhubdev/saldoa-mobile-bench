import Foundation
let n = Int(CommandLine.arguments[1])!
let s = String(repeating: "a", count: n)
if #available(iOS 26, *) {
  let u = s.utf8Span
  print("count", n, "span", u.count, "ascii", u.isKnownASCII)
  u.span.withUnsafeBufferPointer { print("first", $0.first ?? 0) }
}
