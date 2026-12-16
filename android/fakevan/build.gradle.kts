plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

// A stand-in for a VAN payment app (KIS-style 앱투앱), for trying ArtiMenu's card payment on an emulator.
// Never moves money and is never shipped: build and install it only on a test device.
android {
    namespace = "com.artimenu.fakevan"
    compileSdk = 35

    defaultConfig {
        applicationId = "com.artimenu.fakevan"
        minSdk = 24
        targetSdk = 35
        versionCode = 1
        versionName = "0.1.0"
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlinOptions {
        jvmTarget = "17"
    }
}
