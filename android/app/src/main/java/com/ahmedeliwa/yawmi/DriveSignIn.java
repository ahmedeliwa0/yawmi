package com.ahmedeliwa.yawmi;

import android.accounts.Account;
import android.app.Activity;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;

import com.google.android.gms.auth.GoogleAuthException;
import com.google.android.gms.auth.GoogleAuthUtil;
import com.google.android.gms.auth.UserRecoverableAuthException;
import com.google.android.gms.auth.api.signin.GoogleSignIn;
import com.google.android.gms.auth.api.signin.GoogleSignInAccount;
import com.google.android.gms.auth.api.signin.GoogleSignInClient;
import com.google.android.gms.auth.api.signin.GoogleSignInOptions;
import com.google.android.gms.common.api.ApiException;
import com.google.android.gms.common.api.Scope;

/**
 * تسجيل جوجل الأصلي لمذاكرة اللي بتفتح جوه يومي (StudyActivity).
 *
 * مذاكرة بتطلب التوكنات من الغلاف عبر جسر، والغلاف هنا هو يومي — فالكود ده بيعمل نفس اللي
 * بيعمله بلجن DriveAuth في غلاف مذاكرة: تسجيل، موافقة لو محتاجة، access token لسكوب drive.file،
 * وid_token من الـWeb client نفسه (يصلح لبناء اعتماد Firebase).
 *
 * النتيجة بتوصل للصفحة كـJSON: {"access_token":"…","expires_in":N,"id_token":"…"} أو null.
 */
public class DriveSignIn {

    public interface Callback {
        void onResult(String json);
    }

    /** بياخد كود الخطأ عشان الغلاف يوريه للمستخدم بدل ما يفشل في صمت. */
    public interface Sink {
        void on(String code);
    }

    /** الغلاف اللي مفتوح دلوقتي (تاب مذاكرة) بيسجّل نفسه هنا. */
    public static volatile Sink errorSink;

    private static void note(String code) {
        Sink s = errorSink;
        if (s == null) return;
        try {
            s.on(code);
        } catch (Exception ignored) {
        }
    }

    public static final String SCOPE = "https://www.googleapis.com/auth/drive.file";
    public static final String WEB_CLIENT_ID = "23416364572-ttgep4qcaepsael88lgtqm7l5b9kltpc.apps.googleusercontent.com";

    private static final long EST_TTL_MS = 50L * 60L * 1000L;
    private static final String PREFS = "yawmi.drive";
    private static final String K_TOKEN = "token";
    private static final String K_EXP = "exp";
    private static final String K_ID = "id";
    private static final int RC_SIGNIN = 4713;
    private static final int RC_RECOVER = 4714;

    private final Activity act;
    private Callback cb;

    public DriveSignIn(Activity activity) {
        this.act = activity;
    }

    private GoogleSignInClient client() {
        GoogleSignInOptions gso = new GoogleSignInOptions.Builder(GoogleSignInOptions.DEFAULT_SIGN_IN)
                .requestIdToken(WEB_CLIENT_ID)
                .requestEmail()
                .requestScopes(new Scope(SCOPE))
                .build();
        return GoogleSignIn.getClient(act, gso);
    }

    private static SharedPreferences prefs(Context c) {
        return c.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
    }

    private static String jsonEscape(String v) {
        return v == null ? "" : v.replace("\\", "\\\\").replace("\"", "\\\"");
    }

    /** التوكنات المحفوظة كـJSON جاهز للصفحة، أو "null". */
    public static String cachedJson(Context c) {
        try {
            SharedPreferences p = prefs(c);
            String t = p.getString(K_TOKEN, null);
            long exp = p.getLong(K_EXP, 0);
            if (t == null || t.isEmpty() || exp <= System.currentTimeMillis() + 60000) return "null";
            long secs = Math.max(1, (exp - System.currentTimeMillis()) / 1000);
            String id = p.getString(K_ID, "");
            String idPart = (id == null || id.isEmpty()) ? "" : ",\"id_token\":\"" + jsonEscape(id) + "\"";
            return "{\"access_token\":\"" + jsonEscape(t) + "\",\"expires_in\":" + secs + idPart + "}";
        } catch (Exception e) {
            return "null";
        }
    }

    private static void cacheSave(Context c, String token, long exp, String idToken) {
        try {
            prefs(c).edit()
                    .putString(K_TOKEN, token)
                    .putLong(K_EXP, exp)
                    .putString(K_ID, idToken == null ? "" : idToken)
                    .apply();
        } catch (Exception ignored) {
        }
    }

    /** mode = "consent" (واجهة) أو "none" (تجديد صامت). */
    public void request(String mode, Callback callback) {
        cb = callback;
        String m = mode == null ? "none" : mode;
        if (!"consent".equals(m)) {
            String cached = cachedJson(act);
            if (!"null".equals(cached)) {
                done(cached);
                return;
            }
        }
        if ("consent".equals(m)) {
            try {
                act.startActivityForResult(client().getSignInIntent(), RC_SIGNIN);
            } catch (Exception e) {
                note("start-failed");
                done("null");
            }
            return;
        }
        try {
            client().silentSignIn().addOnCompleteListener(task -> {
                if (task.isSuccessful() && task.getResult() != null) {
                    fetch(task.getResult().getAccount(), task.getResult().getIdToken());
                } else {
                    note("silent:" + statusOf(task.getException()));
                    done("null");
                }
            });
        } catch (Exception e) {
            note("silent-failed");
            done("null");
        }
    }

    /** بيرجّع true لو النتيجة بتاعتنا. */
    public boolean handleActivityResult(int req, int res, Intent data) {
        if (req != RC_SIGNIN && req != RC_RECOVER) return false;
        if (res != Activity.RESULT_OK) {
            note("cancelled");
            done("null");
            return true;
        }
        GoogleSignInAccount acct = null;
        try {
            if (req == RC_SIGNIN) {
                acct = GoogleSignIn.getSignedInAccountFromIntent(data).getResult(ApiException.class);
            } else {
                acct = GoogleSignIn.getLastSignedInAccount(act);
            }
        } catch (ApiException e) {
            note("signin:" + e.getStatusCode());
            done("null");
            return true;
        } catch (Exception e) {
            note("signin-ex");
            done("null");
            return true;
        }
        if (acct == null) {
            note("no-account");
            done("null");
            return true;
        }
        fetch(acct.getAccount(), acct.getIdToken());
        return true;
    }

    private void fetch(final Account account, final String idTokenIn) {
        new Thread(() -> {
            try {
                String token = GoogleAuthUtil.getToken(act, account, "oauth2:" + SCOPE);
                if (token == null || token.isEmpty()) {
                    done("null");
                    return;
                }
                long exp = System.currentTimeMillis() + EST_TTL_MS;
                /* الـid_token بييجي من نتيجة تسجيل الدخول نفسها — من غير ما نسأل تاني من
                   ثريد تاني (اللي كان بيرجّع null أحيانًا، فالصفحة كانت تروح لمسار
                   access_token اللي Firebase بيرفضه). */
                String idToken = idTokenIn;
                if (idToken == null || idToken.isEmpty()) {
                    try {
                        GoogleSignInAccount a = GoogleSignIn.getLastSignedInAccount(act);
                        if (a != null) idToken = a.getIdToken();
                    } catch (Exception ignored) {
                    }
                }
                note("token-ok" + (idToken == null || idToken.isEmpty() ? "-noid" : "-id"));
                cacheSave(act, token, exp, idToken);
                long secs = Math.max(1, (exp - System.currentTimeMillis()) / 1000);
                String idPart = (idToken == null || idToken.isEmpty()) ? "" : ",\"id_token\":\"" + jsonEscape(idToken) + "\"";
                done("{\"access_token\":\"" + jsonEscape(token) + "\",\"expires_in\":" + secs + idPart + "}");
            } catch (UserRecoverableAuthException e) {
                note("recover");
                act.runOnUiThread(() -> {
                    try {
                        act.startActivityForResult(e.getIntent(), RC_RECOVER);
                    } catch (Exception inner) {
                        note("recover-failed");
                        done("null");
                    }
                });
            } catch (GoogleAuthException e) {
                note("token:" + shortMsg(e.getMessage()));
                done("null");
            } catch (java.io.IOException e) {
                note("token-io");
                done("null");
            } catch (Exception e) {
                note("token-ex");
                done("null");
            }
        }).start();
    }

    /** كود الخطأ من ApiException (10 = DEVELOPER_ERROR) أو اسم الاستثناء. */
    private static String statusOf(Exception e) {
        if (e instanceof ApiException) return String.valueOf(((ApiException) e).getStatusCode());
        return e == null ? "unknown" : e.getClass().getSimpleName();
    }

    /** رسالة جوجل طويلة؛ بناخد أول جزء مفيد بس. */
    private static String shortMsg(String m) {
        if (m == null) return "unknown";
        String s = m.replace("\n", " ").trim();
        return s.length() > 60 ? s.substring(0, 60) : s;
    }

    private void done(String json) {
        final Callback c = cb;
        cb = null;
        act.runOnUiThread(() -> {
            if (c != null) c.onResult(json);
        });
    }
}
