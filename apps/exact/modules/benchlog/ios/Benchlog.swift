import ExactAppModules
import struct ExactModules.CallContext
import os

final class BenchlogModule: ExactModule {
    /// Benchmark marker: the harness reads "SALDOABENCH <name>" from the unified log.
    func mark(context: CallContext, args: LocalBenchlog_MarkArgs) async throws -> Bool {
        os_log("SALDOABENCH %{public}@", args.name)
        return true
    }
}
