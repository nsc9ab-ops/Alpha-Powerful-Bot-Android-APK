plugins {
    id("com.android.application")
}

android {
    namespace = "com.alphapowerfulbot.monitor"
    compileSdk = 35
    ndkVersion = "27.2.12479018"

    defaultConfig {
        applicationId = "com.alphapowerfulbot.monitor"
        minSdk = 23
        targetSdk = 35
        versionCode = 2
        versionName = "1.1.0"
        externalNativeBuild {
            cmake { cppFlags += "-std=c++17" }
        }
    }

    externalNativeBuild {
        cmake {
            path = file("src/main/cpp/CMakeLists.txt")
            version = "3.22.1"
        }
    }
}
