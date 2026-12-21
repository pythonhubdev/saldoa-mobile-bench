package `in`.saldoa.bench.lynx

import android.app.Activity
import android.os.Build
import android.os.Bundle
import android.util.Log
import android.view.WindowInsets
import com.lynx.tasm.LynxLoadMeta
import com.lynx.tasm.LynxView
import com.lynx.tasm.LynxViewBuilder
import com.lynx.tasm.LynxViewClientV2
import com.lynx.tasm.TemplateData
import com.lynx.tasm.behavior.Behavior
import com.lynx.tasm.behavior.LynxContext
import com.lynx.tasm.behavior.shadow.ShadowNode
import com.lynx.tasm.behavior.ui.LynxUI
import com.lynx.tasm.performance.performanceobserver.PerformanceEntry
import com.lynx.tasm.performance.performanceobserver.PipelineEntry
import com.lynx.xelement.input.LynxUIInput
import com.lynx.xelement.input.LynxUIInputShadowNode

class MainActivity : Activity() {
    private lateinit var lynxView: LynxView

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        window.setDecorFitsSystemWindowsCompat()

        val builder = LynxViewBuilder()
        // XElement, only what the screens use: <svg> (sparkline) and <input> (Activity search).
        builder.addBehaviors(com.lynx.xelement.svg.BehaviorGenerator.getBehaviors())
        builder.addBehavior(object : Behavior("input", false, false, false) {
            override fun createUI(context: LynxContext): LynxUI<*> = LynxUIInput(context)
            override fun createShadowNode(): ShadowNode = LynxUIInputShadowNode()
        })
        lynxView = builder.build(this)
        lynxView.addLynxViewClientV2(Markers)
        setContentView(lynxView)

        // Instant first-frame rendering (https://lynxjs.org/guide/interaction/ifr): the bundle is read from the APK
        // synchronously and handed over as bytes, and the page needs no async data, so the main thread renders
        // Welcome inside this call, before the activity's first frame.
        val bytes = assets.open("main.lynx.bundle").use { it.readBytes() }
        val meta = LynxLoadMeta.Builder().apply {
            setUrl("main.lynx.bundle")
            setBinaryData(bytes)
            setGlobalProps(TemplateData.fromMap(insetsDp()))
        }.build()
        lynxView.loadTemplate(meta)
    }

    /**
     * Safe-area insets in Lynx px (= dp), known before the first frame: on API 30+ the window's current metrics
     * carry the real system-bar insets synchronously in onCreate (no wait for the first insets dispatch, which
     * would cost IFR its synchronous first frame). Older releases fall back to the system bar dimensions.
     */
    private fun insetsDp(): Map<String, Any> {
        val r = resources
        val d = r.displayMetrics.density
        val top: Float
        val bottom: Float
        var w = r.displayMetrics.widthPixels / d
        var h = r.displayMetrics.heightPixels / d
        if (Build.VERSION.SDK_INT >= 30) {
            val insets = windowManager.currentWindowMetrics.windowInsets
                .getInsets(WindowInsets.Type.systemBars() or WindowInsets.Type.displayCutout())
            top = insets.top / d
            bottom = insets.bottom / d
            val bounds = windowManager.currentWindowMetrics.bounds
            w = bounds.width() / d
            h = bounds.height() / d
        } else {
            fun dim(name: String): Float {
                val id = r.getIdentifier(name, "dimen", "android")
                return if (id > 0) r.getDimensionPixelSize(id) / d else 0f
            }
            top = dim("status_bar_height")
            bottom = dim("navigation_bar_height")
        }
        return mapOf(
            "safeTop" to top.toDouble(),
            "safeBottom" to bottom.toDouble(),
            "screenHeight" to h.toDouble(),
            "screenWidth" to w.toDouble(),
        )
    }

    override fun onDestroy() {
        lynxView.destroy()
        super.onDestroy()
    }

    /**
     * SPEC2 markers. Each screen's root carries `__lynx_timing_flag` (welcome_ready / home_ready / activity_ready).
     * Lynx emits a PipelineEntry for a flagged pipeline once it has finished and the screen was painted
     * (https://lynxjs.org/guide/performance/monitor-performance/timing-flag), and delivers it here. A flag fires
     * once only, so each marker is logged exactly once. The entry's paintEnd is the host's drawEnd (the end of the
     * View draw pass that shows the flagged content); on the Mi 11X Pro the callback logs 0.3-2 ms after it.
     */
    private object Markers : LynxViewClientV2() {
        private val seen = HashSet<String>()
        override fun onPerformanceEvent(entry: PerformanceEntry) {
            if (entry !is PipelineEntry) return
            val id = entry.identifier ?: return
            if (!id.endsWith("_ready")) return
            synchronized(seen) { if (!seen.add(id)) return }
            Log.i("SaldoaBench", "SALDOABENCH $id")
        }
    }
}
