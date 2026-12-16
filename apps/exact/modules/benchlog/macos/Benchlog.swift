import ExactAppModules
import struct ExactModules.CallContext

final class BenchlogModule: ExactModule {
    func mark(context: CallContext, args: LocalBenchlog_MarkArgs) async throws -> Bool {
        true
    }
}
