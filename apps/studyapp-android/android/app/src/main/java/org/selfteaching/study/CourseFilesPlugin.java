package org.selfteaching.study;

import android.app.Activity;
import android.content.ContentResolver;
import android.content.Intent;
import android.database.Cursor;
import android.net.Uri;
import android.provider.OpenableColumns;
import android.util.Base64;
import androidx.activity.result.ActivityResult;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;

/**
 * Picks files with the system document picker (ACTION_OPEN_DOCUMENT: Google Drive, Downloads,
 * …) and keeps read access to them when the provider allows it (takePersistableUriPermission),
 * so the app can re-read a picked course file later ("Check for course updates").
 *
 *   pick({multiple, persist}) → {files: [{uri, name, data (base64), persisted}]}   (empty on cancel)
 *   read({uri})       → {uri, name, data}                                   (rejects without access)
 */
@CapacitorPlugin(name = "CourseFiles")
public class CourseFilesPlugin extends Plugin {
    private static final int MAX_BYTES = 100 * 1024 * 1024;

    @PluginMethod
    public void pick(PluginCall call) {
        Intent intent = new Intent(Intent.ACTION_OPEN_DOCUMENT);
        intent.addCategory(Intent.CATEGORY_OPENABLE);
        intent.setType("*/*");
        intent.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, call.getBoolean("multiple", true));
        intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION);
        startActivityForResult(call, intent, "picked");
    }

    @ActivityCallback
    private void picked(PluginCall call, ActivityResult result) {
        JSArray files = new JSArray();
        Intent data = result.getData();
        if (result.getResultCode() != Activity.RESULT_OK || data == null) {
            JSObject ret = new JSObject();
            ret.put("files", files);
            call.resolve(ret);
            return;
        }
        boolean persist = Boolean.TRUE.equals(call.getBoolean("persist", false));
        try {
            if (data.getClipData() != null) {
                for (int i = 0; i < data.getClipData().getItemCount(); i++) files.put(describe(data.getClipData().getItemAt(i).getUri(), persist));
            } else if (data.getData() != null) {
                files.put(describe(data.getData(), persist));
            }
        } catch (Exception e) {
            call.reject("Could not read the picked file: " + e.getMessage());
            return;
        }
        JSObject ret = new JSObject();
        ret.put("files", files);
        call.resolve(ret);
    }

    @PluginMethod
    public void read(PluginCall call) {
        String uri = call.getString("uri");
        if (uri == null) {
            call.reject("uri missing");
            return;
        }
        try {
            call.resolve(describe(Uri.parse(uri), false));
        } catch (Exception e) {
            call.reject("Can't read the course file any more: " + e.getMessage());
        }
    }

    private JSObject describe(Uri uri, boolean persist) throws IOException {
        ContentResolver cr = getContext().getContentResolver();
        boolean persisted = false;
        if (persist) {
            try {
                cr.takePersistableUriPermission(uri, Intent.FLAG_GRANT_READ_URI_PERMISSION);
                persisted = true;
            } catch (SecurityException e) {
                persisted = false; // the provider does not offer lasting access
            }
        }
        JSObject o = new JSObject();
        o.put("uri", uri.toString());
        o.put("name", displayName(cr, uri));
        o.put("data", Base64.encodeToString(readAll(cr, uri), Base64.NO_WRAP));
        o.put("persisted", persisted);
        return o;
    }

    private static String displayName(ContentResolver cr, Uri uri) {
        try (Cursor c = cr.query(uri, new String[] { OpenableColumns.DISPLAY_NAME }, null, null, null)) {
            if (c != null && c.moveToFirst()) {
                String n = c.getString(0);
                if (n != null) return n;
            }
        } catch (Exception ignored) {
            // fall back to the last path segment
        }
        String last = uri.getLastPathSegment();
        return last != null ? last : "file";
    }

    private static byte[] readAll(ContentResolver cr, Uri uri) throws IOException {
        try (InputStream in = cr.openInputStream(uri)) {
            if (in == null) throw new IOException("no data");
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            byte[] buf = new byte[1 << 16];
            int n;
            while ((n = in.read(buf)) > 0) {
                out.write(buf, 0, n);
                if (out.size() > MAX_BYTES) throw new IOException("file too large");
            }
            return out.toByteArray();
        }
    }
}
