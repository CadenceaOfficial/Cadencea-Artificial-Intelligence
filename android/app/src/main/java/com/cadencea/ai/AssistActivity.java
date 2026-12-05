package com.cadencea.ai;

import android.content.Intent;
import android.graphics.Color;
import android.graphics.drawable.ColorDrawable;
import android.os.Bundle;
import android.view.View;
import android.view.ViewParent;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;

import androidx.core.view.WindowCompat;

import com.getcapacitor.BridgeActivity;

public class AssistActivity extends BridgeActivity {

    public static final String EXTRA_ASSISTANT_MODE = "com.cadencea.ai.ASSISTANT_MODE";

    public static class AssistantEnvBridge {
        @JavascriptInterface
        public boolean isAssistantMode() {
            return true;
        }
    }

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        registerPlugin(CadeiAssistantPlugin.class);
        super.onCreate(savedInstanceState);

        WindowCompat.setDecorFitsSystemWindows(getWindow(), false);
        getWindow().setBackgroundDrawable(new ColorDrawable(Color.TRANSPARENT));

        if (this.bridge != null && this.bridge.getWebView() != null) {
            WebView webView = this.bridge.getWebView();
            webView.setBackgroundColor(Color.TRANSPARENT);
            ViewParent parent = webView.getParent();
            if (parent instanceof View) {
                ((View) parent).setBackgroundColor(Color.TRANSPARENT);
            }
            webView.addJavascriptInterface(new AssistantEnvBridge(), "CadeiAssistantEnv");
            webView.loadUrl("https://localhost/?mode=assistant");
        }
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        if (this.bridge != null && this.bridge.getWebView() != null) {
            this.bridge.getWebView().post(() ->
                this.bridge.getWebView().evaluateJavascript(
                    "window.dispatchEvent(new Event('cadei:assistant-focus'));",
                    null
                )
            );
        }
    }

    @Override
    public void finish() {
        super.finish();
        overridePendingTransition(0, android.R.anim.fade_out);
    }
}
