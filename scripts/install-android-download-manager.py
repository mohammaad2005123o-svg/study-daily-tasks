#!/usr/bin/env python3
"""Install a small Capacitor bridge backed by Android DownloadManager."""
import re
from pathlib import Path

config = Path("capacitor.config.ts").read_text(encoding="utf-8")
match = re.search(r"appId\s*:\s*['\"]([^'\"]+)['\"]", config)
if not match:
    raise SystemExit("Could not read appId from capacitor.config.ts")
package = match.group(1)
package_path = Path("android/app/src/main/java") / Path(*package.split("."))
package_path.mkdir(parents=True, exist_ok=True)

plugin = r'''package __PACKAGE__;

import android.Manifest;
import android.app.DownloadManager;
import android.content.Context;
import android.database.Cursor;
import android.net.Uri;
import android.os.Environment;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;

@CapacitorPlugin(name = "NativeDownloads", permissions = {
    @Permission(alias = "notifications", strings = { Manifest.permission.POST_NOTIFICATIONS }),
    @Permission(alias = "legacyStorage", strings = { Manifest.permission.WRITE_EXTERNAL_STORAGE })
})
public class NativeDownloadsPlugin extends Plugin {
    @PluginMethod
    public void enqueue(PluginCall call) {
        String url = call.getString("url");
        String fileName = call.getString("fileName", "study-material.pdf");
        String title = call.getString("title", fileName);
        if (url == null || !url.trim().toLowerCase().startsWith("https://")) {
            call.reject("A secure HTTPS download URL is required.");
            return;
        }
        fileName = fileName == null ? "study-material.pdf" : fileName.trim();
        fileName = fileName.replaceAll("[\\\\/:*?\"<>|\\\\p{Cntrl}]", "_");
        if (fileName.isEmpty()) fileName = "study-material.pdf";
        if (!fileName.toLowerCase().endsWith(".pdf")) fileName += ".pdf";
        try {
            DownloadManager manager = (DownloadManager) getContext().getSystemService(Context.DOWNLOAD_SERVICE);
            if (manager == null) {
                call.reject("Android DownloadManager is unavailable on this device.");
                return;
            }
            Uri downloadUri = Uri.parse(url.trim());
            if (downloadUri.getHost() == null) {
                call.reject("The PDF download URL is malformed.");
                return;
            }
            DownloadManager.Request request = new DownloadManager.Request(downloadUri);
            request.setTitle(title == null ? fileName : title);
            request.setDescription("Study_By-Orabi • تنزيل مباشر إلى مجلد Downloads");
            request.setMimeType("application/pdf");
            request.setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED);
            request.setDestinationInExternalPublicDir(Environment.DIRECTORY_DOWNLOADS, fileName);
            request.setAllowedNetworkTypes(DownloadManager.Request.NETWORK_WIFI | DownloadManager.Request.NETWORK_MOBILE);
            request.setAllowedOverMetered(true);
            request.setAllowedOverRoaming(false);
            request.addRequestHeader("Accept", "application/pdf,application/octet-stream;q=0.9,*/*;q=0.8");
            request.addRequestHeader("User-Agent", "Study_By-Orabi-Android");
            long id = manager.enqueue(request);
            JSObject result = new JSObject();
            result.put("downloadId", id);
            call.resolve(result);
        } catch (Exception error) {
            call.reject("Could not start Android DownloadManager.", error);
        }
    }

    @PluginMethod
    public void openInBrowser(PluginCall call) {
        String url = call.getString("url");
        if (url == null || !url.trim().toLowerCase().startsWith("https://")) {
            call.reject("A secure HTTPS browser URL is required.");
            return;
        }
        try {
            android.content.Intent intent = new android.content.Intent(
                android.content.Intent.ACTION_VIEW, Uri.parse(url.trim())
            );
            intent.addFlags(android.content.Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(intent);
            call.resolve();
        } catch (Exception error) {
            call.reject("Could not open the PDF in an external browser.", error);
        }
    }

    @PluginMethod
    public void getDownloadStatus(PluginCall call) {
        Long id = call.getLong("downloadId");
        if (id == null || id < 0) {
            call.reject("Invalid download ID.");
            return;
        }
        DownloadManager manager = (DownloadManager) getContext().getSystemService(Context.DOWNLOAD_SERVICE);
        Cursor cursor = null;
        try {
            cursor = manager.query(new DownloadManager.Query().setFilterById(id));
            if (cursor == null || !cursor.moveToFirst()) {
                call.reject("Download record was not found.");
                return;
            }
            int statusCode = cursor.getInt(cursor.getColumnIndexOrThrow(DownloadManager.COLUMN_STATUS));
            long downloaded = cursor.getLong(cursor.getColumnIndexOrThrow(DownloadManager.COLUMN_BYTES_DOWNLOADED_SO_FAR));
            long total = cursor.getLong(cursor.getColumnIndexOrThrow(DownloadManager.COLUMN_TOTAL_SIZE_BYTES));
            int reason = cursor.getInt(cursor.getColumnIndexOrThrow(DownloadManager.COLUMN_REASON));
            String status = "PENDING";
            if (statusCode == DownloadManager.STATUS_RUNNING) status = "RUNNING";
            else if (statusCode == DownloadManager.STATUS_PAUSED) status = "PAUSED";
            else if (statusCode == DownloadManager.STATUS_SUCCESSFUL) status = "SUCCESSFUL";
            else if (statusCode == DownloadManager.STATUS_FAILED) status = "FAILED";
            JSObject result = new JSObject();
            result.put("status", status);
            result.put("bytesDownloaded", downloaded);
            result.put("totalBytes", total);
            result.put("reason", reason);
            call.resolve(result);
        } catch (Exception error) {
            call.reject("Could not read download status.", error);
        } finally {
            if (cursor != null) cursor.close();
        }
    }
}
'''.replace("__PACKAGE__", package)
(package_path / "NativeDownloadsPlugin.java").write_text(plugin, encoding="utf-8")

main = next(Path("android/app/src/main").rglob("MainActivity.java"), None)
if main is None:
    main = next(Path("android/app/src/main").rglob("MainActivity.kt"), None)
if main is None:
    raise SystemExit("Capacitor MainActivity source was not found")
source = main.read_text(encoding="utf-8")
if "NativeDownloadsPlugin.class" not in source:
    if main.suffix == ".java":
        source = re.sub(
            r"(class\s+MainActivity\s+extends\s+BridgeActivity\s*\{)",
            r"\1\n    @Override\n    public void onCreate(android.os.Bundle savedInstanceState) {\n        registerPlugin(NativeDownloadsPlugin.class);\n        super.onCreate(savedInstanceState);\n    }",
            source,
            count=1,
        )
    else:
        source = re.sub(
            r"(class\s+MainActivity\s*:\s*BridgeActivity\s*\(\)\s*\{)",
            r"\1\n    override fun onCreate(savedInstanceState: android.os.Bundle?) {\n        registerPlugin(NativeDownloadsPlugin::class.java)\n        super.onCreate(savedInstanceState)\n    }",
            source,
            count=1,
        )
    if source == main.read_text(encoding="utf-8"):
        raise SystemExit("Could not safely register NativeDownloadsPlugin in MainActivity")
    main.write_text(source, encoding="utf-8")

manifest = Path("android/app/src/main/AndroidManifest.xml")
text = manifest.read_text(encoding="utf-8")
permissions = [
    '    <uses-permission android:name="android.permission.POST_NOTIFICATIONS" />',
    '    <uses-permission android:name="android.permission.WRITE_EXTERNAL_STORAGE" android:maxSdkVersion="28" />',
]
manifest_header = '<manifest xmlns:android="http://schemas.android.com/apk/res/android">'
for permission in permissions:
    permission_name = re.search(r'android:name="([^"]+)"', permission).group(1)
    if permission_name not in text:
        text = text.replace(manifest_header, manifest_header + '\\n' + permission, 1)
manifest.write_text(text, encoding="utf-8")
print("Installed NativeDownloads Capacitor plugin using Android DownloadManager.")
