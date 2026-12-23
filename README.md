# Alpha Powerful Bot Android Monitor

This native Android app opens your LUXTIME watch face first. Its controls can open the Alpha Powerful Bot dashboard served by your laptop or send an authenticated stop-new-entries request. The laptop runs MT5 and the Expert Advisor; the phone connects over the same local Wi-Fi network.

The supplied LUXTIME project is preserved in `watch_source/` as received. The three web assets used by the APK are byte-for-byte copies in `app/src/main/assets/luxtime/`.

## Build an APK with GitHub Actions

1. Create a GitHub repository and upload the **contents** of this folder (`app/`, `.github/`, and the Gradle files) to its root.
2. In GitHub, open **Actions** and select **Build Android APK**. If prompted, enable Actions, then choose **Run workflow**.
3. Open the completed workflow run and download its `Alpha-Powerful-Bot-Android-APK` artifact. Extract the ZIP to get `app-debug.apk`.
4. Transfer the APK to your Android phone and install it. Android may ask you to allow installation from that file manager/browser.

The workflow builds an unsigned debug APK for installation and testing. It does not publish a Play Store app.

## Connect phone and laptop

1. Start the Alpha Powerful Bot phone monitor on the laptop and leave it running.
2. Keep the laptop and phone on the same Wi-Fi network. On the laptop, use the local address shown by `Start_Phone_Monitor.bat` (typically `http://LAPTOP-IP:8765`).
3. Open the app, enter that address, and tap **MT5 DASHBOARD**. Enter the dashboard access key in the dashboard prompt if asked.
4. For the stop button to reach the EA, paste that same server key into the EA's `InpMonitorKey` input. In MT5, add `http://127.0.0.1:8765` under **Tools → Options → Expert Advisors → Allow WebRequest for listed URL**. The EA checks the authenticated stop state on its monitor timer.

The phone app does not place trades. MT5 and the EA run on the laptop. The authenticated **STOP NEW ENTRIES** action tells the EA to stop opening positions; any position already open remains under the EA's configured exit and risk management. The stop state remains active until the laptop monitor is restarted. The EA continues to allow Strategy Tester and demo accounts only.

## Build locally

With Android Studio installed, open this folder as a project and build the `app` debug variant. The GitHub workflow uses JDK 17 and Gradle 8.9.
