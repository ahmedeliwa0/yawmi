package com.ahmedeliwa.yawmi;

import android.os.Bundle;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        // local plugins, registered before the bridge is created
        registerPlugin(YawmiWidgetPlugin.class);
        registerPlugin(YawmiShellPlugin.class);
        super.onCreate(savedInstanceState);
    }
}
