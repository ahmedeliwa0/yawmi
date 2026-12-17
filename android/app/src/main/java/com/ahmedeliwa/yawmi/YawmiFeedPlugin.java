package com.ahmedeliwa.yawmi;


import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.Charset;

/**
 * Reads a calendar link (the export URL Moodle hands out) for the import page.
 *
 * A page cannot do this itself: the calendar server sends no CORS headers, so the browser
 * refuses the response before any of it is readable. Here there is no browser in the way.
 */
@CapacitorPlugin(name = "YawmiFeed")
public class YawmiFeedPlugin extends Plugin {

    private static final int MAX_BYTES = 4 * 1024 * 1024;

    @PluginMethod
    public void fetch(final PluginCall call) {
        final String url = call.getString("url", "");
        if (url == null || !(url.startsWith("http://") || url.startsWith("https://"))) {
            call.reject("bad url");
            return;
        }
        new Thread(new Runnable() {
            @Override
            public void run() {
                HttpURLConnection c = null;
                try {
                    c = (HttpURLConnection) new URL(url).openConnection();
                    c.setConnectTimeout(15000);
                    c.setReadTimeout(25000);
                    c.setInstanceFollowRedirects(true);
                    c.setRequestProperty("User-Agent", "yawmi/" + appVersion() + " (Android)");
                    c.setRequestProperty("Accept", "text/calendar,text/plain,*/*");
                    int code = c.getResponseCode();
                    if (code < 200 || code >= 300) {
                        reject(call, "HTTP " + code);
                        return;
                    }
                    InputStream in = c.getInputStream();
                    ByteArrayOutputStream bo = new ByteArrayOutputStream();
                    byte[] buf = new byte[8192];
                    int n, total = 0;
                    while ((n = in.read(buf)) > 0) {
                        total += n;
                        if (total > MAX_BYTES) {
                            in.close();
                            reject(call, "الملف أكبر من اللازم");
                            return;
                        }
                        bo.write(buf, 0, n);
                    }
                    in.close();
                    JSObject o = new JSObject();
                    o.put("body", new String(bo.toByteArray(), Charset.forName("UTF-8")));
                    o.put("status", code);
                    o.put("url", c.getURL().toString());
                    resolve(call, o);
                } catch (Exception e) {
                    reject(call, String.valueOf(e.getMessage()));
                } finally {
                    if (c != null) c.disconnect();
                }
            }
        }).start();
    }

    private String appVersion() {
        try {
            return getContext().getPackageManager().getPackageInfo(getContext().getPackageName(), 0).versionName;
        } catch (Exception e) {
            return "1";
        }
    }

    private void resolve(final PluginCall call, final JSObject o) {
        getActivity().runOnUiThread(new Runnable() {
            @Override
            public void run() {
                call.resolve(o);
            }
        });
    }

    private void reject(final PluginCall call, final String msg) {
        getActivity().runOnUiThread(new Runnable() {
            @Override
            public void run() {
                call.reject(msg);
            }
        });
    }
}
