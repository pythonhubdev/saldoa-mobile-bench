package in.saldoa.bench.keepawake;

import android.app.Activity;
import android.os.Bundle;
import android.view.WindowManager;

public class Main extends Activity {
    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
    }
}
