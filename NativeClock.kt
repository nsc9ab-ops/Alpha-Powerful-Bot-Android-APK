package com.luxtime.app

object NativeClock {
    init { System.loadLibrary("luxtime_native") }
    external fun nativeEngineLabel(): String
}
