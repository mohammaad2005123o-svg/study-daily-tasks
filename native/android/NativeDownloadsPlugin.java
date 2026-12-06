package com.study.dailytasks;

import android.Manifest;
import android.app.DownloadManager;
import android.content.Context;
import android.content.BroadcastReceiver;
import android.content.Intent;
import android.content.IntentFilter;
import android.provider.Settings;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import android.content.SharedPreferences;
import java.io.InputStream;
import java.security.MessageDigest;
import java.util.Locale;

import com.getcapacitor.JSObject;
import androidx.activity.result.ActivityResult;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;

@CapacitorPlugin(
    name = "NativeDownloads",
    permissions = {
        @Permission(alias = "storage", strings = { Manifest.permission.WRITE_EXTERNAL_STORAGE })
    }
)
public class NativeDownloadsPlugin extends Plugin {
    private static final String APK_PREFS = "study_apk_update";
    private static final String APK_DOWNLOAD_ID = "download_id";
    private static final String APK_SHA256 = "sha256";
    private final BroadcastReceiver apkDownloadReceiver = new BroadcastReceiver() {
        @Override public void onReceive(Context context, Intent intent) {
            if (!DownloadManager.ACTION_DOWNLOAD_COMPLETE.equals(intent.getAction())) return;
            long completedId = intent.getLongExtra(DownloadManager.EXTRA_DOWNLOAD_ID, -1L);
            SharedPreferences prefs = context.getSharedPreferences(APK_PREFS, Context.MODE_PRIVATE);
            long expectedId = prefs.getLong(APK_DOWNLOAD_ID, -1L);
            String expectedSha256 = prefs.getString(APK_SHA256, "");
            if (completedId != expectedId || expectedSha256.isEmpty()) return;
            DownloadManager manager = (DownloadManager) context.getSystemService(Context.DOWNLOAD_SERVICE);
            if (manager == null) return;
            Uri apkUri = manager.getUriForDownloadedFile(completedId);
            if (apkUri == null || !matchesSha256(context, apkUri, expectedSha256)) {
                manager.remove(completedId);
                prefs.edit().remove(APK_DOWNLOAD_ID).remove(APK_SHA256).apply();
                return;
            }
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && !context.getPackageManager().canRequestPackageInstalls()) return;
            Intent install = new Intent(Intent.ACTION_INSTALL_PACKAGE);
            install.setData(apkUri);
            install.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
            context.startActivity(install);
            prefs.edit().remove(APK_DOWNLOAD_ID).remove(APK_SHA256).apply();
        }
    };

    @Override public void load() {
        super.load();
        IntentFilter filter = new IntentFilter(DownloadManager.ACTION_DOWNLOAD_COMPLETE);
        if (Build.VERSION.SDK_INT >= 33) getContext().registerReceiver(apkDownloadReceiver, filter, Context.RECEIVER_NOT_EXPORTED);
        else getContext().registerReceiver(apkDownloadReceiver, filter);
        recoverPendingApkInstall(getContext());
    }

    private static void recoverPendingApkInstall(Context context) {
        SharedPreferences prefs = context.getSharedPreferences(APK_PREFS, Context.MODE_PRIVATE);
        long id = prefs.getLong(APK_DOWNLOAD_ID, -1L);
        String expected = prefs.getString(APK_SHA256, "");
        if (id < 0 || !expected.matches("^[a-fA-F0-9]{64}$")) return;
        DownloadManager manager = (DownloadManager) context.getSystemService(Context.DOWNLOAD_SERVICE);
        if (manager == null) return;
        try (android.database.Cursor cursor = manager.query(new DownloadManager.Query().setFilterById(id))) {
            if (cursor == null || !cursor.moveToFirst()) return;
            int statusColumn = cursor.getColumnIndex(DownloadManager.COLUMN_STATUS);
            if (statusColumn < 0 || cursor.getInt(statusColumn) != DownloadManager.STATUS_SUCCESSFUL) return;
            Uri apkUri = manager.getUriForDownloadedFile(id);
            if (apkUri == null || !matchesSha256(context, apkUri, expected)) {
                manager.remove(id);
                prefs.edit().remove(APK_DOWNLOAD_ID).remove(APK_SHA256).apply();
                return;
            }
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && !context.getPackageManager().canRequestPackageInstalls()) return;
            Intent install = new Intent(Intent.ACTION_INSTALL_PACKAGE);
            install.setData(apkUri);
            install.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
            context.startActivity(install);
            prefs.edit().remove(APK_DOWNLOAD_ID).remove(APK_SHA256).apply();
        } catch (Exception error) {
            android.util.Log.e("NativeDownloads", "Could not recover completed APK install", error);
        }
    }

    public static class ApkInstallReceiver extends BroadcastReceiver {
        @Override public void onReceive(Context context, Intent intent) {
            if (!DownloadManager.ACTION_DOWNLOAD_COMPLETE.equals(intent.getAction())) return;
            long id = intent.getLongExtra(DownloadManager.EXTRA_DOWNLOAD_ID, -1L);
            long expectedId = context.getSharedPreferences(APK_PREFS, Context.MODE_PRIVATE).getLong(APK_DOWNLOAD_ID, -1L);
            if (id == expectedId) recoverPendingApkInstall(context);
        }
    }

    @PluginMethod
    public void resumePendingApkInstall(PluginCall call) {
        recoverPendingApkInstall(getContext());
        call.resolve();
    }

    @PluginMethod
    public void canInstallPackages(PluginCall call) {
        boolean allowed = Build.VERSION.SDK_INT < Build.VERSION_CODES.O || getContext().getPackageManager().canRequestPackageInstalls();
        JSObject result = new JSObject();
        result.put("allowed", allowed);
        call.resolve(result);
    }

    @PluginMethod
    public void openInstallPermissionSettings(PluginCall call) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O || getContext().getPackageManager().canRequestPackageInstalls()) {
            JSObject result = new JSObject();
            result.put("allowed", true);
            call.resolve(result);
            return;
        }
        try {
            Intent settings = new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + getContext().getPackageName()));
            startActivityForResult(call, settings, "installPermissionResult");
        } catch (Exception error) {
            call.reject("تعذّر فتح إعداد السماح بتثبيت التطبيقات", error);
        }
    }

    @ActivityCallback
    private void installPermissionResult(PluginCall call, ActivityResult result) {
        boolean allowed = Build.VERSION.SDK_INT < Build.VERSION_CODES.O || getContext().getPackageManager().canRequestPackageInstalls();
        JSObject response = new JSObject();
        response.put("allowed", allowed);
        call.resolve(response);
    }

    private static boolean isAllowedMaterialsUrl(Uri uri) {
        String host = uri.getHost() == null ? "" : uri.getHost().toLowerCase(Locale.US);
        boolean allowedHost = "stady-by-orabi-0-1.vercel.app".equals(host) ||
            host.matches("stady-by-orabi-0-1-[a-z0-9-]+\\.vercel\\.app");
        return "https".equalsIgnoreCase(uri.getScheme()) &&
            allowedHost &&
            "/api/materials-drive".equals(uri.getPath());
    }

    private static boolean isValidMaterialsAuthorization(String authorization) {
        return authorization != null &&
            authorization.matches("^Bearer [A-Za-z0-9._-]{100,8192}$");
    }

    @PluginMethod
    public void download(PluginCall call) {
        String url = call.getString("url");
        String requestedName = call.getString("fileName", "study-material.pdf");
        String authorization = call.getString("authorization");
        if (url == null || url.trim().isEmpty()) {
            call.reject("رابط التنزيل غير موجود");
            return;
        }

        Uri uri = Uri.parse(url);
        if (!isAllowedMaterialsUrl(uri)) {
            call.reject("مصدر الملف غير مسموح");
            return;
        }
        if (!isValidMaterialsAuthorization(authorization)) {
            call.reject("جلسة تسجيل الدخول غير صالحة؛ أعد المحاولة");
            return;
        }

        if (Build.VERSION.SDK_INT <= Build.VERSION_CODES.P &&
            getPermissionState("storage") != PermissionState.GRANTED) {
            requestPermissionForAlias("storage", call, "storagePermissionCallback");
            return;
        }
        enqueueDownload(call, uri, requestedName, authorization);
    }


    private static boolean matchesSha256(Context context, Uri uri, String expected) {
        try (InputStream input = context.getContentResolver().openInputStream(uri)) {
            if (input == null) return false;
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            byte[] buffer = new byte[65536];
            int count;
            while ((count = input.read(buffer)) != -1) digest.update(buffer, 0, count);
            StringBuilder actual = new StringBuilder();
            for (byte value : digest.digest()) actual.append(String.format(Locale.US, "%02x", value & 0xff));
            return actual.toString().equalsIgnoreCase(expected);
        } catch (Exception error) {
            android.util.Log.e("NativeDownloads", "APK checksum verification failed", error);
            return false;
        }
    }

    @PluginMethod
    public void downloadApk(PluginCall call) {
        String url = call.getString("url");
        String expectedSha256 = call.getString("sha256", "").toLowerCase(Locale.US);
        String requestedName = call.getString("fileName", "study_ByOrabi-update.apk");
        if (!expectedSha256.matches("^[a-f0-9]{64}$")) {
            call.reject("بصمة التحديث غير صالحة؛ تم إيقاف التنزيل");
            return;
        }
        if (url == null || url.trim().isEmpty()) {
            call.reject("رابط تحديث التطبيق غير موجود");
            return;
        }
        Uri uri = Uri.parse(url);
        String host = uri.getHost() == null ? "" : uri.getHost().toLowerCase();
        if (!"https".equalsIgnoreCase(uri.getScheme()) ||
            !"github.com".equals(host) ||
            uri.getPath() == null ||
            !uri.getPath().contains("/releases/download/")) {
            call.reject("مصدر تحديث APK غير موثوق");
            return;
        }
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && !getContext().getPackageManager().canRequestPackageInstalls()) {
            call.reject("يلزم أولاً السماح لهذا التطبيق بتثبيت التحديثات من إعدادات Android");
            return;
        }
        enqueueApkDownload(call, uri, requestedName, expectedSha256);
    }

    private void enqueueApkDownload(PluginCall call, Uri uri, String requestedName, String expectedSha256) {
        try {
            DownloadManager manager = (DownloadManager) getContext().getSystemService(Context.DOWNLOAD_SERVICE);
            if (manager == null) {
                call.reject("مدير التنزيلات غير متاح على هذا الجهاز");
                return;
            }
            String safeName = requestedName == null ? "study_ByOrabi-update.apk" :
                requestedName.replaceAll("[^A-Za-z0-9._-]", "_");
            if (!safeName.toLowerCase().endsWith(".apk")) safeName += ".apk";
            DownloadManager.Request request = new DownloadManager.Request(uri);
            request.setTitle("تحديث study_ByOrabi");
            request.setDescription("اكتمل التنزيل؟ اضغط الإشعار لفتح مُثبّت Android");
            request.setMimeType("application/vnd.android.package-archive");
            request.setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED);
            request.setAllowedOverMetered(true);
            request.setAllowedOverRoaming(false);
            request.setDestinationInExternalPublicDir(
                Environment.DIRECTORY_DOWNLOADS,
                "Study_ByOrabi/" + safeName
            );
            long downloadId = manager.enqueue(request);
            getContext().getSharedPreferences(APK_PREFS, Context.MODE_PRIVATE).edit()
                .putLong(APK_DOWNLOAD_ID, downloadId)
                .putString(APK_SHA256, expectedSha256)
                .apply();
            JSObject result = new JSObject();
            result.put("downloadId", downloadId);
            result.put("fileName", safeName);
            result.put("directory", "Downloads/Study_ByOrabi");
            result.put("installer", "Android DownloadManager notification");
            call.resolve(result);
        } catch (Exception error) {
            call.reject("تعذّر بدء تنزيل تحديث التطبيق", error);
        }
    }

    @PermissionCallback
    private void storagePermissionCallback(PluginCall call) {
        if (getPermissionState("storage") != PermissionState.GRANTED) {
            call.reject("يلزم السماح بالوصول إلى التنزيلات على إصدارات Android القديمة");
            return;
        }
        String url = call.getString("url");
        String requestedName = call.getString("fileName", "study-material.pdf");
        String authorization = call.getString("authorization");
        Uri uri = Uri.parse(url);
        if (!isAllowedMaterialsUrl(uri) || !isValidMaterialsAuthorization(authorization)) {
            call.reject("تعذّر التحقق من مصدر الملف أو جلسة الدخول");
            return;
        }
        enqueueDownload(call, uri, requestedName, authorization);
    }

    private void enqueueDownload(PluginCall call, Uri uri, String requestedName, String authorization) {
        try {
            DownloadManager manager = (DownloadManager) getContext().getSystemService(Context.DOWNLOAD_SERVICE);
            if (manager == null) {
                call.reject("مدير التنزيلات غير متاح على هذا الجهاز");
                return;
            }

            String safeName = requestedName == null ? "study-material.pdf" :
                requestedName.replaceAll("[\\\\/:*?\\\"<>|\\p{Cntrl}]", "_");
            if (safeName.trim().isEmpty()) safeName = "study-material.pdf";
            if (!safeName.toLowerCase().endsWith(".pdf")) safeName += ".pdf";

            DownloadManager.Request request = new DownloadManager.Request(uri);
            request.addRequestHeader("Authorization", authorization);
            request.setTitle(safeName);
            request.setDescription("تنزيل ملف دراسي بواسطة study_ByOrabi");
            request.setMimeType("application/pdf");
            request.setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED);
            request.setAllowedOverMetered(true);
            request.setAllowedOverRoaming(true);
            request.setDestinationInExternalPublicDir(
                Environment.DIRECTORY_DOWNLOADS,
                "Study_ByOrabi/" + safeName
            );

            long downloadId = manager.enqueue(request);
            JSObject result = new JSObject();
            result.put("downloadId", downloadId);
            result.put("fileName", safeName);
            result.put("directory", "Downloads/Study_ByOrabi");
            call.resolve(result);
        } catch (Exception error) {
            call.reject("تعذّر إرسال الملف إلى مدير التنزيلات", error);
        }
    }
}
