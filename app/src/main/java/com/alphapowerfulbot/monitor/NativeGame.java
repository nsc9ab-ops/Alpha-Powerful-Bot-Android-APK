package com.alphapowerfulbot.monitor;

public final class NativeGame {
    private static final boolean READY;
    static {
        boolean loaded;
        try { System.loadLibrary("luxtime_native"); loaded = true; }
        catch (Throwable ignored) { loaded = false; }
        READY = loaded;
    }
    private NativeGame() {}
    private static native int nativeScoreForHit(int streak, int wave);
    public static int scoreForHit(int streak, int wave) {
        int safeStreak = Math.max(1, Math.min(21, streak));
        int safeWave = Math.max(1, Math.min(50, wave));
        if (READY) return nativeScoreForHit(safeStreak, safeWave);
        return 10 + (safeStreak - 1) * 2 + (safeWave - 1) * 3;
    }
}
