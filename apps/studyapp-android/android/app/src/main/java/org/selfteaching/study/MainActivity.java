package org.selfteaching.study;

import android.os.Bundle;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(CourseFilesPlugin.class); // the document picker with lasting read access
        super.onCreate(savedInstanceState);
        // Keep the screen on while a lecture plays (app.js calls window.StudyKeepAwake.set via STUDYAPP_KEEP_AWAKE).
        getBridge().getWebView().addJavascriptInterface(new Object() {
            @JavascriptInterface
            public void set(final boolean on) {
                runOnUiThread(() -> {
                    if (on) getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                    else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                });
            }
        }, "StudyKeepAwake");
    }
}
