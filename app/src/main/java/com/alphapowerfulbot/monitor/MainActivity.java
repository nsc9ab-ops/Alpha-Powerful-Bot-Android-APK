package com.alphapowerfulbot.monitor;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.SharedPreferences;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.net.Uri;
import android.os.Bundle;
import android.view.Gravity;
import android.view.View;
import android.view.inputmethod.EditorInfo;
import android.view.inputmethod.InputMethodManager;
import android.text.InputType;
import android.content.Context;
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
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;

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
    private String allowedHost = "";

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().setStatusBarColor(BG);
        getWindow().setNavigationBarColor(BG);
        buildScreen();
        String saved = getPreferences(MODE_PRIVATE).getString(URL_KEY, "");
        if (!saved.isEmpty()) address.setText(saved);
        showWatch();
    }

    private void buildScreen() {
        LinearLayout root = new LinearLayout(this);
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

        TextView instruction = label("Laptop dashboard address", 11, MUTED, true);
        instruction.setPadding(dp(2), dp(4), dp(2), dp(6));
        root.addView(instruction);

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
        Button stopButton = button("STOP NEW ENTRIES");
        actions.addView(watchButton, new LinearLayout.LayoutParams(0, dp(38), 0.8f));
        LinearLayout.LayoutParams dashParams = new LinearLayout.LayoutParams(0, dp(38), 1.2f);
        dashParams.leftMargin = dp(6);
        actions.addView(dashboardButton, dashParams);
        LinearLayout.LayoutParams stopParams = new LinearLayout.LayoutParams(0, dp(38), 1.25f);
        stopParams.leftMargin = dp(6);
        actions.addView(stopButton, stopParams);
        root.addView(actions);
        status = label("Watch ready · enter the laptop URL to monitor MT5.", 10, MUTED, false);
        status.setPadding(dp(2), dp(5), dp(2), 0);
        root.addView(status);
        watchButton.setOnClickListener(v -> showWatch());
        dashboardButton.setOnClickListener(v -> connect(address.getText().toString()));
        stopButton.setOnClickListener(v -> confirmStop());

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

        TextView footer = label("MT5 runs on laptop · monitor and stop-new-entries control · demo only", 9, MUTED, false);
        footer.setGravity(Gravity.CENTER);
        footer.setPadding(0, dp(8), 0, dp(2));
        root.addView(footer);
        setContentView(root);
    }

    private void connect(String raw) {
        String value = raw == null ? "" : raw.trim();
        if (value.isEmpty()) {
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
        status.setText("LUXTIME watch face · laptop controls are available above.");
        webView.loadUrl("file:///android_asset/luxtime/index.html");
    }

    private void confirmStop() {
        if (address.getText().toString().trim().isEmpty()) {
            address.setError("Enter the laptop dashboard address first.");
            return;
        }
        new AlertDialog.Builder(this)
            .setTitle("Stop new EA entries?")
            .setMessage("The EA will stop opening new positions. Any position already open stays under the EA’s configured exit and risk management.")
            .setNegativeButton("Cancel", null)
            .setPositiveButton("Continue", (dialog, which) -> requestAccessKey())
            .show();
    }

    private void requestAccessKey() {
        EditText keyField = new EditText(this);
        keyField.setSingleLine(true);
        keyField.setHint("Dashboard access key");
        keyField.setInputType(InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_VARIATION_PASSWORD);
        int pad = dp(20);
        keyField.setPadding(pad, dp(12), pad, dp(12));
        new AlertDialog.Builder(this)
            .setTitle("Confirm laptop access")
            .setMessage("Paste the dashboard access key printed by the laptop monitor.")
            .setView(keyField)
            .setNegativeButton("Cancel", null)
            .setPositiveButton("STOP NEW ENTRIES", (dialog, which) -> sendStop(keyField.getText().toString().trim()))
            .show();
    }

    private void sendStop(String token) {
        if (token.isEmpty()) {
            Toast.makeText(this, "Access key is required.", Toast.LENGTH_SHORT).show();
            return;
        }
        String raw = address.getText().toString().trim();
        if (!raw.startsWith("http://") && !raw.startsWith("https://")) raw = "http://" + raw;
        Uri base = Uri.parse(raw);
        if (base.getHost() == null) {
            Toast.makeText(this, "Enter a valid laptop address.", Toast.LENGTH_SHORT).show();
            return;
        }
        if (base.getPort() == -1) {
            base = base.buildUpon().path("").encodedPath("")
                .encodedAuthority(base.getEncodedAuthority() + ":8765").build();
        }
        final String endpoint = base.buildUpon().path("/api/ea-stop").build().toString();
        final String access = token;
        status.setText("Sending authenticated stop request to laptop…");
        new Thread(() -> {
            HttpURLConnection connection = null;
            String result;
            try {
                connection = (HttpURLConnection) new URL(endpoint).openConnection();
                connection.setRequestMethod("POST");
                connection.setConnectTimeout(4000);
                connection.setReadTimeout(4000);
                connection.setRequestProperty("Authorization", "Bearer " + access);
                connection.setRequestProperty("Content-Type", "application/json");
                connection.setDoOutput(true);
                try (OutputStream stream = connection.getOutputStream()) { stream.write("{}".getBytes("UTF-8")); }
                if (connection.getResponseCode() == 200) {
                    result = "Stop request accepted · new entries will pause when the EA next polls the laptop.";
                } else {
                    result = "Laptop rejected the request. Check the dashboard key and server.";
                }
            } catch (Exception error) {
                result = "Could not reach laptop. Check same Wi-Fi, address, and running monitor.";
            } finally {
                if (connection != null) connection.disconnect();
            }
            final String message = result;
            runOnUiThread(() -> {
                status.setText(message);
                Toast.makeText(this, message, Toast.LENGTH_LONG).show();
            });
        }).start();
    }

    @Override public void onBackPressed() {
        if (webView != null && webView.canGoBack()) webView.goBack();
        else super.onBackPressed();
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
