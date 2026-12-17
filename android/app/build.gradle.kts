import java.util.Properties

plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

// Release signing (upload key). The key and its passwords never enter the repository: they come from
// android/keystore.properties (git-ignored; see docs/android-play-release.md) or the ARTIMENU_UPLOAD_* environment
// variables. Without them a release build is left unsigned.
val keystoreProperties = Properties().apply {
    val file = rootProject.file("keystore.properties")
    if (file.exists()) file.inputStream().use { load(it) }
}
fun signingValue(key: String, env: String): String? = (keystoreProperties.getProperty(key) ?: System.getenv(env))?.takeIf { it.isNotBlank() }
val uploadStoreFile = signingValue("storeFile", "ARTIMENU_UPLOAD_STORE_FILE")

// The site the app opens. Override for a local test: ./gradlew assembleDebug -PstartUrl=http://10.0.2.2:3000/__qa/native-print
val startUrl = (project.findProperty("startUrl") as String?) ?: "https://artimenu-site.vercel.app/mypage/operations"
val appHost = "artimenu-site.vercel.app"

android {
    namespace = "com.artimenu.app"
    compileSdk = 36

    defaultConfig {
        applicationId = "com.artimenu.app"
        minSdk = 24
        // Google Play: new apps and updates must target Android 16 (API 36) from 2026-08-31.
        targetSdk = 36
        versionCode = 5
        versionName = "1.0.0"
        buildConfigField("String", "START_URL", "\"$startUrl\"")
        buildConfigField("String", "APP_HOST", "\"$appHost\"")
    }

    buildFeatures {
        buildConfig = true
    }

    signingConfigs {
        if (uploadStoreFile != null) create("upload") {
            storeFile = rootProject.file(uploadStoreFile)
            storePassword = signingValue("storePassword", "ARTIMENU_UPLOAD_STORE_PASSWORD")
            keyAlias = signingValue("keyAlias", "ARTIMENU_UPLOAD_KEY_ALIAS")
            keyPassword = signingValue("keyPassword", "ARTIMENU_UPLOAD_KEY_PASSWORD")
        }
    }

    buildTypes {
        debug {
            // Local test pages (http://10.0.2.2:3000) are plain http.
            manifestPlaceholders["cleartext"] = "true"
        }
        release {
            isMinifyEnabled = true
            isShrinkResources = true
            proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"), "proguard-rules.pro")
            manifestPlaceholders["cleartext"] = "false"
            if (uploadStoreFile != null) signingConfig = signingConfigs.getByName("upload")
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlinOptions {
        jvmTarget = "17"
    }
}

dependencies {
    testImplementation("junit:junit:4.13.2")
    testImplementation("org.json:json:20240303")
}
