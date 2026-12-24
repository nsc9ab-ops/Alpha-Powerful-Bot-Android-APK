#include <algorithm>
#include <jni.h>

extern "C" JNIEXPORT jint JNICALL
Java_com_alphapowerfulbot_monitor_NativeGame_nativeScoreForHit(JNIEnv *, jclass, jint streak, jint wave) {
    const int safe_streak = std::clamp(static_cast<int>(streak), 1, 21);
    const int safe_wave = std::clamp(static_cast<int>(wave), 1, 50);
    return 10 + (safe_streak - 1) * 2 + (safe_wave - 1) * 3;
}
