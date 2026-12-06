package com.ahmedeliwa.yawmi;

import android.os.Build;
import android.os.Bundle;
import android.view.View;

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
    }
}
