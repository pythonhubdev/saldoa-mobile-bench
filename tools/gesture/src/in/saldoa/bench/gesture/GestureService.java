package in.saldoa.bench.gesture;

import android.accessibilityservice.AccessibilityService;
import android.accessibilityservice.GestureDescription;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.graphics.Path;
import android.os.Handler;
import android.os.Looper;
import android.util.Log;
import android.view.accessibility.AccessibilityEvent;

/**
 * Runs a gesture script sent by the benchmark host:
 *   adb shell am broadcast -a in.saldoa.bench.gesture.RUN -p in.saldoa.bench.gesture --es script "tap 540 1200;sleep 600;swipe 540 2000 540 900 120"
 * Steps run one after another; each waits for the previous gesture to finish. When the script ends it logs
 * "GESTURE_DONE <id>" (tag SaldoaGesture), which the host waits for.
 */
public class GestureService extends AccessibilityService {
    static final String TAG = "SaldoaGesture";
    private final Handler main = new Handler(Looper.getMainLooper());
    private BroadcastReceiver receiver;

    @Override protected void onServiceConnected() {
        receiver = new BroadcastReceiver() {
            @Override public void onReceive(Context c, Intent i) {
                String script = i.getStringExtra("script");
                String id = i.getStringExtra("id");
                if (script != null) run(script.split(";"), 0, id == null ? "" : id);
            }
        };
        registerReceiver(receiver, new IntentFilter("in.saldoa.bench.gesture.RUN"), Context.RECEIVER_EXPORTED);
        Log.i(TAG, "GESTURE_READY");
    }

    private void run(String[] steps, int k, String id) {
        if (k >= steps.length) { Log.i(TAG, "GESTURE_DONE " + id); return; }
        String[] p = steps[k].trim().split("\\s+");
        Runnable next = () -> run(steps, k + 1, id);
        switch (p[0]) {
            case "sleep": main.postDelayed(next, Long.parseLong(p[1])); return;
            case "tap": stroke(f(p[1]), f(p[2]), f(p[1]), f(p[2]), 40, next); return;
            case "swipe": stroke(f(p[1]), f(p[2]), f(p[3]), f(p[4]), Long.parseLong(p[5]), next); return;
            default: Log.w(TAG, "unknown step " + steps[k]); next.run();
        }
    }

    private void stroke(float x1, float y1, float x2, float y2, long ms, Runnable next) {
        Path path = new Path();
        path.moveTo(x1, y1);
        if (x1 != x2 || y1 != y2) path.lineTo(x2, y2);
        GestureDescription g = new GestureDescription.Builder()
            .addStroke(new GestureDescription.StrokeDescription(path, 0, ms)).build();
        boolean ok = dispatchGesture(g, new GestureResultCallback() {
            @Override public void onCompleted(GestureDescription d) { main.post(next); }
            @Override public void onCancelled(GestureDescription d) { Log.w(TAG, "cancelled"); main.post(next); }
        }, main);
        if (!ok) { Log.w(TAG, "dispatch refused"); main.post(next); }
    }

    private static float f(String s) { return Float.parseFloat(s); }

    @Override public void onAccessibilityEvent(AccessibilityEvent e) {}
    @Override public void onInterrupt() {}
    @Override public void onDestroy() { if (receiver != null) unregisterReceiver(receiver); super.onDestroy(); }
}
