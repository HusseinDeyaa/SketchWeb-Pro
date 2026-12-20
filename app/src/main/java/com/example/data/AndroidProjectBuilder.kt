package com.example.data

import android.content.Context
import android.util.Base64
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import org.json.JSONArray
import org.json.JSONObject
import java.io.ByteArrayOutputStream
import java.io.File
import java.util.zip.ZipEntry
import java.util.zip.ZipOutputStream

data class AndroidBuildResult(
    val outputFile: File,
    val format: String,
    val packageName: String,
    val fileCount: Int
)

/**
 * Builds three real Android outputs from a SketchWeb Pro project:
 * - "apk": Genuine signed, 4-byte-aligned installable Android APK (<AppName>.apk)
 * - "aab": Genuine JAR-signed Android App Bundle (<AppName>.aab)
 * - "studio": Complete Gradle + Kotlin Android Studio project archive (<AppName>_AndroidStudio.zip)
 */
class AndroidProjectBuilder(
    private val context: Context,
    private val storageManager: SwStorageManager
) {
    private val keyStoreManager = SelfSignedKeyStoreManager(
        File(context.filesDir, "sketchweb_release_signer.p12")
    )
    private val binaryPackager = AndroidBinaryPackager(
        keyStoreManager = keyStoreManager,
        tempDir = context.cacheDir
    )

    suspend fun buildAndroidOutput(configJson: String): Result<AndroidBuildResult> =
        withContext(Dispatchers.IO) {
            runCatching {
                val cfg = JSONObject(configJson)
                val rawAppName = cfg.optString("appName", "MyWebApp").trim().ifEmpty { "MyWebApp" }
                val safeFolder = SwStorageManager.sanitizeSegment(rawAppName)
                    .replace(" ", "_")
                    .ifEmpty { "MyWebApp" }

                val rawPkg = cfg.optString("packageId", "")
                    .ifBlank { cfg.optString("packageName", "") }
                val packageName = sanitizePackageName(rawPkg)

                val versionName = cfg.optString("versionName", "1.0.0").trim()
                    .replace(Regex("""["\\\r\n]"""), "")
                    .ifEmpty { "1.0.0" }
                val versionCode = cfg.optInt("versionCode", 1).coerceIn(1, 999999)

                val rawFormat = cfg.optString("buildFormat", "")
                    .ifBlank { cfg.optString("format", "apk") }
                    .trim()
                    .lowercase()
                val format = when (rawFormat) {
                    "aab" -> "aab"
                    "codeonthego", "cogo", "androidide" -> "codeonthego"
                    "studio", "android_studio", "project", "zip" -> "studio"
                    else -> "apk"
                }

                val orientation = when (cfg.optString("orientation", "unspecified").lowercase()) {
                    "portrait" -> "portrait"
                    "landscape" -> "landscape"
                    else -> "unspecified"
                }
                val fullscreen = cfg.optBoolean("fullscreen", false)
                val indexHtml = cfg.optString("indexHtml", "<!DOCTYPE html><html><body></body></html>")
                val iconBytes = decodeDataUrlOrBase64(cfg.optString("iconBase64", "").trim())
                val filesArr = cfg.optJSONArray("files") ?: JSONArray()
                val assetsArr = cfg.optJSONArray("assets") ?: JSONArray()

                val textFiles = mutableListOf<Pair<String, String>>()
                for (i in 0 until filesArr.length()) {
                    val obj = filesArr.optJSONObject(i) ?: continue
                    val safeRel = sanitizeRelativeAssetPath(obj.optString("name", "")) ?: continue
                    if (safeRel.equals("index.html", ignoreCase = true)) continue
                    textFiles.add(safeRel to obj.optString("content", ""))
                }

                val binaryAssets = mutableListOf<Pair<String, ByteArray>>()
                for (i in 0 until assetsArr.length()) {
                    val obj = assetsArr.optJSONObject(i) ?: continue
                    val safeRel = sanitizeRelativeAssetPath(obj.optString("path", "")) ?: continue
                    val bytes = decodeDataUrlOrBase64(obj.optString("dataUrl", "")) ?: continue
                    binaryAssets.add(safeRel to bytes)
                }

                val spec = BinaryPackageSpec(
                    appName = rawAppName,
                    packageName = packageName,
                    versionName = versionName,
                    versionCode = versionCode,
                    orientation = orientation,
                    fullscreen = fullscreen,
                    indexHtml = indexHtml,
                    iconBytes = iconBytes,
                    textFiles = textFiles,
                    binaryAssets = binaryAssets
                )

                when (format) {
                    "apk" -> {
                        val templateBytes = context.assets.open(AndroidBinaryPackager.TEMPLATE_APK_ASSET)
                            .use { it.readBytes() }
                        val (signedApkBytes, count) = binaryPackager.buildSignedApk(templateBytes, spec)
                        val fileName = "${safeFolder}.apk"
                        val saved = storageManager.saveBinaryFile(
                            bytes = signedApkBytes,
                            rawFileName = fileName,
                            mimeType = "application/vnd.android.package-archive"
                        ).getOrThrow()
                        AndroidBuildResult(saved, "apk", packageName, count)
                    }

                    "aab" -> {
                        val templateBytes = context.assets.open(AndroidBinaryPackager.TEMPLATE_AAB_ASSET)
                            .use { it.readBytes() }
                        val (signedAabBytes, count) = binaryPackager.buildSignedAab(templateBytes, spec)
                        val fileName = "${safeFolder}.aab"
                        val saved = storageManager.saveBinaryFile(
                            bytes = signedAabBytes,
                            rawFileName = fileName,
                            mimeType = "application/octet-stream"
                        ).getOrThrow()
                        AndroidBuildResult(saved, "aab", packageName, count)
                    }

                    "codeonthego" -> buildGradleProjectExport(safeFolder, spec, forCodeOnTheGo = true)
                    else -> buildGradleProjectExport(safeFolder, spec, forCodeOnTheGo = false)
                }
            }
        }

    private suspend fun buildGradleProjectExport(
        safeFolder: String,
        spec: BinaryPackageSpec,
        forCodeOnTheGo: Boolean
    ): AndroidBuildResult {
        val packagePath = spec.packageName.replace('.', '/')
        val suffix = if (forCodeOnTheGo) "CodeOnTheGo" else "AndroidStudio"
        val rootPrefix = "${safeFolder}_${suffix}"
        val addedPaths = LinkedHashSet<String>()
        val rawFiles = mutableListOf<Pair<String, ByteArray>>()
        val baos = ByteArrayOutputStream()

        ZipOutputStream(baos).use { zos ->
            fun putBytes(relPath: String, data: ByteArray) {
                val full = "$rootPrefix/$relPath"
                if (addedPaths.add(full)) {
                    rawFiles.add(relPath to data)
                    zos.putNextEntry(ZipEntry(full))
                    zos.write(data)
                    zos.closeEntry()
                }
            }

            fun putText(relPath: String, content: String) {
                putBytes(relPath, content.toByteArray(Charsets.UTF_8))
            }

            putText("settings.gradle.kts", generateSettingsGradle(safeFolder))
            putText("build.gradle.kts", generateRootBuildGradle())
            putText("gradle.properties", generateGradleProperties())
            putText("gradle/wrapper/gradle-wrapper.properties", generateGradleWrapperProperties())
            putText("app/proguard-rules.pro", "# Keep WebView JS bridge classes\n-keepattributes *Annotation*\n")
            putText(
                "app/build.gradle.kts",
                generateAppBuildGradle(spec.packageName, spec.versionCode, spec.versionName)
            )
            putText(
                "app/src/main/AndroidManifest.xml",
                generateManifest(spec.packageName, spec.orientation)
            )
            putText("app/src/main/res/values/strings.xml", generateStringsXml(spec.appName))
            putText("app/src/main/res/values/themes.xml", generateThemesXml(spec.fullscreen))
            putText(
                "app/src/main/java/$packagePath/MainActivity.kt",
                generateMainActivity(spec.packageName, spec.fullscreen)
            )

            if (spec.iconBytes != null && spec.iconBytes.isNotEmpty()) {
                putBytes("app/src/main/res/mipmap-xxhdpi/ic_launcher.png", spec.iconBytes)
                putBytes("app/src/main/res/mipmap-xxhdpi/ic_launcher_round.png", spec.iconBytes)
            } else {
                putText("app/src/main/res/drawable/ic_launcher_background.xml", generateIconBgXml())
                putText("app/src/main/res/drawable/ic_launcher_foreground.xml", generateIconFgXml())
                putText("app/src/main/res/mipmap-anydpi-v26/ic_launcher.xml", generateAdaptiveIconXml())
                putText("app/src/main/res/mipmap-anydpi-v26/ic_launcher_round.xml", generateAdaptiveIconXml())
            }

            putText("app/src/main/assets/www/index.html", spec.indexHtml)
            for ((rel, content) in spec.textFiles) {
                putText("app/src/main/assets/www/$rel", content)
            }
            for ((rel, bytes) in spec.binaryAssets) {
                putBytes("app/src/main/assets/www/$rel", bytes)
            }

            putText(".github/workflows/build_android.yml", generateGithubWorkflow())
            putText("README_CODE_ON_THE_GO.txt", generateBuildGuide(spec.appName, spec.packageName))
        }

        val zipName = "${rootPrefix}.zip"
        val savedZip = storageManager.saveBinaryFile(
            bytes = baos.toByteArray(),
            rawFileName = zipName,
            mimeType = "application/zip"
        ).getOrThrow()

        if (forCodeOnTheGo) {
            val savedDir = storageManager.saveExportFolderFiles(rootPrefix, rawFiles).getOrThrow()
            return AndroidBuildResult(
                outputFile = savedDir,
                format = "codeonthego",
                packageName = spec.packageName,
                fileCount = addedPaths.size
            )
        }

        return AndroidBuildResult(
            outputFile = savedZip,
            format = "studio",
            packageName = spec.packageName,
            fileCount = addedPaths.size
        )
    }

    private fun sanitizePackageName(raw: String): String {
        val cleaned = raw.trim().lowercase()
            .replace(Regex("""[^a-z0-9._]"""), "")
            .split('.')
            .filter { it.isNotEmpty() }
            .map { seg ->
                val fixed = seg.trimStart { !it.isLetter() }
                if (fixed.isEmpty()) "app" else fixed
            }
        return if (cleaned.size >= 2) cleaned.joinToString(".") else "com.sketchweb.myapp"
    }

    private fun sanitizeRelativeAssetPath(raw: String): String? {
        val parts = raw.replace('\\', '/')
            .split('/')
            .filter { it.isNotBlank() && it != "." && it != ".." }
            .map { SwStorageManager.sanitizeSegment(it) }
            .filter { it.isNotEmpty() }
        return if (parts.isEmpty()) null else parts.joinToString("/")
    }

    private fun decodeDataUrlOrBase64(input: String): ByteArray? {
        if (input.isBlank()) return null
        val payload = if (input.contains(",")) input.substringAfter(",") else input
        return runCatching {
            Base64.decode(payload.replace("\\s".toRegex(), ""), Base64.DEFAULT)
        }.getOrNull()
    }

    private fun escapeXml(s: String): String = s
        .replace("&", "&amp;")
        .replace("<", "&lt;")
        .replace(">", "&gt;")
        .replace("\"", "&quot;")
        .replace("'", "\\'")

    private fun generateSettingsGradle(projectName: String): String = """
        pluginManagement {
            repositories {
                google()
                mavenCentral()
                gradlePluginPortal()
            }
        }
        dependencyResolutionManagement {
            repositoriesMode.set(RepositoriesMode.FAIL_ON_PROJECT_REPOS)
            repositories {
                google()
                mavenCentral()
            }
        }
        rootProject.name = "$projectName"
        include(":app")
    """.trimIndent()

    private fun generateRootBuildGradle(): String = """
        plugins {
            id("com.android.application") version "8.7.3" apply false
            id("org.jetbrains.kotlin.android") version "2.0.21" apply false
        }
    """.trimIndent()

    private fun generateGradleProperties(): String = """
        org.gradle.jvmargs=-Xmx1536m -Dfile.encoding=UTF-8
        android.useAndroidX=true
        kotlin.code.style=official
        android.nonTransitiveRClass=true
    """.trimIndent()

    private fun generateGradleWrapperProperties(): String = """
        distributionBase=GRADLE_USER_HOME
        distributionPath=wrapper/dists
        distributionUrl=https\://services.gradle.org/distributions/gradle-8.9-bin.zip
        networkTimeout=10000
        validateDistributionUrl=true
        zipStoreBase=GRADLE_USER_HOME
        zipStorePath=wrapper/dists
    """.trimIndent()

    private fun generateAppBuildGradle(
        packageName: String,
        versionCode: Int,
        versionName: String
    ): String = """
        plugins {
            id("com.android.application")
            id("org.jetbrains.kotlin.android")
        }

        android {
            namespace = "$packageName"
            compileSdk = 35

            defaultConfig {
                applicationId = "$packageName"
                minSdk = 24
                targetSdk = 35
                versionCode = $versionCode
                versionName = "$versionName"
            }

            buildTypes {
                release {
                    isMinifyEnabled = false
                    proguardFiles(
                        getDefaultProguardFile("proguard-android-optimize.txt"),
                        "proguard-rules.pro"
                    )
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
            implementation("androidx.core:core-ktx:1.15.0")
            implementation("androidx.appcompat:appcompat:1.7.0")
            implementation("androidx.webkit:webkit:1.12.1")
        }
    """.trimIndent()

    private fun generateManifest(packageName: String, orientation: String): String {
        val orientAttr = if (orientation != "unspecified") {
            "\n            android:screenOrientation=\"$orientation\""
        } else ""
        return """
            <?xml version="1.0" encoding="utf-8"?>
            <manifest xmlns:android="http://schemas.android.com/apk/res/android">
                <uses-permission android:name="android.permission.INTERNET" />
                <uses-permission android:name="android.permission.ACCESS_NETWORK_STATE" />

                <application
                    android:allowBackup="true"
                    android:icon="@mipmap/ic_launcher"
                    android:label="@string/app_name"
                    android:roundIcon="@mipmap/ic_launcher_round"
                    android:supportsRtl="true"
                    android:theme="@style/Theme.SketchWebApp">
                    <activity
                        android:name="$packageName.MainActivity"
                        android:exported="true"$orientAttr
                        android:configChanges="orientation|screenSize|keyboardHidden|smallestScreenSize|screenLayout">
                        <intent-filter>
                            <action android:name="android.intent.action.MAIN" />
                            <category android:name="android.intent.category.LAUNCHER" />
                        </intent-filter>
                    </activity>
                </application>
            </manifest>
        """.trimIndent()
    }

    private fun generateStringsXml(appName: String): String = """
        <?xml version="1.0" encoding="utf-8"?>
        <resources>
            <string name="app_name">${escapeXml(appName)}</string>
        </resources>
    """.trimIndent()

    private fun generateThemesXml(fullscreen: Boolean): String = """
        <?xml version="1.0" encoding="utf-8"?>
        <resources>
            <style name="Theme.SketchWebApp" parent="Theme.AppCompat.DayNight.NoActionBar">
                <item name="android:statusBarColor">#0B0C10</item>
                <item name="android:navigationBarColor">#0B0C10</item>
                <item name="android:windowFullscreen">$fullscreen</item>
            </style>
        </resources>
    """.trimIndent()

    private fun generateMainActivity(packageName: String, fullscreen: Boolean): String = """
        package $packageName

        import android.annotation.SuppressLint
        import android.content.Intent
        import android.os.Bundle
        import android.webkit.WebChromeClient
        import android.webkit.WebResourceRequest
        import android.webkit.WebResourceResponse
        import android.webkit.WebView
        import android.webkit.WebViewClient
        import androidx.activity.OnBackPressedCallback
        import androidx.appcompat.app.AppCompatActivity
        import androidx.core.view.WindowCompat
        import androidx.core.view.WindowInsetsCompat
        import androidx.core.view.WindowInsetsControllerCompat
        import androidx.webkit.WebViewAssetLoader

        class MainActivity : AppCompatActivity() {
            private lateinit var webView: WebView

            @SuppressLint("SetJavaScriptEnabled")
            override fun onCreate(savedInstanceState: Bundle?) {
                super.onCreate(savedInstanceState)

                if ($fullscreen) {
                    WindowCompat.setDecorFitsSystemWindows(window, false)
                    WindowInsetsControllerCompat(window, window.decorView).apply {
                        hide(WindowInsetsCompat.Type.systemBars())
                        systemBarsBehavior =
                            WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
                    }
                }

                val assetLoader = WebViewAssetLoader.Builder()
                    .addPathHandler("/assets/", WebViewAssetLoader.AssetsPathHandler(this))
                    .build()

                var allowInAppNavigation = false
                webView = WebView(this).apply {
                    settings.javaScriptEnabled = true
                    settings.domStorageEnabled = true
                    settings.databaseEnabled = true
                    settings.mediaPlaybackRequiresUserGesture = false
                    settings.allowFileAccess = false
                    settings.allowContentAccess = false

                    addJavascriptInterface(object {
                        @android.webkit.JavascriptInterface
                        fun openInApp(rawUrl: String?) {
                            val target = rawUrl?.trim().orEmpty()
                            if (target.startsWith("http://") || target.startsWith("https://")) {
                                runOnUiThread {
                                    allowInAppNavigation = true
                                    loadUrl(target)
                                }
                            }
                        }

                        @android.webkit.JavascriptInterface
                        fun openUrl(rawUrl: String?) {
                            val target = rawUrl?.trim().orEmpty()
                            if (target.startsWith("http://") || target.startsWith("https://")) {
                                runOnUiThread {
                                    runCatching { startActivity(Intent(Intent.ACTION_VIEW, android.net.Uri.parse(target))) }
                                }
                            }
                        }
                    }, "SketchWebNative")

                    webChromeClient = WebChromeClient()
                    webViewClient = object : WebViewClient() {
                        override fun shouldInterceptRequest(
                            view: WebView?,
                            request: WebResourceRequest
                        ): WebResourceResponse? = assetLoader.shouldInterceptRequest(request.url)

                        override fun shouldOverrideUrlLoading(
                            view: WebView?,
                            request: WebResourceRequest
                        ): Boolean {
                            val url = request.url
                            if (url.host == "appassets.androidplatform.net") return false
                            if (allowInAppNavigation && (url.scheme == "http" || url.scheme == "https")) {
                                return false
                            }
                            if (url.scheme == "http" || url.scheme == "https" || url.scheme == "mailto") {
                                runCatching { startActivity(Intent(Intent.ACTION_VIEW, url)) }
                                return true
                            }
                            return false
                        }
                    }
                }

                setContentView(webView)
                webView.loadUrl("https://appassets.androidplatform.net/assets/www/index.html")

                onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
                    override fun handleOnBackPressed() {
                        if (webView.canGoBack()) webView.goBack() else finish()
                    }
                })
            }

            override fun onDestroy() {
                webView.destroy()
                super.onDestroy()
            }
        }
    """.trimIndent()

    private fun generateIconBgXml(): String = """
        <vector xmlns:android="http://schemas.android.com/apk/res/android"
            android:width="108dp"
            android:height="108dp"
            android:viewportWidth="108"
            android:viewportHeight="108">
            <path android:fillColor="#0F172A" android:pathData="M0,0h108v108h-108z" />
        </vector>
    """.trimIndent()

    private fun generateIconFgXml(): String = """
        <vector xmlns:android="http://schemas.android.com/apk/res/android"
            android:width="108dp"
            android:height="108dp"
            android:viewportWidth="108"
            android:viewportHeight="108">
            <path
                android:fillColor="#38BDF8"
                android:pathData="M54,26 L78,54 L54,82 L30,54 Z" />
        </vector>
    """.trimIndent()

    private fun generateAdaptiveIconXml(): String = """
        <?xml version="1.0" encoding="utf-8"?>
        <adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
            <background android:drawable="@drawable/ic_launcher_background" />
            <foreground android:drawable="@drawable/ic_launcher_foreground" />
        </adaptive-icon>
    """.trimIndent()

    private fun generateGithubWorkflow(): String = """
        name: Build Android APK & AAB

        on:
          workflow_dispatch:
          push:
            branches: [ main, master ]

        jobs:
          build:
            runs-on: ubuntu-latest
            steps:
              - uses: actions/checkout@v4
              - uses: actions/setup-java@v4
                with:
                  distribution: temurin
                  java-version: 17
              - uses: gradle/actions/setup-gradle@v4
              - name: Build APK & AAB
                run: gradle assembleDebug assembleRelease bundleRelease
              - uses: actions/upload-artifact@v4
                with:
                  name: android-build-outputs
                  path: |
                    app/build/outputs/apk/**/*.apk
                    app/build/outputs/bundle/**/*.aab
    """.trimIndent()

    private fun generateBuildGuide(appName: String, packageName: String): String = """
        ====================================================
        $appName ($packageName) — Android Studio Project
        ====================================================

        افتح هذا المجلد مباشرة في Android Studio أو استخدم Gradle:
        - لبناء APK: gradle assembleDebug / assembleRelease
        - لبناء AAB: gradle bundleRelease
    """.trimIndent()
}
