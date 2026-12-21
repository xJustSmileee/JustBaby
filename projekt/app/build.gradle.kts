import java.util.Properties
plugins { id("com.android.application"); id("org.jetbrains.kotlin.android") }

val html = file("src/main/assets/index.html").readText()
val schluessel = file("C:/AndroidTools/BabyTakt-Schluessel/keystore.properties")
val ks = Properties().apply { if (schluessel.exists()) schluessel.inputStream().use { load(it) } }

android {
    namespace = "de.babytakt.app"
    compileSdk = 35
    defaultConfig {
        applicationId = "de.babytakt.app"
        minSdk = 29
        targetSdk = 35
        versionCode = ((System.currentTimeMillis() - 1704067200000L) / 60000L).toInt()
        versionName = Regex("app-version\" content=\"([^\"]+)").find(html)!!.groupValues[1]
        val konto = file("../github-konto.txt").readText().trim()
        buildConfigField("String", "UPDATE_URL", "\"https://raw.githubusercontent.com/$konto/JustBaby/main/justbaby.update\"")
    }
    buildFeatures { buildConfig = true }
    signingConfigs {
        create("release") {
            if (schluessel.exists()) {
                storeFile = File(schluessel.parentFile, ks.getProperty("storeFile"))
                storePassword = ks.getProperty("storePassword")
                keyAlias = ks.getProperty("keyAlias")
                keyPassword = ks.getProperty("storePassword")
            }
        }
    }
    buildTypes {
        release {
            isMinifyEnabled = true
            isShrinkResources = true
            proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"), "proguard-rules.pro")
            signingConfig = signingConfigs.getByName("release")
        }
    }
    compileOptions { sourceCompatibility = JavaVersion.VERSION_17; targetCompatibility = JavaVersion.VERSION_17 }
    lint { checkReleaseBuilds = false }
}
kotlin { compilerOptions { jvmTarget.set(org.jetbrains.kotlin.gradle.dsl.JvmTarget.JVM_17) } }
