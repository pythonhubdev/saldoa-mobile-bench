package `in`.saldoa.bench.lynx

import android.app.Application
import android.graphics.Typeface
import com.lynx.service.log.LynxLogService
import com.lynx.tasm.LynxEnv
import com.lynx.tasm.behavior.shadow.text.TypefaceCache
import com.lynx.tasm.service.LynxServiceCenter

/**
 * Lynx host setup, as https://lynxjs.org/guide/start/integrate-with-existing-apps (Android) describes:
 * services, then LynxEnv, in Application#onCreate. Only the log service is registered: the app loads no
 * images and makes no network requests, so the image (Fresco) and HTTP (OkHttp) services are left out.
 */
class BenchApp : Application() {
    override fun onCreate() {
        super.onCreate()
        LynxServiceCenter.inst().registerService(LynxLogService)
        registerFonts()
        LynxEnv.inst().init(this, null, null, null)
    }

    /**
     * SPEC2 fonts, bundled in assets/fonts. Each static instance is its own font-family name (Lynx's font-family
     * is a name -> typeface mapping and its docs advise against combining it with font-weight). Registered with
     * Lynx's host-side TypefaceCache through a lazy provider: a face is read from the APK the first time text asks
     * for it, synchronously during layout, so the first frame already uses the real fonts (no @font-face fetch).
     */
    private fun registerFonts() {
        val files = mapOf(
            "Geist-Regular" to "Geist-Regular.ttf",
            "Geist-Medium" to "Geist-Medium.ttf",
            "Geist-SemiBold" to "Geist-SemiBold.ttf",
            "GeistMono-Regular" to "GeistMono-Regular.ttf",
            "GeistMono-Medium" to "GeistMono-Medium.ttf",
            "GeistMono-SemiBold" to "GeistMono-SemiBold.ttf",
            "SourceSerif4Display-Regular" to "SourceSerif4Display-Regular.ttf",
            "SourceSerif4Display-It" to "SourceSerif4Display-It.ttf",
            "SaldoaIcons" to "SaldoaIcons.ttf",
        )
        val loaded = HashMap<String, Typeface>()
        val assets = assets
        TypefaceCache.addLazyProvider { family, _ ->
            val file = files[family] ?: return@addLazyProvider null
            synchronized(loaded) { loaded.getOrPut(family) { Typeface.createFromAsset(assets, "fonts/$file") } }
        }
    }
}
