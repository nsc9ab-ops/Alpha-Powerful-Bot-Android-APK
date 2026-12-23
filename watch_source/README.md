# LUXTIME — Android Luxury Watch Simulator

LUXTIME is a starter Android project combining:
- A luxury/futuristic watch gallery (HTML/CSS/JavaScript inside Android WebView)
- Live analog and digital clock hands
- Five original watch-face themes, including an animated aquarium face
- Android Text-to-Speech
- Android speech recognition (availability/offline language packs depend on device)
- Exact-time reminder scheduling and an in-app simulated-call screen
- A small C++ JNI library ready for native watch-engine expansion

The watch designs are original, luxury-inspired concepts. This project does not use Rolex, Patek Philippe, Audemars Piguet or other trademarks/logos.

## Requirements
- Android Studio (current stable)
- Android SDK Platform 35
- Android SDK Build-Tools
- Android NDK and CMake 3.22.1 (install from SDK Manager)
- JDK 17 (Android Studio bundled JBR is recommended)
- Android phone running Android 8.0 or later for the app

## Open and build
1. Extract the `LUXTIME` folder.
2. Open Android Studio → **Open** → select the extracted `LUXTIME` folder.
3. Allow Gradle sync to finish.
4. In Android Studio, open **Tools → SDK Manager → SDK Tools** and install **NDK (Side by side)** and **CMake** if missing.
5. Connect an Android phone with USB debugging enabled, or create an emulator.
6. Press **Run**.

To create an APK: **Build → Build Bundle(s) / APK(s) → Build APK(s)**. Android Studio shows the APK location after the build completes. For a shareable release, use **Build → Generate Signed Bundle / APK** and create a signing key.

## Permissions and first run
- Allow notifications when requested.
- Allow microphone permission for voice input.
- On Android 12+, exact alarms may require the special **Alarms & reminders** access screen. If prompted, enable it for LUXTIME and return to the app.
- Text-to-speech uses the Android speech engine installed on the phone.
- Speech recognition uses Android's configured recognition service. Some services need internet; install an offline speech language pack in Android settings if your device/service supports it.

## How to use
- Swipe/scroll to the watch gallery and tap a design to select it.
- The clock updates using the phone's local time.
- In Smart Assistant, tap **Test voice** to hear the assistant.
- Tap **Speak to LUX** and say "hello", "what time is it", or ask about reminders.
- In Wake-up call, select a time and label, then tap **Set simulated call reminder**.
- At the reminder time, Android posts a LUXTIME notification. Tap it to open the simulated incoming-call screen, then tap **ANSWER** to hear the reminder.

## Important Android behaviour
Android restricts apps from unexpectedly launching full-screen activities from the background. To keep this project reliable and respectful of Android rules, the alarm posts a high-priority notification; the user taps that notification to open the simulated call. It does not place a real telephone call, use a SIM, or contact a phone network.

Exact alarms can be restricted by battery settings and manufacturer-specific background limits. Test on the target phone with the app closed and with the phone unlocked/locked. Do not force-stop the app: Android cancels scheduled alarms after a force-stop.

## Project structure
```
LUXTIME/
├── settings.gradle
├── build.gradle
├── gradle.properties
├── README.md
└── app/
    ├── build.gradle
    └── src/main/
        ├── AndroidManifest.xml
        ├── assets/
        │   ├── index.html
        │   ├── styles.css
        │   └── app.js
        ├── cpp/
        │   ├── CMakeLists.txt
        │   └── native-lib.cpp
        └── java/com/luxtime/app/
            ├── MainActivity.kt
            ├── AlarmReceiver.kt
            ├── CallActivity.kt
            └── NativeClock.kt
```

## Notes / next engineering steps
This is a functional starter project, not a finished commercial smartwatch product. The current 3D-like watch rendering is CSS-based; Three.js can be added for true 3D geometry and physically based materials. The C++ JNI library is included and built through CMake, but the current watch UI is driven by web assets and Kotlin Android services. For production, add alarm rescheduling after device reboot, user-managed alarm lists, cancellation/editing, accessibility testing, app icons, signed release configuration, and a dedicated foreground alarm service if continuous alarm playback is required.
