package com.ahmedeliwa.yawmi;

import android.Manifest;
import android.app.Activity;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.view.ViewGroup;
import android.webkit.JavascriptInterface;
import android.webkit.PermissionRequest;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import androidx.webkit.WebViewAssetLoader;
import androidx.webkit.WebViewClientCompat;

/**
 * تاب مذاكرة جوه نفس نافذة الإدارة.
 *
 * نفس صفحة assets/study اللي StudyActivity بيفتحها (نفس الأصل المحلي، فالدروس والتسجيل
 * اللي محفوظين فيها بيفضلوا زي ما هم)، ونفس جسر درايف والمايك — الفرق إن الـWebView هنا
 * بيتحط فوق واجهة الإدارة جوه النافذة نفسها، فمفيش Activity جديدة ولا كارت تاني في الريكوتس.
 * StudyActivity لسه موجودة كطريق بديل.
 */
public class StudyPanel {

    /* نفس النسخة الحية اللي StudyActivity بيفتحها — مفيش نسخة مبنية جوه الأبك. */
    private static final String LIVE_URL = "https://ahmedeliwa0.github.io/Study/";
    private static final String LIVE_ORIGIN = "https://ahmedeliwa0.github.io";
    private static final String STUDY_ORIGIN = "https://appassets.androidplatform.net";
    private static final String DEFAULT_URL = LIVE_URL;
    private static final int MIC_REQ = 4712;

    private final Activity act;
    private final Runnable onHide;
    private WebView web;
    private WebViewAssetLoader assets;
    private DriveSignIn drive;
    private PermissionRequest pending;
    private boolean shown = false;
    private String url = DEFAULT_URL;
    /* مفتاح API بديل (من config.js) لو مفتاح الصفحة متقيّد على مواقع معيّنة */
    private String apiKey = "";

    public StudyPanel(Activity a, Runnable onHide) {
        this.act = a;
        this.onHide = onHide;
    }

    public boolean visible() {
        return shown;
    }

    public void setApiKey(String k) {
        apiKey = (k == null) ? "" : k.trim();
        if (web != null) inject(web);
    }

    public void setUrl(String u) {
        if (u != null && u.startsWith(STUDY_ORIGIN)) {
            url = u;
            if (web != null) web.loadUrl(url);
        }
    }

    public void show() {
        if (web == null) {
            build();
            log("جاهز · الملف: " + logFile().getAbsolutePath());
        }
        shown = true;
        web.setVisibility(WebView.VISIBLE);
        web.bringToFront();
        web.onResume();
    }

    public void hide() {
        if (!shown && web == null) return;
        shown = false;
        if (web != null) {
            web.evaluateJavascript("(function(){try{if(window.__mzakraHide)window.__mzakraHide()}catch(e){}})()", null);
            web.setVisibility(WebView.GONE);
        }
        if (onHide != null) onHide.run();
    }

    /** الرجوع: مذاكرة نفسها الأول (شيت أو درس مفتوح)، وبعدين نقفل التاب ونرجع للإدارة. */
    public void back() {
        if (web == null) {
            hide();
            return;
        }
        try {
            web.evaluateJavascript(
                    "(function(){try{"
                            + "if(typeof window.__mzakraBack==='function'"
                            + "&&(window.__sheetClose||document.getElementById('backBtn')))"
                            + "{window.__mzakraBack();return 'y';}"
                            + "return 'n';"
                            + "}catch(e){return 'n'}})()",
                    value -> {
                        if ("\"y\"".equals(value)) return;
                        hide();
                    });
        } catch (Exception e) {
            hide();
        }
    }

    public boolean onActivityResult(int req, int res, Intent data) {
        return drive != null && drive.handleActivityResult(req, res, data);
    }

    public boolean onPermissionsResult(int code, String[] perms, int[] results) {
        if (code != MIC_REQ || pending == null) return false;
        try {
            if (results.length > 0 && results[0] == PackageManager.PERMISSION_GRANTED) {
                pending.grant(pending.getResources());
            } else {
                pending.deny();
            }
        } catch (Exception ignored) {
        }
        pending = null;
        return true;
    }

    private void build() {
        drive = new DriveSignIn(act);
        /* لو تسجيل جوجل فشل، من غير الرسالة دي المستخدم مش هيعرف السبب (10 = DEVELOPER_ERROR) */
        DriveSignIn.errorSink = code -> log("جوجل:" + code);
        web = new WebView(act);
        web.setVisibility(WebView.GONE);
        act.addContentView(web, new ViewGroup.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setJavaScriptCanOpenWindowsAutomatically(false);
        s.setSupportMultipleWindows(false);

        web.addJavascriptInterface(new Bridge(), "YawmiStudy");

        assets = new WebViewAssetLoader.Builder()
                .addPathHandler("/assets/", new WebViewAssetLoader.AssetsPathHandler(act))
                .build();

        web.setWebViewClient(new WebViewClientCompat() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
                return assets.shouldInterceptRequest(r.getUrl());
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                return route(r.getUrl());
            }

            @Override
            @SuppressWarnings("deprecation")
            public boolean shouldOverrideUrlLoading(WebView v, String u) {
                return route(Uri.parse(u));
            }

            @Override
            public void onPageStarted(WebView v, String u, android.graphics.Bitmap icon) {
                inject(v);
            }

            @Override
            public void onPageFinished(WebView v, String u) {
                inject(v);
            }

            private boolean route(Uri u) {
                String host = u.getHost() == null ? "" : u.getHost();
                if (host.endsWith("appassets.androidplatform.net")
                        || host.endsWith("github.io")
                        || host.endsWith("google.com")
                        || host.endsWith("gstatic.com")
                        || host.endsWith("googleapis.com")
                        || host.endsWith("googleusercontent.com")) {
                    return false;
                }
                try {
                    act.startActivity(new Intent(Intent.ACTION_VIEW, u));
                } catch (Exception ignored) {
                }
                return true;
            }
        });

        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public void onPermissionRequest(final PermissionRequest request) {
                act.runOnUiThread(() -> {
                    boolean wantsAudio = false;
                    for (String r : request.getResources()) {
                        if (PermissionRequest.RESOURCE_AUDIO_CAPTURE.equals(r)) wantsAudio = true;
                    }
                    if (wantsAudio && Build.VERSION.SDK_INT >= 23
                            && act.checkSelfPermission(Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) {
                        pending = request;
                        act.requestPermissions(new String[]{Manifest.permission.RECORD_AUDIO}, MIC_REQ);
                        return;
                    }
                    try {
                        request.grant(request.getResources());
                    } catch (Exception e) {
                        try {
                            request.deny();
                        } catch (Exception ignored) {
                        }
                    }
                });
            }
        });

        web.loadUrl(url);
    }

    private void inject(WebView v) {
        try {
            String js = StudyActivity.DRIVE_SHIM
                    .replace("__CACHED_JSON__", DriveSignIn.cachedJson(act.getApplicationContext()));
            if (apiKey != null && !apiKey.isEmpty()) {
                js = "window.__yawmiStudyApiKey=" + jsStr(apiKey) + ";" + js;
            }
            v.evaluateJavascript(js, null);
        } catch (Exception ignored) {
        }
    }

    private static String jsStr(String s) {
        String q = String.valueOf((char) 34);
        String b = String.valueOf((char) 92);
        return q + s.replace(b, b + b).replace(q, b + q) + q;
    }

    private void deliver(String json) {
        try {
            String arg = (json == null || json.isEmpty()) ? "null" : json;
            web.evaluateJavascript(
                    "(function(){try{if(window.__driveNativeDeliver)window.__driveNativeDeliver(" + arg + ")}catch(e){}})()",
                    null);
        } catch (Exception ignored) {
        }
    }

    /** كل خطوة بتتسجل هنا: في Toast واحد بيتراكم، وفي ملف، وفي مربع حوار بنسخ. */
    private final StringBuilder logBuf = new StringBuilder();

    private void log(String s) {
        synchronized (logBuf) {
            if (logBuf.length() > 0) logBuf.append(" · ");
            logBuf.append(s);
        }
        String line = new java.text.SimpleDateFormat("HH:mm:ss", java.util.Locale.US)
                .format(new java.util.Date()) + " " + s;
        try {
            java.io.File f = logFile();
            java.io.FileWriter w = new java.io.FileWriter(f, true);
            w.write(line + "\n");
            w.close();
        } catch (Exception ignored) {
        }
        act.runOnUiThread(() -> {
            try {
                android.widget.Toast.makeText(act, "سجل: " + logBuf, android.widget.Toast.LENGTH_LONG).show();
            } catch (Exception ignored) {
            }
        });
    }

    private java.io.File logFile() {
        java.io.File dir = act.getExternalFilesDir(null);
        if (dir == null) dir = act.getFilesDir();
        return new java.io.File(dir, "study-signin.log");
    }

    /** السجل كامل في مربع حوار فيه زرار «نسخ» — أسهل طريقة يبعته بيها. */
    private void showLog() {
        final String txt;
        synchronized (logBuf) {
            txt = logBuf.toString();
        }
        act.runOnUiThread(() -> {
            try {
                android.app.AlertDialog.Builder b = new android.app.AlertDialog.Builder(act);
                b.setTitle("سجل تسجيل جوجل");
                b.setMessage(txt);
                b.setPositiveButton("نسخ", (d, w) -> {
                    try {
                        android.content.ClipboardManager cm = (android.content.ClipboardManager)
                                act.getSystemService(android.content.Context.CLIPBOARD_SERVICE);
                        cm.setPrimaryClip(android.content.ClipData.newPlainText("log", txt));
                        android.widget.Toast.makeText(act, "اتنسخ", android.widget.Toast.LENGTH_SHORT).show();
                    } catch (Exception ignored) {
                    }
                });
                b.setNegativeButton("قفل", null);
                b.show();
            } catch (Exception ignored) {
            }
        });
    }

    public class Bridge {
        /** الصفحة بتبعت كود الخطأ اللي هي شافته عشان يبان في Toast. */
        @JavascriptInterface
        public void note(String code) {
            log("صفحة:" + code);
            if (code != null && code.startsWith("page:")) showLog();
        }

        @JavascriptInterface
        public String requestToken(final String mode) {
            log("جسر:" + mode);
            act.runOnUiThread(() -> {
                if (drive == null) drive = new DriveSignIn(act);
                drive.request(mode, StudyPanel.this::deliver);
            });
            return "1";
        }
    }
}
