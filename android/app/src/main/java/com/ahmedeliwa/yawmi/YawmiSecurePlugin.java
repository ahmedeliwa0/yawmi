package com.ahmedeliwa.yawmi;

import android.content.Context;
import android.content.SharedPreferences;
import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyProperties;
import android.util.Base64;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.nio.charset.Charset;
import java.security.KeyStore;

import javax.crypto.Cipher;
import javax.crypto.KeyGenerator;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;

/**
 * Remembers the login password so the app can fill it back in on the same phone.
 *
 * The key lives in the Android Keystore and never leaves the device: the ciphertext in
 * SharedPreferences is unreadable on another phone and after a factory reset. Nothing is written
 * in plaintext, and nothing is kept at all until a sign-in actually succeeds.
 */
@CapacitorPlugin(name = "YawmiSecure")
public class YawmiSecurePlugin extends Plugin {

    private static final String STORE = "AndroidKeyStore";
    private static final String ALIAS = "yawmi.login.v1";
    private static final String PREFS = "yawmi_secure";
    private static final String KEY = "pw";
    private static final String TRANSFORM = "AES/GCM/NoPadding";
    private static final int IV_BYTES = 12;
    private static final int TAG_BITS = 128;
    private static final Charset UTF8 = Charset.forName("UTF-8");

    private SharedPreferences prefs() {
        return getContext().getSharedPreferences(PREFS, Context.MODE_PRIVATE);
    }

    private SecretKey key() throws Exception {
        KeyStore ks = KeyStore.getInstance(STORE);
        ks.load(null);
        if (ks.containsAlias(ALIAS)) {
            return (SecretKey) ks.getKey(ALIAS, null);
        }
        KeyGenerator kg = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, STORE);
        kg.init(new KeyGenParameterSpec.Builder(ALIAS, KeyProperties.PURPOSE_ENCRYPT | KeyProperties.PURPOSE_DECRYPT)
                .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
                .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
                .setKeySize(256)
                .setRandomizedEncryptionRequired(true)
                .build());
        return kg.generateKey();
    }

    @PluginMethod
    public void set(PluginCall call) {
        String v = call.getString("value", "");
        JSObject out = new JSObject();
        try {
            if (v == null || v.isEmpty()) {
                prefs().edit().remove(KEY).apply();
                out.put("ok", true);
                call.resolve(out);
                return;
            }
            Cipher c = Cipher.getInstance(TRANSFORM);
            c.init(Cipher.ENCRYPT_MODE, key());
            byte[] iv = c.getIV();
            byte[] ct = c.doFinal(v.getBytes(UTF8));
            byte[] all = new byte[iv.length + ct.length];
            System.arraycopy(iv, 0, all, 0, iv.length);
            System.arraycopy(ct, 0, all, iv.length, ct.length);
            prefs().edit().putString(KEY, Base64.encodeToString(all, Base64.NO_WRAP)).apply();
            out.put("ok", true);
        } catch (Exception e) {
            out.put("ok", false);
        }
        call.resolve(out);
    }

    @PluginMethod
    public void get(PluginCall call) {
        String v = "";
        try {
            String raw = prefs().getString(KEY, null);
            if (raw != null) {
                byte[] all = Base64.decode(raw, Base64.NO_WRAP);
                Cipher c = Cipher.getInstance(TRANSFORM);
                c.init(Cipher.DECRYPT_MODE, key(), new GCMParameterSpec(TAG_BITS, all, 0, IV_BYTES));
                v = new String(c.doFinal(all, IV_BYTES, all.length - IV_BYTES), UTF8);
            }
        } catch (Exception e) {
            v = "";
        }
        JSObject out = new JSObject();
        out.put("value", v == null ? "" : v);
        call.resolve(out);
    }

    @PluginMethod
    public void clear(PluginCall call) {
        prefs().edit().remove(KEY).apply();
        JSObject out = new JSObject();
        out.put("ok", true);
        call.resolve(out);
    }
}
