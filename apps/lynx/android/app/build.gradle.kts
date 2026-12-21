plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

val lynx = "4.3.0"

android {
    namespace = "in.saldoa.bench.lynx"
    compileSdk = 36
    defaultConfig {
        applicationId = "in.saldoa.bench.lynx"
        minSdk = 24
        targetSdk = 36
        versionCode = 1
        versionName = "3.0"
        ndk { abiFilters += listOf("arm64-v8a") }
    }
    buildTypes {
        release {
            isMinifyEnabled = true
            isShrinkResources = true
            proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"), "proguard-rules.pro")
            signingConfig = signingConfigs.getByName("debug")
        }
    }
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlinOptions { jvmTarget = "17" }
    packaging { jniLibs { useLegacyPackaging = false } }
}

dependencies {
    // Lynx engine (https://lynxjs.org/guide/start/integrate-with-existing-apps)
    implementation("org.lynxsdk.lynx:lynx:$lynx")
    implementation("org.lynxsdk.lynx:lynx-jssdk:$lynx")
    implementation("org.lynxsdk.lynx:lynx-trace:$lynx")
    implementation("org.lynxsdk.lynx:primjs:$lynx")
    implementation("org.lynxsdk.lynx:lynx-service-log:$lynx")
    // XElement, individually: <input> (Activity search) and <svg> (sparkline).
    implementation("org.lynxsdk.lynx:xelement-input:$lynx")
    implementation("org.lynxsdk.lynx:xelement-svg:$lynx")
    implementation("org.lynxsdk.lynx:servalsvg:0.0.2")
}
