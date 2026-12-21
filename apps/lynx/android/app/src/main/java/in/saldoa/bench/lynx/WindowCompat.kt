package `in`.saldoa.bench.lynx

import android.os.Build
import android.view.View
import android.view.Window

/** Edge to edge: the system bars are real and Lynx content keeps clear of them with the insets it is given. */
@Suppress("DEPRECATION")
fun Window.setDecorFitsSystemWindowsCompat() {
    if (Build.VERSION.SDK_INT >= 30) setDecorFitsSystemWindows(false)
    else decorView.systemUiVisibility = View.SYSTEM_UI_FLAG_LAYOUT_STABLE or View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
}
