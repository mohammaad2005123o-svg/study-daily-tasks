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

        Uri uri = parseTrustedMaterialUri(url);
        if (uri == null) {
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

    @PermissionCallback
    private void storagePermissionCallback(PluginCall call) {
        if (getPermissionState("storage") != PermissionState.GRANTED) {
            call.reject("يلزم السماح بالوصول إلى التنزيلات على إصدارات Android القديمة");
            return;
        }
        String url = call.getString("url");
        Uri uri = parseTrustedMaterialUri(url);
        if (uri == null) {
            call.reject("مصدر الملف غير مسموح");
            return;
        }
        String requestedName = call.getString("fileName", "study-material.pdf");
        enqueueDownload(call, uri, requestedName);
    }

    private Uri parseTrustedMaterialUri(String value) {
        if (value == null || value.trim().isEmpty()) return null;
        try {
            Uri uri = Uri.parse(value);
            String scheme = uri.getScheme();
            String host = uri.getHost();
            int port = uri.getPort();
            if (!"https".equalsIgnoreCase(scheme) ||
                !"orhopdlwjosqup05.public.blob.vercel-storage.com".equalsIgnoreCase(host) ||
                uri.getUserInfo() != null ||
                (port != -1 && port != 443)) {
                return null;
            }
            return uri;
        } catch (RuntimeException error) {
            return null;
        }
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
