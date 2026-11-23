package org.selfteaching.study;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(CourseFilesPlugin.class); // the document picker with lasting read access
        super.onCreate(savedInstanceState);
    }
}
