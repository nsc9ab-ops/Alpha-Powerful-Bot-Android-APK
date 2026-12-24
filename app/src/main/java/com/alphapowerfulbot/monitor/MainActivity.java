package com.alphapowerfulbot.monitor;

import android.Manifest;
import android.app.Activity;
import android.app.AlarmManager;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.SharedPreferences;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.Gravity;
import android.view.View;
import android.view.inputmethod.EditorInfo;
import android.view.inputmethod.InputMethodManager;
import android.content.Context;
import android.content.Intent;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Button;
import android.widget.EditText;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.TextView;
import android.widget.Toast;
import java.util.ArrayList;
import java.util.Calendar;
import java.util.List;
import java.util.Locale;

public final class MainActivity extends Activity {
    private static final String PREFS = "alpha_phone_monitor";
    private static final String URL_KEY = "dashboard_url";
    private static final int BG = Color.rgb(8, 12, 22);
    private static final int PANEL = Color.rgb(16, 23, 37);
    private static final int CYAN = Color.rgb(88, 225, 213);
    private static final int TEXT = Color.rgb(233, 240, 250);
    private static final int MUTED = Color.rgb(145, 160, 181);

    private EditText address;
    private TextView status;
    private WebView webView;
    private LinearLayout root;
    private final List<View> chromeViews = new ArrayList<>();
    private String allowedHost = "";
    private boolean immersive = false;
    private android.speech.tts.TextToSpeech speech;

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().setStatusBarColor(BG);
        getWindow().setNavigationBarColor(BG);
        createReminderChannel();
        speech = new android.speech.tts.TextToSpeech(this, result -> {
            if (result == android.speech.tts.TextToSpeech.SUCCESS && speech != null) speech.setLanguage(Locale.getDefault());
        });
        if (Build.VERSION.SDK_INT >= 33 && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != android.content.pm.PackageManager.PERMISSION_GRANTED)
            requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, 40);
        buildScreen();
        String saved = getPreferences(MODE_PRIVATE).getString(URL_KEY, "");
        if (!saved.isEmpty()) address.setText(saved);
        showWatch();
    }

    private void buildScreen() {
        root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setBackgroundColor(BG);
        root.setPadding(dp(14), dp(10), dp(14), dp(10));

        LinearLayout header = new LinearLayout(this);
        header.setGravity(Gravity.CENTER_VERTICAL);
        header.setPadding(dp(2), dp(5), dp(2), dp(10));
        ImageView icon = new ImageView(this);
        icon.setImageResource(R.drawable.ic_alpha_icon);
        header.addView(icon, new LinearLayout.LayoutParams(dp(44), dp(44)));
        LinearLayout titles = new LinearLayout(this);
        titles.setOrientation(LinearLayout.VERTICAL);
        titles.setPadding(dp(10), 0, 0, 0);
        TextView title = label("LUXTIME", 16, TEXT, true);
        TextView subtitle = label("ALPHA POWERFUL BOT · PHONE", 10, CYAN, true);
        subtitle.setLetterSpacing(0.08f);
        titles.addView(title);
        titles.addView(subtitle);
        header.addView(titles, new LinearLayout.LayoutParams(0, -2, 1));
        root.addView(header);
        chromeViews.add(header);

        TextView instruction = label("Laptop dashboard address", 11, MUTED, true);
        instruction.setPadding(dp(2), dp(4), dp(2), dp(6));
        root.addView(instruction);
        chromeViews.add(instruction);

        LinearLayout connection = new LinearLayout(this);
        connection.setGravity(Gravity.CENTER_VERTICAL);
        address = new EditText(this);
        address.setSingleLine(true);
        address.setTextColor(TEXT);
        address.setHintTextColor(Color.rgb(103, 119, 142));
        address.setHint("http://192.168.1.20:8765");
        address.setTextSize(13);
        address.setInputType(android.text.InputType.TYPE_CLASS_TEXT | android.text.InputType.TYPE_TEXT_VARIATION_URI);
        address.setImeOptions(EditorInfo.IME_ACTION_GO);
        address.setPadding(dp(12), 0, dp(8), 0);
        address.setBackground(round(PANEL, 10, Color.rgb(51, 68, 90), 1));
        connection.addView(address, new LinearLayout.LayoutParams(0, dp(46), 1));
        Button connect = button("OPEN");
        LinearLayout.LayoutParams connectParams = new LinearLayout.LayoutParams(dp(76), dp(46));
        connectParams.leftMargin = dp(8);
        connection.addView(connect, connectParams);
        root.addView(connection);
        chromeViews.add(connection);
        connect.setOnClickListener(v -> connect(address.getText().toString()));
        address.setOnEditorActionListener((v, actionId, event) -> {
            if (actionId == EditorInfo.IME_ACTION_GO) {
                connect(address.getText().toString());
                return true;
            }
            return false;
        });

        LinearLayout actions = new LinearLayout(this);
        actions.setGravity(Gravity.CENTER_VERTICAL);
        Button watchButton = button("WATCH");
        Button dashboardButton = button("MT5 DASHBOARD");
        actions.addView(watchButton, new LinearLayout.LayoutParams(0, dp(38), 0.9f));
        LinearLayout.LayoutParams dashParams = new LinearLayout.LayoutParams(0, dp(38), 1.1f);
        dashParams.leftMargin = dp(6);
        actions.addView(dashboardButton, dashParams);
        root.addView(actions);
        chromeViews.add(actions);
        status = label("Watch ready · enter the laptop URL to monitor MT5.", 10, MUTED, false);
        status.setPadding(dp(2), dp(5), dp(2), 0);
        root.addView(status);
        chromeViews.add(status);
        watchButton.setOnClickListener(v -> showWatch());
        dashboardButton.setOnClickListener(v -> connect(address.getText().toString()));

        webView = new WebView(this);
        webView.setBackgroundColor(BG);
        webView.getSettings().setJavaScriptEnabled(true);
        webView.getSettings().setDomStorageEnabled(true);
        webView.getSettings().setAllowFileAccess(true); // Needed only for the packaged read-only watch assets.
        webView.getSettings().setAllowContentAccess(false);
        webView.getSettings().setMixedContentMode(android.webkit.WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        webView.setWebChromeClient(new WebChromeClient());
        webView.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri next = request.getUrl();
                if (next.getHost() != null && next.getHost().equalsIgnoreCase(allowedHost)) return false;
                Toast.makeText(MainActivity.this, "This monitor stays connected to the chosen laptop.", Toast.LENGTH_SHORT).show();
                return true;
            }
            @Override public void onPageFinished(WebView view, String url) {
                if (url != null && url.startsWith("file:///android_asset/"))
                    status.setText("LUXTIME watch face · laptop controls are available above.");
                else status.setText("Connected to " + allowedHost + " · enter the dashboard access key");
            }
            @Override public void onReceivedError(WebView view, android.webkit.WebResourceRequest request,
                                                  android.webkit.WebResourceError error) {
                if (request.isForMainFrame()) {
                    status.setText("Cannot reach laptop. Check same Wi-Fi and keep its dashboard running.");
                }
            }
        });
        LinearLayout.LayoutParams webParams = new LinearLayout.LayoutParams(-1, 0, 1);
        webParams.topMargin = dp(8);
        root.addView(webView, webParams);

        TextView footer = label("LOCAL DASHBOARD · WATCH AND ARCADE · NO BROKER ORDER ROUTING", 9, MUTED, false);
        footer.setGravity(Gravity.CENTER);
        footer.setPadding(0, dp(8), 0, dp(2));
        root.addView(footer);
        chromeViews.add(footer);
        setContentView(root);
    }

    private void connect(String raw) {
        String value = raw == null ? "" : raw.trim();
        if (value.isEmpty()) {
            setAppImmersive(false);
            address.setError("Enter the laptop URL, for example http://192.168.1.20:8765");
            return;
        }
        if (!value.startsWith("http://") && !value.startsWith("https://")) value = "http://" + value;
        Uri uri = Uri.parse(value);
        if (uri.getHost() == null || !(uri.getScheme().equals("http") || uri.getScheme().equals("https"))
                || uri.getUserInfo() != null || uri.getQuery() != null || uri.getFragment() != null) {
            address.setError("Enter a valid laptop URL, such as http://192.168.1.20:8765");
            return;
        }
        setAppImmersive(false);
        webView.removeJavascriptInterface("Lux");
        if (uri.getPort() == -1) {
            Uri.Builder builder = uri.buildUpon().clearQuery().fragment(null).path("");
            value = builder.encodedAuthority(uri.getEncodedAuthority() + ":8765").build().toString();
            value = value.replaceAll("/$", "");
        }
        uri = Uri.parse(value);
        allowedHost = uri.getHost();
        if (uri.getPath() == null || uri.getPath().isEmpty() || uri.getPath().equals("/")) value = value.replaceAll("/$", "");
        getPreferences(MODE_PRIVATE).edit().putString(URL_KEY, value).apply();
        address.setText(value);
        status.setText("Connecting to " + allowedHost + "…");
        ((InputMethodManager)getSystemService(Context.INPUT_METHOD_SERVICE)).hideSoftInputFromWindow(address.getWindowToken(), 0);
        webView.loadUrl(value);
    }

    private void showWatch() {
        allowedHost = "";
        status.setText("LUXTIME watch and offline arcade ready.");
        webView.addJavascriptInterface(new LuxBridge(), "Lux");
        webView.loadUrl("file:///android_asset/luxtime/index.html");
        setAppImmersive(true);
    }

    private void setAppImmersive(boolean enabled) {
        runOnUiThread(() -> {
            immersive = enabled;
            for (View view : chromeViews) view.setVisibility(enabled ? View.GONE : View.VISIBLE);
            int pad = enabled ? 0 : dp(14);
            root.setPadding(pad, enabled ? 0 : dp(10), pad, enabled ? 0 : dp(10));
            int flags = enabled ? View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
                    | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_FULLSCREEN
                    | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY : 0;
            getWindow().getDecorView().setSystemUiVisibility(flags);
        });
    }

    private void createReminderChannel() {
        if (Build.VERSION.SDK_INT >= 26) {
            NotificationChannel channel = new NotificationChannel("luxtime_reminders", "LUXTIME reminders", NotificationManager.IMPORTANCE_HIGH);
            channel.setDescription("Local phone reminders from LUXTIME");
            getSystemService(NotificationManager.class).createNotificationChannel(channel);
        }
    }

    private final class LuxBridge {
        @JavascriptInterface public void setFullscreen(boolean enabled) { setAppImmersive(enabled); }
        @JavascriptInterface public void openDashboard() {
            runOnUiThread(() -> {
                setAppImmersive(false);
                connect(address.getText().toString());
            });
        }
        @JavascriptInterface public void speak(String message) {
            runOnUiThread(() -> { if (speech != null) speech.speak(message == null ? "" : message.substring(0, Math.min(message.length(), 350)), android.speech.tts.TextToSpeech.QUEUE_FLUSH, null, "lux-voice"); });
        }
        @JavascriptInterface public int scoreForHit(int streak, int wave) {
            return NativeGame.scoreForHit(streak, wave);
        }
        @JavascriptInterface public void scheduleReminder(int hour, int minute, String message) {
            Calendar now = Calendar.getInstance();
            Calendar when = Calendar.getInstance();
            when.set(Calendar.HOUR_OF_DAY, Math.max(0, Math.min(23, hour)));
            when.set(Calendar.MINUTE, Math.max(0, Math.min(59, minute)));
            when.set(Calendar.SECOND, 0);
            when.set(Calendar.MILLISECOND, 0);
            if (when.getTimeInMillis() <= now.getTimeInMillis()) when.add(Calendar.DAY_OF_YEAR, 1);
            Intent intent = new Intent(MainActivity.this, ReminderReceiver.class);
            intent.putExtra("message", message == null ? "Your LUXTIME reminder" : message.substring(0, Math.min(message.length(), 70)));
            int requestCode = hour * 60 + minute;
            PendingIntent pending = PendingIntent.getBroadcast(MainActivity.this, requestCode, intent,
                    PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
            AlarmManager alarms = (AlarmManager)getSystemService(ALARM_SERVICE);
            if (Build.VERSION.SDK_INT >= 23) alarms.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, when.getTimeInMillis(), pending);
            else alarms.set(AlarmManager.RTC_WAKEUP, when.getTimeInMillis(), pending);
        }
    }

    @Override public void onBackPressed() {
        if (immersive) {
            if (webView != null) webView.evaluateJavascript("if(typeof setFullscreen==='function')setFullscreen(false)", null);
            setAppImmersive(false);
        } else if (webView != null && webView.canGoBack()) webView.goBack();
        else super.onBackPressed();
    }

    @Override protected void onDestroy() {
        if (speech != null) speech.shutdown();
        if (webView != null) webView.destroy();
        super.onDestroy();
    }

    private TextView label(String text, int size, int color, boolean bold) {
        TextView view = new TextView(this);
        view.setText(text);
        view.setTextSize(size);
        view.setTextColor(color);
        if (bold) view.setTypeface(Typeface.DEFAULT, Typeface.BOLD);
        return view;
    }

    private Button button(String text) {
        Button button = new Button(this);
        button.setText(text);
        button.setTextSize(10);
        button.setTextColor(Color.rgb(7, 19, 27));
        button.setTypeface(Typeface.DEFAULT, Typeface.BOLD);
        button.setAllCaps(false);
        button.setBackground(round(CYAN, 9, CYAN, 1));
        return button;
    }

    private GradientDrawable round(int color, int radiusDp, int strokeColor, int strokeDp) {
        GradientDrawable shape = new GradientDrawable();
        shape.setColor(color);
        shape.setCornerRadius(dp(radiusDp));
        shape.setStroke(dp(strokeDp), strokeColor);
        return shape;
    }

    private int dp(int value) {
        return Math.round(value * getResources().getDisplayMetrics().density);
    }
}
