package com.ahmedeliwa.yawmi;

import android.app.Activity;
import android.content.Intent;
import android.speech.RecognizerIntent;

import androidx.activity.result.ActivityResult;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.util.ArrayList;

/**
 * Voice input for the command bar.
 *
 * The sentence is handed to the phone's own speech recogniser (the Google app's
 * ACTION_RECOGNIZE_SPEECH screen) and the text comes back. No key, no server, no cost, and the
 * audio never passes through anything we run. Arabic is asked for as ar-EG, so it understands
 * Egyptian speech the way the rest of the phone does.
 */
@CapacitorPlugin(name = "YawmiSpeech")
public class YawmiSpeechPlugin extends Plugin {

    @PluginMethod
    public void listen(PluginCall call) {
        Intent i = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
        i.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
        i.putExtra(RecognizerIntent.EXTRA_LANGUAGE, "ar-EG");
        i.putExtra(RecognizerIntent.EXTRA_LANGUAGE_PREFERENCE, "ar-EG");
        i.putExtra(RecognizerIntent.EXTRA_PROMPT, "اتكلم…");
        i.putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 3);
        i.putExtra(RecognizerIntent.EXTRA_CALLING_PACKAGE, getContext().getPackageName());
        try {
            startActivityForResult(call, i, "speechResult");
        } catch (Exception e) {
            call.reject("no recognizer");
        }
    }

    /** Comes back with whatever the recogniser heard; empty text when it heard nothing. */
    @ActivityCallback
    private void speechResult(PluginCall call, ActivityResult result) {
        if (call == null) return;
        if (result == null || result.getResultCode() != Activity.RESULT_OK || result.getData() == null) {
            call.reject("cancelled");
            return;
        }
        ArrayList<String> list = result.getData().getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS);
        String text = (list != null && !list.isEmpty() && list.get(0) != null) ? list.get(0) : "";
        JSObject out = new JSObject();
        out.put("text", text);
        call.resolve(out);
    }
}
