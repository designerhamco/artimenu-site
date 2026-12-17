plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

// The site the app opens. Override for a local test: ./gradlew assembleDebug -PstartUrl=http://10.0.2.2:3000/__qa/native-print
val startUrl = (project.findProperty("startUrl") as String?) ?: "https://artimenu-site.vercel.app/mypage/operations"
val appHost = "artimenu-site.vercel.app"

android {
    namespace = "com.artimenu.app"
    compileSdk = 35

    defaultConfig {
        applicationId = "com.artimenu.app"
        minSdk = 24
        targetSdk = 35
        versionCode = 4
        versionName = "0.3.1"
        buildConfigField("String", "START_URL", "\"$startUrl\"")
        buildConfigField("String", "APP_HOST", "\"$appHost\"")
    }

    buildFeatures {
        buildConfig = true
    }

    buildTypes {
        debug {
            // Local test pages (http://10.0.2.2:3000) are plain http.
            manifestPlaceholders["cleartext"] = "true"
        }
        release {
            isMinifyEnabled = false
            manifestPlaceholders["cleartext"] = "false"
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
