package com.ahmedeliwa.yawmi;

import android.content.Intent;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.webkit.ValueCallback;
import android.window.OnBackInvokedDispatcher;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    /** A widget asked for something (ابدأ الرحلة); handed to the web layer once it is up. */
    private String pendingDo = null;
    private int doTries = 0;
    private final android.os.Handler handler = new android.os.Handler(android.os.Looper.getMainLooper());

    @Override
    public void onCreate(Bundle savedInstanceState) {
        // local plugins, registered before the bridge is created
        registerPlugin(YawmiWidgetPlugin.class);
        registerPlugin(YawmiShellPlugin.class);
        registerPlugin(YawmiSecurePlugin.class);
        registerPlugin(YawmiTrackPlugin.class);
        registerPlugin(YawmiCalendarPlugin.class);
        registerPlugin(YawmiNotifyPlugin.class);
        registerPlugin(YawmiAlarmPlugin.class);
        registerPlugin(YawmiFeedPlugin.class);
        registerPlugin(YawmiSpeechPlugin.class);
        registerPlugin(YawmiUsagePlugin.class);
        super.onCreate(savedInstanceState);
        // WebView is not offered to Android's autofill service by default; say yes explicitly so
        // Google Password Manager and other managers can see the login fields.
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && getBridge() != null && getBridge().getWebView() != null) {
                getBridge().getWebView().setImportantForAutofill(View.IMPORTANT_FOR_AUTOFILL_YES);
            }
        } catch (Exception ignored) {
        }
        // الواجهة ثابتة على مقاس الشاشة: مفيش زووم بالصباعين ولا شدّة overscroll
        // بتكبّر أو تصغّر الصفحة، والصفحة نفسها بتاخد المقاس من viewport-fit + dvh.
        try {
            if (getBridge() != null && getBridge().getWebView() != null) {
                android.webkit.WebSettings ws = getBridge().getWebView().getSettings();
                ws.setSupportZoom(false);
                ws.setBuiltInZoomControls(false);
                ws.setDisplayZoomControls(false);
                getBridge().getWebView().setOverScrollMode(View.OVER_SCROLL_NEVER);
            }
        } catch (Exception ignored) {
        }
        // Android 13+ hands back to an OnBackInvokedCallback (and from Android 15 that is the
        // default for apps targeting 35), so register one instead of trusting onBackPressed.
        if (Build.VERSION.SDK_INT >= 33) {
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(
                    OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::handleBack);
        }
        pendingDo = intentDo(getIntent());
        if (pendingDo != null) handler.postDelayed(this::dispatchDo, 700);
    }

    @Override
    public void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        pendingDo = intentDo(intent);
        if (pendingDo != null) {
            doTries = 0;
            handler.postDelayed(this::dispatchDo, 400);
        }
    }

    /* ---- تاب مذاكرة جوه نفس النافذة ---------------------------------- */

    private StudyPanel study;

    /** يفتح صفحة مذاكرة فوق واجهة الإدارة (نفس النافذة، من غير Activity جديدة). */
    public void showStudyTab(String apiKey) {
        runOnUiThread(() -> {
            if (study == null) study = new StudyPanel(this, this::studyClosed);
            study.setApiKey(apiKey);
            study.show();
        });
    }

    public void showStudyTab() {
        showStudyTab(null);
    }

    /** يقفل تاب مذاكرة ويرجع لواجهة الإدارة. */
    public void hideStudyTab() {
        runOnUiThread(() -> {
            if (study != null) study.hide();
        });
    }

    public boolean studyVisible() {
        return study != null && study.visible();
    }

    /** مذاكرة اتقفلت: الويب بيرجع للتاب اللي كان مفتوح قبلها. */
    private void studyClosed() {
        try {
            if (getBridge() != null && getBridge().getWebView() != null) {
                getBridge().getWebView().evaluateJavascript(
                        "(function(){try{if(window.yawmiStudyClosed)window.yawmiStudyClosed()}catch(e){}})()", null);
            }
        } catch (Exception ignored) {
        }
    }

    @Override
    public void onRequestPermissionsResult(int code, String[] perms, int[] results) {
        if (study != null && study.onPermissionsResult(code, perms, results)) return;
        super.onRequestPermissionsResult(code, perms, results);
    }

    @Override
    protected void onActivityResult(int req, int res, Intent data) {
        if (study != null && study.onActivityResult(req, res, data)) return;
        super.onActivityResult(req, res, data);
    }

    private String intentDo(Intent i) {
        if (i == null) return null;
        String a = i.getStringExtra("yawmi_do");
        return (a == null || a.isEmpty()) ? null : a;
    }

    /** The web layer says whether it was ready; retry briefly while the page is still loading. */
    private void dispatchDo() {
        final String action = pendingDo;
        if (action == null) return;
        if (getBridge() == null || getBridge().getWebView() == null) {
            retryDo();
            return;
        }
        try {
            getBridge().getWebView().evaluateJavascript(
                    "(function(){try{return (window.yawmiWidgetDo&&window.yawmiWidgetDo('" + action
                            + "'))?'1':'0'}catch(e){return '0'}})()",
                    new ValueCallback<String>() {
                        @Override
                        public void onReceiveValue(String value) {
                            if ("\"1\"".equals(value)) {
                                pendingDo = null;
                                doTries = 0;
                            } else {
                                retryDo();
                            }
                        }
                    });
        } catch (Exception e) {
            retryDo();
        }
    }

    private void retryDo() {
        if (doTries++ < 25) handler.postDelayed(this::dispatchDo, 500);
    }

    /** Android < 13 path; on 13+ the callback above runs instead. */
    @Override
    @SuppressWarnings("deprecation")
    public void onBackPressed() {
        handleBack();
    }

    /**
     * Back belongs to the app's own history first: it closes the drawer and open panels, then
     * walks back one page. Only when the web layer says there is nothing left does Android get
     * the press and the app closes.
     */
    private void handleBack() {
        /* تاب مذاكرة مفتوح فوق الإدارة: الرجوع بيتصرّف جوه مذاكرة الأول، وبعدين يقفل التاب */
        if (study != null && study.visible()) {
            study.back();
            return;
        }
        if (getBridge() == null || getBridge().getWebView() == null) {
            exitApp();
            return;
        }
        final android.webkit.WebView wv = getBridge().getWebView();
        try {
            wv.evaluateJavascript(
                    "(function(){try{"
                            // يومي نفسها: تقفل القائمة أو الشيت أو ترجع خطوة في التنقّل بتاعها
                            + "if(window.yawmiBack&&window.yawmiBack())return 'y';"
                            // تاب مذاكرة: لو فيه شيت مفتوح أو درس مفتوح، نرجع خطوة جوه مذاكرة الأول
                            + "if(typeof window.__mzakraBack==='function'&&(window.__sheetClose||document.getElementById('backBtn')))"
                            + "{window.__mzakraBack();return 'y';}"
                            + "return 'n'"
                            + "}catch(e){return 'n'}})()",
                    new ValueCallback<String>() {
                        @Override
                        public void onReceiveValue(String value) {
                            if ("\"y\"".equals(value)) return;
                            // الصفحة اللي مفتوحة مش يومي (مثلاً مذاكرة من التاب): نرجع خطوة في الهيستوري
                            // بدل ما نقفل التطبيق على المستخدم.
                            if (wv.canGoBack()) {
                                wv.goBack();
                            } else {
                                exitApp();
                            }
                        }
                    });
        } catch (Exception e) {
            exitApp();
        }
    }

    @SuppressWarnings("deprecation")
    private void exitApp() {
        super.onBackPressed();
    }
}
