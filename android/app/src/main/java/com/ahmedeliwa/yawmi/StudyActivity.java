package com.ahmedeliwa.yawmi;

import android.Manifest;
import android.app.Activity;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.ViewGroup;
import android.webkit.JavascriptInterface;
import android.webkit.PermissionRequest;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import androidx.webkit.WebViewAssetLoader;
import androidx.webkit.WebViewClientCompat;
import android.window.OnBackInvokedDispatcher;

/**
 * تاب مذاكرة: بياخد الصفحة في نافذة جوه تطبيق يومي نفسه.
 *
 * ليه Activity مش تنقّل في WebView يومي: التنقّل كان بيطلّع المستخدم من يومي، والرجوع كان
 * بيقفل التطبيق. هنا يومي بيفضل شغال في الخلفية، والرجوع بيقفل النافذة دي بس فيرجع له على طول.
 *
 * الجسر: مذاكرة بترفع التسجيلات على درايف، وده محتاج تسجيل جوجل أصلي (جوجل بترفض OAuth جوه
 * WebView). غلاف مذاكرة المستقل عنده بلجن DriveAuth؛ هنا مفيش Capacitor، فبنحقن شيم بيعرّف
 * نفس العقد (window.__driveNativeRequest / window.__driveNativeToken / حدث mzakra:drive-token)
 * وبيكلّم DriveSignIn عن طريق واجهة JS (YawmiStudy).
 *
 * الرجوع: لو فيه شيت أو درس مفتوح جوه مذاكرة → مذاكرة ترجع خطوة جوه نفسها؛ غير كده → نقفل
 * النافذة ونرجع ليومي.
 */
public class StudyActivity extends Activity {

    public static final String EXTRA_URL = "url";
    /* صفحة مذاكرة بقت جوه الأبك في assets/study، وبتتقدّم من أصل https محلي
       (appassets.androidplatform.net) عشان الـlocalStorage والتسجيل يشتغلوا عادي.
       فالتاب بيفتح من غير نت. */
    /* مذاكرة بتتفتح من النسخة الحية نفسها اللي على النت، مش من نسخة مبنية جوه الأبك:
       أي تحديث ينشر على الموقع بيظهر هنا على طول من غير ما نبني يومي من تاني.
       الموقع شغال كـPWA، فالسيرفس وركر بيخليها تفتح أوفلاين بعد أول مرة. */
    private static final String LIVE_URL = "https://ahmedeliwa0.github.io/Study/";
    private static final String LIVE_ORIGIN = "https://ahmedeliwa0.github.io";
    private static final String STUDY_ORIGIN = "https://appassets.androidplatform.net";
    private static final String DEFAULT_URL = LIVE_URL;
    private static final int MIC_REQ = 4712;

    private WebView web;
    private WebViewAssetLoader assets;
    private PermissionRequest pendingPermission;
    private DriveSignIn drive;

    /**
     * الجسر اللي الصفحة بتشوفه — نفس عقد بلجن DriveAuth في غلاف مذاكرة بالحرف.
     */
    public static final String DRIVE_SHIM =
            "(function(){try{"
                    + "if(window.__yawmiStudyBridge)return;window.__yawmiStudyBridge=true;"
                    + "var C=window.Capacitor||{};C.isNativePlatform=function(){return true};C.Plugins=C.Plugins||{};"
                    + "C.Plugins.DriveAuth={"
                    + "requestToken:function(o){var m=(o&&o.mode)||'none';"
                    + "return new Promise(function(res){window.__driveNativePending=res;"
                    + "try{YawmiStudy.requestToken(m)}catch(e){window.__driveNativePending=null;res(null)}})},"
                    + "signOut:function(){return Promise.resolve({signedOut:true})},"
                    + "status:function(){return Promise.resolve({available:true,signedIn:false})}};"
                    + "window.Capacitor=C;"
                    + "var CACHED=__CACHED_JSON__;"
                    + "function emit(t){window.__driveNativeToken=t;"
                    + "try{window.dispatchEvent(new CustomEvent('mzakra:drive-token',{detail:t}))}catch(e){}"
                    + "try{if(typeof window.onMzakraDriveToken==='function')window.onMzakraDriveToken(t)}catch(e){}}"
                    + "if(CACHED&&CACHED.access_token)window.__driveNativeToken=CACHED;"
                    + "window.__driveNativeDeliver=function(r){var p=window.__driveNativePending;window.__driveNativePending=null;"
                    + "if(p)p(r);if(r&&r.access_token)emit(r)};"
                    + "window.__driveNativeRequest=function(mode,cb){"
                    + "var pr=C.Plugins.DriveAuth.requestToken({mode:(typeof mode==='string'?mode:'none')})"
                    + ".then(function(r){return (r&&r.access_token)?r:null}).catch(function(){return null});"
                    + "if(typeof cb==='function'){pr.then(function(r){try{cb(r)}catch(e){}})}"
                    + "return pr};"
                    + "window.__yawmiNote=function(c){try{YawmiStudy.note(String(c))}catch(e){}};"
                    + "try{var _se=window.syncErrorToast;if(typeof _se==='function'&&!_se.__yw){"
                    + "var _w=function(e){try{window.__yawmiNote('page:'+((e&&e.code)||'err'))}catch(x){};return _se.apply(this,arguments)};"
                    + "_w.__yw=1;window.syncErrorToast=_w}}catch(e){}"
                    + "try{var _f=window.fetch;if(typeof _f==='function'&&!_f.__yw){"
                    + "var _fix=function(u){try{var K=window.__yawmiStudyApiKey||'';if(!K)return u;"
                    + "var s=String(u);"
                    + "if(s.indexOf('identitytoolkit.googleapis.com')<0&&s.indexOf('securetoken.googleapis.com')<0)return u;"
                    + "return s.replace(/([?&])key=[^&]*/,'$1key='+encodeURIComponent(K))}catch(e){return u}};"
                    + "var _wf=function(u,o){try{if(typeof u==='string'){u=_fix(u)}}catch(e){}"
                    + "var p=_f.call(this,u,o);try{"
                    + "var uu=String((u&&u.url)||u||'');"
                    + "if(uu.indexOf('identitytoolkit.googleapis.com')>=0||uu.indexOf('securetoken.googleapis.com')>=0){"
                    + "var svc=uu.indexOf('identitytoolkit')>=0?'auth':'token';"
                    + "p.then(function(r){try{r.clone().text().then(function(t){"
                    + "var code='';try{var j=JSON.parse(t);if(j&&j.error){code=String(j.error.message||j.error.status||'')}}catch(e){}"
                    + "code=code.replace(/[A-Za-z0-9_-]{24,}/g,'\u2026');"
                    + "window.__yawmiNote('رد'+r.status+' '+svc+(code?' '+code:'')+' '+String(t).slice(0,120))"
                    + "})}catch(e){}})}}catch(e){}"
                    + "return p};_wf.__yw=1;window.fetch=_wf}}catch(e){}"
                    + "}catch(e){}})();";

    /** الواجهة اللي الشيم بيكلّمها. */
    public class Bridge {
        @JavascriptInterface
        public void note(String code) {
            runOnUiThread(() -> {
                try {
                    android.widget.Toast.makeText(StudyActivity.this, "مذاكرة: " + code, android.widget.Toast.LENGTH_LONG).show();
                } catch (Exception ignored) {
                }
            });
        }

        @JavascriptInterface
        public String requestToken(final String mode) {
            runOnUiThread(() -> {
                if (drive == null) drive = new DriveSignIn(StudyActivity.this);
                drive.request(mode, StudyActivity.this::deliver);
            });
            return "1";
        }
    }

    @Override
    protected void onCreate(Bundle saved) {
        super.onCreate(saved);
        drive = new DriveSignIn(this);
        DriveSignIn.errorSink = code -> runOnUiThread(() -> {
            try {
                android.widget.Toast.makeText(this, "تسجيل جوجل: " + code, android.widget.Toast.LENGTH_LONG).show();
            } catch (Exception ignored) {
            }
        });

        web = new WebView(this);
        setContentView(web, new ViewGroup.LayoutParams(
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
                .addPathHandler("/assets/", new WebViewAssetLoader.AssetsPathHandler(this))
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
            public boolean shouldOverrideUrlLoading(WebView v, String url) {
                return route(Uri.parse(url));
            }

            @Override
            public void onPageStarted(WebView v, String url, android.graphics.Bitmap icon) {
                inject(v);
            }

            @Override
            public void onPageFinished(WebView v, String url) {
                inject(v);
            }

            /** جوّه التطبيق: مذاكرة نفسها وجوجل (تسجيل الدخول لدرايف). الباقي للمتصفح. */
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
                    startActivity(new Intent(Intent.ACTION_VIEW, u));
                } catch (Exception ignored) {
                }
                return true;
            }
        });

        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public void onPermissionRequest(final PermissionRequest request) {
                runOnUiThread(() -> {
                    boolean wantsAudio = false;
                    for (String r : request.getResources()) {
                        if (PermissionRequest.RESOURCE_AUDIO_CAPTURE.equals(r)) wantsAudio = true;
                    }
                    if (wantsAudio && checkSelfPermission(Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) {
                        pendingPermission = request;
                        requestPermissions(new String[]{Manifest.permission.RECORD_AUDIO}, MIC_REQ);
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

        if (Build.VERSION.SDK_INT >= 33) {
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(
                    OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::handleBack);
        }

        String url = getIntent() != null ? getIntent().getStringExtra(EXTRA_URL) : null;
        if (url == null || !(url.startsWith(LIVE_ORIGIN) || url.startsWith(STUDY_ORIGIN))) url = DEFAULT_URL;
        web.loadUrl(url);
    }

    /** بيحقن الجسر في كل صفحة (الصفحة هنا بتتحمّل من النت، فمفيش ملف نقدر نحط فيه الكود). */
    private void inject(WebView v) {
        try {
            String js = DRIVE_SHIM.replace("__CACHED_JSON__", DriveSignIn.cachedJson(getApplicationContext()));
            v.evaluateJavascript(js, null);
        } catch (Exception ignored) {
        }
    }

    /** التوكنات بترجع من DriveSignIn هنا وبتتحقن في الصفحة. */
    private void deliver(String json) {
        try {
            String arg = (json == null || json.isEmpty()) ? "null" : json;
            web.evaluateJavascript(
                    "(function(){try{if(window.__driveNativeDeliver)window.__driveNativeDeliver(" + arg + ")}catch(e){}})()",
                    null);
        } catch (Exception ignored) {
        }
    }

    @Override
    protected void onActivityResult(int req, int res, Intent data) {
        if (drive != null && drive.handleActivityResult(req, res, data)) return;
        super.onActivityResult(req, res, data);
    }

    @Override
    public void onRequestPermissionsResult(int code, String[] perms, int[] results) {
        super.onRequestPermissionsResult(code, perms, results);
        if (code == MIC_REQ && pendingPermission != null) {
            try {
                if (results.length > 0 && results[0] == PackageManager.PERMISSION_GRANTED) {
                    pendingPermission.grant(pendingPermission.getResources());
                } else {
                    pendingPermission.deny();
                }
            } catch (Exception ignored) {
            }
            pendingPermission = null;
        }
    }

    /** Android < 13 path; on 13+ the callback registered in onCreate runs instead. */
    @Override
    @SuppressWarnings("deprecation")
    public void onBackPressed() {
        handleBack();
    }

    private void handleBack() {
        if (web == null) {
            finish();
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
                        finish();
                    });
        } catch (Exception e) {
            finish();
        }
    }
}
