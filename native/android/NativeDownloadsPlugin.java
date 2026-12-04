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
    private long lastApkDownloadId = -1L;
    private final BroadcastReceiver apkDownloadReceiver = new BroadcastReceiver() {
        @Override public void onReceive(Context context, Intent intent) {
            if (!DownloadManager.ACTION_DOWNLOAD_COMPLETE.equals(intent.getAction())) return;
            long completedId = intent.getLongExtra(DownloadManager.EXTRA_DOWNLOAD_ID, -1L);
            if (completedId != lastApkDownloadId) return;
            DownloadManager manager = (DownloadManager) context.getSystemService(Context.DOWNLOAD_SERVICE);
            if (manager == null) return;
            Uri apkUri = manager.getUriForDownloadedFile(completedId);
            if (apkUri == null) return;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && !context.getPackageManager().canRequestPackageInstalls()) return;
            Intent install = new Intent(Intent.ACTION_INSTALL_PACKAGE);
            install.setData(apkUri);
            install.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
            context.startActivity(install);
        }
    };

    @Override public void load() {
        super.load();
        IntentFilter filter = new IntentFilter(DownloadManager.ACTION_DOWNLOAD_COMPLETE);
        if (Build.VERSION.SDK_INT >= 33) getContext().registerReceiver(apkDownloadReceiver, filter, Context.RECEIVER_NOT_EXPORTED);
        else getContext().registerReceiver(apkDownloadReceiver, filter);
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

    @PluginMethod
    public void download(PluginCall call) {
        String url = call.getString("url");
        String requestedName = call.getString("fileName", "study-material.pdf");
        if (url == null || url.trim().isEmpty()) {
            call.reject("رابط التنزيل غير موجود");
            return;
        }

        Uri uri = Uri.parse(url);
        if (!"https".equalsIgnoreCase(uri.getScheme()) ||
            !"orhopdlwjosqup05.public.blob.vercel-storage.com".equalsIgnoreCase(uri.getHost())) {
            call.reject("مصدر الملف غير مسموح");
            return;
        }

        if (Build.VERSION.SDK_INT <= Build.VERSION_CODES.P &&
            getPermissionState("storage") != PermissionState.GRANTED) {
            requestPermissionForAlias("storage", call, "storagePermissionCallback");
            return;
        }
        enqueueDownload(call, uri, requestedName);
    }


    @PluginMethod
    public void downloadApk(PluginCall call) {
        String url = call.getString("url");
        String requestedName = call.getString("fileName", "study_ByOrabi-update.apk");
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
        enqueueApkDownload(call, uri, requestedName);
    }

    private void enqueueApkDownload(PluginCall call, Uri uri, String requestedName) {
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
            lastApkDownloadId = downloadId;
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
        enqueueDownload(call, Uri.parse(url), requestedName);
    }

    private void enqueueDownload(PluginCall call, Uri uri, String requestedName) {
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
