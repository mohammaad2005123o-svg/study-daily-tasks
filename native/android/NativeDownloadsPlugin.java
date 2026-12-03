package com.study.dailytasks;

import android.Manifest;
import android.app.DownloadManager;
import android.content.Context;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;

import com.getcapacitor.JSObject;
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
                requestedName.replaceAll("[\\\\/:*?\\"<>|\\p{Cntrl}]", "_");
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
                requestedName.replaceAll("[\\\\/:*?\"<>|\\p{Cntrl}]", "_");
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
