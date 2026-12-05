package com.cadencea.ai;

import android.app.Activity;
import android.content.Intent;
import android.provider.Settings;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "CadeiAssistant")
public class CadeiAssistantPlugin extends Plugin {

    @PluginMethod
    public void isAssistantMode(PluginCall call) {
        JSObject result = new JSObject();
        result.put("assistant", getActivity() instanceof AssistActivity);
        call.resolve(result);
    }

    @PluginMethod
    public void closeAssistant(PluginCall call) {
        Activity activity = getActivity();
        if (activity != null) {
            activity.runOnUiThread(() -> {
                activity.finish();
                activity.overridePendingTransition(0, android.R.anim.fade_out);
            });
        }
        call.resolve();
    }

    @PluginMethod
    public void expandFullApp(PluginCall call) {
        Activity activity = getActivity();
        if (activity != null) {
            activity.runOnUiThread(() -> {
                Intent intent = new Intent(activity, MainActivity.class);
                intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
                activity.startActivity(intent);
                if (activity instanceof AssistActivity) {
                    activity.finish();
                    activity.overridePendingTransition(0, android.R.anim.fade_out);
                }
            });
        }
        call.resolve();
    }

    @PluginMethod
    public void openAssistantSettings(PluginCall call) {
        Activity activity = getActivity();
        if (activity == null) {
            call.reject("Activity is unavailable.");
            return;
        }
        activity.runOnUiThread(() -> {
            try {
                Intent intent = new Intent(Settings.ACTION_VOICE_INPUT_SETTINGS);
                intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                activity.startActivity(intent);
                call.resolve();
            } catch (Exception primaryError) {
                try {
                    Intent fallback = new Intent(Settings.ACTION_MANAGE_DEFAULT_APPS_SETTINGS);
                    fallback.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                    activity.startActivity(fallback);
                    call.resolve();
                } catch (Exception fallbackError) {
                    call.reject("Could not open system assistant settings.", fallbackError);
                }
            }
        });
    }
}
