package com.ahmedeliwa.yawmi;

import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.webkit.ValueCallback;
import android.window.OnBackInvokedDispatcher;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        // local plugins, registered before the bridge is created
        registerPlugin(YawmiWidgetPlugin.class);
        registerPlugin(YawmiShellPlugin.class);
        registerPlugin(YawmiSecurePlugin.class);
        registerPlugin(YawmiTrackPlugin.class);
        registerPlugin(YawmiCalendarPlugin.class);
        super.onCreate(savedInstanceState);
        // WebView is not offered to Android's autofill service by default; say yes explicitly so
        // Google Password Manager and other managers can see the login fields.
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && getBridge() != null && getBridge().getWebView() != null) {
                getBridge().getWebView().setImportantForAutofill(View.IMPORTANT_FOR_AUTOFILL_YES);
            }
        } catch (Exception ignored) {
        }
        // Android 13+ hands back to an OnBackInvokedCallback (and from Android 15 that is the
        // default for apps targeting 35), so register one instead of trusting onBackPressed.
        if (Build.VERSION.SDK_INT >= 33) {
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(
                    OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::handleBack);
        }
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
        if (getBridge() == null || getBridge().getWebView() == null) {
            exitApp();
            return;
        }
        try {
            getBridge().getWebView().evaluateJavascript(
                    "(function(){try{return (window.yawmiBack&&window.yawmiBack())?'1':'0'}catch(e){return '0'}})()",
                    new ValueCallback<String>() {
                        @Override
                        public void onReceiveValue(String value) {
                            if (!"\"1\"".equals(value)) exitApp();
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
