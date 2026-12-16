package exact.local.benchlog

import android.util.Log
import exact.android.ExactModule
import exact.android.ExactModuleContext

fun exactModule(context: ExactModuleContext): ExactModule = object : ExactModule(context) {}

/** Benchmark marker: the harness reads "SALDOABENCH <name>" from logcat. */
suspend fun mark(context: ExactModuleContext, name: String): Boolean {
    Log.i("SaldoaBench", "SALDOABENCH $name")
    return true
}
