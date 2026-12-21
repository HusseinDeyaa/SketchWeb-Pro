package com.example.bridge

import android.content.Context
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.net.Uri
import android.os.Build
import android.provider.OpenableColumns
import android.util.Base64
import android.webkit.JavascriptInterface
import android.webkit.MimeTypeMap
import android.webkit.WebView
import com.example.BuildConfig
import java.io.ByteArrayOutputStream
import kotlin.coroutines.resume
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import kotlinx.coroutines.suspendCancellableCoroutine
import kotlinx.coroutines.withContext
import kotlinx.coroutines.withTimeoutOrNull
import org.json.JSONObject

interface SketchWebBridgeCallbacks {
    fun onPickFileRequested(purpose: String)
    fun onPickGoogleAccountRequested()
    fun onSaveBackup(payloadJson: String)
    fun onSaveProjectFolder(name: String, filesJson: String)
    fun onSaveProjectAsset(projectName: String, assetPath: String, base64Data: String)
    fun onSaveZip(base64Data: String, zipName: String)
    fun onBuildAndroidApp(configJson: String)
    fun onSaveAccountSettings(pubId: String, autoAds: Boolean, firebaseConfigJson: String)
    fun onDeleteProject(name: String, id: String)
    fun onOpenExportsTab()
    fun onExitApp()
    fun onEditorActiveChanged(active: Boolean)
    fun onFetchGoogleFirebaseProjects()
    fun onFetchGoogleFirebaseProjectConfig(projectId: String)
    fun onFetchGoogleAdsenseUnits()
    fun onLaunchCodeOnTheGo(folderName: String)
    fun onShowInterstitialAd()
    fun onShowRewardedAd()
    fun onShowInterstitialThenCallback(actionId: String)
    fun onShowRewardedThenCallback(actionId: String)
    fun onInstallApk(fileName: String)
    fun onPurchaseAdFreePlan(productId: String)
    fun onRestoreAdFreePurchases()
    fun onGetAdFreeStatus()
    fun onAppThemeChanged(theme: String) {}
}

class SketchWebJsBridge(
    private val scope: CoroutineScope,
    private val callbacks: SketchWebBridgeCallbacks
) {

    @JavascriptInterface
    fun pickFile(purpose: String?) {
        val safePurpose = purpose?.trim().orEmpty().ifEmpty { "asset" }
        scope.launch(Dispatchers.Main) {
            callbacks.onPickFileRequested(safePurpose)
        }
    }

    @JavascriptInterface
    fun pickGoogleAccount() {
        scope.launch(Dispatchers.Main) {
            callbacks.onPickGoogleAccountRequested()
        }
    }

    @JavascriptInterface
    fun exitApp() {
        scope.launch(Dispatchers.Main) {
            callbacks.onExitApp()
        }
    }

    @JavascriptInterface
    fun deleteProjectFromSW(name: String?, id: String?) {
        scope.launch(Dispatchers.Main) {
            callbacks.onDeleteProject(name.orEmpty(), id.orEmpty())
        }
    }

    @JavascriptInterface
    fun saveBackupToSW(payload: String?) {
        if (payload.isNullOrEmpty()) return
        scope.launch(Dispatchers.Main) {
            callbacks.onSaveBackup(payload)
        }
    }

    @JavascriptInterface
    fun saveProjectFolderToSW(name: String?, filesJson: String?) {
        if (name.isNullOrBlank() || filesJson.isNullOrBlank()) return
        scope.launch(Dispatchers.Main) {
            callbacks.onSaveProjectFolder(name, filesJson)
        }
    }

    @JavascriptInterface
    fun saveProjectAssetToSW(projectName: String?, assetPath: String?, base64Data: String?) {
        if (projectName.isNullOrBlank() || assetPath.isNullOrBlank() || base64Data.isNullOrBlank()) return
        scope.launch(Dispatchers.IO) {
            callbacks.onSaveProjectAsset(projectName, assetPath, base64Data)
        }
    }

    @JavascriptInterface
    fun saveZipToDownloads(base64Data: String?, zipName: String?) {
        if (base64Data.isNullOrBlank()) return
        scope.launch(Dispatchers.Main) {
            callbacks.onSaveZip(base64Data, zipName.orEmpty().ifBlank { "project.zip" })
        }
    }

    @JavascriptInterface
    fun buildAndroidApp(configJson: String?) {
        if (configJson.isNullOrBlank()) return
        scope.launch(Dispatchers.Main) {
            callbacks.onBuildAndroidApp(configJson)
        }
    }

    @JavascriptInterface
    fun saveAccountSettings(pubId: String?, autoAds: Boolean, firebaseConfigJson: String?) {
        scope.launch(Dispatchers.Main) {
            callbacks.onSaveAccountSettings(
                pubId.orEmpty(),
                autoAds,
                firebaseConfigJson.orEmpty()
            )
        }
    }

    @JavascriptInterface
    fun openExportsTab() {
        scope.launch(Dispatchers.Main) {
            callbacks.onOpenExportsTab()
        }
    }

    @JavascriptInterface
    fun setEditorActive(active: Boolean) {
        scope.launch(Dispatchers.Main) {
            callbacks.onEditorActiveChanged(active)
        }
    }

    @JavascriptInterface
    fun fetchGoogleFirebaseProjects() {
        scope.launch(Dispatchers.Main) {
            callbacks.onFetchGoogleFirebaseProjects()
        }
    }

    @JavascriptInterface
    fun fetchGoogleFirebaseProjectConfig(projectId: String?) {
        val safeId = projectId?.trim().orEmpty()
        if (safeId.isEmpty()) return
        scope.launch(Dispatchers.Main) {
            callbacks.onFetchGoogleFirebaseProjectConfig(safeId)
        }
    }

    @JavascriptInterface
    fun fetchGoogleAdsenseUnits() {
        scope.launch(Dispatchers.Main) {
            callbacks.onFetchGoogleAdsenseUnits()
        }
    }

    @JavascriptInterface
    fun launchCodeOnTheGo(folderName: String?) {
        scope.launch(Dispatchers.Main) {
            callbacks.onLaunchCodeOnTheGo(folderName.orEmpty().trim())
        }
    }

    @JavascriptInterface
    fun showUnityInterstitialAd() {
        scope.launch(Dispatchers.Main) {
            callbacks.onShowInterstitialAd()
        }
    }

    @JavascriptInterface
    fun showUnityRewardedAd() {
        scope.launch(Dispatchers.Main) {
            callbacks.onShowRewardedAd()
        }
    }

    @JavascriptInterface
    fun showUnityInterstitialThenCallback(actionId: String?) {
        val safeId = actionId?.trim().orEmpty()
        if (safeId.isEmpty()) return
        scope.launch(Dispatchers.Main) {
            callbacks.onShowInterstitialThenCallback(safeId)
        }
    }

    @JavascriptInterface
    fun showUnityRewardedThenCallback(actionId: String?) {
        val safeId = actionId?.trim().orEmpty()
        if (safeId.isEmpty()) return
        scope.launch(Dispatchers.Main) {
            callbacks.onShowRewardedThenCallback(safeId)
        }
    }

    @JavascriptInterface
    fun installApk(fileName: String?) {
        val safeName = fileName?.trim().orEmpty()
        if (safeName.isEmpty()) return
        scope.launch(Dispatchers.Main) {
            callbacks.onInstallApk(safeName)
        }
    }

    @JavascriptInterface
    fun purchaseAdFreePlan(productId: String?) {
        val safeId = productId?.trim().orEmpty()
        if (safeId.isEmpty()) return
        scope.launch(Dispatchers.Main) {
            callbacks.onPurchaseAdFreePlan(safeId)
        }
    }

    @JavascriptInterface
    fun restoreAdFreePurchases() {
        scope.launch(Dispatchers.Main) {
            callbacks.onRestoreAdFreePurchases()
        }
    }

    @JavascriptInterface
    fun getAdFreeStatus() {
        scope.launch(Dispatchers.Main) {
            callbacks.onGetAdFreeStatus()
        }
    }

    @JavascriptInterface
    fun setAppTheme(theme: String?) {
        val clean = when (theme?.trim()?.lowercase()) {
            "warm", "oled", "emerald" -> theme.trim().lowercase()
            else -> "oled"
        }
        scope.launch(Dispatchers.Main) {
            callbacks.onAppThemeChanged(clean)
        }
    }

    @JavascriptInterface
    fun getAppVersionName(): String = BuildConfig.VERSION_NAME

    @JavascriptInterface
    fun getAppVersionCode(): Int = BuildConfig.VERSION_CODE

    companion object {
        const val INTERFACE_NAME = "SketchWebBridge"
        private const val MAX_IMAGE_DIM_SINGLE = 1280
        private const val MAX_IMAGE_DIM_BATCH = 840
        private const val MAX_RAW_FILE_BYTES = 12 * 1024 * 1024 // 12 MB guard to prevent WebView OOM

        fun dispatchPickedFileToWebView(
            context: Context,
            webView: WebView?,
            scope: CoroutineScope,
            purpose: String,
            uri: Uri,
            onError: () -> Unit
        ) {
            dispatchPickedFilesSequentially(
                context = context,
                webView = webView,
                scope = scope,
                purpose = purpose,
                uris = listOf(uri),
                onError = onError
            )
        }

        private suspend fun evaluateJsAwait(webView: WebView, script: String) {
            withTimeoutOrNull(8_000L) {
                withContext(Dispatchers.Main) {
                    suspendCancellableCoroutine<Unit> { cont ->
                        runCatching {
                            webView.evaluateJavascript(script) {
                                if (cont.isActive) cont.resume(Unit)
                            }
                        }.onFailure {
                            if (cont.isActive) cont.resume(Unit)
                        }
                    }
                }
            }
        }

        fun dispatchPickedFilesSequentially(
            context: Context,
            webView: WebView?,
            scope: CoroutineScope,
            purpose: String,
            uris: List<Uri>,
            onError: () -> Unit
        ) {
            if (webView == null || uris.isEmpty()) return
            scope.launch(Dispatchers.IO) {
                var hadError = false
                var skippedCount = 0
                val total = uris.size
                val maxDim = if (total > 4) MAX_IMAGE_DIM_BATCH else MAX_IMAGE_DIM_SINGLE
                uris.forEachIndexed { index, uri ->
                    val isLast = (index == total - 1)
                    val payload = runCatching {
                        readAndOptimizePickedUri(context, uri, maxDim)
                    }
                    payload.onSuccess { (fileName, mime, b64) ->
                        val js = buildString {
                            append("if (typeof window.onNativeFilePicked === 'function') { window.onNativeFilePicked(")
                            append(JSONObject.quote(purpose)).append(", ")
                            append(JSONObject.quote(fileName)).append(", ")
                            append(JSONObject.quote(mime)).append(", ")
                            append(JSONObject.quote(b64)).append(", ")
                            append(isLast).append(", ")
                            append(index + 1).append(", ")
                            append(total)
                            append("); }")
                        }
                        evaluateJsAwait(webView, js)
                    }.onFailure {
                        hadError = true
                        skippedCount++
                        if (isLast) {
                            val finishJs = "if (typeof window.onNativeBatchFinished === 'function') { window.onNativeBatchFinished(${JSONObject.quote(purpose)}, $skippedCount); }"
                            evaluateJsAwait(webView, finishJs)
                        }
                    }
                    // تنظيف دوري للذاكرة ومهلة بسيطة لضمان استقرار WebView عند استيراد عشرات أو مئات الملفات
                    if (total > 1 && index < total - 1) {
                        if ((index + 1) % 8 == 0) {
                            System.gc()
                            delay(80L)
                        } else {
                            delay(25L)
                        }
                    }
                }
                if (hadError) {
                    withContext(Dispatchers.Main) { onError() }
                }
            }
        }

        private fun readAndOptimizePickedUri(
            context: Context,
            uri: Uri,
            maxImageDim: Int = MAX_IMAGE_DIM_SINGLE
        ): Triple<String, String, String> {
            val fileName = queryDisplayName(context, uri) ?: "imported_${System.currentTimeMillis()}"
            val detectedMime = context.contentResolver.getType(uri) ?: guessMimeFromName(fileName)
            val isCompressibleImage = detectedMime.startsWith("image/", ignoreCase = true) &&
                !detectedMime.contains("svg", ignoreCase = true) &&
                !detectedMime.contains("gif", ignoreCase = true)

            if (isCompressibleImage) {
                val optimized = decodeAndCompressImage(context, uri, detectedMime, maxImageDim)
                if (optimized != null) {
                    val (outBytes, outMime) = optimized
                    return Triple(fileName, outMime, Base64.encodeToString(outBytes, Base64.NO_WRAP))
                }
            }

            val sizeBytes = queryFileSize(context, uri)
            if (sizeBytes > MAX_RAW_FILE_BYTES) {
                throw IllegalStateException("File too large ($sizeBytes bytes)")
            }

            val bytes = context.contentResolver.openInputStream(uri)?.use { stream ->
                val out = ByteArrayOutputStream()
                val buf = ByteArray(16 * 1024)
                var totalRead = 0
                while (true) {
                    val n = stream.read(buf)
                    if (n <= 0) break
                    totalRead += n
                    if (totalRead > MAX_RAW_FILE_BYTES) {
                        throw IllegalStateException("File exceeds memory limit")
                    }
                    out.write(buf, 0, n)
                }
                out.toByteArray()
            } ?: throw IllegalStateException("Cannot read selected file")

            return Triple(fileName, detectedMime, Base64.encodeToString(bytes, Base64.NO_WRAP))
        }

        private fun decodeAndCompressImage(
            context: Context,
            uri: Uri,
            originalMime: String,
            maxDim: Int = MAX_IMAGE_DIM_SINGLE
        ): Pair<ByteArray, String>? = runCatching {
            val boundsOpts = BitmapFactory.Options().apply { inJustDecodeBounds = true }
            context.contentResolver.openInputStream(uri)?.use { stream ->
                BitmapFactory.decodeStream(stream, null, boundsOpts)
            }
            val srcW = boundsOpts.outWidth
            val srcH = boundsOpts.outHeight
            if (srcW <= 0 || srcH <= 0) return@runCatching null

            var sampleSize = 1
            while ((srcW / sampleSize) > maxDim * 2 || (srcH / sampleSize) > maxDim * 2) {
                sampleSize *= 2
            }

            val decodeOpts = BitmapFactory.Options().apply {
                inSampleSize = sampleSize
                inPreferredConfig = Bitmap.Config.ARGB_8888
            }
            val decoded = context.contentResolver.openInputStream(uri)?.use { stream ->
                BitmapFactory.decodeStream(stream, null, decodeOpts)
            } ?: return@runCatching null

            val maxSide = maxOf(decoded.width, decoded.height)
            val finalBitmap = if (maxSide > maxDim) {
                val ratio = maxDim.toFloat() / maxSide.toFloat()
                val tw = (decoded.width * ratio).toInt().coerceAtLeast(1)
                val th = (decoded.height * ratio).toInt().coerceAtLeast(1)
                Bitmap.createScaledBitmap(decoded, tw, th, true).also {
                    if (it !== decoded) decoded.recycle()
                }
            } else {
                decoded
            }

            val hasAlpha = (originalMime.contains("png", ignoreCase = true) ||
                originalMime.contains("webp", ignoreCase = true)) && finalBitmap.hasAlpha()
            val out = ByteArrayOutputStream()
            val outMime = if (hasAlpha) {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
                    finalBitmap.compress(Bitmap.CompressFormat.WEBP_LOSSY, 80, out)
                    "image/webp"
                } else {
                    @Suppress("DEPRECATION")
                    finalBitmap.compress(Bitmap.CompressFormat.WEBP, 80, out)
                    "image/webp"
                }
            } else {
                finalBitmap.compress(Bitmap.CompressFormat.JPEG, 76, out)
                "image/jpeg"
            }
            finalBitmap.recycle()
            out.toByteArray() to outMime
        }.getOrNull()

        private fun queryFileSize(context: Context, uri: Uri): Long {
            return runCatching {
                context.contentResolver.query(uri, arrayOf(OpenableColumns.SIZE), null, null, null)
                    ?.use { cursor ->
                        if (cursor.moveToFirst()) {
                            val idx = cursor.getColumnIndex(OpenableColumns.SIZE)
                            if (idx >= 0 && !cursor.isNull(idx)) cursor.getLong(idx) else -1L
                        } else -1L
                    } ?: -1L
            }.getOrDefault(-1L)
        }

        fun dispatchGoogleAccountToWebView(webView: WebView?, email: String) {
            if (webView == null || email.isBlank()) return
            val js = "if (typeof window.onGoogleAccountPicked === 'function') { window.onGoogleAccountPicked(${JSONObject.quote(email.trim())}); }"
            webView.evaluateJavascript(js, null)
        }

        fun dispatchAccountDataToWebView(webView: WebView?, payloadJson: String) {
            if (webView == null || payloadJson.isBlank()) return
            val js = "if (typeof window.onNativeAccountDataSynced === 'function') { window.onNativeAccountDataSynced(${JSONObject.quote(payloadJson)}); }"
            webView.evaluateJavascript(js, null)
        }

        fun dispatchAndroidBuildResultToWebView(
            webView: WebView?,
            success: Boolean,
            fileName: String,
            message: String
        ) {
            if (webView == null) return
            val js = buildString {
                append("if (typeof window.onAndroidBuildResult === 'function') { window.onAndroidBuildResult(")
                append(success).append(", ")
                append(JSONObject.quote(fileName)).append(", ")
                append(JSONObject.quote(message))
                append("); }")
            }
            webView.evaluateJavascript(js, null)
        }

        fun dispatchAndroidBackToWebView(webView: WebView?) {
            if (webView == null) return
            webView.evaluateJavascript(
                "if (typeof window.onAndroidBack === 'function') { window.onAndroidBack(); }",
                null
            )
        }

        fun dispatchFirebaseProjectsToWebView(
            webView: WebView?,
            success: Boolean,
            projectsJson: String,
            errorMsg: String
        ) {
            if (webView == null) return
            val js = buildString {
                append("if (typeof window.onNativeFirebaseProjectsFetched === 'function') { window.onNativeFirebaseProjectsFetched(")
                append(success).append(", ")
                append(JSONObject.quote(projectsJson)).append(", ")
                append(JSONObject.quote(errorMsg))
                append("); }")
            }
            webView.evaluateJavascript(js, null)
        }

        fun dispatchFirebaseConfigToWebView(
            webView: WebView?,
            success: Boolean,
            configJson: String,
            errorMsg: String
        ) {
            if (webView == null) return
            val js = buildString {
                append("if (typeof window.onNativeFirebaseConfigFetched === 'function') { window.onNativeFirebaseConfigFetched(")
                append(success).append(", ")
                append(JSONObject.quote(configJson)).append(", ")
                append(JSONObject.quote(errorMsg))
                append("); }")
            }
            webView.evaluateJavascript(js, null)
        }

        fun dispatchAdsenseDataToWebView(
            webView: WebView?,
            success: Boolean,
            dataJson: String,
            errorMsg: String
        ) {
            if (webView == null) return
            val js = buildString {
                append("if (typeof window.onNativeAdsenseDataFetched === 'function') { window.onNativeAdsenseDataFetched(")
                append(success).append(", ")
                append(JSONObject.quote(dataJson)).append(", ")
                append(JSONObject.quote(errorMsg))
                append("); }")
            }
            webView.evaluateJavascript(js, null)
        }

        fun dispatchInterstitialActionCallback(webView: WebView?, actionId: String) {
            if (webView == null || actionId.isBlank()) return
            val js = "if (typeof window.onNativeInterstitialActionComplete === 'function') { window.onNativeInterstitialActionComplete(${JSONObject.quote(actionId)}); }"
            webView.evaluateJavascript(js, null)
        }

        fun dispatchRewardedActionCallback(webView: WebView?, actionId: String, rewarded: Boolean) {
            if (webView == null || actionId.isBlank()) return
            val js = "if (typeof window.onNativeRewardedActionComplete === 'function') { window.onNativeRewardedActionComplete(${JSONObject.quote(actionId)}, $rewarded); }"
            webView.evaluateJavascript(js, null)
        }

        fun dispatchBillingResultToWebView(
            webView: WebView?,
            success: Boolean,
            message: String,
            activePlanId: String,
            expiresAtMs: Long
        ) {
            if (webView == null) return
            val js = buildString {
                append("if (typeof window.onBillingResult === 'function') { window.onBillingResult(")
                append(success).append(", ")
                append(JSONObject.quote(message)).append(", ")
                append(JSONObject.quote(activePlanId)).append(", ")
                append(expiresAtMs)
                append("); }")
            }
            webView.evaluateJavascript(js, null)
        }

        fun mimeTypesForPurpose(purpose: String): Array<String> = when (purpose) {
            "logo", "image" -> arrayOf("image/*")
            "audio" -> arrayOf("audio/*")
            "video" -> arrayOf("video/*")
            "firebaseJson" -> arrayOf("application/json", "text/plain", "*/*")
            "project" -> arrayOf("application/zip", "application/x-zip-compressed", "text/html", "application/json", "*/*")
            "webfile" -> arrayOf("text/*", "application/javascript", "application/json", "*/*")
            else -> arrayOf("*/*")
        }

        private fun queryDisplayName(context: Context, uri: Uri): String? {
            return runCatching {
                context.contentResolver.query(uri, arrayOf(OpenableColumns.DISPLAY_NAME), null, null, null)
                    ?.use { cursor ->
                        if (cursor.moveToFirst()) {
                            val idx = cursor.getColumnIndex(OpenableColumns.DISPLAY_NAME)
                            if (idx >= 0) cursor.getString(idx) else null
                        } else null
                    }
            }.getOrNull()
        }

        private fun guessMimeFromName(name: String): String {
            val ext = name.substringAfterLast('.', "").lowercase()
            return MimeTypeMap.getSingleton().getMimeTypeFromExtension(ext)
                ?: "application/octet-stream"
        }
    }
}
