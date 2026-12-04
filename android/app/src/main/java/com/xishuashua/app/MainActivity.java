// Copyright (C) 2026 TURNSO. SPDX-License-Identifier: GPL-3.0-only
package com.xishuashua.app;

import android.app.Activity;
import android.app.DownloadManager;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.os.Environment;
import android.view.Window;
import android.webkit.CookieManager;
import android.webkit.DownloadListener;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import androidx.annotation.Nullable;
import androidx.webkit.WebViewAssetLoader;
import androidx.webkit.WebViewCompat;
import androidx.webkit.WebViewFeature;
import org.json.JSONObject;
import java.net.URL;
import java.net.HttpURLConnection;
import java.io.InputStream;
import java.io.ByteArrayOutputStream;
import java.nio.charset.StandardCharsets;
import java.util.Collections;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

public final class MainActivity extends Activity {
    private static final int FILE_CHOOSER = 42;
    private WebView webView;
    private ValueCallback<Uri[]> fileCallback;
    private final ExecutorService aiExecutor = Executors.newFixedThreadPool(2);

    @Override public void onCreate(@Nullable Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        Window window = getWindow();
        window.setStatusBarColor(0xFFFFFFFF);
        window.setNavigationBarColor(0xFFF5F7FC);
        window.getDecorView().setSystemUiVisibility(0x2000 | 0x10);

        webView = new WebView(this);
        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setDatabaseEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setBuiltInZoomControls(false);
        settings.setDisplayZoomControls(false);
        settings.setUserAgentString(settings.getUserAgentString() + " XishuashuaAndroid/1.2.0");
        CookieManager.getInstance().setAcceptCookie(true);

        final WebViewAssetLoader loader = new WebViewAssetLoader.Builder()
                .addPathHandler("/assets/", new WebViewAssetLoader.AssetsPathHandler(this))
                .build();
        webView.setWebViewClient(new WebViewClient() {
            @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                WebResourceResponse response = loader.shouldInterceptRequest(request.getUrl());
                if (response != null && request.getUrl().getPath() != null && request.getUrl().getPath().endsWith(".mjs")) {
                    response.setMimeType("text/javascript");
                }
                return response;
            }
            @Override public WebResourceResponse shouldInterceptRequest(WebView view, String url) {
                WebResourceResponse response = loader.shouldInterceptRequest(Uri.parse(url));
                if (response != null && Uri.parse(url).getPath() != null && Uri.parse(url).getPath().endsWith(".mjs")) {
                    response.setMimeType("text/javascript");
                }
                return response;
            }
        });
        webView.setWebChromeClient(new WebChromeClient() {
            @Override public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback, FileChooserParams params) {
                if (fileCallback != null) fileCallback.onReceiveValue(null);
                fileCallback = callback;
                Intent intent = new Intent(Intent.ACTION_OPEN_DOCUMENT);
                intent.addCategory(Intent.CATEGORY_OPENABLE);
                intent.setType("*/*");
                try { startActivityForResult(intent, FILE_CHOOSER); return true; }
                catch (ActivityNotFoundException error) { fileCallback = null; callback.onReceiveValue(null); return false; }
            }
        });
        // Restrict native AI messages to our bundled main document. Native HTTPS
        // avoids provider CORS restrictions while preserving per-user API keys.
        if (WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER)) {
            WebViewCompat.addWebMessageListener(webView, "XssAi",
                Collections.singleton("https://appassets.androidplatform.net"),
                (view, message, origin, isMainFrame, reply) -> {
                    if (!isMainFrame) return;
                    final String data = message.getData();
                    aiExecutor.execute(() -> {
                        String output = nativeAiRequest(data);
                        runOnUiThread(() -> { if (!isFinishing() && !isDestroyed()) reply.postMessage(output); });
                    });
                });
        }
        webView.setDownloadListener((url, userAgent, contentDisposition, mimeType, contentLength) -> {
            DownloadManager.Request request = new DownloadManager.Request(Uri.parse(url));
            request.setMimeType(mimeType);
            request.addRequestHeader("User-Agent", userAgent);
            request.setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED);
            request.setDestinationInExternalPublicDir(Environment.DIRECTORY_DOWNLOADS, "习刷刷-学习备份.json");
            ((DownloadManager) getSystemService(DOWNLOAD_SERVICE)).enqueue(request);
        });
        setContentView(webView);
        webView.loadUrl("https://appassets.androidplatform.net/assets/index.html");
    }

    private String nativeAiRequest(String raw) {
        JSONObject result = new JSONObject();
        HttpURLConnection connection = null;
        try {
            if (raw == null || raw.length() > 600000) throw new Exception("AI 请求内容过大。");
            JSONObject data = new JSONObject(raw);
            result.put("id", data.getString("id"));
            URL url = new URL(data.getString("url"));
            if (!"https".equals(url.getProtocol()) || url.getUserInfo() != null) throw new Exception("API 地址需要使用 HTTPS。");
            connection = (HttpURLConnection) url.openConnection();
            connection.setInstanceFollowRedirects(false);
            connection.setConnectTimeout(20000);
            connection.setReadTimeout(90000);
            connection.setRequestMethod("POST");
            connection.setRequestProperty("Content-Type", "application/json");
            connection.setRequestProperty("Authorization", "Bearer " + data.getString("key"));
            connection.setDoOutput(true);
            byte[] body = data.getJSONObject("request").toString().getBytes(StandardCharsets.UTF_8);
            try (java.io.OutputStream stream = connection.getOutputStream()) { stream.write(body); }
            int status = connection.getResponseCode();
            InputStream stream = status >= 200 && status < 300 ? connection.getInputStream() : connection.getErrorStream();
            if (stream == null) throw new Exception("服务商未返回响应（HTTP " + status + "）。");
            ByteArrayOutputStream buffer = new ByteArrayOutputStream();
            try (InputStream input = stream) {
                byte[] chunk = new byte[8192]; int count;
                while ((count = input.read(chunk)) != -1) {
                    buffer.write(chunk, 0, count);
                    if (buffer.size() > 2000000) throw new Exception("服务商响应过大，请换用简短回答。");
                }
            }
            result.put("status", status);
            result.put("body", new String(buffer.toByteArray(), StandardCharsets.UTF_8));
        } catch (Exception error) {
            try { result.put("error", "AI 请求失败，请检查网络、API 地址和配置后重试。"); } catch (Exception ignored) { }
        } finally { if (connection != null) connection.disconnect(); }
        return result.toString();
    }

    @Override protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode != FILE_CHOOSER || fileCallback == null) return;
        Uri[] result = null;
        if (resultCode == RESULT_OK && data != null) {
            if (data.getClipData() != null) {
                int count = data.getClipData().getItemCount(); result = new Uri[count];
                for (int i = 0; i < count; i++) result[i] = data.getClipData().getItemAt(i).getUri();
            } else if (data.getData() != null) result = new Uri[]{data.getData()};
        }
        fileCallback.onReceiveValue(result); fileCallback = null;
    }

    @Override public void onBackPressed() {
        if (webView != null && webView.canGoBack()) webView.goBack(); else super.onBackPressed();
    }
    @Override protected void onDestroy() { aiExecutor.shutdownNow(); if (webView != null) webView.destroy(); super.onDestroy(); }
}
